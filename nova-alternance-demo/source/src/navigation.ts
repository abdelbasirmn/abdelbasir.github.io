export const SPACES = [
 {id:'today',label:'Aujourd’hui',pages:['Aujourd’hui']},
 {id:'search',label:'Recherche & offres',pages:['Offres','Recherche réelle','Campagnes','Sources & imports']},
 {id:'applications',label:'Candidatures',pages:['Dossiers','CV & dossiers','Réponses & entretiens']},
 {id:'profile',label:'Mon profil & CV',pages:['Profil & formation','Preuves & projets','CV de base']},
 {id:'companies',label:'Entreprises',pages:['Prospection']},
 {id:'settings',label:'Paramètres',pages:['Paramètres','API & budgets']}
] as const;
export const ROUTES:Record<string,string> = {
 'Aujourd’hui':'today','Offres':'search/offers','Recherche réelle':'search/run','Campagnes':'search/campaigns','Sources & imports':'search/imports',
 'Dossiers':'applications','CV & dossiers':'applications/workshop','Réponses & entretiens':'applications/replies',
 'Profil & formation':'profile','Preuves & projets':'profile/evidence','CV de base':'profile/cv','Prospection':'companies','Paramètres':'settings','API & budgets':'settings/api'
};
const ALIASES:Record<string,string>={'Résultats':'Offres','Recherche':'Recherche réelle','CV':'CV de base',"Aujourd'hui":'Aujourd’hui'};
export function resolveRoute(hash:string){
 let raw=hash.replace(/^#\/?/,'');const at=raw.indexOf('?');let path=at<0?raw:raw.slice(0,at);
 try{path=decodeURIComponent(path)}catch{return null;}
 const page=Object.keys(ROUTES).find(k=>ROUTES[k]===path)||(ROUTES[path]?path:ALIASES[path])||SPACES.find(s=>s.label===path)?.pages[0];
 return page?{page,space:SPACES.find(s=>(s.pages as readonly string[]).includes(page))!.label,params:new URLSearchParams(at<0?'':raw.slice(at+1))}:null;
}
export function routeHash(page:string,filters:Record<string,string>={}){const query=new URLSearchParams(filters).toString();return '#/'+(ROUTES[page]||'today')+(query?'?'+query:'');}
