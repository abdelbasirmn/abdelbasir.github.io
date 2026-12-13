import { Injectable } from '@angular/core';
import { fixtures } from './fixtures';

const key = 'loiret-portfolio-browser-v1';
const auditOrder = ['A01','A04','A06','A02','A03','A05'];
const titles = ['Checklist HETIC','Couverture communale','Recette Power BI'];
const sources = [fixtures['livrables.md'],fixtures['couverture.md'],fixtures['recette-bi.md']]
  .map((raw,index) => ({chunk_id:'document-'+index, title:titles[index], version:1, page:null,
    start_line:3,end_line:3,passage:raw.split('\n').at(-1)!}));
const stop = new Set('les des une qui que quel quels quelle quelles est sont dans pour avec sans sur leur aux par ses ces entre comment pourquoi enfin peux peut donner obtenir donne'.split(' '));
function words(value: string) {
  return new Set(value.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').match(/[a-z0-9]{3,}/g)
    ?.filter(word => !stop.has(word)).map(word => word.replace(/s$/,'')) || []);
}
function answer(question: string) {
  const tokens = words(question);
  const hits = sources.map(source => ({source,score:[...words(source.title + ' ' + source.passage)]
    .filter(token => tokens.has(token)).length}))
    .sort((a,b) => b.score-a.score).filter(hit => hit.score >= 2).slice(0,2);
  return {answer:hits[0]?.source.passage ?? 'Réponse insuffisamment documentée.', citations:hits.map(hit => hit.source),
    abstained: !hits.length};
}
function findings(): Record<string,string> {
  const rows = fixtures['interventions.csv'].split('\n').slice(1).map(line => line.split(','));
  const keys = new Set(rows.map(row => row.slice(1,3).join('/')));
  const missing = rows.filter(row => !row[3]).length;
  return {A01:'Planifier l’audit et répartir les contrôles.',A04:'Examiner la proposition fictive sur la PR #47.',
    A06:'Vérifier la checklist des quatre livrables HETIC.',
    A02:`${rows.length} lignes : ${rows.length-keys.size} doublon et ${missing} communes non renseignées.`,
    A03:'Contrôler la fenêtre de couverture et les exigences de recette Power BI.',
    A05:'Conserver les réserves : jour hors couverture et preuve humaine de rendu à fournir.'};
}
type DecisionStatus = 'pending' | 'approved' | 'rejected' | 'executed';
interface Session { expires_at: string; started?: number; decision?: DecisionStatus; report?: boolean }
const sha = '4b2c108a0eb2be5187902da1c42a87d58097fc36';
const hash = '42714d70c553c21dd660bb0aa76d2d7b5cf7a7aff75542b2af605b97f398b6674';

function pdf(lines: string[]) {
  const escape = (line: string) => Array.from(line, char => {
    const code = char.charCodeAt(0);
    if (code > 126) return '\\' + (code < 256 ? code : 45).toString(8).padStart(3,'0');
    return '\\()'.includes(char) ? '\\' + char : char;
  }).join('');
  const stream = 'BT /F1 11 Tf 46 790 Td 21 TL\n' + lines.map(line => '('+escape(line)+') Tj T*').join('\n') + '\nET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream'];
  let output = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((value,i) => { offsets.push(output.length); output += (i+1)+' 0 obj\n'+value+'\nendobj\n'; });
  const start = output.length;
  output += 'xref\n0 6\n0000000000 65535 f\r\n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n\r\n').join('')+
    'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n';
  return URL.createObjectURL(new Blob([output],{type:'application/pdf'}));
}

@Injectable({providedIn:'root'})
export class Api {
  private session: Session | null = this.restore();
  private reportUrl = '';
  private restore(): Session | null {
    try {
      const current = JSON.parse(sessionStorage.getItem(key) || 'null') as Session | null;
      return current && Date.parse(current.expires_at) > Date.now() ? current : null;
    } catch { return null; }
  }
  private save() {
    try {
      if (this.session) sessionStorage.setItem(key,JSON.stringify(this.session));
      else sessionStorage.removeItem(key);
    } catch { /* The demo still works when storage is disabled. */ }
  }
  private report() {
    this.reportUrl ||= pdf(['SDIS Loiret - Rapport de démonstration','Simulation navigateur - données synthétiques','',
      ...auditOrder.map(id => id+' - '+findings()[id]),'', 'Sources : checklist HETIC, couverture, recette BI et CSV synthétique.']);
    return {id:'audit-local', status:'ready', url:this.reportUrl};
  }
  private state(current: Session) {
    const n = current.started ? Math.min(auditOrder.length,1+Math.floor((Date.now()-current.started)/580)) : 0;
    const complete = n === auditOrder.length;
    return {expires_at:current.expires_at,audit:current.started ? {status:complete?'succeeded':'running',
        steps:auditOrder.slice(0,n).map(node=>({node,status:'succeeded',summary:findings()[node]})),
        priorities:complete?['Vérifier le doublon et les communes manquantes.','Documenter le jour hors couverture.','Collecter la preuve de rendu Power BI.']:[]} : null,
      proposal:null, decision:current.decision ? {id:'local-pr47',status:current.decision,action_hash:hash,
        spec:{repository:'demo/loiret',target:47,head_sha:sha,
          body:'Documenter la fenêtre de couverture et associer la preuve de recette au SHA courant.'},
        result:current.decision==='executed'?{external_id:'sim-pr47-local'}:undefined} : null,
      report:current.report?this.report():null};
  }
  async request<T>(path:string,method='GET',body?: { question?:string; action_hash?:string; verdict?:'approve'|'reject' }): Promise<T> {
    if (path === '/portfolio/session' && method === 'POST') {
      this.session = {expires_at:new Date(Date.now()+3600000).toISOString()};
      this.save();
      return this.state(this.session) as T;
    }
    const current = this.session;
    if (!current || Date.parse(current.expires_at) <= Date.now()) {
      throw new Error('Session terminée. Rechargez la page pour ouvrir un nouvel espace.');
    }
    if (path === '/portfolio/state') return this.state(current) as T;
    if (path === '/portfolio/question') return answer(body?.question || '') as T;
    if (method !== 'POST') throw new Error('Action indisponible.');
    switch (path) {
      case '/auth/logout':
        if (this.reportUrl) URL.revokeObjectURL(this.reportUrl);
        this.reportUrl = '';
        this.session = null;
        break;
      case '/portfolio/run/audit': current.started ??= Date.now(); break;
      case '/portfolio/run/proposition': current.decision ??= 'pending'; break;
      case '/portfolio/decision/local-pr47/vote':
        if (current.decision !== 'pending' || body?.action_hash !== hash || !body.verdict) throw new Error('Vote indisponible.');
        current.decision = body.verdict === 'approve' ? 'approved' : 'rejected';
        break;
      case '/portfolio/decision/local-pr47/execute':
        if (current.decision !== 'approved' || body?.action_hash !== hash) throw new Error('Approbation requise.');
        current.decision = 'executed';
        break;
      case '/portfolio/report':
        if (this.state(current).audit?.status !== 'succeeded') throw new Error('Terminez d’abord l’audit.');
        current.report = true;
        break;
      default: throw new Error('Action indisponible.');
    }
    this.save();
    return undefined as T;
  }
}
