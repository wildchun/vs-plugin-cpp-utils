import * as assert from 'assert';
import { newHeaderCommand } from '../commands/newHeader';
import {
	MemoryFs,
	ScriptedUi,
	TARGET_FOLDER,
	settings,
	suiteFn,
	targetPath,
	testFn,
} from './fixtures';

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
		if (process.platform === 'win32') {
			assert.ok(validate('a:b'));
		} else {
			assert.strictEqual(validate('a:b'), undefined);
		}
		assert.ok(validate('.h'));
		assert.strictEqual(validate('Widget'), undefined);
		assert.strictEqual(validate('Widget.cpp'), undefined);
	});

	testFn('rejects a name that is only an extension instead of doubling it', async () => {
		const ui = new ScriptedUi({ names: ['.h'] });
		const fs = new MemoryFs();

		await newHeaderCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(ui.errors, ['Enter a name before the extension.']);
		assert.deepStrictEqual(fs.writes, []);
		assert.deepStrictEqual(ui.opened, []);
	});

	testFn('re-validates the accepted name and rejects a reserved Windows device name', async () => {
		if (process.platform !== 'win32') {
			return;
		}
		const ui = new ScriptedUi({ names: ['CON.h'] });
		const fs = new MemoryFs();

		await newHeaderCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(ui.errors, ['The file name is a reserved Windows device name.']);
		assert.deepStrictEqual(fs.writes, []);
		assert.deepStrictEqual(ui.opened, []);
	});

	testFn('aborts when the target file already exists', async () => {
		const existingPath = targetPath('Widget.h');
		const ui = new ScriptedUi({ names: ['Widget'] });
		const fs = new MemoryFs([existingPath]);

		await newHeaderCommand(settings(), TARGET_FOLDER, ui, fs);

		assert.deepStrictEqual(ui.errors, ['Cannot create "Widget.h": the file already exists.']);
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
