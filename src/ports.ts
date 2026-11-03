/**
 * Ports between the `vscode`-free command handlers and the editor.
 *
 * The handlers depend only on these interfaces; `vscodeAdapter.ts` supplies
 * the real implementation backed by `vscode.window` and `vscode.workspace.fs`.
 */

export interface AskNameOptions {
	/** Prompt shown above the input box. */
	prompt: string;
	/** Optional placeholder shown while the input is empty. */
	placeHolder?: string;
	/** Live validation: return an error message for invalid input, or `undefined` when valid. */
	validate: (value: string) => string | undefined;
}

export interface Ui {
	/** Ask for a name, validating each keystroke. Resolves to `undefined` when cancelled. */
	askName(options: AskNameOptions): Promise<string | undefined>;
	/** Ask a yes/no question, defaulting to `defaultValue` when it is provided. */
	askYesNo(question: string, defaultValue?: boolean): Promise<boolean | undefined>;
	/** Let the user pick one of `folders` or browse for another folder. */
	pickFolder(folders: string[]): Promise<string | undefined>;
	/** Surface an error to the user. */
	showError(message: string): Promise<void>;
	/** Open a file in the editor and focus it. */
	openFile(path: string): Promise<void>;
}

export interface Fs {
	/** Whether anything exists at `path`. */
	exists(path: string): Promise<boolean>;
	/** Write `content` to `path`, creating the file if needed. */
	writeFile(path: string, content: string): Promise<void>;
}
