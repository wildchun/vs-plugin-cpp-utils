import * as path from 'path';
import { AskNameOptions, Fs, Ui } from '../ports';
import { SettingsSnapshot } from '../settings';

// Runs under the extension host (mocha's `tdd` UI: suite/test) and under plain
// `npx mocha out/test/*.test.js` (mocha's default `bdd` UI: describe/it), so
// pick whichever pair this process defines.
export const suiteFn: Mocha.SuiteFunction =
	(globalThis as unknown as { suite?: Mocha.SuiteFunction }).suite ??
	(globalThis as unknown as { describe: Mocha.SuiteFunction }).describe;
export const testFn: Mocha.TestFunction =
	(globalThis as unknown as { test?: Mocha.TestFunction }).test ??
	(globalThis as unknown as { it: Mocha.TestFunction }).it;

export const TARGET_FOLDER = path.join('workspace', 'src');

export function targetPath(fileName: string): string {
	return path.join(TARGET_FOLDER, fileName);
}

/** A `Ui` port driven by canned answers that records every call. */
export class ScriptedUi implements Ui {
	readonly errors: string[] = [];
	readonly opened: string[] = [];
	readonly nameRequests: AskNameOptions[] = [];
	readonly questions: { question: string; defaultValue?: boolean }[] = [];
	private readonly names: (string | undefined)[];
	private readonly answers: (boolean | undefined)[];

	constructor(input: { names?: (string | undefined)[]; answers?: (boolean | undefined)[] } = {}) {
		this.names = [...(input.names ?? [])];
		this.answers = [...(input.answers ?? [])];
	}

	async askName(options: AskNameOptions): Promise<string | undefined> {
		this.nameRequests.push(options);
		return this.names.shift();
	}

	async askYesNo(question: string, defaultValue?: boolean): Promise<boolean | undefined> {
		this.questions.push({ question, defaultValue });
		return this.answers.shift();
	}

	async pickFolder(): Promise<string | undefined> {
		return undefined;
	}

	async showError(message: string): Promise<void> {
		this.errors.push(message);
	}

	async openFile(filePath: string): Promise<void> {
		this.opened.push(filePath);
	}
}

/** An `Fs` port backed by a set of existing paths and a write log. */
export class MemoryFs implements Fs {
	readonly writes: { path: string; content: string }[] = [];
	private readonly existing: string[];

	constructor(existing: string[] = []) {
		this.existing = existing;
	}

	async exists(filePath: string): Promise<boolean> {
		return this.existing.includes(filePath) || this.writes.some((write) => write.path === filePath);
	}

	async writeFile(filePath: string, content: string): Promise<void> {
		this.writes.push({ path: filePath, content });
	}
}

/** The default settings snapshot used by the handler tests. */
export function settings(overrides: Partial<SettingsSnapshot> = {}): SettingsSnapshot {
	return {
		defaultHeaderExtension: '.h',
		defaultSourceExtension: '.cpp',
		classFileNameStyle: 'PascalCase',
		author: '',
		templates: {
			classHeader: '#pragma once\n\n${NAMESPACE_OPEN}class ${CLASS_NAME} {\n};${NAMESPACE_CLOSE}',
			classSource: '${HEADER_INCLUDE}',
			header: '#pragma once',
			source: '${HEADER_INCLUDE}',
		},
		eol: '\n',
		projectName: '',
		...overrides,
	};
}
