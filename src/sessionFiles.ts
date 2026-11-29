import * as vscode from 'vscode';
import type { Session } from './session';
import { parseSession } from './sessionFormat';

const filters = { 'Solution Trace (JSON)': ['json'] };

function errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

export async function saveSession(session: Session, source: vscode.Uri): Promise<void> {
    try {
        const target = await vscode.window.showSaveDialog({
            title: 'Сохранить сессию Solution Trace',
            defaultUri: source.scheme === 'file' ? source.with({ path: source.path + '.trace.json' }) : undefined,
            filters,
        });
        if (!target) {
            void vscode.window.showInformationMessage('Сессия в памяти. Для сохранения вызовите Solution Trace: Save Session.');
            return;
        }
        if (!target.path.toLowerCase().endsWith('.json')) {
            throw new Error('Выберите файл с расширением .json.');
        }
        const json = JSON.stringify(session, null, 2) + '\n';
        await vscode.workspace.fs.writeFile(target, new TextEncoder().encode(json));
        void vscode.window.showInformationMessage(`Сессия ${session.fileName} сохранена. Правок: ${session.snapshots.length}.`);
    } catch (error) {
        void vscode.window.showErrorMessage(`Не удалось сохранить сессию. ${errorMessage(error)} Для повтора вызовите Solution Trace: Save Session.`);
    }
}

export async function openSession(): Promise<void> {
    try {
        const selected = await vscode.window.showOpenDialog({
            title: 'Открыть сессию Solution Trace',
            canSelectMany: false,
            filters,
        });
        if (!selected?.length) {
            return;
        }
        const document = await vscode.workspace.openTextDocument(selected[0]);
        const session = parseSession(document.getText());
        await vscode.window.showTextDocument(document);
        void vscode.window.showInformationMessage(`Открыта сессия ${session.fileName}. Правок: ${session.snapshots.length}.`);
    } catch (error) {
        void vscode.window.showErrorMessage(`Не удалось открыть сессию. ${errorMessage(error)}`);
    }
}
