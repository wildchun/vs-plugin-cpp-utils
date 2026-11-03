import { getFileBaseName } from './naming';
import { Eol, SettingsSnapshot } from './settings';

/**
 * Values available to a File Template. Plain-file commands leave the
 * class-specific values empty.
 */
export interface TemplateContext {
	/** Full name of the file being rendered, e.g. `Widget.h`. */
	fileName: string;
	/** `fileName` without its extension. */
	fileBaseName: string;
	/** Class Name for a Class Header / Class Source, otherwise `''`. */
	className: string;
	/** Namespace levels for a Class Header / Class Source, otherwise `[]`. */
	namespace: string[];
	/** Header file name to include, or `undefined` when the operation has no header. */
	headerInclude?: string;
	author: string;
	projectName: string;
	now: Date;
}

/** Optional class-specific values and clock for `createTemplateContext`. */
export interface TemplateContextOptions {
	className?: string;
	namespace?: string[];
	headerInclude?: string;
	now?: Date;
}

/**
 * Build the Template Context for `fileName`. Plain-file commands leave the
 * class-specific values empty; class commands supply them through `options`.
 */
export function createTemplateContext(
	settings: Pick<SettingsSnapshot, 'author' | 'projectName'>,
	fileName: string,
	options: TemplateContextOptions = {},
): TemplateContext {
	return {
		fileName,
		fileBaseName: getFileBaseName(fileName),
		className: options.className ?? '',
		namespace: options.namespace ?? [],
		headerInclude: options.headerInclude,
		author: settings.author,
		projectName: settings.projectName,
		now: options.now ?? new Date(),
	};
}

/** Render a File Template against `context` in a single pass. */
export function renderTemplate(template: string, context: TemplateContext): string {
	const values = templateValues(context);
	return template.replace(/\$\{([A-Za-z0-9_]+)\}/g, (match, key: string) =>
		Object.prototype.hasOwnProperty.call(values, key) ? values[key] : match,
	);
}

function templateValues(context: TemplateContext): Record<string, string> {
	return {
		CLASS_NAME: context.className,
		NAMESPACE: context.namespace.join('::'),
		FILE_NAME: context.fileName,
		FILE_BASE_NAME: context.fileBaseName,
		NAMESPACE_OPEN: namespaceOpen(context.namespace),
		NAMESPACE_CLOSE: namespaceClose(context.namespace),
		HEADER_INCLUDE: context.headerInclude === undefined ? '' : `#include "${context.headerInclude}"\n`,
		HEADER_GUARD: headerGuard(context.fileName),
		YEAR: String(context.now.getFullYear()),
		DATE: localDate(context.now),
		AUTHOR: context.author,
		PROJECT_NAME: context.projectName,
	};
}

/** Every Namespace level as a `namespace x {` line, followed by a blank line. */
function namespaceOpen(levels: string[]): string {
	return levels.length === 0 ? '' : `${levels.map((level) => `namespace ${level} {`).join('\n')}\n\n`;
}

/** The reversed closing comments for every Namespace level. */
function namespaceClose(levels: string[]): string {
	if (levels.length === 0) {
		return '';
	}
	const closings = levels
		.slice()
		.reverse()
		.map((level) => `} // namespace ${level}`);
	return `\n${closings.join('\n')}`;
}

/** The File Name uppercased with every non-alphanumeric character replaced by `_`. */
function headerGuard(fileName: string): string {
	return fileName.toUpperCase().replace(/[^A-Z0-9]/g, '_');
}

function localDate(date: Date): string {
	const month = String(date.getMonth() + 1).padStart(2, '0');
	const day = String(date.getDate()).padStart(2, '0');
	return `${date.getFullYear()}-${month}-${day}`;
}

/** Normalise rendered content to the configured line ending. */
export function applyEol(content: string, eol: Eol): string {
	const normalised = content.replace(/\r\n?/g, '\n');
	return eol === '\r\n' ? normalised.replace(/\n/g, '\r\n') : normalised;
}
