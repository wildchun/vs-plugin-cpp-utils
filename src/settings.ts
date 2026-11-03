/**
 * The plain-data settings snapshot a command handler receives.
 *
 * The adapter reads these values once per invocation so a handler never has to
 * talk to the `vscode` configuration API itself.
 */

export type HeaderExtension = '.h' | '.hpp' | '.hxx';
export type SourceExtension = '.cpp' | '.cc' | '.cxx' | '.c';
export type NamingStyle = 'PascalCase' | 'lowercase';
export type Eol = '\n' | '\r\n';

export interface Templates {
	/** File Template for a Class Header. */
	classHeader: string;
	/** File Template for a Class Source. */
	classSource: string;
	/** File Template for a Plain Header File. */
	header: string;
	/** File Template for a Plain Source File. */
	source: string;
}

export interface SettingsSnapshot {
	defaultHeaderExtension: HeaderExtension;
	defaultSourceExtension: SourceExtension;
	classFileNameStyle: NamingStyle;
	author: string;
	templates: Templates;
	eol: Eol;
	/** Name of the workspace folder containing the Target Folder, or `''` outside a workspace. */
	projectName: string;
}

export const DEFAULT_TEMPLATES: Templates = {
	classHeader: '#pragma once\n\n${NAMESPACE_OPEN}class ${CLASS_NAME} {\n};${NAMESPACE_CLOSE}',
	classSource: '${HEADER_INCLUDE}',
	header: '#pragma once',
	source: '${HEADER_INCLUDE}',
};

export const DEFAULT_HEADER_EXTENSION: HeaderExtension = '.h';
export const DEFAULT_SOURCE_EXTENSION: SourceExtension = '.cpp';
export const DEFAULT_NAMING_STYLE: NamingStyle = 'PascalCase';
