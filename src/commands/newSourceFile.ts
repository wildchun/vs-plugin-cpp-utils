import * as path from 'path';
import { PlannedFile, writePlannedFiles } from '../filePlan';
import { getExtension, getFileBaseName, isHeaderExtension, validatePlainFileName } from '../naming';
import { Fs, Ui } from '../ports';
import { SettingsSnapshot } from '../settings';
import { createTemplateContext, renderTemplate } from '../templates';

/**
 * New C/C++ Source File: ask for a name, route on its extension, optionally
 * pair it with an Associated Header, then write every planned file and open
 * the result. A typed header extension creates only a Plain Header File.
 */
export async function newSourceFileCommand(
	settings: SettingsSnapshot,
	targetFolder: string,
	ui: Ui,
	fs: Fs,
): Promise<void> {
	const name = await ui.askName({
		prompt: 'Source file name',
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

	if (isHeaderExtension(extension)) {
		const headerPath = path.join(targetFolder, trimmed);
		const content = renderTemplate(
			settings.templates.header,
			createTemplateContext(settings, trimmed),
		);
		const written = await writePlannedFiles(
			[{ path: headerPath, fileName: trimmed, content }],
			fs,
			ui,
			settings.eol,
		);
		if (!written) {
			return;
		}
		await ui.openFile(headerPath);
		return;
	}

	const sourceFileName = extension === '' ? `${trimmed}${settings.defaultSourceExtension}` : trimmed;

	const wantsHeader = await ui.askYesNo('Add an associated header?', true);
	if (wantsHeader === undefined) {
		return;
	}

	const headerFileName = wantsHeader
		? `${getFileBaseName(sourceFileName)}${settings.defaultHeaderExtension}`
		: undefined;

	const planned: PlannedFile[] = [
		{
			fileName: sourceFileName,
			path: path.join(targetFolder, sourceFileName),
			content: renderTemplate(
				settings.templates.source,
				createTemplateContext(settings, sourceFileName, { headerInclude: headerFileName }),
			),
		},
	];
	if (headerFileName !== undefined) {
		planned.push({
			fileName: headerFileName,
			path: path.join(targetFolder, headerFileName),
			content: renderTemplate(
				settings.templates.header,
				createTemplateContext(settings, headerFileName),
			),
		});
	}

	const written = await writePlannedFiles(planned, fs, ui, settings.eol);
	if (!written) {
		return;
	}

	await ui.openFile(path.join(targetFolder, sourceFileName));
}
