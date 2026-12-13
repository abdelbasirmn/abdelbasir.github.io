import { Component, OnInit, inject, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet, provideRouter, withHashLocation } from '@angular/router';
import { Account, Api, Project } from './api';

export const sections = [
  ['dashboard', 'Tableau de bord', '▦'], ['agents', 'Agents IA', '◇'], ['missions', 'Missions', '◉'],
  ['workflows', 'Workflows', '⌘'], ['rag', 'Assistant RAG', '▤'], ['github', 'GitHub', '⑂'],
  ['quality', 'Qualité des données', '✓'], ['decisions', 'Validation humaine', '◎'],
  ['reports', 'Rapports', '▧'], ['notifications', 'Notifications', '◌'], ['metrics', 'Observabilité', '↗'],
  ['settings', 'Paramètres', '⚙'],
];

@Component({
  selector: 'app-root', imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div [class.shell]="account()">
      @if (account()) {
        <aside [class.expanded]="menu()">
          <a class="brand" routerLink="/projects"><span>PL</span><strong>Pilotage<small>SDIS Loiret</small></strong></a>
          <nav aria-label="Navigation principale">
            <a routerLink="/projects" routerLinkActive="current" (click)="menu.set(false)"><i>▥</i> Projets</a>
            @if (project()) {
              <p>ESPACE PROJET</p>
              @for (link of links; track link[0]) {
                @if (link[0] !== 'decisions' && link[0] !== 'settings' || role() === 'PM') {
                  <a [routerLink]="['/projects', project(), link[0]]" routerLinkActive="current" (click)="menu.set(false)">
                    <i aria-hidden="true">{{link[2]}}</i>{{link[1]}}
                  </a>
                }
              }
            }
            @if (account()?.admin) { <a routerLink="/admin" routerLinkActive="current"><i>⚙</i> Administration</a> }
          </nav>
        </aside>
      }
        <div class="workspace">
        @if (account()) {
          <header class="topbar">
            <button type="button" class="menu" (click)="menu.update(v => !v)" [attr.aria-expanded]="menu()">Menu</button>
            <span class="mode"><span></span> SIMULATION NAVIGATEUR</span>
            <span class="identity">{{account()?.display_name}}</span>
            <button type="button" class="quiet" (click)="logout()">Déconnexion</button>
          </header>
        }
          @if (account()) { <div class="browser-notice"><p>Données synthétiques et actions locales à cet onglet. FastAPI, LangGraph et PostgreSQL font partie de l’édition Docker.</p><a href="../#projets">Retour au portfolio</a></div> }
          <div [class.main-layout]="account()" id="main"><router-outlet /></div>
        </div>
      </div>
  `,
})
export class App implements OnInit {
  readonly api = inject(Api);
  readonly router = inject(Router);
  readonly links = sections;
  readonly account = signal<Account | null>(null);
  readonly project = signal('');
  readonly role = signal('');
  readonly menu = signal(false);

  ngOnInit() {
    this.router.events.subscribe(event => { if (event instanceof NavigationEnd) void this.session(); });
    void this.session();
  }

  async session() {
    try {
      const account = await this.api.request<Account>('/auth/me');
      const p = this.router.url.match(/^\/projects\/([^/?]+)\//)?.[1] ?? '';
      const projects = await this.api.list<Project>('/projects');
      const current = projects.find(x => x.id === p);
      this.project.set(current?.id || projects[0]?.id || '');
      this.role.set(current?.role || projects[0]?.role || '');
      this.account.set(account);
      if (this.router.url === '/login') void this.router.navigateByUrl('/projects');
    } catch {
      this.account.set(null);
      if (this.router.url !== '/login') void this.router.navigateByUrl('/login');
    }
  }

  async logout() {
    try { await this.api.request('/auth/logout', 'POST'); } finally {
      this.account.set(null);
      await this.router.navigateByUrl('/login');
    }
  }
}

@Component({
  imports: [FormsModule],
  template: `
    <div class="login-layout">
      <section class="login-brand">
        <div class="brand"><span>PL</span><strong>Pilotage<small>SDIS Loiret</small></strong></div>
        <div><p class="mode"><span></span> MODE DÉMO</p>
          <h1>Pilotage de projet<br>Data & IA</h1>
          <p>Consultez les preuves, lancez un audit et validez les propositions des agents dans un environnement de démonstration.</p></div>
        <small>Projet portfolio indépendant · Données synthétiques</small>
      </section>
      <section class="login-card"><form (ngSubmit)="submit()">
        <h2>Connexion</h2>
        <p>Ouvrez un espace de démonstration local dans cet onglet.</p>
        @if (error()) { <p class="error" role="alert">{{error()}}</p> }
        <button class="primary" [disabled]="busy()" type="submit">{{busy() ? 'Ouverture…' : 'Ouvrir mon espace de démo'}}</button>
      </form></section>
    </div>
  `,
})
export class Login {
  api = inject(Api);
  router = inject(Router);
  error = signal('');
  busy = signal(false);
  async submit() {
    this.busy.set(true);
    this.error.set('');
    try {
      await this.api.request('/auth/login', 'POST');
      await this.router.navigateByUrl('/projects');
    } catch (e) { this.error.set((e as Error).message); }
    finally { this.busy.set(false); }
  }
}

bootstrapApplication(App, {providers: [provideRouter([
  {path: 'login', component: Login},
  {path: 'projects', loadComponent: () => import('./pages').then(m => m.Portal), data: {section: 'projects'}},
  {path: 'admin', loadComponent: () => import('./pages').then(m => m.Portal), data: {section: 'admin'}},
  ...sections.map(([key]) => ({path: 'projects/:p/' + key,
      loadComponent: () => import('./pages').then(m => m.Portal), data: {section: key}})),
  {path: '', pathMatch: 'full', redirectTo: 'projects'},
  {path: '**', redirectTo: 'projects'},
], withHashLocation())] }).catch(console.error);
