import * as vscode from 'vscode';
import { textAtStep, type Session } from './session';
import { readSession } from './sessionFiles';

export const snapshotScheme = 'solution-trace-snapshot';

function elapsedTime(ms: number): string {
    const minutes = Math.floor(ms / 60_000);
    const seconds = String(Math.floor(ms / 1000) % 60).padStart(2, '0');
    return `${minutes}:${seconds}.${String(ms % 1000).padStart(3, '0')}`;
}

export class SessionHistory implements vscode.TextDocumentContentProvider {
    private opened?: { source: vscode.Uri; session: Session; revision: number };
    private revision = 0;

    register(): vscode.Disposable {
        return vscode.workspace.registerTextDocumentContentProvider(snapshotScheme, this);
    }

    open(source: vscode.Uri, session: Session): Promise<void> {
        this.opened = { source, session, revision: ++this.revision };
        return this.show();
    }

    async show(): Promise<void> {
        const opened = this.opened;
        if (!opened) {
            void vscode.window.showInformationMessage('Для просмотра истории вызовите Solution Trace: Open Session.');
            return;
        }

        const { source, session, revision } = opened;
        const items = [
            { step: 0, label: 'Исходный текст', description: elapsedTime(0) },
            ...session.snapshots.map(({ step, elapsedMs }) => ({
                step, label: `Шаг ${step}`, description: elapsedTime(elapsedMs),
            })),
        ];
        const item = await vscode.window.showQuickPick(items, {
            title: `${session.fileName} · история правок (${session.snapshots.length})`,
            placeHolder: 'Выберите шаг для сравнения с предыдущей версией',
        });
        if (!item) {
            return;
        }

        const snapshotUri = (step: number) => vscode.Uri.from({
            scheme: snapshotScheme,
            path: `/${revision}/${step}/${session.fileName}`,
            query: source.toString(),
        });

        try {
            if (item.step === 0) {
                await vscode.window.showTextDocument(snapshotUri(0));
                return;
            }
            const before = item.step === 1 ? 'исходный текст' : `шаг ${item.step - 1}`;
            await vscode.commands.executeCommand('vscode.diff', snapshotUri(item.step - 1),
                snapshotUri(item.step), `${session.fileName} · ${before} → шаг ${item.step}`);
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            void vscode.window.showErrorMessage(`Не удалось показать снимок. ${message}`);
        }
    }

    async provideTextDocumentContent(uri: vscode.Uri): Promise<string> {
        const [, revision, rawStep] = uri.path.split('/');
        const opened = this.opened;
        const session = opened && String(opened.revision) === revision && opened.source.toString() === uri.query
            ? opened.session
            : await readSession(vscode.Uri.parse(uri.query));
        return textAtStep(session, Number(rawStep));
    }
}
