'use strict';
const jobs = [
 {id:'a',title:'Développeur Full-Stack IA',company:'Studio Horizon (fictif)',city:'Paris',family:'fullstack',skills:'Angular · TypeScript · FastAPI',score:94},
 {id:'b',title:'Développeur Backend Python',company:'Atelier Atlas (fictif)',city:'Évry-Courcouronnes',family:'backend',skills:'Python · FastAPI · SQL',score:91},
 {id:'c',title:'Data Engineer Junior',company:'Laboratoire Aurore (fictif)',city:'Massy',family:'data',skills:'Python · SQL · Power BI',score:88},
 {id:'d',title:'Développeur Java / Angular',company:'Maison Quartz (fictif)',city:'Paris',family:'fullstack',skills:'Java · Spring Boot · Angular',score:84},
 {id:'e',title:'Développeur IA RAG',company:'Collectif Nimbus (fictif)',city:'Nanterre',family:'backend',skills:'Python · LangChain · LLM',score:87},
 {id:'f',title:'Analyste BI',company:'Studio Azur (fictif)',city:'Créteil',family:'data',skills:'SQL · Power BI · Python',score:76}
].sort((a,b)=>b.score-a.score);
const saved = new Set(), tracking = new Map();
const $ = id => document.getElementById(id);
const statuses = ['À préparer','Dossier prêt','Envoi simulé','Entretien simulé','Clôturée'];
const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function el(tag,text,cls){ const node=document.createElement(tag); if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node; }
function button(text,fn,cls){const b=el('button',text,cls);b.type='button';b.addEventListener('click',fn);return b;}
function metrics(){$('count').textContent=jobs.length;$('saved').textContent=saved.size;$('tracked').textContent=tracking.size;}
function offers(){
 const query=normalize($('query').value.trim()), family=$('family').value;
 const list=jobs.filter(j=>(!family||j.family===family)&&normalize([j.title,j.company,j.city,j.skills].join(' ')).includes(query));
 $('offers').replaceChildren();
 if(!list.length)$('offers').append(el('p','Aucune offre fictive ne correspond à la recherche.'));
 list.forEach(j=>{
  const article=el('article',undefined,'offer'), meter=el('div',undefined,'meter'), fill=el('span');fill.style.width=j.score+'%';meter.append(fill);meter.setAttribute('aria-hidden','true');
  const actions=el('div',undefined,'actions');
  const save=button(saved.has(j.id)?'★ Enregistrée':'☆ Enregistrer',()=>{saved.has(j.id)?saved.delete(j.id):saved.add(j.id);offers();metrics()},'secondary');
  save.setAttribute('aria-pressed',String(saved.has(j.id)));
  const track=button(tracking.has(j.id)?'Déjà suivie':'Suivre cette offre',()=>{tracking.set(j.id,statuses[0]);offers();renderTracking();metrics();});track.disabled=tracking.has(j.id);
  actions.append(save,track,button('Préparer le dossier',()=>{$('draft-offer').value=j.id;draft();$('draft-title').scrollIntoView({behavior:'smooth'});},'secondary'));
  article.append(el('h3',j.title),el('p',j.company+' · '+j.city+' · Alternance'),el('p',j.skills),el('p',j.score+' % de pertinence simulée','score'),meter,actions);$('offers').append(article);
 });
}
function renderTracking(){
 $('tracking').replaceChildren();
 if(!tracking.size)$('tracking').append(el('p','Aucune candidature suivie. Sélectionnez une offre pour démarrer.'));
 tracking.forEach((state,id)=>{
  const j=jobs.find(o=>o.id===id);const row=el('div',undefined,'track'),label=el('label','Statut — '+j.title),select=el('select');
  statuses.forEach(s=>{const option=el('option',s);option.value=s;select.append(option)});select.value=state;select.addEventListener('change',()=>tracking.set(id,select.value));label.append(select);row.append(el('strong',j.title),label);$('tracking').append(row);
 });
}
function draft(){
 const j=jobs.find(o=>o.id===$('draft-offer').value);if(!j)return;
 $('draft').textContent='LETTRE SIMULÉE — EXEMPLE FICTIF\n\nObjet : Candidature en alternance — '+j.title+'\n\nMadame, Monsieur,\n\nÉtudiant fictif en informatique, je souhaite rejoindre votre équipe dans le cadre d’une alternance. Mes projets pédagogiques illustrent mon intérêt pour '+j.skills+'.\n\nJe serais ravi d’échanger sur vos besoins et de présenter mon parcours lors d’un entretien.\n\nCordialement,\nAlex Exemple\n\nCe document est une simulation et ne doit pas être envoyé comme candidature réelle.';$('download').disabled=false;
}
jobs.forEach(j=>{const option=el('option',j.title+' — '+j.company);option.value=j.id;$('draft-offer').append(option)});
$('query').addEventListener('input',offers);$('family').addEventListener('change',offers);$('generate').addEventListener('click',draft);
$('draft-offer').addEventListener('change',()=>{$('draft').textContent='Cliquez sur Générer pour créer une lettre simulée.';$('download').disabled=true;});
$('download').addEventListener('click',()=>{const url=URL.createObjectURL(new Blob([$('draft').textContent],{type:'text/plain;charset=utf-8'}));const a=el('a');a.href=url;a.download='NOVA-exemple-fictif.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
$('reset').addEventListener('click',()=>{saved.clear();tracking.clear();$('query').value='';$('family').value='';$('draft-offer').selectedIndex=0;$('draft').textContent='Choisissez une offre pour commencer.';$('download').disabled=true;offers();renderTracking();metrics()});
offers();renderTracking();metrics();