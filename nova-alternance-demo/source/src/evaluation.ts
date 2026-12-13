import type {Job,Profile} from './demo-data';
export type State='compatible'|'a_confirmer'|'hors_criteres';
export interface Check {label:string; state:'PASS'|'FAIL'|'UNKNOWN'; detail:string}
export interface Evaluation {score:number|null; coverage:number; state:State; checks:Check[]; dimensions:{label:string;weight:number;value:number|null}[];}
const norm=(s:string)=>s.trim().toLowerCase();
// Adaptation locale explicite des cinq pondérations du moteur Pro (35/30/15/10/10).
// Le modèle de démonstration utilise des familles explicites et ne prétend pas reproduire toutes les règles Python.
export function evaluate(job:Job,p:Profile):Evaluation {
 const checks:Check[]=[];
 const add=(label:string,v:boolean|null,detail:string)=>checks.push({label,state:v===null?'UNKNOWN':v?'PASS':'FAIL',detail});
 add('Contrat',p.contracts.includes(job.contract),job.contract);
 if(p.earliest||p.latest)add('Date de début',job.start?(!p.earliest||job.start>=p.earliest)&&(!p.latest||job.start<=p.latest):null,job.start||'Date inconnue');
 add('Durée',job.duration!==null?job.duration>=p.min&&job.duration<=p.max:null,job.duration===null?'Durée inconnue':job.duration+' mois');
 if(p.end)add('Fin de formation',job.end?job.end<=p.end:null,job.end||'Date inconnue');
 if(p.rhythm)add('Rythme',job.rhythm?norm(job.rhythm)===norm(p.rhythm):null,job.rhythm||'Rythme à confirmer');
 const location=job.remote&&p.remote||!p.region||norm(job.location).includes(norm(p.region));
 if(p.region)add('Localisation',location,job.location);
 const mission=p.families.includes(job.family)?1:0;add('Famille de poste',!!mission,job.family);
 const have=new Set(p.skills.map(norm));const terms=[...job.skills.map(s=>[s,2] as const),...job.desired.map(s=>[s,1] as const)];const total=terms.reduce((n,t)=>n+t[1],0);
 const tech=total?terms.reduce((n,t)=>n+(have.has(norm(t[0]))?t[1]:0),0)/total:null;
 const condition=checks.filter(c=>['Date de début','Durée','Rythme'].includes(c.label));const cond=condition.some(c=>c.state==='UNKNOWN')?null:condition.length?condition.filter(c=>c.state==='PASS').length/condition.length:null;
 const dimensions=[{label:'Missions',weight:35,value:mission},{label:'Compétences',weight:30,value:tech},{label:'Niveau',weight:15,value:job.level==='junior'?1:job.level==='intermediate'?.5:0},{label:'Localisation',weight:10,value:location?1:0},{label:'Conditions',weight:10,value:cond}];
 const known=dimensions.filter(d=>d.value!==null),weight=known.reduce((n,d)=>n+d.weight,0);
 const score=weight?Math.round(100*known.reduce((n,d)=>n+d.weight*d.value!,0)/weight):null;
 const coverage=weight,state:State=checks.some(c=>c.state==='FAIL')?'hors_criteres':checks.some(c=>c.state==='UNKNOWN')||coverage<70?'a_confirmer':'compatible';
 return {score,coverage,state,checks,dimensions};
}
