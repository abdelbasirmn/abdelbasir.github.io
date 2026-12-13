import { AGENTS, FLOWS } from './catalog';
import { fixtures } from './fixtures';

export const id = () => crypto.randomUUID();
export const date = () => new Date().toISOString();
export async function sha(value: string) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2,'0')).join('');
}

export const agents = Object.entries(AGENTS).map(([code,[name,description]]) =>
  ({id:code, code, name, description, version:1, timeout_s:60, model_profile:'fake'}));
export const workflows = Object.entries(FLOWS).map(([code,[reference,title,branches,analysis]]) => {
  const middle: string[] = [...branches, ...(analysis?['A03']:[])];
  const edges = branches.map(node => ['A01',node]);
  edges.push(...(analysis ? [...branches.map(node => [node,'A03']),['A03','A05']] : branches.map(node=>[node,'A05'])));
  edges.push(...(code==='HITL' ? [['A05','Validation'],['Validation','Synthèse']] : [['A05','Synthèse']]));
  return {id:code,code,reference,title,version:1,
    nodes:['A01',...middle,'A05',...(code==='HITL'?['Validation']:[]),'Synthèse'],edges};
});

export const docFixtures = [
  { title:'Checklist HETIC', filename:'livrables.md', raw:fixtures['livrables.md'] },
  { title:'Couverture communale', filename:'couverture.md', raw:fixtures['couverture.md'] },
  { title:'Recette Power BI', filename:'recette-bi.md', raw:fixtures['recette-bi.md'] },
  { title:'Interventions synthétiques', filename:'interventions.csv', raw:fixtures['interventions.csv'] },
];

export const deliverables = [
  {title:'Cahier des charges', expected_path:'docs/specification.md', status:'verified'},
  {title:'Cartographie du pipeline', expected_path:'data/pipeline.md', status:'verified'},
  {title:'Rapport de recette', expected_path:'docs/recette.pdf', status:'missing'},
  {title:'Démonstration Power BI', expected_path:'bi/rapport.pbip', status:'unverifiable'},
].map((row, i) => ({...row,id:'foad-'+i}));

export interface Revision { id:string; version:number; filename:string; raw:string; sha256:string }
export interface Doc { id:string; title:string; version:number; versions:Revision[]; classification:string }
const stop = new Set('les des une qui que quel quels quelle quelles est sont dans pour avec sans sur leur aux par ses ces entre comment pourquoi enfin peux peut donner obtenir donne'.split(' '));
function words(value: string) {
  return new Set(value.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').match(/[a-z0-9]{3,}/g)
    ?.filter(word=>!stop.has(word)).map(word=>word.replace(/s$/,'')) || []);
}
export function lookup(docs: Doc[], question: string, versionId?: string) {
  const tokens=words(question);
  const hits=docs.flatMap(doc => {
    const version=versionId ? doc.versions.find(v=>v.id===versionId) : doc.versions[0];
    if (!version) return [];
    return version.raw.split(/\r?\n/).flatMap((raw,index) => {
      const passage=raw.trim();
      if (!passage || passage.startsWith('#')) return [];
      const score=[...words(doc.title+' '+passage)].filter(token=>tokens.has(token)).length;
      return score>=2 ? [{chunk_id:version.id+'-'+index,title:doc.title,version:version.version,page:null,
        start_line:index+1,end_line:index+1,passage:passage.slice(0,600),sha256:version.sha256,score:score/Math.max(1,tokens.size)}] : [];
    });
  }).sort((a,b)=>b.score-a.score).slice(0,5);
  return {answer:hits[0]?.passage ?? 'Réponse insuffisamment documentée.', citations:hits, abstained:!hits.length};
}

export function records(csv: string): string[][] {
  const rows:string[][]=[];
  let row:string[]=[], field='', quoted=false;
  for (let i=0;i<csv.length;i++) {
    const char=csv[i];
    if (char==='"') {
      if (quoted && csv[i+1]==='"') { field+='"'; i++; }
      else if (quoted || !field) quoted=!quoted;
      else field+=char;
    } else if (!quoted && (char===',' || char==='\n' || char==='\r')) {
      row.push(field); field='';
      if (char!==',') {
        if (char==='\r' && csv[i+1]==='\n') i++;
        if (row.some(Boolean)) rows.push(row);
        row=[];
      }
    } else field+=char;
  }
  if (quoted) throw new Error('CSV invalide : guillemets non fermés.');
  row.push(field);
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

export interface Rule { id:string; code:string; rule_type:string; version:number; params:{columns:string[]} }
export const rules:Rule[] = [
  {id:'duplicate',code:'CLE_COMPOSITE',rule_type:'unique',version:1,params:{columns:['annee','numero']}},
  {id:'commune',code:'COMMUNE',rule_type:'required',version:1,params:{columns:['commune']}},
  {id:'date',code:'DATE_ISO',rule_type:'date',version:1,params:{columns:['jour']}},
  {id:'surface',code:'SURFACE_POSITIVE',rule_type:'nonnegative',version:1,params:{columns:['surface']}},
  {id:'foret',code:'FORET_COHERENTE',rule_type:'lte',version:1,params:{columns:['surface_foret','surface']}},
];
export function quality(revision: Revision, ruleset: Rule[]) {
  const [header=[],...rows]=records(revision.raw);
  const results=ruleset.map(rule=>{
    const columns=rule.params.columns.map(column=>header.indexOf(column));
    const seen=new Set<string>();
    const failures:number[]=[];
    for (const [i,row] of rows.entries()) {
      const values=columns.map(column=>row[column]?.trim() ?? '');
      let failed=false;
      switch(rule.rule_type) {
        case 'required': failed=values.some(value=>!value); break;
        case 'unique': {
          const key=JSON.stringify(values); failed=seen.has(key); seen.add(key); break;
        }
        case 'date': {
          const input=values[0]; const value=new Date(input+'T00:00:00Z');
          failed=!/^\d{4}-\d{2}-\d{2}$/.test(input) || !Number.isFinite(+value) || value.toISOString().slice(0,10)!==input;
          break;
        }
        case 'nonnegative': failed=!values[0] || !Number.isFinite(Number(values[0])) || Number(values[0])<0; break;
        case 'lte': failed=values.some(value=>!value || !Number.isFinite(Number(value))) || Number(values[0])>Number(values[1]); break;
      }
      if (failed || columns.includes(-1)) failures.push(i+2);
    }
    return {id:rule.id,rule:rule.code,status:failures.length?'failed':'passed',count:failures.length,lignes:failures};
  });
  return {status:'succeeded',profile:{rows:rows.length,spatial_scope:'communal',sha256:revision.sha256},results};
}

export function snapshot(index: number) {
  const main_sha=String(index).padStart(40,'a');
  const head_sha=String(index).padStart(40,'b');
  return {id:'snapshot-'+index,main_sha,completeness:'complete',
    pulls:[{id:'pr-47',number:47,title:'Qualité du pipeline démonstration',head_sha,base_sha:main_sha,
      mergeable_state:'blocked',diff:'+ Documentation de la fenêtre de couverture',
      checks:[{name:'Recette CSV',status:index%2?'failure':'success',sha:head_sha}],
      reviews:[{verdict:'approved',stale:true}]}],
    issues:['Contrôler la fenêtre de couverture','Finaliser la recette BI','Vérifier le pipeline','Préparer le guide','Indexer les documents']
      .map((title,i)=>({id:'ticket-'+i,number:20+i,title,state:i<3?'open':'closed'})),
    branches:[{id:'main',name:'main',sha:main_sha},{id:'feature',name:'feature/qualite',sha:head_sha}],
    commits:[{id:'commit-'+index,sha:main_sha,message:'Snapshot synthétique'}]};
}

export function pdf(lines: string[]) {
  const escape=(line:string)=>Array.from(line,char=>{
    const code=char.charCodeAt(0);
    if (code<32 || code>126) return '\\'+(code<256?code:45).toString(8).padStart(3,'0');
    return '\\()'.includes(char)?'\\'+char:char;
  }).join('');
  const stream='BT /F1 11 Tf 46 790 Td 21 TL\n'+lines.flatMap(line=>line.match(/.{1,86}/gu) || [''])
    .slice(0,34).map(line=>'('+escape(line)+') Tj T*').join('\n')+'\nET';
  const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream'];
  let output='%PDF-1.4\n';
  const offsets=[0];
  objects.forEach((value,i)=>{ offsets.push(output.length); output+=(i+1)+' 0 obj\n'+value+'\nendobj\n'; });
  const start=output.length;
  output+='xref\n0 6\n0000000000 65535 f\r\n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n\r\n').join('')+
    'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n';
  return new Blob([output],{type:'application/pdf'});
}
