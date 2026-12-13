import { DatePipe, DecimalPipe, JsonPipe, PercentPipe } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Account, Api, Item, Project, Run } from './api';

const allTitles: Record<string, string> = {
  projects: 'Projets', dashboard: 'Tableau de bord', agents: 'Agents IA', missions: 'Missions', workflows: 'Workflows',
  rag: 'Assistant RAG', github: 'GitHub', quality: 'Qualité des données', decisions: 'Validation humaine',
  reports: 'Rapports', notifications: 'Notifications', metrics: 'Observabilité', settings: 'Paramètres', admin: 'Administration',
};
const labels: Record<string, string> = {
  pending: 'À valider', approved: 'Approuvée', rejected: 'Rejetée', executed: 'Exécutée',
  queued: 'En file', waiting: 'En attente', running: 'En cours', succeeded: 'Terminée', failed: 'Échec',
  cancelled: 'Annulée', ready: 'Disponible', blocked: 'Bloquée', passed: 'Réussi', verified: 'Vérifié',
  missing: 'Absent', unverifiable: 'Non vérifiable', present: 'Présent',
};

@Component({
  imports: [FormsModule, DatePipe, DecimalPipe, PercentPipe, JsonPipe, RouterLink],
  templateUrl: './pages.html',
})
export class Portal implements OnInit, OnDestroy {
  readonly api = inject(Api);
  readonly route = inject(ActivatedRoute);
  readonly router = inject(Router);
  readonly section: string = this.route.snapshot.data['section'];
  readonly title = allTitles[this.section];
  readonly p = this.route.snapshot.paramMap.get('p') || '';
  readonly prefix = '/projects/' + this.p;
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly feedback = signal('');
  readonly account = signal<Account | null>(null);
  readonly projects = signal<Project[]>([]);
  readonly rows = signal<Item[]>([]);
  readonly aux = signal<Item[]>([]);
  readonly docs = signal<Item[]>([]);
  readonly drafts = signal<Item[]>([]);
  readonly context = signal<Item | null>(null);
  readonly detail = signal<Item | null>(null);
  readonly result = signal<Item | null>(null);
  readonly repos = signal<Item[]>([]);
  readonly snapshots = signal<Item[]>([]);
  readonly prs = signal<Item[]>([]);
  readonly rules = signal<Item[]>([]);
  readonly trace = signal<Item | null>(null);
  readonly workflowDefault = 'AUDIT';
  model = {workflow: 'AUDIT', priority:'P1', objective: 'Audit du projet SDIS Loiret', question: '',
    title: '', classification: 'internal', document: '', repository: '', snapshot: '', dataset: '', run: '',
    reportFormat: 'pdf', reportKind: 'audit', reason: '', body: 'Vérifier la couverture et joindre la preuve au SHA courant.',
    slug:'', email:'', name:'', role:'READER', user:'', project:'', interval: 60, consent: false,
    timeout:60, prompt:'', ruleCode:'', ruleType:'required', ruleColumn:'commune', filter:'', from:'', to:'', gold:''};
  file: File | null = null;
  private refreshTimer = 0;
  private stopped = false;

  project() { return this.projects().find(x => x.id === this.p); }
  write() { return this.project()?.role === 'PM' || this.project()?.role === 'CONTRIBUTOR'; }
  pm() { return this.project()?.role === 'PM'; }
  label(status?: string) { return labels[status ?? ''] || status || 'Inconnu'; }

  async ngOnInit() {
    await this.perform(async () => {
      this.account.set(await this.api.request<Account>('/auth/me'));
      this.projects.set(await this.api.list<Project>('/projects'));
      this.model.project = this.projects()[0]?.id ?? '';
      await this.load();
    });
    this.loading.set(false);
    if (!this.stopped && ['missions','notifications','reports','dashboard','decisions'].includes(this.section)) {
      this.refreshTimer = window.setInterval(() => { if (!this.busy()) void this.load().catch(() => {}); }, 4000);
    }
  }

  ngOnDestroy() { this.stopped = true; window.clearInterval(this.refreshTimer); }

  async perform(work: () => Promise<void>, success?: string) {
    this.busy.set(true);
    this.error.set('');
    this.feedback.set('');
    try { await work(); if (success) this.feedback.set(success); }
    catch (e) { this.error.set((e as Error).message); }
    finally { this.busy.set(false); }
  }

  async load() {
    const key = this.section;
    if (key === 'projects') return;
    if (key === 'admin') { this.rows.set(await this.api.list<Item>('/admin/users')); return; }
    if (key === 'dashboard' || key === 'metrics') {
      const query = new URLSearchParams();
      if (this.model.from) query.set('from', this.model.from);
      if (this.model.to && key === 'dashboard') query.set('to', this.model.to);
      this.context.set(await this.api.request<Item>(this.prefix + '/' + key + '?' + query));
      if (key === 'metrics') {
        this.aux.set(await this.api.list<Item>(this.prefix + '/missions'));
        if (this.pm()) this.rows.set(await this.api.list<Item>(this.prefix + '/eval/sets'));
      }
      return;
    }
    if (key === 'rag') { this.docs.set(await this.api.list<Item>(this.prefix + '/documents')); return; }
    if (key === 'github') {
      this.repos.set(await this.api.list<Item>(this.prefix + '/repositories'));
      this.model.repository ||= this.repos()[0]?.id ?? '';
      await this.loadSnapshots();
      return;
    }
    if (key === 'quality') {
      const [datasets, rules, docs] = await Promise.all(['datasets','quality/rules','documents'].map(x => this.api.list<Item>(this.prefix + '/' + x)));
      this.rows.set(datasets);
      this.rules.set(rules);
      this.docs.set(docs);
      this.model.dataset ||= datasets[0]?.id ?? '';
      return;
    }
    if (key === 'settings') { this.rows.set(await this.api.list<Item>(this.prefix + '/schedules')); return; }
    const query = this.model.filter ? '?status=' + encodeURIComponent(this.model.filter) : '';
    this.rows.set(await this.api.list<Item>(this.prefix + '/' + key + query));
    if (['missions','reports'].includes(key)) {
      this.aux.set(await this.api.list<Item>(this.prefix + (key === 'missions' ? '/workflows' : '/missions?status=succeeded')));
    }
  }

  async loadSnapshots() {
    if (!this.model.repository) return;
    this.snapshots.set(await this.api.list<Item>(this.prefix + '/repositories/' + this.model.repository + '/snapshots'));
    this.model.snapshot = this.snapshots()[0]?.id ?? '';
    await this.loadSnapshot();
  }

  async loadSnapshot() {
    if (!this.model.snapshot) { this.prs.set([]); this.rows.set([]); return; }
    const prefix = this.prefix + '/snapshots/' + this.model.snapshot;
    const [prs, issues, branches, commits] = await Promise.all(['pulls','issues','branches','commits'].map(x => this.api.list<Item>(prefix + '/' + x)));
    this.prs.set(prs); this.rows.set(issues); this.aux.set(branches); this.drafts.set(commits);
    this.detail.set(null);
  }

  mutation(url: string, payload: object, message: string, method = 'POST') {
    return this.perform(async () => { await this.api.request(this.prefix + url, method, payload); await this.load(); }, message);
  }

  async watch(id: string, terminal = ['succeeded','failed','waiting','cancelled']) {
    for (let i = 0; i < 80 && !this.stopped; i++) {
      const run = await this.api.request<Item>(this.prefix + '/runs/' + id);
      this.detail.set(run);
      if (terminal.includes(run.status || '')) return;
      await new Promise(resolve => setTimeout(resolve, 750));
    }
  }

  launch(workflow = this.model.workflow, supplied: object = {}) {
    return this.perform(async () => {
      const run = await this.api.request<Run>(this.prefix + '/missions','POST', {
        workflow, objective: this.model.objective, priority: this.model.priority,
        input: {...(this.model.question ? {question: this.model.question} : {}), ...supplied},
      });
      if (this.section === 'dashboard') { await this.router.navigateByUrl(this.prefix + '/missions'); return; }
      await this.watch(run.run_id);
      await this.load();
    }, 'Mission enregistrée.');
  }

  async openRun(id: string) {
    await this.perform(async () => {
      this.detail.set(await this.api.request<Item>(this.prefix + '/runs/' + id));
      this.trace.set(await this.api.request<Item>(this.prefix + '/runs/' + id + '/trace'));
    });
  }

  runAction(id: string, verb: 'cancel' | 'resume', checkpoint: string) {
    return this.perform(async () => {
      await this.api.request(this.prefix + '/runs/' + id + '/' + verb, 'POST',
        verb === 'resume' ? {checkpoint_id: checkpoint} : {reason: 'Annulation demandée depuis le tableau de bord'});
      await this.watch(id);
      await this.load();
    });
  }

  query() {
    return this.perform(async () => this.result.set(await this.api.request<Item>(this.prefix + '/rag/query', 'POST',
      {question: this.model.question, top_k: 5, ...(this.model.document ? {version_ids: [this.model.document]} : {})})));
  }

  chooseFile(event: Event) { this.file = (event.target as HTMLInputElement).files?.[0] ?? null; }

  upload(existing?: string, dataset = false) {
    return this.perform(async () => {
      if (!this.file) throw new Error('Choisissez un fichier.');
      const form = new FormData();
      form.set('file', this.file);
      if (!existing) { form.set('title', this.model.title || this.file.name); form.set('classification', this.model.classification); }
      const result = await this.api.request<Item>(this.prefix + '/documents' + (existing ? '/' + existing + '/versions' : ''), 'POST', form);
      if (dataset) await this.api.request(this.prefix + '/datasets', 'POST', {version_id: result['version_id'], title: this.model.title || this.file.name, grain:'jour'});
      this.file = null;
      await this.load();
    }, 'Fichier indexé.');
  }

  syncRepo() {
    return this.perform(async () => {
      const run = await this.api.request<Run>(this.prefix + '/repositories/' + this.model.repository + '/sync','POST',{ref:'main'});
      await this.watch(run.run_id);
      await this.loadSnapshots();
    }, 'Synchronisation terminée.');
  }

  showPr(number: number) {
    return this.perform(async () => this.detail.set(await this.api.request<Item>(
      this.prefix + '/snapshots/' + this.model.snapshot + '/pulls/' + number)));
  }

  proposal(pr: Item) {
    return this.perform(async () => {
      await this.api.request(this.prefix + '/repositories/' + this.model.repository + '/proposals','POST',
        {kind:'comment', target:pr['number'], head_sha:pr['head_sha'], body: this.model.body});
      await this.router.navigateByUrl(this.prefix + '/decisions');
    });
  }

  decision(row: Item, verb: 'approve' | 'reject' | 'execute') {
    if (verb === 'execute' && !window.confirm('Confirmer l’exécution simulée de cette proposition ?')) return;
    return this.mutation('/decisions/' + row.id + (verb === 'execute' ? '/execute' : '/vote'),
      verb === 'execute' ? {action_hash:row['action_hash']} : {action_hash:row['action_hash'], verdict:verb, reason:this.model.reason},
      'Décision enregistrée.');
  }

  quality() {
    return this.perform(async () => {
      const run = await this.api.request<Run>(this.prefix + '/quality/runs','POST',{dataset_id:this.model.dataset});
      await this.watch(run.run_id);
      this.result.set(await this.api.request<Item>(this.prefix + '/quality/runs/' + run.run_id));
    });
  }

  downloadReport(report: string) {
    return this.perform(() => this.api.download(this.p, report));
  }

  makeReport() {
    return this.perform(async () => {
      const report = await this.api.request<Item>(this.prefix + '/reports','POST',
        {run_id:this.model.run, format:this.model.reportFormat, kind:this.model.reportKind});
      await this.watch(report['run_id']);
      await this.load();
    });
  }

  evaluate() {
    return this.perform(async () => {
      const run = await this.api.request<Run>(this.prefix + '/eval/runs','POST',{eval_set_id:this.model.gold, profiles:['fake']});
      await this.watch(run.run_id);
      this.result.set(await this.api.request<Item>(this.prefix + '/eval/runs/' + run.run_id));
    });
  }

  createProject() {
    return this.perform(async () => {
      await this.api.request('/projects','POST',{title:this.model.title,slug:this.model.slug});
      this.projects.set(await this.api.list<Project>('/projects'));
      this.model.title = '';
      this.model.slug = '';
    }, 'Projet créé.');
  }

  newUser() {
    return this.perform(async () => {
      await this.api.request('/admin/users','POST',{email:this.model.email, display_name:this.model.name});
      await this.load();
    }, 'Compte créé.');
  }

  toggleUser(row: Item) {
    return this.perform(async () => { await this.api.request('/admin/users/' + row.id,'PATCH',{active:!row['active']}); await this.load(); });
  }

  member() {
    return this.perform(async () => {
      await this.api.request('/projects/' + this.model.project + '/members/' + this.model.user,'PUT',{role:this.model.role});
    }, 'Rôle attribué.');
  }
}
