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

export async function readSession(source: vscode.Uri): Promise<Session> {
    const bytes = await vscode.workspace.fs.readFile(source);
    return parseSession(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
}

export async function openSession(): Promise<{ source: vscode.Uri; session: Session } | undefined> {
    try {
        const selected = await vscode.window.showOpenDialog({
            title: 'Открыть сессию Solution Trace',
            canSelectMany: false,
            filters,
        });
        if (!selected?.length) {
            return;
        }
        const source = selected[0];
        return { source, session: await readSession(source) };
    } catch (error) {
        void vscode.window.showErrorMessage(`Не удалось открыть сессию. ${errorMessage(error)}`);
    }
}
