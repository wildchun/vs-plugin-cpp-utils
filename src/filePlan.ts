import { Fs, Ui } from './ports';
import { Eol } from './settings';
import { applyEol } from './templates';

/** One file a command intends to write. */
export interface PlannedFile {
	/** Absolute path the file will be written to. */
	path: string;
	/** Display name used in conflict errors. */
	fileName: string;
	/** Rendered file content before line-ending normalisation. */
	content: string;
}

/**
 * Write every planned file, or write nothing when any target already exists.
 *
 * All paths are checked before the first write so a duplicate leaves the
 * filesystem untouched. A conflict surfaces a single error naming every
 * conflicting file and returns `false`; otherwise every file is written with
 * the configured line ending and the function returns `true`.
 */
export async function writePlannedFiles(
	files: PlannedFile[],
	fs: Fs,
	ui: Ui,
	eol: Eol,
): Promise<boolean> {
	const conflicts: string[] = [];
	for (const file of files) {
		if (await fs.exists(file.path)) {
			conflicts.push(file.fileName);
		}
	}

	if (conflicts.length > 0) {
		const names = conflicts.map((name) => `"${name}"`).join(' and ');
		const noun = conflicts.length === 1 ? 'the file already exists' : 'the files already exist';
		await ui.showError(`Cannot create ${names}: ${noun}.`);
		return false;
	}

	for (const file of files) {
		await fs.writeFile(file.path, applyEol(file.content, eol));
	}
	return true;
}
