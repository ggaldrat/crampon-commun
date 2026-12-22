/**
 * Rapports de développement, au même format sur téléphone et PC : envoyés à
 * BlandyStudio (crampon/doc/upload_server.py, une ligne JSON par événement
 * dans ~/crampon/rapports/). Les événements attendent dans une file gardée sur
 * l'appareil et partent par lots. Versions d'essai seulement : à retirer ou à
 * déclarer avant toute publication.
 *
 * Événements communs : app_start, model_load, answer, answer_error, crash,
 * js_error, speed_slow, speed_choice.
 */
export const REPORT_URL =
  'https://crampon.blandy-studio.com/upload/HZqMmgahyOD00UFn/rapport';

export type ReportEvent = {type: string; t: string} & Record<string, unknown>;

export type ReporterDeps = {
  /** POST JSON ; vrai si le serveur a accepté. */
  post: (url: string, body: string) => Promise<boolean>;
  load: (key: string) => Promise<string | null>;
  save: (key: string, value: string) => Promise<void>;
};

const QUEUE_KEY = 'crampon.reports.queue';
const ID_KEY = 'crampon.reports.installId';
const MAX_QUEUE = 1000;
const MAX_BATCH = 200;

export const randomInstallId = (): string =>
  Array.from({length: 4}, () =>
    Math.floor(Math.random() * 2 ** 32)
      .toString(16)
      .padStart(8, '0'),
  ).join('');

export class Reporter {
  installId = '';
  private queue: ReportEvent[] = [];
  private sending = false;
  private ready: Promise<void>;
  private answer: {question: string; tools: string[]; start: number} | null =
    null;

  constructor(private deps: ReporterDeps) {
    this.ready = this.restore();
  }

  private async restore() {
    try {
      this.installId = (await this.deps.load(ID_KEY)) || '';
      if (!this.installId) {
        this.installId = randomInstallId();
        await this.deps.save(ID_KEY, this.installId);
      }
      const saved = await this.deps.load(QUEUE_KEY);
      if (saved) this.queue = [...JSON.parse(saved), ...this.queue];
    } catch {
      // File abîmée : abandonnée.
    }
    this.queue = this.queue.slice(-MAX_QUEUE);
  }

  report(type: string, data: Record<string, unknown> = {}): void {
    this.queue.push({type, t: new Date().toISOString(), ...data});
    if (this.queue.length > MAX_QUEUE) this.queue.splice(0, 1);
    this.persist();
  }

  /** Une erreur ; envoyée tout de suite. */
  reportError(
    type: string,
    error: unknown,
    data: Record<string, unknown> = {},
  ) {
    const e = error as {message?: string; stack?: string} | undefined;
    this.report(type, {
      ...data,
      message: e?.message ?? String(error),
      stack: e?.stack?.slice(0, 4000),
    });
    void this.flush();
  }

  startAnswer(question: string): void {
    this.answer = {question, tools: [], start: Date.now()};
  }

  noteTool(name: string): void {
    this.answer?.tools.push(name);
  }

  /** Fin d'une réponse : mesures, outils, question et réponse. */
  finishAnswer(data: Record<string, unknown>, answer: string): void {
    const current = this.answer;
    this.answer = null;
    this.report('answer', {
      ...data,
      ms: current ? Date.now() - current.start : undefined,
      tools: current?.tools ?? [],
      question: current?.question,
      answer,
    });
  }

  async flush(): Promise<void> {
    await this.ready;
    if (this.sending || this.queue.length === 0) return;
    this.sending = true;
    const batch = this.queue.slice(0, MAX_BATCH);
    let ok = false;
    try {
      ok = await this.deps.post(
        REPORT_URL,
        JSON.stringify({installId: this.installId, events: batch}),
      );
    } catch {
      // Hors ligne : la file attend.
    }
    if (ok) {
      this.queue.splice(0, batch.length);
      this.persist();
    }
    this.sending = false;
    if (ok && this.queue.length > 0 && batch.length === MAX_BATCH) {
      return this.flush();
    }
  }

  private persist() {
    // Après la lecture de la file précédente, sinon elle serait lue en double.
    void this.ready.then(() =>
      this.deps.save(QUEUE_KEY, JSON.stringify(this.queue)).catch(() => {}),
    );
  }
}
