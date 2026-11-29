import * as vscode from 'vscode';
import { Recording, type Session } from './session';
import { openSession, saveSession } from './sessionFiles';

export function activate(context: vscode.ExtensionContext): void {
    let recording: Recording | undefined;
    let lastCompleted: { session: Session; source: vscode.Uri } | undefined;
    const indicator = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left);
    indicator.name = 'Solution Trace';
    indicator.tooltip = 'Остановить запись правок';
    indicator.command = 'solution-trace.stopRecording';

    function updateIndicator(active: Recording): void {
        indicator.text = `$(record) ${active.fileName} · правок: ${active.stepCount}`;
    }

    const startRecording = vscode.commands.registerCommand('solution-trace.startRecording', () => {
        if (recording) {
            void vscode.window.showInformationMessage(`Уже идёт запись файла ${recording.fileName}.`);
            return;
        }

        const document = vscode.window.activeTextEditor?.document;
        if (!document || !document.uri.path.toLowerCase().endsWith('.cs')) {
            void vscode.window.showInformationMessage('Для записи откройте файл .cs.');
            return;
        }

        const fileName = document.uri.path.slice(document.uri.path.lastIndexOf('/') + 1);
        recording = new Recording(document.uri.toString(), fileName, document.getText());
        updateIndicator(recording);
        indicator.show();
    });

    const documentChanges = vscode.workspace.onDidChangeTextDocument(({ document }) => {
        if (!recording || document.uri.toString() !== recording.uri) {
            return;
        }

        recording.record(document.getText());
        updateIndicator(recording);
    });

    const stopRecording = vscode.commands.registerCommand('solution-trace.stopRecording', async () => {
        if (!recording) {
            void vscode.window.showInformationMessage('Нет активной записи.');
            return;
        }

        lastCompleted = { session: recording.finish(), source: vscode.Uri.parse(recording.uri) };
        recording = undefined;
        indicator.hide();
        await saveSession(lastCompleted.session, lastCompleted.source);
    });

    const save = vscode.commands.registerCommand('solution-trace.saveSession', async () => {
        if (!lastCompleted) {
            void vscode.window.showInformationMessage('Нет завершённой сессии для сохранения.');
            return;
        }
        await saveSession(lastCompleted.session, lastCompleted.source);
    });
    const open = vscode.commands.registerCommand('solution-trace.openSession', openSession);

    context.subscriptions.push(indicator, startRecording, documentChanges, stopRecording, save, open);
}
