import * as assert from 'assert';
import { newSourceFileCommand } from '../commands/newSourceFile';
import {
	MemoryFs,
	ScriptedUi,
	TARGET_FOLDER,
	settings,
	suiteFn,
	targetPath,
	testFn,
} from './fixtures';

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

		assert.deepStrictEqual(ui.errors, ['Cannot create "Widget.cpp": the file already exists.']);
		assert.deepStrictEqual(fs.writes, []);
		assert.deepStrictEqual(ui.opened, []);
	});

	testFn('aborts without writes when the associated header already exists', async () => {
		const ui = new ScriptedUi({ names: ['Widget'], answers: [true] });
		const fs = new MemoryFs([targetPath('Widget.h')]);

		await newSourceFileCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(ui.errors, ['Cannot create "Widget.h": the file already exists.']);
		assert.deepStrictEqual(fs.writes, []);
		assert.deepStrictEqual(ui.opened, []);
	});

	testFn('aborts without writes when a header-only target exists', async () => {
		const ui = new ScriptedUi({ names: ['Widget.hpp'] });
		const fs = new MemoryFs([targetPath('Widget.hpp')]);

		await newSourceFileCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(ui.errors, ['Cannot create "Widget.hpp": the file already exists.']);
		assert.deepStrictEqual(fs.writes, []);
		assert.deepStrictEqual(ui.opened, []);
	});

	testFn('re-validates the accepted name and rejects a reserved Windows device name', async () => {
		if (process.platform !== 'win32') {
			return;
		}
		const ui = new ScriptedUi({ names: ['CON.h'] });
		const fs = new MemoryFs();

		await newSourceFileCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(ui.errors, ['The file name is a reserved Windows device name.']);
		assert.deepStrictEqual(fs.writes, []);
		assert.deepStrictEqual(ui.opened, []);
		assert.deepStrictEqual(ui.questions, []);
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
		if (process.platform === 'win32') {
			assert.ok(validate('a:b'));
		} else {
			assert.strictEqual(validate('a:b'), undefined);
		}
		assert.ok(validate('.cpp'));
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
