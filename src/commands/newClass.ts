import * as path from 'path';
import { PlannedFile, writePlannedFiles } from '../filePlan';
import {
	classNameToFileBaseName,
	parseQualifiedClassName,
	validateQualifiedClassName,
} from '../naming';
import { Fs, Ui } from '../ports';
import { SettingsSnapshot } from '../settings';
import { createTemplateContext, renderTemplate } from '../templates';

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
	const now = new Date();

	const planned: PlannedFile[] = [
		{
			fileName: headerFileName,
			path: path.join(targetFolder, headerFileName),
			content: renderTemplate(
				settings.templates.classHeader,
				createTemplateContext(settings, headerFileName, {
					className: parsed.className,
					namespace: parsed.namespace,
					now,
				}),
			),
		},
		{
			fileName: sourceFileName,
			path: path.join(targetFolder, sourceFileName),
			content: renderTemplate(
				settings.templates.classSource,
				createTemplateContext(settings, sourceFileName, {
					className: parsed.className,
					namespace: parsed.namespace,
					headerInclude: headerFileName,
					now,
				}),
			),
		},
	];

	const written = await writePlannedFiles(planned, fs, ui, settings.eol);
	if (!written) {
		return;
	}

	await ui.openFile(path.join(targetFolder, sourceFileName));
}
