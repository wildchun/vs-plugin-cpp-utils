import * as assert from 'assert';
import { getFileBaseName, validatePlainFileName } from '../naming';
import { suiteFn, testFn } from './fixtures';

suiteFn('getFileBaseName', () => {
	testFn('keeps a name without an extension unchanged', () => {
		assert.strictEqual(getFileBaseName('Widget'), 'Widget');
	});

	testFn('removes the last extension', () => {
		assert.strictEqual(getFileBaseName('Widget.h'), 'Widget');
		assert.strictEqual(getFileBaseName('a.b.h'), 'a.b');
	});

	testFn('treats a leading dot as an empty base', () => {
		assert.strictEqual(getFileBaseName('.h'), '');
		assert.strictEqual(getFileBaseName('.cpp'), '');
	});
});

suiteFn('validatePlainFileName on win32', () => {
	testFn('accepts ordinary Windows file names', () => {
		assert.strictEqual(validatePlainFileName('Widget.h', 'win32'), undefined);
		assert.strictEqual(validatePlainFileName('My-Widget.hpp', 'win32'), undefined);
		assert.strictEqual(validatePlainFileName('notes.txt', 'win32'), undefined);
	});

	testFn('rejects empty names and path separators', () => {
		assert.strictEqual(validatePlainFileName('', 'win32'), 'Enter a file name.');
		assert.strictEqual(validatePlainFileName('   ', 'win32'), 'Enter a file name.');
		assert.strictEqual(
			validatePlainFileName('a/b.h', 'win32'),
			'The file name cannot contain path separators.',
		);
		assert.strictEqual(
			validatePlainFileName('a\\b.h', 'win32'),
			'The file name cannot contain path separators.',
		);
	});

	testFn('rejects Windows-illegal characters and control characters', () => {
		for (const name of ['a<b.h', 'a>b.h', 'a:b.h', 'a"b.h', 'a|b.h', 'a?b.h', 'a*b.h', 'a\u0001b.h']) {
			assert.strictEqual(
				validatePlainFileName(name, 'win32'),
				'The file name contains characters that are not allowed.',
				`${JSON.stringify(name)} is rejected`,
			);
		}
	});

	testFn('rejects NUL', () => {
		assert.strictEqual(
			validatePlainFileName('a\u0000b.h', 'win32'),
			'The file name contains characters that are not allowed.',
		);
	});

	testFn('rejects a name ending in a period', () => {
		assert.strictEqual(
			validatePlainFileName('Widget.', 'win32'),
			'The file name cannot end with a period or a space.',
		);
	});

	testFn('rejects reserved device names case-insensitively, with or without an extension', () => {
		for (const name of ['CON', 'con.h', 'PRN.cpp', 'AUX', 'NUL.h', 'COM1', 'COM9.txt', 'LPT1.hpp', 'lpt9']) {
			assert.strictEqual(
				validatePlainFileName(name, 'win32'),
				'The file name is a reserved Windows device name.',
				`${name} is reserved`,
			);
		}
	});

	testFn('does not treat a name that merely starts with a device name as reserved', () => {
		assert.strictEqual(validatePlainFileName('Console.h', 'win32'), undefined);
		assert.strictEqual(validatePlainFileName('COM10.h', 'win32'), undefined);
	});

	testFn('rejects a name that is only an extension', () => {
		assert.strictEqual(
			validatePlainFileName('.h', 'win32'),
			'Enter a name before the extension.',
		);
	});
});

suiteFn('validatePlainFileName on linux', () => {
	testFn('accepts characters that are illegal only on Windows', () => {
		for (const name of ['a<b.h', 'a>b.h', 'a:b.h', 'a"b.h', 'a|b.h', 'a?b.h', 'a*b.h']) {
			assert.strictEqual(validatePlainFileName(name, 'linux'), undefined, `${name} is accepted`);
		}
		assert.strictEqual(validatePlainFileName('a\u0001b.h', 'linux'), undefined);
	});

	testFn('accepts reserved Windows device names and a trailing period', () => {
		assert.strictEqual(validatePlainFileName('CON.h', 'linux'), undefined);
		assert.strictEqual(validatePlainFileName('Widget.', 'linux'), undefined);
	});

	testFn('still rejects NUL', () => {
		assert.strictEqual(
			validatePlainFileName('a\u0000b.h', 'linux'),
			'The file name contains characters that are not allowed.',
		);
	});

	testFn('still rejects empty names, path separators, and extension-only names', () => {
		assert.strictEqual(validatePlainFileName('   ', 'linux'), 'Enter a file name.');
		assert.strictEqual(
			validatePlainFileName('a/b.h', 'linux'),
			'The file name cannot contain path separators.',
		);
		assert.strictEqual(
			validatePlainFileName('a\\b.h', 'linux'),
			'The file name cannot contain path separators.',
		);
		assert.strictEqual(validatePlainFileName('.h', 'linux'), 'Enter a name before the extension.');
	});
});
