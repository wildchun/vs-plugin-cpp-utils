import * as vscode from 'vscode';
import { registerCommands } from './vscodeAdapter';

// The extension is activated by the contributed `cppUtils.*` commands.
export function activate(context: vscode.ExtensionContext): void {
	registerCommands(context);
}

export function deactivate(): void {}
