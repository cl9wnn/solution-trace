import * as vscode from 'vscode';

interface Snapshot {
    step: number;
    elapsedMs: number;
    text: string;
}

interface RecordingSession {
    uri: string;
    fileName: string;
    startedAt: number;
    initialText: string;
    snapshots: Snapshot[];
    finalText?: string;
}

export function activate(context: vscode.ExtensionContext): void {
    let session: RecordingSession | undefined;
    const indicator = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left);
    indicator.name = 'Solution Trace';
    indicator.tooltip = 'Остановить запись правок';
    indicator.command = 'solution-trace.stopRecording';

    function updateIndicator(recording: RecordingSession): void {
        indicator.text = `$(record) ${recording.fileName} · правок: ${recording.snapshots.length}`;
    }

    const startRecording = vscode.commands.registerCommand('solution-trace.startRecording', () => {
        if (session && session.finalText === undefined) {
            void vscode.window.showInformationMessage(`Уже идёт запись файла ${session.fileName}.`);
            return;
        }

        const document = vscode.window.activeTextEditor?.document;
        if (!document || !document.uri.path.toLowerCase().endsWith('.cs')) {
            void vscode.window.showInformationMessage('Для записи откройте файл .cs.');
            return;
        }

        session = {
            uri: document.uri.toString(),
            fileName: document.uri.path.slice(document.uri.path.lastIndexOf('/') + 1),
            startedAt: performance.now(),
            initialText: document.getText(),
            snapshots: [],
        };
        updateIndicator(session);
        indicator.show();
    });

    const documentChanges = vscode.workspace.onDidChangeTextDocument(({ document }) => {
        if (!session || session.finalText !== undefined || document.uri.toString() !== session.uri) {
            return;
        }

        const previousText = session.snapshots.at(-1)?.text ?? session.initialText;
        const text = document.getText();
        if (text === previousText) {
            return;
        }

        session.snapshots.push({
            step: session.snapshots.length + 1,
            elapsedMs: Math.round(performance.now() - session.startedAt),
            text,
        });
        updateIndicator(session);
    });

    const stopRecording = vscode.commands.registerCommand('solution-trace.stopRecording', () => {
        if (!session || session.finalText !== undefined) {
            void vscode.window.showInformationMessage('Нет активной записи.');
            return;
        }

        session.finalText = session.snapshots.at(-1)?.text ?? session.initialText;
        indicator.hide();
        void vscode.window.showInformationMessage(
            `Запись ${session.fileName} остановлена. Правок: ${session.snapshots.length}.`,
        );
    });

    context.subscriptions.push(indicator, startRecording, documentChanges, stopRecording);
}
