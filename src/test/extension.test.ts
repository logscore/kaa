import * as assert from "assert";
import * as vscode from "vscode";

suite("Kaa Extension Test Suite", () => {
  vscode.window.showInformationMessage("Start all tests.");

  test("Extension should be present", () => {
    assert.ok(vscode.extensions.getExtension("logscore.kaa"));
  });

  test("Should activate", async () => {
    const ext = vscode.extensions.getExtension("logscore.kaa");
    if (ext) {
      await ext.activate();
      assert.ok(true);
    }
  });

  test("Commands should be registered", async () => {
    const commands = await vscode.commands.getCommands();
    assert.ok(commands.includes("logscore.kaa.signIn"));
    assert.ok(commands.includes("logscore.kaa.createPost"));
    assert.ok(commands.includes("logscore.kaa.signOut"));
  });
});
