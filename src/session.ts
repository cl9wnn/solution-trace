export interface Snapshot {
    step: number;
    elapsedMs: number;
    text: string;
}

export interface Session {
    version: 1;
    fileName: string;
    initialText: string;
    snapshots: readonly Snapshot[];
    finalText: string;
}

export function textAtStep(session: Session, step: number): string {
    if (!Number.isSafeInteger(step) || step < 0 || step > session.snapshots.length) {
        throw new Error('В сессии нет такого шага.');
    }
    return step === 0 ? session.initialText : session.snapshots[step - 1].text;
}

export class Recording {
    private readonly startedAt = performance.now();
    private readonly snapshots: Snapshot[] = [];

    constructor(
        readonly uri: string,
        readonly fileName: string,
        private readonly initialText: string,
    ) {}

    get stepCount(): number {
        return this.snapshots.length;
    }

    private get currentText(): string {
        return this.snapshots.at(-1)?.text ?? this.initialText;
    }

    record(text: string): void {
        if (text !== this.currentText) {
            this.snapshots.push({
                step: this.stepCount + 1,
                elapsedMs: Math.round(performance.now() - this.startedAt),
                text,
            });
        }
    }

    finish(): Session {
        return {
            version: 1,
            fileName: this.fileName,
            initialText: this.initialText,
            snapshots: [...this.snapshots],
            finalText: this.currentText,
        };
    }
}
