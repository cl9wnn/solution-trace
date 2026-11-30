import * as vscode from 'vscode';
import { Recording, type Session } from './session';
import { openSession, saveSession } from './sessionFiles';
import { SessionHistory, snapshotScheme } from './sessionHistory';

export function activate(context: vscode.ExtensionContext): void {
    let recording: Recording | undefined;
    let lastCompleted: { session: Session; source: vscode.Uri } | undefined;
    const indicator = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left);
    indicator.name = 'Solution Trace';
    indicator.command = 'solution-trace.toggleRecording';

    function activeSourceDocument(): vscode.TextDocument | undefined {
        const document = vscode.window.activeTextEditor?.document;
        if (document && document.uri.scheme !== snapshotScheme && document.uri.path.toLowerCase().endsWith('.cs')) {
            return document;
        }
    }

    function updateIndicator(active: Recording): void {
        indicator.text = `$(debug-stop) ${active.fileName} · правок: ${active.stepCount}`;
    }

    function refreshControls(): void {
        const available = Boolean(recording || activeSourceDocument());
        void vscode.commands.executeCommand('setContext', 'solutionTrace.canToggleRecording', available);
        if (!available) {
            indicator.hide();
            return;
        }
        if (recording) {
            updateIndicator(recording);
            indicator.tooltip = 'Остановить запись и сохранить сессию';
        } else {
            indicator.text = '$(record) Начать запись · Ctrl+Alt+R';
            indicator.tooltip = 'Начать запись правок. Сочетание по умолчанию — Ctrl+Alt+R';
        }
        indicator.show();
    }

    function startRecording(): void {
        if (recording) {
            void vscode.window.showInformationMessage(`Уже идёт запись файла ${recording.fileName}.`);
            return;
        }

        const document = activeSourceDocument();
        if (!document) {
            void vscode.window.showInformationMessage('Для записи откройте файл .cs.');
            return;
        }

        const fileName = document.uri.path.slice(document.uri.path.lastIndexOf('/') + 1);
        recording = new Recording(document.uri.toString(), fileName, document.getText());
        refreshControls();
    }

    const documentChanges = vscode.workspace.onDidChangeTextDocument(({ document }) => {
        if (!recording || document.uri.toString() !== recording.uri) {
            return;
        }

        recording.record(document.getText());
        updateIndicator(recording);
    });

    async function stopRecording(): Promise<void> {
        if (!recording) {
            void vscode.window.showInformationMessage('Нет активной записи.');
            return;
        }

        lastCompleted = { session: recording.finish(), source: vscode.Uri.parse(recording.uri) };
        recording = undefined;
        refreshControls();
        await saveSession(lastCompleted.session, lastCompleted.source);
    }

    const save = vscode.commands.registerCommand('solution-trace.saveSession', async () => {
        if (!lastCompleted) {
            void vscode.window.showInformationMessage('Нет завершённой сессии для сохранения.');
            return;
        }
        await saveSession(lastCompleted.session, lastCompleted.source);
    });
    const history = new SessionHistory();
    const provider = history.register();
    const open = vscode.commands.registerCommand('solution-trace.openSession', async () => {
        const loaded = await openSession();
        if (loaded) {
            await history.open(loaded.source, loaded.session);
        }
    });
    const showHistory = vscode.commands.registerCommand('solution-trace.showHistory', () => history.show());

    context.subscriptions.push(
        indicator, documentChanges, save, open, provider, showHistory,
        vscode.commands.registerCommand('solution-trace.startRecording', startRecording),
        vscode.commands.registerCommand('solution-trace.stopRecording', stopRecording),
        vscode.commands.registerCommand('solution-trace.toggleRecording', () => recording ? stopRecording() : startRecording()),
        vscode.window.onDidChangeActiveTextEditor(refreshControls),
    );
    refreshControls();
}
