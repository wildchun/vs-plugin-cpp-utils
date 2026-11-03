import * as assert from 'assert';
import * as vscode from 'vscode';

suite('Extension Test Suite', () => {
	test('registers cppUtils.newHeader', async () => {
		const extension = vscode.extensions.all.find(
			(candidate) => candidate.packageJSON.name === 'cpp-utils',
		);
		assert.ok(extension, 'the cpp-utils extension is installed in the test host');
		await extension.activate();

		const commands = await vscode.commands.getCommands(true);
		assert.ok(commands.includes('cppUtils.newHeader'), 'cppUtils.newHeader is registered');
	});
});
