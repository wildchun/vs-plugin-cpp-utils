import * as path from 'path';
import { writePlannedFiles } from '../filePlan';
import { getExtension, isSourceExtension, validatePlainFileName } from '../naming';
import { Fs, Ui } from '../ports';
import { SettingsSnapshot } from '../settings';
import { createTemplateContext, renderTemplate } from '../templates';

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
	// The input box validates live, but re-check the accepted value because the
	// platform rules only take full effect where the command actually runs.
	const nameError = validatePlainFileName(trimmed);
	if (nameError !== undefined) {
		await ui.showError(nameError);
		return;
	}

	const extension = getExtension(trimmed);
	if (isSourceExtension(extension)) {
		await ui.showError(
			`"${trimmed}" is a source file name. Use "New C/C++ Source File" to create source files.`,
		);
		return;
	}

	const fileName = extension === '' ? `${trimmed}${settings.defaultHeaderExtension}` : trimmed;
	const filePath = path.join(targetFolder, fileName);
	const content = renderTemplate(
		settings.templates.header,
		createTemplateContext(settings, fileName),
	);

	const written = await writePlannedFiles([{ path: filePath, fileName, content }], fs, ui, settings.eol);
	if (!written) {
		return;
	}

	await ui.openFile(filePath);
}
