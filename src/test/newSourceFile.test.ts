import * as assert from 'assert';
import * as path from 'path';
import { newSourceFileCommand } from '../commands/newSourceFile';
import { AskNameOptions, Fs, Ui } from '../ports';
import { SettingsSnapshot } from '../settings';

// Runs under the extension host (mocha's `tdd` UI: suite/test) and under plain
// `npx mocha out/test/newSourceFile.test.js` (mocha's default `bdd` UI:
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
	readonly questions: { question: string; defaultValue?: boolean }[] = [];
	private readonly names: (string | undefined)[];
	private readonly answers: (boolean | undefined)[];

	constructor(input: { names?: (string | undefined)[]; answers?: (boolean | undefined)[] } = {}) {
		this.names = [...(input.names ?? [])];
		this.answers = [...(input.answers ?? [])];
	}

	async askName(options: AskNameOptions): Promise<string | undefined> {
		this.nameRequests.push(options);
		return this.names.shift();
	}

	async askYesNo(question: string, defaultValue?: boolean): Promise<boolean | undefined> {
		this.questions.push({ question, defaultValue });
		return this.answers.shift();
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

suiteFn('New Source File command', () => {
	testFn('appends the default source extension and writes an associated header when confirmed', async () => {
		const ui = new ScriptedUi({ names: ['Hello'], answers: [true] });
		const fs = new MemoryFs();

		await newSourceFileCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(fs.writes, [
			{ path: targetPath('Hello.cpp'), content: '#include "Hello.h"\n' },
			{ path: targetPath('Hello.h'), content: '#pragma once' },
		]);
		assert.deepStrictEqual(ui.opened, [targetPath('Hello.cpp')]);
		assert.deepStrictEqual(ui.errors, []);
		assert.deepStrictEqual(ui.questions, [{ question: 'Add an associated header?', defaultValue: true }]);
	});

	testFn('keeps a typed .cc extension', async () => {
		const ui = new ScriptedUi({ names: ['Widget.cc'], answers: [false] });
		const fs = new MemoryFs();

		await newSourceFileCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(fs.writes, [{ path: targetPath('Widget.cc'), content: '' }]);
		assert.deepStrictEqual(ui.opened, [targetPath('Widget.cc')]);
	});

	testFn('renders no include when the associated header is declined', async () => {
		const ui = new ScriptedUi({ names: ['Widget'], answers: [false] });
		const fs = new MemoryFs();

		await newSourceFileCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(fs.writes, [{ path: targetPath('Widget.cpp'), content: '' }]);
	});

	testFn('creates a plain header file only when a header extension is typed', async () => {
		const ui = new ScriptedUi({ names: ['Widget.hpp'] });
		const fs = new MemoryFs();

		await newSourceFileCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(fs.writes, [{ path: targetPath('Widget.hpp'), content: '#pragma once' }]);
		assert.deepStrictEqual(ui.opened, [targetPath('Widget.hpp')]);
		assert.deepStrictEqual(ui.questions, []);
	});

	testFn('uses an unknown extension verbatim and still writes an associated header', async () => {
		const ui = new ScriptedUi({ names: ['notes.txt'], answers: [true] });
		const fs = new MemoryFs();

		await newSourceFileCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(fs.writes, [
			{ path: targetPath('notes.txt'), content: '#include "notes.h"\n' },
			{ path: targetPath('notes.h'), content: '#pragma once' },
		]);
		assert.deepStrictEqual(ui.opened, [targetPath('notes.txt')]);
	});

	testFn('matches extensions case-insensitively', async () => {
		const ui = new ScriptedUi({ names: ['Widget.CPP'], answers: [true] });
		const fs = new MemoryFs();

		await newSourceFileCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(fs.writes, [
			{ path: targetPath('Widget.CPP'), content: '#include "Widget.h"\n' },
			{ path: targetPath('Widget.h'), content: '#pragma once' },
		]);
		assert.deepStrictEqual(ui.questions, [{ question: 'Add an associated header?', defaultValue: true }]);
	});

	testFn('treats an uppercase header extension as a header-only request', async () => {
		const ui = new ScriptedUi({ names: ['Widget.H'] });
		const fs = new MemoryFs();

		await newSourceFileCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(fs.writes, [{ path: targetPath('Widget.H'), content: '#pragma once' }]);
		assert.deepStrictEqual(ui.questions, []);
	});

	testFn('uses the configured default extensions and header template', async () => {
		const ui = new ScriptedUi({ names: ['Widget'], answers: [true] });
		const fs = new MemoryFs();
		const snapshot = settings({
			defaultSourceExtension: '.cxx',
			defaultHeaderExtension: '.hpp',
			templates: { ...settings().templates, header: '#pragma once\n// ${FILE_BASE_NAME}' },
		});

		await newSourceFileCommand(snapshot, TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(fs.writes, [
			{ path: targetPath('Widget.cxx'), content: '#include "Widget.hpp"\n' },
			{ path: targetPath('Widget.hpp'), content: '#pragma once\n// Widget' },
		]);
	});

	testFn('renders the source template with the file name and header include', async () => {
		const ui = new ScriptedUi({ names: ['Widget'], answers: [true] });
		const fs = new MemoryFs();
		const snapshot = settings({
			templates: { ...settings().templates, source: '// ${FILE_NAME} (${FILE_BASE_NAME})\n${HEADER_INCLUDE}' },
		});

		await newSourceFileCommand(snapshot, TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(fs.writes, [
			{ path: targetPath('Widget.cpp'), content: '// Widget.cpp (Widget)\n#include "Widget.h"\n' },
			{ path: targetPath('Widget.h'), content: '#pragma once' },
		]);
	});

	testFn('aborts without writes when the source already exists', async () => {
		const ui = new ScriptedUi({ names: ['Widget'], answers: [true] });
		const fs = new MemoryFs([targetPath('Widget.cpp')]);

		await newSourceFileCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.strictEqual(ui.errors.length, 1);
		assert.match(ui.errors[0], /Widget\.cpp/);
		assert.deepStrictEqual(fs.writes, []);
		assert.deepStrictEqual(ui.opened, []);
	});

	testFn('aborts without writes when the associated header already exists', async () => {
		const ui = new ScriptedUi({ names: ['Widget'], answers: [true] });
		const fs = new MemoryFs([targetPath('Widget.h')]);

		await newSourceFileCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.strictEqual(ui.errors.length, 1);
		assert.match(ui.errors[0], /Widget\.h/);
		assert.deepStrictEqual(fs.writes, []);
		assert.deepStrictEqual(ui.opened, []);
	});

	testFn('aborts without writes when a header-only target exists', async () => {
		const ui = new ScriptedUi({ names: ['Widget.hpp'] });
		const fs = new MemoryFs([targetPath('Widget.hpp')]);

		await newSourceFileCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.strictEqual(ui.errors.length, 1);
		assert.match(ui.errors[0], /Widget\.hpp/);
		assert.deepStrictEqual(fs.writes, []);
		assert.deepStrictEqual(ui.opened, []);
	});

	testFn('cancelling the name prompt writes nothing and shows no error', async () => {
		const ui = new ScriptedUi({ names: [undefined] });
		const fs = new MemoryFs();

		await newSourceFileCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(fs.writes, []);
		assert.deepStrictEqual(ui.errors, []);
		assert.deepStrictEqual(ui.opened, []);
	});

	testFn('cancelling the associated-header prompt writes nothing and shows no error', async () => {
		const ui = new ScriptedUi({ names: ['Widget'], answers: [undefined] });
		const fs = new MemoryFs();

		await newSourceFileCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(fs.writes, []);
		assert.deepStrictEqual(ui.errors, []);
		assert.deepStrictEqual(ui.opened, []);
	});

	testFn('validates plain file names live', async () => {
		const ui = new ScriptedUi({ names: [undefined] });
		const fs = new MemoryFs();

		await newSourceFileCommand(settings(), TARGET_FOLDER, ui, fs);

		const validate = ui.nameRequests[0].validate;
		assert.ok(validate(''));
		assert.ok(validate('a/b'));
		assert.ok(validate('a\\b'));
		assert.ok(validate('a:b'));
		assert.strictEqual(validate('Widget'), undefined);
		assert.strictEqual(validate('Widget.cc'), undefined);
	});

	testFn('uses CRLF line endings when files.eol is \\r\\n', async () => {
		const ui = new ScriptedUi({ names: ['Widget'], answers: [true] });
		const fs = new MemoryFs();
		const snapshot = settings({
			eol: '\r\n',
			templates: { ...settings().templates, source: 'first\nsecond', header: 'third\nfourth' },
		});

		await newSourceFileCommand(snapshot, TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(fs.writes, [
			{ path: targetPath('Widget.cpp'), content: 'first\r\nsecond' },
			{ path: targetPath('Widget.h'), content: 'third\r\nfourth' },
		]);
	});
});
