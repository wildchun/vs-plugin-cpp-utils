import * as path from 'path';
import { getExtension, getFileBaseName, isSourceExtension, validatePlainFileName } from '../naming';
import { Fs, Ui } from '../ports';
import { SettingsSnapshot } from '../settings';
import { applyEol, renderTemplate } from '../templates';

/**
 * New Header: ask for a name, append the configured default header extension
 * when none is typed, render `templates.header`, write it into the Target
 * Folder, and open the result.
 */
export async function newHeaderCommand(
	settings: SettingsSnapshot,
	targetFolder: string,
	ui: Ui,
	fs: Fs,
): Promise<void> {
	const name = await ui.askName({
		prompt: 'Header file name',
		placeHolder: 'Widget',
		validate: validatePlainFileName,
	});
	if (name === undefined) {
		return;
	}

	const trimmed = name.trim();
	const extension = getExtension(trimmed);
	if (isSourceExtension(extension)) {
		await ui.showError(
			`"${trimmed}" is a source file name. Use "New C/C++ Source File" to create source files.`,
		);
		return;
	}

	const fileName = extension === '' ? `${trimmed}${settings.defaultHeaderExtension}` : trimmed;
	const filePath = path.join(targetFolder, fileName);

	if (await fs.exists(filePath)) {
		await ui.showError(`Cannot create "${fileName}": the file already exists.`);
		return;
	}

	const content = renderTemplate(settings.templates.header, {
		fileName,
		fileBaseName: getFileBaseName(fileName),
		className: '',
		namespace: [],
		author: settings.author,
		projectName: settings.projectName,
		now: new Date(),
	});

	await fs.writeFile(filePath, applyEol(content, settings.eol));
	await ui.openFile(filePath);
}
