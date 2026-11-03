import * as assert from 'assert';
import * as path from 'path';
import { newHeaderCommand } from '../commands/newHeader';
import { AskNameOptions, Fs, Ui } from '../ports';
import { SettingsSnapshot } from '../settings';

// Runs under the extension host (mocha's `tdd` UI: suite/test) and under plain
// `npx mocha out/test/newHeader.test.js` (mocha's default `bdd` UI:
// describe/it), so pick whichever pair this process defines.
const suiteFn: Mocha.SuiteFunction =
	(globalThis as unknown as { suite?: Mocha.SuiteFunction }).suite ??
	(globalThis as unknown as { describe: Mocha.SuiteFunction }).describe;
const testFn: Mocha.TestFunction =
	(globalThis as unknown as { test?: Mocha.TestFunction }).test ??
	(globalThis as unknown as { it: Mocha.TestFunction }).it;

const TARGET_FOLDER = path.join('workspace', 'src');

class ScriptedUi implements Ui {
	readonly errors: string[] = [];
	readonly opened: string[] = [];
	readonly nameRequests: AskNameOptions[] = [];
	private readonly names: (string | undefined)[];

	constructor(input: { names?: (string | undefined)[] } = {}) {
		this.names = [...(input.names ?? [])];
	}

	async askName(options: AskNameOptions): Promise<string | undefined> {
		this.nameRequests.push(options);
		return this.names.shift();
	}

	async askYesNo(): Promise<boolean | undefined> {
		return undefined;
	}

	async pickFolder(): Promise<string | undefined> {
		return undefined;
	}

	async showError(message: string): Promise<void> {
		this.errors.push(message);
	}

	async openFile(filePath: string): Promise<void> {
		this.opened.push(filePath);
	}
}

class MemoryFs implements Fs {
	readonly writes: { path: string; content: string }[] = [];
	private readonly existing: string[];

	constructor(existing: string[] = []) {
		this.existing = existing;
	}

	async exists(filePath: string): Promise<boolean> {
		return this.existing.includes(filePath) || this.writes.some((write) => write.path === filePath);
	}

	async writeFile(filePath: string, content: string): Promise<void> {
		this.writes.push({ path: filePath, content });
	}
}

function settings(overrides: Partial<SettingsSnapshot> = {}): SettingsSnapshot {
	return {
		defaultHeaderExtension: '.h',
		defaultSourceExtension: '.cpp',
		classFileNameStyle: 'PascalCase',
		author: '',
		templates: {
			classHeader: '#pragma once\n\n${NAMESPACE_OPEN}class ${CLASS_NAME} {\n};${NAMESPACE_CLOSE}',
			classSource: '${HEADER_INCLUDE}',
			header: '#pragma once',
			source: '${HEADER_INCLUDE}',
		},
		eol: '\n',
		projectName: '',
		...overrides,
	};
}

function targetPath(fileName: string): string {
	return path.join(TARGET_FOLDER, fileName);
}

function localDate(date: Date): string {
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	return `${date.getFullYear()}-${month}-${day}`;
}

suiteFn('New Header command', () => {
	testFn('appends the default header extension and opens the created file', async () => {
		const ui = new ScriptedUi({ names: ['Hello'] });
		const fs = new MemoryFs();

		await newHeaderCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(fs.writes, [{ path: targetPath('Hello.h'), content: '#pragma once' }]);
		assert.deepStrictEqual(ui.opened, [targetPath('Hello.h')]);
		assert.deepStrictEqual(ui.errors, []);
	});

	testFn('keeps a typed .hpp extension', async () => {
		const ui = new ScriptedUi({ names: ['Widget.hpp'] });
		const fs = new MemoryFs();

		await newHeaderCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(fs.writes, [{ path: targetPath('Widget.hpp'), content: '#pragma once' }]);
	});

	testFn('rejects a source extension and points at New C/C++ Source File', async () => {
		const ui = new ScriptedUi({ names: ['Widget.cpp'] });
		const fs = new MemoryFs();

		await newHeaderCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.strictEqual(ui.errors.length, 1);
		assert.match(ui.errors[0], /New C\/C\+\+ Source File/);
		assert.deepStrictEqual(fs.writes, []);
		assert.deepStrictEqual(ui.opened, []);
	});

	testFn('validates plain file names live', async () => {
		const ui = new ScriptedUi({ names: [undefined] });
		const fs = new MemoryFs();

		await newHeaderCommand(settings(), TARGET_FOLDER, ui, fs);

		const validate = ui.nameRequests[0].validate;
		assert.ok(validate(''));
		assert.ok(validate('a/b'));
		assert.ok(validate('a\\b'));
		assert.ok(validate('a:b'));
		assert.strictEqual(validate('Widget'), undefined);
		assert.strictEqual(validate('Widget.cpp'), undefined);
	});

	testFn('aborts when the target file already exists', async () => {
		const existingPath = targetPath('Widget.h');
		const ui = new ScriptedUi({ names: ['Widget'] });
		const fs = new MemoryFs([existingPath]);

		await newHeaderCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.strictEqual(ui.errors.length, 1);
		assert.match(ui.errors[0], /Widget\.h/);
		assert.deepStrictEqual(fs.writes, []);
		assert.deepStrictEqual(ui.opened, []);
	});

	testFn('cancelling the name prompt writes nothing and shows no error', async () => {
		const ui = new ScriptedUi({ names: [undefined] });
		const fs = new MemoryFs();

		await newHeaderCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(fs.writes, []);
		assert.deepStrictEqual(ui.errors, []);
		assert.deepStrictEqual(ui.opened, []);
	});

	testFn('uses CRLF line endings when files.eol is \\r\\n', async () => {
		const ui = new ScriptedUi({ names: ['Widget'] });
		const fs = new MemoryFs();

		await newHeaderCommand(settings({ eol: '\r\n', templates: { ...settings().templates, header: 'first\nsecond' } }), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(fs.writes, [{ path: targetPath('Widget.h'), content: 'first\r\nsecond' }]);
	});

	testFn('normalises to LF line endings when files.eol is \\n', async () => {
		const ui = new ScriptedUi({ names: ['Widget'] });
		const fs = new MemoryFs();

		await newHeaderCommand(settings({ eol: '\n', templates: { ...settings().templates, header: 'first\r\nsecond' } }), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(fs.writes, [{ path: targetPath('Widget.h'), content: 'first\nsecond' }]);
	});

	testFn('renders template placeholders and leaves unknown tokens literal', async () => {
		const ui = new ScriptedUi({ names: ['My-Widget.hpp'] });
		const fs = new MemoryFs();
		const template = [
			'${FILE_NAME}',
			'${FILE_BASE_NAME}',
			'${YEAR}',
			'${DATE}',
			'${AUTHOR}',
			'${PROJECT_NAME}',
			'${HEADER_GUARD}',
			'${HEADER_INCLUDE}',
			'${CLASS_NAME}',
			'${NAMESPACE}',
			'${NAMESPACE_OPEN}',
			'${NAMESPACE_CLOSE}',
			'${UNKNOWN}',
		].join('|');
		const now = new Date();

		await newHeaderCommand(
			settings({ author: 'Ada', projectName: 'cpp-utils', templates: { ...settings().templates, header: template } }),
			TARGET_FOLDER,
			ui,
			fs,
		);

		const expected = [
			'My-Widget.hpp',
			'My-Widget',
			String(now.getFullYear()),
			localDate(now),
			'Ada',
			'cpp-utils',
			'MY_WIDGET_HPP',
			'',
			'',
			'',
			'',
			'',
			'${UNKNOWN}',
		].join('|');
		assert.deepStrictEqual(fs.writes, [{ path: targetPath('My-Widget.hpp'), content: expected }]);
	});
});
