import * as path from 'path';
import {
	classNameToFileBaseName,
	parseQualifiedClassName,
	validateQualifiedClassName,
} from '../naming';
import { Fs, Ui } from '../ports';
import { SettingsSnapshot } from '../settings';
import { applyEol, renderTemplate } from '../templates';

/**
 * New C++ Class: ask for a Qualified Class Name, derive the shared File Base
 * Name from the Naming Style, render the Class Header and Class Source into the
 * Target Folder, and open the Class Source.
 */
export async function newClassCommand(
	settings: SettingsSnapshot,
	targetFolder: string,
	ui: Ui,
	fs: Fs,
): Promise<void> {
	const input = await ui.askName({
		prompt: 'Class name',
		placeHolder: 'xx::ClassA',
		validate: validateQualifiedClassName,
	});
	if (input === undefined) {
		return;
	}

	const parsed = parseQualifiedClassName(input);
	if (!parsed.ok) {
		await ui.showError(parsed.error);
		return;
	}

	const baseName = classNameToFileBaseName(parsed.className, settings.classFileNameStyle);
	const headerFileName = `${baseName}${settings.defaultHeaderExtension}`;
	const sourceFileName = `${baseName}${settings.defaultSourceExtension}`;
	const headerPath = path.join(targetFolder, headerFileName);
	const sourcePath = path.join(targetFolder, sourceFileName);

	const conflicts: string[] = [];
	if (await fs.exists(headerPath)) {
		conflicts.push(headerFileName);
	}
	if (await fs.exists(sourcePath)) {
		conflicts.push(sourceFileName);
	}
	if (conflicts.length > 0) {
		const names = conflicts.map((name) => `"${name}"`).join(' and ');
		await ui.showError(
			`Cannot create the class: ${names} already ${conflicts.length === 1 ? 'exists' : 'exist'}.`,
		);
		return;
	}

	const now = new Date();
	const headerContent = renderTemplate(settings.templates.classHeader, {
		fileName: headerFileName,
		fileBaseName: baseName,
		className: parsed.className,
		namespace: parsed.namespace,
		author: settings.author,
		projectName: settings.projectName,
		now,
	});
	const sourceContent = renderTemplate(settings.templates.classSource, {
		fileName: sourceFileName,
		fileBaseName: baseName,
		className: parsed.className,
		namespace: parsed.namespace,
		headerInclude: headerFileName,
		author: settings.author,
		projectName: settings.projectName,
		now,
	});

	await fs.writeFile(headerPath, applyEol(headerContent, settings.eol));
	await fs.writeFile(sourcePath, applyEol(sourceContent, settings.eol));
	await ui.openFile(sourcePath);
}
