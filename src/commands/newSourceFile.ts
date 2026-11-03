import * as path from 'path';
import { getExtension, getFileBaseName, isHeaderExtension, validatePlainFileName } from '../naming';
import { Fs, Ui } from '../ports';
import { SettingsSnapshot } from '../settings';
import { applyEol, TemplateContext, renderTemplate } from '../templates';

interface PlannedFile {
	path: string;
	fileName: string;
	content: string;
}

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
	const extension = getExtension(trimmed);

	if (isHeaderExtension(extension)) {
		const headerPath = path.join(targetFolder, trimmed);
		if (await fs.exists(headerPath)) {
			await ui.showError(`Cannot create "${trimmed}": the file already exists.`);
			return;
		}

		const content = renderTemplate(settings.templates.header, templateContext(trimmed, settings));
		await fs.writeFile(headerPath, applyEol(content, settings.eol));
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
				templateContext(sourceFileName, settings, headerFileName),
			),
		},
	];
	if (headerFileName !== undefined) {
		planned.push({
			fileName: headerFileName,
			path: path.join(targetFolder, headerFileName),
			content: renderTemplate(settings.templates.header, templateContext(headerFileName, settings)),
		});
	}

	for (const file of planned) {
		if (await fs.exists(file.path)) {
			await ui.showError(`Cannot create "${file.fileName}": the file already exists.`);
			return;
		}
	}

	for (const file of planned) {
		await fs.writeFile(file.path, applyEol(file.content, settings.eol));
	}

	await ui.openFile(path.join(targetFolder, sourceFileName));
}

function templateContext(
	fileName: string,
	settings: SettingsSnapshot,
	headerInclude?: string,
): TemplateContext {
	return {
		fileName,
		fileBaseName: getFileBaseName(fileName),
		className: '',
		namespace: [],
		headerInclude,
		author: settings.author,
		projectName: settings.projectName,
		now: new Date(),
	};
}
