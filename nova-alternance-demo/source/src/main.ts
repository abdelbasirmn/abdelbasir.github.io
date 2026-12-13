import {Component,HostListener,OnInit,provideExperimentalZonelessChangeDetection} from '@angular/core';
import {bootstrapApplication} from '@angular/platform-browser';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {SPACES,routeHash,resolveRoute} from './navigation';
import {DEFAULT_PROFILE,JOBS,FAMILIES,CONTRACTS,cvFacts,Job,Profile,Family} from './demo-data';
import {evaluate} from './evaluation';

interface Application {id:string;jobId:string;company:string;title:string;status:string;note:string;date:string;approved:boolean;}
@Component({selector:'app-root',standalone:true,imports:[CommonModule,FormsModule],templateUrl:'./app.html'})
class App implements OnInit {
 spaces=SPACES; navLabels:Record<string,string>={'Aujourd’hui':'Tableau de bord','Recherche & offres':'Rechercher','Candidatures':'Candidatures','Mon profil & CV':'Profil & CV','Entreprises':'Entreprises','Paramètres':'Paramètres'};
 page='Aujourd’hui';space='Aujourd’hui';profile:Profile=structuredClone(DEFAULT_PROFILE);profileDraft:Profile=structuredClone(DEFAULT_PROFILE);skillsText=this.profile.skills.join(', ');families=FAMILIES;contracts=CONTRACTS; jobs=JOBS;
 query='';family='';eligibility='';favoriteOnly=false;favorites=new Set<string>();selected:Job|null=null;notice='';step=0;applications:Application[]=[];activeId='';draftJob='';draftCompany='';letter='';cv='';facts=cvFacts.map(f=>({...f,confirmed:true}));
 statuses=['À préparer','Dossier prêt','Envoi simulé','Réponse reçue (simulation)','Entretien simulé','Clôturée'];cvTemplates=['Classique','Technique','Moderne'];template='Classique';reviewed=false;
 campaignName='Alternance Data & IA (fictive)';campaignDraft=this.campaignName;searchDone=false;searchText='';sourceRows=JOBS.slice(0,3);showImport=false;
 tasksDone=new Set<string>();companyFilter='';architecture=false;
 get confirmedCvText(){return this.facts.filter(f=>f.confirmed).map(f=>f.label+': '+f.text).join('\n');}
 get tabs():readonly string[]{return this.spaces.find(s=>s.label===this.space)?.pages||[];}
 get rows(){const order={compatible:0,a_confirmer:1,hors_criteres:2};return this.jobs.map(j=>({j,ev:evaluate(j,this.profile)})).filter(({j,ev})=>(!this.query||[j.title,j.company,j.location,...j.skills].join(' ').toLowerCase().includes(this.query.trim().toLowerCase()))&&(!this.family||j.family===this.family)&&(!this.eligibility||ev.state===this.eligibility)&&(!this.favoriteOnly||this.favorites.has(j.id))).sort((a,b)=>order[a.ev.state]-order[b.ev.state]||(b.ev.score||0)-(a.ev.score||0));}
 get allRows(){return this.jobs.map(j=>({j,ev:evaluate(j,this.profile)}));}
 get compatible(){return this.allRows.filter(r=>r.ev.state==='compatible').length;}
 get unknown(){return this.allRows.filter(r=>r.ev.state==='a_confirmer').length;}
 get active(){return this.applications.find(a=>a.id===this.activeId);}
 get selectedEval(){return this.selected?evaluate(this.selected,this.profile):null;}
 get candidates(){return this.allRows.filter(r=>r.ev.state!=='hors_criteres'&&!this.tasksDone.has(r.j.id)).sort((a,b)=>(b.ev.score||0)-(a.ev.score||0)).slice(0,4);}
 get companyRows(){return this.jobs.filter(j=>j.company.toLowerCase().includes(this.companyFilter.trim().toLowerCase()));}
 ngOnInit(){this.onHash();}
 @HostListener('document:keydown.escape') escape(){this.selected=null;}
 @HostListener('window:hashchange') onHash(){if(location.hash==='#architecture'){this.go('Paramètres',false);this.architecture=true;setTimeout(()=>document.getElementById('architecture')?.scrollIntoView(),30);return;}const r=resolveRoute(location.hash);if(r){this.page=r.page;this.space=r.space;this.selected=null;}}
 go(page:string,update=true){const s=this.spaces.find(x=>(x.pages as readonly string[]).includes(page));if(!s)return;this.page=page;this.space=s.label;this.selected=null;this.notice='';if(update)location.hash=routeHash(page);window.scrollTo({top:0,behavior:'auto'});}
 openSpace(label:string){const s=this.spaces.find(x=>x.label===label);if(s)this.go(s.id==='search'?'Offres':s.pages[0]);}
 label(s:string){return ({compatible:'Compatible',a_confirmer:'À confirmer',hors_criteres:'Hors critères'} as Record<string,string>)[s]||s;}
 fav(id:string){this.favorites.has(id)?this.favorites.delete(id):this.favorites.add(id);}
 toggle<T>(list:T[],value:T){return list.includes(value)?list.filter(v=>v!==value):[...list,value];}
 saveProfile(){if(!this.profileDraft.contracts.length||!this.profileDraft.families.length||this.profileDraft.min>this.profileDraft.max||(!!this.profileDraft.earliest&&!!this.profileDraft.latest&&this.profileDraft.earliest>this.profileDraft.latest)||!Number.isInteger(this.profileDraft.min)||!Number.isInteger(this.profileDraft.max)||this.profileDraft.min<1||this.profileDraft.max>36){this.notice='Vérifiez les contrats, familles, durées et dates.';return;}this.profileDraft.skills=this.skillsText.split(',').map(s=>s.trim()).filter(Boolean);this.profile=structuredClone(this.profileDraft);this.notice='Profil fictif enregistré. Les scores ont été recalculés.';}
 launch(){this.searchDone=true;this.searchText='Campagne '+this.campaignName+' : '+this.jobs.length+' offres fictives, '+this.compatible+' compatibles, '+this.unknown+' à confirmer. Aucune requête web effectuée.';}
 startDraft(j:Job){let a=this.applications.find(x=>x.jobId===j.id);if(!a){a={id:'app-'+j.id,jobId:j.id,title:j.title,company:j.company,status:'À préparer',note:'',date:'',approved:false};this.applications.push(a);}this.activeId=a.id;this.draftJob=j.id;this.draftCompany='';this.letter='';this.cv='';this.reviewed=false;this.go('CV & dossiers');}
 spontaneous(j:Job){const id='sp-'+j.company;let a=this.applications.find(x=>x.id===id);if(!a){a={id,jobId:'',title:'Candidature spontanée',company:j.company,status:'À préparer',note:'',date:'',approved:false};this.applications.push(a);}this.activeId=id;this.draftJob='';this.draftCompany=j.company;this.letter='';this.cv='';this.reviewed=false;this.go('CV & dossiers');}
 openDraft(a:Application){this.activeId=a.id;this.draftJob=a.jobId;this.draftCompany=a.jobId?'':a.company;this.letter='';this.cv='';this.reviewed=false;this.go('CV & dossiers');}
 generate(){let a=this.active;if(!a){const j=JOBS.find(x=>x.id===this.draftJob);if(!j){this.notice='Choisissez une offre ou une entreprise fictive.';return;}this.startDraft(j);a=this.active;}if(!a)return;const j=JOBS.find(x=>x.id===a!.jobId);const valid=this.facts.filter(f=>f.confirmed);const wanted=j?j.skills.filter(s=>this.profile.skills.some(t=>t.toLowerCase()===s.toLowerCase())):this.profile.skills.slice(0,4);this.cv='CV DE DÉMONSTRATION — PROFIL FICTIF\n'+this.profile.name+'\n'+a.title+'\n\n'+valid.map(f=>f.label+' : '+f.text).join('\n')+'\n\nCompétences déclarées correspondantes : '+(wanted.join(', ')||'À préciser');this.letter='LETTRE SIMULÉE — NE PAS ENVOYER\nObjet : '+a.title+' — '+a.company+' (entreprise fictive)\n\nMadame, Monsieur,\n\nDans le cadre de ma formation '+this.profile.formation+' (profil fictif), je souhaite présenter ma candidature. '+(wanted.length?'Je souhaite mobiliser mes compétences déclarées en '+wanted.join(', ')+'.':'Je souhaite préciser mes compétences lors d’un échange.')+'\n\nJe serais ravi de présenter les projets pédagogiques confirmés dans mon CV et d’échanger sur le calendrier et les missions.\n\nCordialement,\n'+this.profile.name+'\n\nExemple produit par un modèle déterministe local, sans appel LLM.';this.reviewed=false;a.approved=false;this.notice='Dossier de démonstration généré à partir des faits sélectionnés.';}
 changed(){this.reviewed=false;if(this.active)this.active.approved=false;}
 approve(){if(this.active&&this.reviewed&&this.letter&&this.cv){this.active.approved=true;this.active.status='Dossier prêt';this.notice='Version simulée approuvée. Aucun envoi effectué.';}}
 download(name:string,content:string,type='text/plain;charset=utf-8'){const u=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
 exportTracking(){let q=(v:string)=>'"'+v.replaceAll('"','""')+'"';this.download('nova-suivi-demo.csv','Entreprise;Poste;Statut;Prochaine action;Date\n'+this.applications.map(a=>[a.company,a.title,a.status,a.note,a.date].map(q).join(';')).join('\n'),'text/csv;charset=utf-8');}
 reset(){this.profile=structuredClone(DEFAULT_PROFILE);this.profileDraft=structuredClone(DEFAULT_PROFILE);this.skillsText=this.profile.skills.join(', ');this.favorites.clear();this.applications=[];this.tasksDone.clear();this.facts=cvFacts.map(f=>({...f,confirmed:true}));this.query='';this.family='';this.eligibility='';this.favoriteOnly=false;this.activeId='';this.draftJob='';this.draftCompany='';this.cv='';this.letter='';this.reviewed=false;this.searchDone=false;this.showImport=false;this.campaignName='Alternance Data & IA (fictive)';this.campaignDraft=this.campaignName;this.go('Aujourd’hui');this.notice='Démonstration réinitialisée.';}
}
bootstrapApplication(App,{providers:[provideExperimentalZonelessChangeDetection()]}).catch(console.error);
