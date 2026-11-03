/**
 * File-name helpers shared by the plain-file commands.
 *
 * Names are handled as plain strings so the command handlers stay free of
 * `vscode` and of platform-specific file APIs, apart from `path.join`.
 */

const HEADER_EXTENSIONS = ['.h', '.hpp', '.hxx'];
const SOURCE_EXTENSIONS = ['.cpp', '.cc', '.cxx', '.c'];
const ILLEGAL_NAME_CHARACTERS = /[<>:"|?*\u0000-\u001f]/;

/** The lowercased extension including its dot, or `''` when the name has none. */
export function getExtension(fileName: string): string {
	const dot = fileName.lastIndexOf('.');
	return dot > 0 ? fileName.slice(dot).toLowerCase() : '';
}

/** The file name without its extension. */
export function getFileBaseName(fileName: string): string {
	const dot = fileName.lastIndexOf('.');
	return dot > 0 ? fileName.slice(0, dot) : fileName;
}

export function isHeaderExtension(extension: string): boolean {
	return HEADER_EXTENSIONS.includes(extension.toLowerCase());
}

export function isSourceExtension(extension: string): boolean {
	return SOURCE_EXTENSIONS.includes(extension.toLowerCase());
}

/**
 * Live validation for Plain Source File and Plain Header File names: only
 * filesystem legality is enforced, not C++ identifier syntax.
 */
export function validatePlainFileName(name: string): string | undefined {
	const trimmed = name.trim();
	if (trimmed.length === 0) {
		return 'Enter a file name.';
	}
	if (trimmed.includes('/') || trimmed.includes('\\')) {
		return 'The file name cannot contain path separators.';
	}
	if (ILLEGAL_NAME_CHARACTERS.test(trimmed)) {
		return 'The file name contains characters that are not allowed.';
	}
	if (getFileBaseName(trimmed).length === 0) {
		return 'Enter a name before the extension.';
	}
	return undefined;
}
