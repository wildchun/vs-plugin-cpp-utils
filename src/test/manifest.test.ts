import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import {
	DEFAULT_HEADER_EXTENSION,
	DEFAULT_NAMING_STYLE,
	DEFAULT_SOURCE_EXTENSION,
	DEFAULT_TEMPLATES,
} from '../settings';
import { suiteFn, testFn } from './fixtures';

interface CommandContribution {
	command: string;
}

interface SubmenuContribution {
	id: string;
}

interface MenuContribution {
	submenu?: string;
	when?: string;
}

interface Manifest {
	contributes: {
		commands: CommandContribution[];
		submenus: SubmenuContribution[];
		menus: Record<string, MenuContribution[]>;
		configuration: { properties: Record<string, { default: unknown }> };
	};
}

const manifest = JSON.parse(
	fs.readFileSync(path.join(__dirname, '..', '..', 'package.json'), 'utf8'),
) as Manifest;
const properties = manifest.contributes.configuration.properties;

suiteFn('package.json manifest', () => {
	testFn('contributes the extension and naming-style defaults matching the code constants', () => {
		assert.strictEqual(
			properties['cppUtils.defaultHeaderExtension'].default,
			DEFAULT_HEADER_EXTENSION,
		);
		assert.strictEqual(
			properties['cppUtils.defaultSourceExtension'].default,
			DEFAULT_SOURCE_EXTENSION,
		);
		assert.strictEqual(properties['cppUtils.classFileNameStyle'].default, DEFAULT_NAMING_STYLE);
	});

	testFn('contributes the four File Templates matching the code constants', () => {
		assert.strictEqual(
			properties['cppUtils.templates.classHeader'].default,
			DEFAULT_TEMPLATES.classHeader,
		);
		assert.strictEqual(
			properties['cppUtils.templates.classSource'].default,
			DEFAULT_TEMPLATES.classSource,
		);
		assert.strictEqual(properties['cppUtils.templates.header'].default, DEFAULT_TEMPLATES.header);
		assert.strictEqual(properties['cppUtils.templates.source'].default, DEFAULT_TEMPLATES.source);
	});

	testFn('contributes all three commands and the C++ Utils submenu', () => {
		const commandIds = manifest.contributes.commands.map((command) => command.command);
		for (const id of ['cppUtils.newSourceFile', 'cppUtils.newHeader', 'cppUtils.newClass']) {
			assert.ok(commandIds.includes(id), `${id} is contributed`);
		}
		assert.ok(
			manifest.contributes.submenus.some((submenu) => submenu.id === 'cppUtils.new'),
			'cppUtils.new is contributed',
		);
	});

	testFn('shows the submenu only on file-system folders in the Explorer', () => {
		const entry = (manifest.contributes.menus['explorer/context'] ?? []).find(
			(item) => item.submenu === 'cppUtils.new',
		);
		assert.ok(entry, 'the submenu is contributed to explorer/context');
		assert.strictEqual(entry.when, 'explorerResourceIsFolder && resourceScheme == file');
	});
});
