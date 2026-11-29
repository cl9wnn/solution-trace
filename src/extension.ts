import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext): void {
    const startRecording = vscode.commands.registerCommand('solution-trace.startRecording', () => {
        void vscode.window.showInformationMessage('Solution Trace: команда запуска выполнена.');
    });

    context.subscriptions.push(startRecording);
}
