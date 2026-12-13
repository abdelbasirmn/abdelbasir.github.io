import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { Api } from './api';

interface Step { node: string; status: string; summary: string }
interface Run { status: string; steps: Step[]; priorities: string[] }
interface Decision {
  id: string; status: string; action_hash: string;
  spec: { repository: string; target: number; body: string; head_sha: string };
  result?: { external_id: string };
}
interface State {
  expires_at: string; audit: Run | null; proposal: Run | null; decision: Decision | null;
  report: { id: string; status: string; url: string } | null;
}
interface Citation { chunk_id: string; title: string; version: number; page: number | null;
  start_line: number; end_line: number; passage: string }
interface Answer { answer: string; citations: Citation[]; abstained: boolean }

@Component({
  selector: 'app-root', imports: [FormsModule], templateUrl: './portfolio.html',
})
export class Portfolio implements OnInit, OnDestroy {
  private readonly api = inject(Api);
  private timer = 0;
  private polling = false;
  readonly state = signal<State | null>(null);
  readonly answer = signal<Answer | null>(null);
  readonly loading = signal(true);
  readonly busy = signal('');
  readonly error = signal('');
  readonly example = 'Quels sont les livrables HETIC ?';
  question = this.example;
  readonly name: Record<string, string> = {
    A01: 'Pilotage', A02: 'Ingénierie des données', A03: 'Analyse et BI',
    A04: 'GitHub', A05: 'Assurance qualité', A06: 'Documentation',
  };
  readonly status: Record<string, string> = {
    succeeded:'Terminé', queued:'En file', running:'En cours', waiting:'En attente', failed:'Échec',
    blocked:'Réserve', pending:'À valider', rejected:'Rejetée', approved:'Approuvée', executed:'Simulée', ready:'Disponible',
  };

  async ngOnInit() {
    try { await this.load(); } catch { /* No session yet. */ }
    finally { this.loading.set(false); }
    this.timer = window.setInterval(() => {
      const current = this.state();
      const pending = current && [current.audit?.status, current.proposal?.status, current.report?.status]
        .some(value => value === 'queued' || value === 'running');
      if (pending && !this.busy() && !this.polling) {
        this.polling = true;
        void this.load().catch(error => this.error.set((error as Error).message))
          .finally(() => { this.polling = false; });
      }
    }, 1700);
  }

  ngOnDestroy() { window.clearInterval(this.timer); }
  async load() { this.state.set(await this.api.request<State>('/portfolio/state')); }

  async task(label: string, work: () => Promise<void>) {
    if (this.busy()) return;
    this.busy.set(label);
    this.error.set('');
    try { await work(); }
    catch (e) { this.error.set((e as Error).message); }
    finally { this.busy.set(''); }
  }

  start() {
    return this.task('session', async () => {
      await this.api.request('/portfolio/session','POST');
      await this.load();
    });
  }

  exit() {
    return this.task('exit', async () => {
      await this.api.request('/auth/logout','POST');
      this.answer.set(null);
      this.state.set(null);
      this.question = this.example;
    });
  }

  mutate(path: string, body?: object) {
    return this.task(path, async () => {
      await this.api.request('/portfolio' + path,'POST',body);
      await this.load();
    });
  }

  ask() {
    return this.task('question', async () => {
      this.answer.set(await this.api.request<Answer>('/portfolio/question','POST',{question:this.question}));
    });
  }
}
bootstrapApplication(Portfolio).catch(console.error);
