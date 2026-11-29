import type { Session, Snapshot } from './session';

function isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseSnapshot(value: unknown, step: number, previousMs: number): Snapshot {
    if (!isObject(value) || value.step !== step || typeof value.text !== 'string'
        || typeof value.elapsedMs !== 'number' || !Number.isSafeInteger(value.elapsedMs)
        || value.elapsedMs < previousMs) {
        throw new Error(`Некорректный снимок на шаге ${step}.`);
    }
    return { step, elapsedMs: value.elapsedMs, text: value.text };
}

export function parseSession(json: string): Session {
    let data: unknown;
    try {
        data = JSON.parse(json);
    } catch {
        throw new Error('Ошибка синтаксиса JSON.');
    }
    if (!isObject(data) || data.version !== 1) {
        throw new Error('Ожидается сессия Solution Trace версии 1.');
    }
    if (typeof data.fileName !== 'string' || !data.fileName.trim()
        || typeof data.initialText !== 'string' || typeof data.finalText !== 'string'
        || !Array.isArray(data.snapshots)) {
        throw new Error('Проверьте имя файла, исходный и итоговый текст и список снимков.');
    }

    const snapshots: Snapshot[] = [];
    for (const entry of data.snapshots) {
        snapshots.push(parseSnapshot(entry, snapshots.length + 1, snapshots.at(-1)?.elapsedMs ?? 0));
    }
    if (data.finalText !== (snapshots.at(-1)?.text ?? data.initialText)) {
        throw new Error('Итоговый текст расходится с историей сессии.');
    }
    return {
        version: 1,
        fileName: data.fileName,
        initialText: data.initialText,
        snapshots,
        finalText: data.finalText,
    };
}
