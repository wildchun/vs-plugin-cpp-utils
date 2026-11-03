import * as assert from 'assert';
import * as path from 'path';
import { newClassCommand } from '../commands/newClass';
import { AskNameOptions, Fs, Ui } from '../ports';
import { SettingsSnapshot } from '../settings';

// Runs under the extension host (mocha's `tdd` UI: suite/test) and under plain
// `npx mocha out/test/newClass.test.js` (mocha's default `bdd` UI:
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

function writesOf(headerName: string, headerContent: string, sourceName: string, sourceContent: string) {
	return [
		{ path: targetPath(headerName), content: headerContent },
		{ path: targetPath(sourceName), content: sourceContent },
	];
}

suiteFn('New C++ Class command', () => {
	testFn('writes a header and source for a class with no namespace', async () => {
		const ui = new ScriptedUi({ names: ['ClassA'] });
		const fs = new MemoryFs();

		await newClassCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(
			fs.writes,
			writesOf(
				'ClassA.h',
				'#pragma once\n\nclass ClassA {\n};',
				'ClassA.cpp',
				'#include "ClassA.h"\n',
			),
		);
		assert.deepStrictEqual(ui.errors, []);
	});

	testFn('opens the Class Source focused and leaves the Class Header unopened', async () => {
		const ui = new ScriptedUi({ names: ['ClassA'] });
		const fs = new MemoryFs();

		await newClassCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(ui.opened, [targetPath('ClassA.cpp')]);
		assert.ok(!ui.opened.includes(targetPath('ClassA.h')));
	});

	testFn('renders one namespace level as a namespace block around the class', async () => {
		const ui = new ScriptedUi({ names: ['xx::ClassA'] });
		const fs = new MemoryFs();

		await newClassCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(
			fs.writes,
			writesOf(
				'ClassA.h',
				'#pragma once\n\nnamespace xx {\n\nclass ClassA {\n};\n} // namespace xx',
				'ClassA.cpp',
				'#include "ClassA.h"\n',
			),
		);
	});

	testFn('renders multiple namespace levels as nested blocks without stray blank lines', async () => {
		const ui = new ScriptedUi({ names: ['a::b::C'] });
		const fs = new MemoryFs();

		await newClassCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(
			fs.writes,
			writesOf(
				'C.h',
				'#pragma once\n\nnamespace a {\nnamespace b {\n\nclass C {\n};\n} // namespace b\n} // namespace a',
				'C.cpp',
				'#include "C.h"\n',
			),
		);
	});

	testFn('trims whitespace around every segment and preserves the segments as typed', async () => {
		const ui = new ScriptedUi({ names: [' a :: b :: ClassA '] });
		const fs = new MemoryFs();

		await newClassCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(
			fs.writes,
			writesOf(
				'ClassA.h',
				'#pragma once\n\nnamespace a {\nnamespace b {\n\nclass ClassA {\n};\n} // namespace b\n} // namespace a',
				'ClassA.cpp',
				'#include "ClassA.h"\n',
			),
		);
	});

	testFn('exposes the derived names to both templates', async () => {
		const ui = new ScriptedUi({ names: ['a::b::C'] });
		const fs = new MemoryFs();
		const headerTemplate = '${CLASS_NAME}|${NAMESPACE}|${FILE_NAME}|${FILE_BASE_NAME}';
		const sourceTemplate = '${CLASS_NAME}|${NAMESPACE}|${FILE_NAME}|${FILE_BASE_NAME}|${HEADER_INCLUDE}';
		const custom = settings({
			templates: { ...settings().templates, classHeader: headerTemplate, classSource: sourceTemplate },
		});

		await newClassCommand(custom, TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(
			fs.writes,
			writesOf(
				'C.h',
				'C|a::b|C.h|C',
				'C.cpp',
				'C|a::b|C.cpp|C|#include "C.h"\n',
			),
		);
	});

	testFn('uses the class name verbatim under PascalCase', async () => {
		const ui = new ScriptedUi({ names: ['My_Class'] });
		const fs = new MemoryFs();

		await newClassCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(
			fs.writes,
			writesOf(
				'My_Class.h',
				'#pragma once\n\nclass My_Class {\n};',
				'My_Class.cpp',
				'#include "My_Class.h"\n',
			),
		);
	});

	testFn('lowercases the file base name and keeps separators under lowercase', async () => {
		const ui = new ScriptedUi({ names: ['My_Class'] });
		const fs = new MemoryFs();

		await newClassCommand(settings({ classFileNameStyle: 'lowercase' }), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(
			fs.writes,
			writesOf(
				'my_class.h',
				'#pragma once\n\nclass My_Class {\n};',
				'my_class.cpp',
				'#include "my_class.h"\n',
			),
		);
	});

	testFn('lowercases a camel-cased class name under lowercase', async () => {
		const ui = new ScriptedUi({ names: ['ClassA'] });
		const fs = new MemoryFs();

		await newClassCommand(settings({ classFileNameStyle: 'lowercase' }), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(
			fs.writes,
			writesOf(
				'classa.h',
				'#pragma once\n\nclass ClassA {\n};',
				'classa.cpp',
				'#include "classa.h"\n',
			),
		);
	});

	testFn('validates the qualified class name live', async () => {
		const ui = new ScriptedUi({ names: [undefined] });
		const fs = new MemoryFs();

		await newClassCommand(settings(), TARGET_FOLDER, ui, fs);

		const validate = ui.nameRequests[0].validate;
		assert.strictEqual(validate('ClassA'), undefined);
		assert.strictEqual(validate('xx::ClassA'), undefined);
		assert.strictEqual(validate('a::b::C'), undefined);
		assert.strictEqual(validate(' a :: b :: C '), undefined);
		assert.strictEqual(validate('_Private::Class_1'), undefined);
	});

	testFn('rejects invalid class names and namespace segments live', async () => {
		const ui = new ScriptedUi({ names: [undefined] });
		const fs = new MemoryFs();

		await newClassCommand(settings(), TARGET_FOLDER, ui, fs);

		const validate = ui.nameRequests[0].validate;
		assert.ok(validate(''));
		assert.ok(validate('   '));
		assert.ok(validate('1Class'));
		assert.ok(validate('Class-A'));
		assert.ok(validate('Class A'));
		assert.ok(validate('xx::1Class'));
		assert.ok(validate('1xx::Class'));
		assert.ok(validate('a::b-c::C'));
	});

	testFn('rejects leading, trailing, and consecutive separators live', async () => {
		const ui = new ScriptedUi({ names: [undefined] });
		const fs = new MemoryFs();

		await newClassCommand(settings(), TARGET_FOLDER, ui, fs);

		const validate = ui.nameRequests[0].validate;
		assert.ok(validate('::ClassA'));
		assert.ok(validate('ClassA::'));
		assert.ok(validate('a::::Class'));
		assert.ok(validate('::'));
	});

	testFn('re-validates the accepted value defensively', async () => {
		const ui = new ScriptedUi({ names: ['1Class'] });
		const fs = new MemoryFs();

		await newClassCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.strictEqual(ui.errors.length, 1);
		assert.match(ui.errors[0], /1Class/);
		assert.deepStrictEqual(fs.writes, []);
		assert.deepStrictEqual(ui.opened, []);
	});

	testFn('aborts without writing when the Class Header already exists', async () => {
		const ui = new ScriptedUi({ names: ['ClassA'] });
		const fs = new MemoryFs([targetPath('ClassA.h')]);

		await newClassCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.strictEqual(ui.errors.length, 1);
		assert.match(ui.errors[0], /ClassA\.h/);
		assert.deepStrictEqual(fs.writes, []);
		assert.deepStrictEqual(ui.opened, []);
	});

	testFn('aborts without writing when the Class Source already exists', async () => {
		const ui = new ScriptedUi({ names: ['ClassA'] });
		const fs = new MemoryFs([targetPath('ClassA.cpp')]);

		await newClassCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.strictEqual(ui.errors.length, 1);
		assert.match(ui.errors[0], /ClassA\.cpp/);
		assert.deepStrictEqual(fs.writes, []);
		assert.deepStrictEqual(ui.opened, []);
	});

	testFn('names both conflicts when the whole pair already exists', async () => {
		const ui = new ScriptedUi({ names: ['ClassA'] });
		const fs = new MemoryFs([targetPath('ClassA.h'), targetPath('ClassA.cpp')]);

		await newClassCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.strictEqual(ui.errors.length, 1);
		assert.match(ui.errors[0], /ClassA\.h/);
		assert.match(ui.errors[0], /ClassA\.cpp/);
		assert.deepStrictEqual(fs.writes, []);
	});

	testFn('cancelling the name prompt writes nothing and shows no error', async () => {
		const ui = new ScriptedUi({ names: [undefined] });
		const fs = new MemoryFs();

		await newClassCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(fs.writes, []);
		assert.deepStrictEqual(ui.errors, []);
		assert.deepStrictEqual(ui.opened, []);
	});

	testFn('applies the configured line endings to both files', async () => {
		const ui = new ScriptedUi({ names: ['ClassA'] });
		const fs = new MemoryFs();

		await newClassCommand(settings({ eol: '\r\n' }), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(
			fs.writes,
			writesOf(
				'ClassA.h',
				'#pragma once\r\n\r\nclass ClassA {\r\n};',
				'ClassA.cpp',
				'#include "ClassA.h"\r\n',
			),
		);
	});
});
