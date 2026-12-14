import * as vscode from 'vscode';
import { newClassCommand } from './commands/newClass';
import { newHeaderCommand } from './commands/newHeader';
import { newSourceFileCommand } from './commands/newSourceFile';
import { AskNameOptions, Fs, Ui } from './ports';
import {
	DEFAULT_HEADER_EXTENSION,
	DEFAULT_NAMING_STYLE,
	DEFAULT_SOURCE_EXTENSION,
	DEFAULT_TEMPLATES,
	HeaderExtension,
	NamingStyle,
	SettingsSnapshot,
	SourceExtension,
} from './settings';

/**
 * The thin `vscode` adapter: implements the Ui and Fs ports, registers the
 * command IDs, and resolves the Target Folder from the Explorer arguments.
 */
export function registerCommands(context: vscode.ExtensionContext): void {
	context.subscriptions.push(
		vscode.commands.registerCommand('cppUtils.newSourceFile', async (firstArgument?: unknown) => {
			const targetFolder = await resolveTargetFolder(firstArgument);
			if (targetFolder === undefined) {
				return;
			}
			await newSourceFileCommand(readSettings(targetFolder), targetFolder, ui, fs);
		}),
		vscode.commands.registerCommand('cppUtils.newHeader', async (firstArgument?: unknown) => {
			const targetFolder = await resolveTargetFolder(firstArgument);
			if (targetFolder === undefined) {
				return;
			}
			await newHeaderCommand(readSettings(targetFolder), targetFolder, ui, fs);
		}),
		vscode.commands.registerCommand('cppUtils.newClass', async (firstArgument?: unknown) => {
			const targetFolder = await resolveTargetFolder(firstArgument);
			if (targetFolder === undefined) {
				return;
			}
			await newClassCommand(readSettings(targetFolder), targetFolder, ui, fs);
		}),
	);
}

async function resolveTargetFolder(firstArgument: unknown): Promise<string | undefined> {
	if (firstArgument instanceof vscode.Uri) {
		try {
			const stat = await vscode.workspace.fs.stat(firstArgument);
			if ((stat.type & vscode.FileType.Directory) !== 0) {
				return firstArgument.fsPath;
			}
		} catch {
			// The URI is not an existing directory; fall through to the folder picker.
		}
	}

	const workspaceFolders = (vscode.workspace.workspaceFolders ?? []).map((folder) => folder.uri.fsPath);
	return ui.pickFolder(workspaceFolders);
}

function readSettings(targetFolder: string): SettingsSnapshot {
	const targetUri = vscode.Uri.file(targetFolder);
	const configuration = vscode.workspace.getConfiguration('cppUtils', targetUri);
	const eol = vscode.workspace.getConfiguration('files', targetUri).get<string>('eol');

	return {
		defaultHeaderExtension: configuration.get<HeaderExtension>(
			'defaultHeaderExtension',
			DEFAULT_HEADER_EXTENSION,
		),
		defaultSourceExtension: configuration.get<SourceExtension>(
			'defaultSourceExtension',
			DEFAULT_SOURCE_EXTENSION,
		),
		classFileNameStyle: configuration.get<NamingStyle>('classFileNameStyle', DEFAULT_NAMING_STYLE),
		author: configuration.get<string>('author', ''),
		templates: {
			classHeader: configuration.get<string>('templates.classHeader', DEFAULT_TEMPLATES.classHeader),
			classSource: configuration.get<string>('templates.classSource', DEFAULT_TEMPLATES.classSource),
			header: configuration.get<string>('templates.header', DEFAULT_TEMPLATES.header),
			source: configuration.get<string>('templates.source', DEFAULT_TEMPLATES.source),
		},
		eol: eol === '\r\n' ? '\r\n' : '\n',
		projectName: vscode.workspace.getWorkspaceFolder(targetUri)?.name ?? '',
	};
}

const ui: Ui = {
	async askName(options: AskNameOptions): Promise<string | undefined> {
		return vscode.window.showInputBox({
			prompt: options.prompt,
			placeHolder: options.placeHolder,
			validateInput: options.validate,
		});
	},

	askYesNo(question: string, defaultValue = true): Promise<boolean | undefined> {
		type Answer = vscode.QuickPickItem & { value: boolean };
		const answers: Answer[] = [
			{ label: 'Yes', value: true },
			{ label: 'No', value: false },
		];

		return new Promise((resolve) => {
			const picker = vscode.window.createQuickPick<Answer>();
			picker.placeholder = question;
			picker.items = answers;
			let active = answers[defaultValue ? 0 : 1];
			picker.activeItems = [active];
			let settled = false;

			picker.onDidChangeActive((items) => {
				if (items.length > 0) {
					active = items[0];
				}
			});
			picker.onDidAccept(() => {
				settled = true;
				resolve(active.value);
				picker.hide();
			});
			picker.onDidHide(() => {
				if (!settled) {
					resolve(undefined);
				}
				picker.dispose();
			});
			picker.show();
		});
	},

	async pickFolder(folders: string[]): Promise<string | undefined> {
		type FolderItem = vscode.QuickPickItem & { path?: string; browse?: boolean };
		const items: FolderItem[] = folders.map((folder) => ({ label: folder, path: folder }));
		items.push({ label: 'Browse...', browse: true });

		const picked = await vscode.window.showQuickPick(items, {
			placeHolder: 'Select the target folder',
		});
		if (picked === undefined) {
			return undefined;
		}
		if (picked.browse === true) {
			const uris = await vscode.window.showOpenDialog({
				canSelectFiles: false,
				canSelectFolders: true,
				canSelectMany: false,
				openLabel: 'Select Folder',
			});
			return uris?.[0]?.fsPath;
		}
		return picked.path;
	},

	async showError(message: string): Promise<void> {
		await vscode.window.showErrorMessage(message);
	},

	async openFile(path: string): Promise<void> {
		const document = await vscode.workspace.openTextDocument(vscode.Uri.file(path));
		await vscode.window.showTextDocument(document, { preview: false });
	},
};

const fs: Fs = {
	async exists(path: string): Promise<boolean> {
		try {
			await vscode.workspace.fs.stat(vscode.Uri.file(path));
			return true;
		} catch {
			return false;
		}
	},

	async writeFile(path: string, content: string): Promise<void> {
		await vscode.workspace.fs.writeFile(vscode.Uri.file(path), new TextEncoder().encode(content));
	},
};
