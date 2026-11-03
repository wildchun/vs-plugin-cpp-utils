import { NamingStyle } from './settings';

/**
 * File-name helpers shared by the commands.
 *
 * Names are handled as plain strings so the command handlers stay free of
 * `vscode` and of platform-specific file APIs, apart from `path.join`.
 */

const HEADER_EXTENSIONS = ['.h', '.hpp', '.hxx'];
const SOURCE_EXTENSIONS = ['.cpp', '.cc', '.cxx', '.c'];
const WINDOWS_ILLEGAL_NAME_CHARACTERS = /[<>:"|?*\u0000-\u001f]/;
const WINDOWS_RESERVED_DEVICE_NAMES = new Set([
	'CON',
	'PRN',
	'AUX',
	'NUL',
	...Array.from({ length: 9 }, (_, index) => `COM${index + 1}`),
	...Array.from({ length: 9 }, (_, index) => `LPT${index + 1}`),
]);

/** The lowercased extension including its dot, or `''` when the name has none. */
export function getExtension(fileName: string): string {
	const dot = fileName.lastIndexOf('.');
	return dot > 0 ? fileName.slice(dot).toLowerCase() : '';
}

/** The file name without its extension. A name that is only an extension (`.h`) has an empty base. */
export function getFileBaseName(fileName: string): string {
	const dot = fileName.lastIndexOf('.');
	if (dot === 0) {
		return '';
	}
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
 * filesystem legality is enforced, not C++ identifier syntax. `platform`
 * defaults to the running platform and is injectable so both the POSIX and
 * Windows rule sets can be tested on one machine.
 */
export function validatePlainFileName(
	name: string,
	platform: NodeJS.Platform = process.platform,
): string | undefined {
	const trimmed = name.trim();
	if (trimmed.length === 0) {
		return 'Enter a file name.';
	}
	if (trimmed.includes('/') || trimmed.includes('\\')) {
		return 'The file name cannot contain path separators.';
	}
	if (trimmed.includes('\u0000')) {
		return 'The file name contains characters that are not allowed.';
	}
	if (platform === 'win32') {
		if (WINDOWS_ILLEGAL_NAME_CHARACTERS.test(trimmed)) {
			return 'The file name contains characters that are not allowed.';
		}
		if (/[. ]$/.test(trimmed)) {
			return 'The file name cannot end with a period or a space.';
		}
		if (isWindowsReservedDeviceName(trimmed)) {
			return 'The file name is a reserved Windows device name.';
		}
	}
	if (getFileBaseName(trimmed).length === 0) {
		return 'Enter a name before the extension.';
	}
	return undefined;
}

/**
 * Whether the portion before the first dot is a reserved Windows device name.
 * Windows reserves those names regardless of the extension that follows.
 */
function isWindowsReservedDeviceName(fileName: string): boolean {
	const dot = fileName.indexOf('.');
	const baseName = dot === -1 ? fileName : fileName.slice(0, dot);
	return WINDOWS_RESERVED_DEVICE_NAMES.has(baseName.toUpperCase());
}

const CPP_IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;

/** Whether `value` matches the C++ identifier grammar. */
export function isCppIdentifier(value: string): boolean {
	return CPP_IDENTIFIER.test(value);
}

export type QualifiedClassName =
	| { ok: true; className: string; namespace: string[] }
	| { ok: false; error: string };

/**
 * Parse a Qualified Class Name: split on `::`, trim whitespace around each
 * segment, and validate every segment as a C++ identifier. The last segment is
 * the Class Name and the preceding ones are the Namespace levels, both
 * preserved exactly as typed.
 */
export function parseQualifiedClassName(input: string): QualifiedClassName {
	const trimmed = input.trim();
	if (trimmed.length === 0) {
		return { ok: false, error: 'Enter a class name.' };
	}

	const segments = trimmed.split('::').map((segment) => segment.trim());
	if (segments.some((segment) => segment.length === 0)) {
		return { ok: false, error: 'Enter a name between every "::" separator.' };
	}

	const className = segments[segments.length - 1];
	const namespace = segments.slice(0, -1);

	for (const level of namespace) {
		if (!isCppIdentifier(level)) {
			return { ok: false, error: `"${level}" is not a valid C++ namespace name.` };
		}
	}
	if (!isCppIdentifier(className)) {
		return { ok: false, error: `"${className}" is not a valid C++ class name.` };
	}

	return { ok: true, className, namespace };
}

/** Live validation for the Qualified Class Name input box. */
export function validateQualifiedClassName(input: string): string | undefined {
	const result = parseQualifiedClassName(input);
	return result.ok ? undefined : result.error;
}

/** The File Base Name for a Class Name under `style`; separators are kept. */
export function classNameToFileBaseName(className: string, style: NamingStyle): string {
	return style === 'lowercase' ? className.toLowerCase() : className;
}
