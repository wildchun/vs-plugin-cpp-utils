import * as assert from 'assert';
import * as vscode from 'vscode';

suite('Extension Test Suite', () => {
	test('registers the three creation commands', async () => {
		const extension = vscode.extensions.all.find(
			(candidate) => candidate.packageJSON.name === 'cpp-utils',
		);
		assert.ok(extension, 'the cpp-utils extension is installed in the test host');
		await extension.activate();

		const commands = await vscode.commands.getCommands(true);
		for (const command of ['cppUtils.newSourceFile', 'cppUtils.newHeader', 'cppUtils.newClass']) {
			assert.ok(commands.includes(command), `${command} is registered`);
		}
	});
});
