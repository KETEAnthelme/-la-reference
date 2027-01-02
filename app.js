const KEY="lr_school_v1";
let pages={};
const SUPABASE_URL="https://bsmrwupcbhwoquwjdtvi.supabase.co";
const SUPABASE_ANON_KEY="sb_publishable_ipZHSXMiaI3KGr--HWVpew_b3PpP57H";
const supabaseClient=window.supabase?.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
let currentProfile=null;
let pedagogySelectedClassId=0;
let pedagogySelectedSubjectId=0;
let gradeEntryState={classId:0,yearId:0,period:'1er trimestre',studentId:0};
let liveMode=false;
let liveEducmasterCatalog=[];
let liveParentPortal=null;
let db=JSON.parse(localStorage.getItem(KEY)||"null")||{
 students:[],
 establishments:[
  {id:"SITE-001",name:"GROUPE SCOLAIRE LA RÉFÉRENCE — SIÈGE",city:"Cotonou, Gbèdjromèdjé"},
  {id:"SITE-002",name:"GROUPE SCOLAIRE LA RÉFÉRENCE — ANNEXE 1",city:"Cotonou, Sainte-Cécile"},
  {id:"SITE-003",name:"GROUPE SCOLAIRE LA RÉFÉRENCE — ANNEXE 2",city:"Abomey-Calavi, Akassato"}
 ],
 teachers:[{id:1,name:"Exemple Enseignant",subject:"Mathématiques",phone:""}],
 classes:[{id:1,name:"6e",level:"Collège",capacity:50}],
 payments:[], grades:[], attendance:[], parents:[],
 settings:{school:"GROUPE SCOLAIRE LA RÉFÉRENCE",director:"",phone:"",address:"Cotonou / Abomey-Calavi"}
};
db.establishments ||= [
 {id:"SITE-001",name:"GROUPE SCOLAIRE LA RÉFÉRENCE — SIÈGE",city:"Cotonou, Gbèdjromèdjè"},
 {id:"SITE-002",name:"GROUPE SCOLAIRE LA RÉFÉRENCE — ANNEXE 1",city:"Cotonou, Sainte-Cécile"},
 {id:"SITE-003",name:"GROUPE SCOLAIRE LA RÉFÉRENCE — ANNEXE 2",city:"Abomey-Calavi, Akassato"}
];
db.educmaster ||= {primaryUrl:"",secondaryUrl:"",notes:"La synchronisation directe nécessite un accès officiel/API ou un format d'échange fourni par EducMaster."};
function save(){localStorage.setItem(KEY,JSON.stringify(db));}
async function logout(){if(supabaseClient)await supabaseClient.auth.signOut();location.reload()}

function accessPage(){
 const uniqueAccessSites=[...new Map(liveSites.map(s=>[String(s.code||s.id||s.nom).trim().toUpperCase(),s])).values()];
 const sites=uniqueAccessSites.map(s=>`<label class="site-check"><input type="checkbox" name="accessSite" value="${esc(s.id)}" checked> ${esc(s.code+" — "+s.nom)}</label>`).join("");
 return pageShell("Gestion des accès","Créer les accès et assister les parents pour leurs mots de passe", "", "", `<div class="notice">Seul l'administrateur principal peut gérer les comptes et réinitialiser les mots de passe. Lorsqu'un parent se présente à l'administration, générez un mot de passe provisoire et remettez-le-lui en privé. Il devra obligatoirement choisir son propre mot de passe à sa prochaine connexion.</div><div class="card" style="margin-top:15px"><h3>Réinitialiser le mot de passe d'un parent</h3><div class="form-grid"><label class="full">Numéro de téléphone enregistré dans le dossier parent<input id="parentResetPhone" type="tel" inputmode="tel" placeholder="Ex. +229XXXXXXXX"></label></div><button class="btn primary" style="margin-top:12px" onclick="resetParentPassword()">Générer un nouveau mot de passe provisoire</button><p class="muted" id="parentResetFeedback" aria-live="polite"></p></div><div class="card" style="margin-top:15px;border:2px solid #1d4ed8"><h3>Configuration unique — LES 3 C</h3><p>Crée le compte Communication, Concertation, Consensus pour les trois établissements et désactive les anciens comptes du personnel, sans supprimer les dossiers ni les historiques.</p><button class="btn primary" onclick="setupSingleSecondary()">Créer LES 3 C et désactiver les anciens comptes</button><p class="muted" id="threeCFeedback" aria-live="polite"></p></div><div class="card" style="margin-top:15px"><h3>Créer un compte / envoyer une invitation</h3><div class="form-grid"><label>Nom<input id="accessNom" required></label><label>Prénoms<input id="accessPrenom" required></label><label>Téléphone (facultatif)<input id="accessPhone" type="tel" placeholder="+229XXXXXXXX"></label><label>Adresse e-mail (facultatif)<input id="accessEmail" type="email"></label><label>Fonction<select id="accessRole" onchange="toggleParentAccess()"><option value="secretariat">Secrétariat / Caisse</option><option value="surveillant">Surveillant</option><option value="censeur">Censeur</option><option value="direction">Administrateur secondaire</option><option value="parent">Parent</option></select></label><label id="parentAccessField" class="full" style="display:none">ID du dossier parent déjà enregistré<input id="accessParentId" type="number" min="1" placeholder="Numéro du dossier parent"></label></div><div id="accessSites" style="margin-top:12px"><b>Établissement(s) autorisé(s)</b><div class="site-checks">${sites}</div></div><button class="btn primary" style="margin-top:16px" onclick="inviteAccess()">Créer le compte</button><p class="muted" id="accessFeedback" aria-live="polite"></p></div><div class="card" style="margin-top:15px"><h3>Règles de sécurité</h3><ul><li>Les rôles d'administrateur ne peuvent pas être créés depuis ce formulaire.</li><li>Un membre du personnel n'accède qu'aux établissements qui lui sont attribués.</li><li>Un compte parent est associé à un dossier parent précis.</li><li>Le mot de passe provisoire n'est communiqué qu'au parent concerné.</li></ul></div>`);
}
async function setupSingleSecondary(){
 if(!liveMode||currentProfile?.role!=="administrateur_general"||!supabaseClient){alert("Opération réservée à l’administrateur général connecté.");return;}
 if(!confirm("Confirmez-vous la création du compte LES 3 C pour les trois établissements et la désactivation de tous les anciens comptes du personnel (hors parents et votre compte administrateur) ? Les données scolaires et financières seront conservées."))return;
 const feedback=document.getElementById("threeCFeedback");if(feedback)feedback.textContent="Configuration sécurisée en cours… Ne fermez pas cette page.";
 const {data,error}=await supabaseClient.functions.invoke("manage-access",{body:{action:"setup_single_secondary"}});
 if(error||!data?.ok){if(feedback)feedback.innerHTML="Résultat à vérifier : "+esc(data?.message||data?.error||error?.message||"Erreur inconnue")+(data?.login_code?"<br>Identifiant LES 3 C : <b>"+esc(data.login_code)+"</b><br>Mot de passe provisoire : <b>"+esc(data.temporary_password||"")+"</b>":"");return;}
 if(feedback)feedback.innerHTML="<b>Configuration terminée.</b><br>Compte : LES 3 C — Communication, Concertation, Consensus<br>Identifiant : <b>"+esc(data.login_code)+"</b><br>Mot de passe provisoire : <b>"+esc(data.temporary_password)+"</b><br>Comptes du personnel désactivés : <b>"+esc(data.disabled_count)+"</b><br>Établissements : "+(data.establishments||[]).map(esc).join(" ; ")+"<br><small>Conservez ces identifiants en lieu sûr et communiquez-les uniquement au titulaire. Le mot de passe doit être changé à la première connexion.</small>";
}
async function resetParentPassword(){
 if(!liveMode||currentProfile?.role!=="administrateur_general"){alert("Cette opération est réservée à l'administrateur général.");return;}
 const phone=val("parentResetPhone").trim(),feedback=document.getElementById("parentResetFeedback");
 if(!phone){feedback.textContent="Saisissez le numéro de téléphone du parent.";return;}
 if(!confirm("Confirmez-vous la réinitialisation du mot de passe du parent associé à ce numéro ?"))return;
 feedback.textContent="Génération du mot de passe provisoire…";
 const {data,error}=await supabaseClient.functions.invoke("manage-access",{body:{action:"reset_parent_password",telephone:phone}});
 if(error||data?.error){feedback.textContent="Échec : "+(data?.error||error?.message||"erreur inconnue");return;}
 feedback.innerHTML=`<b>${esc(data.nom||"")} ${esc(data.prenom||"")}</b><br>${esc(data.message||"Mot de passe provisoire généré.")}<br><br><b>Identifiant parent : ${esc(data.login_code||"")}</b><br><b>Nouveau mot de passe provisoire : ${esc(data.temporary_password||"")}</b><br><small>Remettez ces informations au parent en privé. Le mot de passe provisoire ne sera plus affiché après avoir quitté cette page.</small>`;
 document.getElementById("parentResetPhone").value="";
}

function toggleParentAccess(){const isParent=val("accessRole")==="parent";const f=document.getElementById("parentAccessField"),s=document.getElementById("accessSites");if(f)f.style.display=isParent?"block":"none";if(s)s.style.display=isParent?"none":"block";}
async function inviteAccess(){
 if(!liveMode||!supabaseClient){alert("Connectez-vous avec votre compte administrateur général.");return;}
 const role=val("accessRole");const seenSiteIds=new Set();const sites=[...document.querySelectorAll('input[name="accessSite"]:checked')].map(x=>x.value).filter(id=>{if(!id||seenSiteIds.has(id))return false;seenSiteIds.add(id);return true;});
 const payload={action:"invite",nom:val("accessNom").trim(),prenom:val("accessPrenom").trim(),email:val("accessEmail").trim(),telephone:val("accessPhone").trim(),role,etablissement_ids:role==="parent"?[]:sites,parent_id:role==="parent"?Number(val("accessParentId")):null};
 const feedback=document.getElementById("accessFeedback");if(!payload.nom||!payload.prenom||false|| (role!=="parent"&&!sites.length)||(role==="parent"&&!payload.parent_id)){feedback.textContent="Complétez le nom, le prénom et les autres champs obligatoires.";return;}
 feedback.textContent="Envoi de l'invitation en cours…";
 const {data,error}=await supabaseClient.functions.invoke("manage-access",{body:payload});
 if(error||data?.error){feedback.textContent="Échec : "+(data?.error||error?.message||"erreur inconnue");return;}
 feedback.innerHTML=(data.message||"Compte créé.")+`<br><b>Numéro de connexion : ${esc(data.login_code||"")}</b><br><b>Mot de passe provisoire : ${esc(data.temporary_password||"")}</b><br><small>Communiquez ces informations en privé à la personne. Elle se connectera avec sa fonction, son nom, ses prénoms et ce mot de passe provisoire. Elle devra le changer à sa première connexion. Conservez le numéro AG pour le suivi administratif.</small>`;
 ["accessNom","accessPrenom","accessEmail","accessPhone","accessParentId"].forEach(id=>{const el=document.getElementById(id);if(el)el.value=""});
}

function toggleSide(){document.querySelector(".sidebar").classList.toggle("open")}
function esc(s){return String(s??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]))}
function roleAllowedPages(){
 const role=currentProfile?.role||"";
 const allOperational=["dashboard","hr","groups","edition","students","teachers","classes","grades","bulletins","cards","ped-assign-teachers","ped-assign-subjects","ped-interrogations","ped-student-averages","ped-subject-averages","ped-term-averages","ped-statistics","ped-annual","payments","finance-movements","support-fees","attendance","schedule","parents","reports","educmaster","edition-list","edition-grades","edition-debtors","edition-em-list","edition-em-notes"];
 const staffRoles=["secretariat","secretaire","secretariat_caisse","comptable","caissier","surveillant","censeur","direction","directeur"];
 if(role==="administrateur_general")return new Set([...allOperational,"settings","access","recycle-bin"]);
 if(staffRoles.includes(role))return new Set(allOperational);
 if(role==="enseignant"||role==="professeur")return new Set(["dashboard","students","grades","schedule","ped-interrogations","ped-student-averages","ped-subject-averages","ped-term-averages","ped-statistics","ped-annual","attendance","reports"]);
 if(role==="parent")return new Set(["dashboard","parents"]);
 return new Set(["dashboard"]);
}
function applyRoleNavigation(){
 const allowed=roleAllowedPages();
 document.querySelectorAll(".sidebar nav button[data-page]").forEach(b=>{b.style.display=allowed.has(b.dataset.page)?"block":"none";});
 document.querySelectorAll(".sidebar nav details.nav-group,.sidebar nav details.sub-group").forEach(g=>{
  const visible=[...g.querySelectorAll("button[data-page]")].some(b=>allowed.has(b.dataset.page));
  g.style.display=visible?"":"none";
 });
}
function showPage(p){
 if(!roleAllowedPages().has(p)){alert("Cette rubrique n’est pas autorisée pour votre fonction.");return;}
 if(currentProfile?.role==="parent" && !["dashboard","parents"].includes(p)){alert("Votre compte parent permet uniquement de consulter les informations de vos enfants.");return;}
 if(["access","recycle-bin"].includes(p) && currentProfile?.role!=="administrateur_general"){alert("Cette rubrique est réservée à l’administrateur général.");return;}
 document.querySelectorAll(".sidebar nav button").forEach(x=>x.classList.toggle("active",x.dataset.page===p));
 const titles={dashboard:"Tableau de bord",hr:"Gestion du personnel et RH",groups:"Groupes pédagogiques",edition:"Édition par classe",students:"Élèves",teachers:"Enseignants",classes:"Classes",grades:"Saisie de notes par matière / classe",bulletins:"Bulletins scolaires",cards:"Cartes scolaires",payments:"Paiements",attendance:"Présences",schedule:"Emploi du temps",parents:"Parents",reports:"Rapports",settings:"Paramètres",educmaster:"ÉducMaster",access:"Gestion des accès",
 "ped-assign-teachers":"Affectation des enseignants","ped-assign-subjects":"Affectation des matières","ped-interrogations":"Moyenne des interrogations","ped-student-averages":"Moyenne par apprenant","ped-subject-averages":"Moyennes par matière","ped-term-averages":"Moyennes générales par classe et par session","ped-statistics":"Statistiques scolaires trimestrielles par classe","ped-annual":"Moyennes annuelles et passage","edition-list":"Liste par classe","edition-grades":"Fiche de notes","edition-debtors":"Liste des impayés","edition-em-list":"Liste pour EDUCMASTER","edition-em-notes":"Notes pour EDUCMASTER","recycle-bin":"Corbeille générale"};
 document.getElementById("pageTitle").textContent=titles[p]||p;
 const accessNav=document.querySelector('button[data-page="access"]');if(accessNav)accessNav.style.display=currentProfile?.role==="administrateur_general"?"block":"none";
 applyRoleNavigation();
 document.getElementById("content").innerHTML=(p==="groups"?groupsPage():(p==="hr"?hrPage():(pages[p]||pages.dashboard)()));
 if(p==="edition"){updateAdminDocActions();loadQuarterlyReportForm();}
 if(["groups","grades","schedule","attendance","students","teachers","classes","bulletins","cards","ped-assign-teachers","ped-assign-subjects","ped-interrogations","ped-student-averages","ped-subject-averages","ped-term-averages","ped-statistics","ped-annual"].includes(p)) addPagePrintExport(p);
 if(p==="recycle-bin")refreshRecycleBin();if(p==="edition-list")refreshEditionView();if(p==="edition-grades")refreshEditionGradeSheet();if(p==="edition-debtors")refreshEditionDebtors();if(p==="edition-em-list")refreshEmList();if(p==="edition-em-notes")refreshEmNotes();
 if(currentProfile?.role==="parent"){
  document.querySelectorAll(".sidebar nav button[data-page]").forEach(b=>{b.style.display=["dashboard","parents"].includes(b.dataset.page)?"block":"none";});
  document.querySelectorAll(".sidebar nav details").forEach(d=>d.style.display="none");
 }
 document.getElementById("today").textContent=new Date().toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
}

function addPagePrintExport(pageKey){
 const host=document.getElementById("content");if(!host||host.querySelector(".page-export-tools"))return;
 const head=host.querySelector(".page-head");if(!head)return;
 const tools=document.createElement("div");tools.className="page-export-tools";tools.style.cssText="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0 14px;justify-content:flex-end";
 tools.innerHTML='<button type="button" class="btn light" onclick="printCurrentPage()">Imprimer</button><button type="button" class="btn light" onclick="exportCurrentTables()">Exporter Excel (CSV)</button><button type="button" class="btn light" onclick="exportCurrentPDF()">Exporter PDF</button>';
 head.insertAdjacentElement("afterend",tools);
}
function printCurrentPage(){
 const content=document.getElementById("content");if(!content)return;
 const clone=content.cloneNode(true);clone.querySelectorAll("button,.page-export-tools,.modal,.notice").forEach(x=>x.remove());
 const w=window.open("","_blank");if(!w)return alert("Autorisez les fenêtres contextuelles pour imprimer.");
 w.document.write('<!doctype html><html lang="fr"><meta charset="utf-8"><title>LA RÉFÉRENCE — Impression pédagogique</title><style>@page{size:A4;margin:12mm}body{font:10pt Arial;color:#111}h2,h3{text-align:center}table{width:100%;border-collapse:collapse;margin:12px 0}th,td{border:1px solid #777;padding:6px;text-align:left}button{display:none}.card{margin:10px 0;padding:8px;border:1px solid #bbb}.page-head p{margin:4px 0}</style>'+clone.innerHTML+'<script>window.onload=()=>setTimeout(()=>window.print(),200)<\/script></html>');w.document.close();
}
function exportCurrentTables(){
 const tables=[...document.querySelectorAll("#content table")];if(!tables.length)return alert("Aucun tableau à exporter sur cette page.");
 const rows=[];tables.forEach((t,idx)=>{rows.push(["Tableau "+(idx+1)]);t.querySelectorAll("tr").forEach(tr=>rows.push([...tr.children].map(c=>c.innerText.trim())));rows.push([])});
 const csv="\uFEFF"+rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(";")).join("\r\n");
 const blob=new Blob([csv],{type:"text/csv;charset=utf-8"}),a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="la-reference-"+document.querySelector("#pageTitle")?.textContent.toLowerCase().replace(/[^a-z0-9]+/g,"-")+".csv";a.click();URL.revokeObjectURL(a.href);
}
function exportCurrentPDF(){printCurrentPage();}

function pageShell(title,sub,button,onclick,body){return `<div class="page"><div class="page-head"><div><h2>${title}</h2><p>${sub}</p></div>${button?`<button class="btn primary" onclick="${onclick}">${button}</button>`:""}</div>${body}</div>`}
function stat(label,value){return `<div class="card"><div class="muted">${label}</div><div class="metric">${value}</div></div>`}
pages={
 groups:()=>groupsPage(),
 edition:()=>classEditionPage(),
 dashboard:()=>currentProfile?.role==="parent"?parentPortalPage():`<div class="page"><div class="page-head"><div><h2>Bienvenue dans LA RÉFÉRENCE</h2><p>Centre de contrôle de votre établissement.</p></div></div><section class="accueil-hero" role="img" aria-label="Élèves filles et garçons et équipe pédagogique du Groupe Scolaire LA RÉFÉRENCE"><div class="accueil-hero-content"><div class="accueil-kicker">GROUPE SCOLAIRE</div><h1>LA RÉFÉRENCE</h1><h2>Discipline · Travail · Réussite</h2><p>Ensemble pour une éducation de qualité</p><div class="accueil-pills"><span>Excellence</span><span>Éducation</span><span>Avenir</span></div><div class="three-cs" aria-label="Les trois C"><div class="three-cs-title">LES 3C</div><div class="three-cs-words"><span>Communication</span><span>Concertation</span><span>Consensus</span></div></div></div><div class="accueil-hero-footer">Former aujourd’hui les leaders de demain</div></section>${liveMode?`<div class="notice">Connexion sécurisée active · ${esc(currentProfile?.role||"Utilisateur")} · données consultées depuis Supabase</div>`:`<div class="notice">Mode local de démonstration — aucune connexion à la base de données.</div>`}<div class="cards">${stat("Élèves",db.students.length)}${stat("Enseignants",db.teachers.length)}${stat("Classes",db.classes.length)}${stat("Paiements",db.payments.length)}</div><div class="dashboard-grid"><div class="card"><h3>Fonctionnalités</h3><p>Gérez les élèves, enseignants, classes, notes, paiements, présences, parents et rapports depuis cette interface.</p><div class="notice">Les données affichées proviennent de Supabase et sont filtrées selon l’établissement sélectionné.</div></div><div class="card"><h3>État</h3><p>🟢 Interface opérationnelle</p><p>🔐 Session sécurisée Supabase</p><p>📱 Compatible téléphone</p></div></div><div class="footer-note">LA RÉFÉRENCE — Gestion scolaire</div></div>`,
 students:()=>studentsPage(),
 bulletins:()=>bulletinsPage(),
 cards:()=>cardsPage(),
 teachers:()=>listPage("Enseignants","Gestion du personnel enseignant","Ajouter un enseignant","teacher",db.teachers,["Matricule","Nom","Matière","Téléphone"]),
 classes:()=>listPage("Classes","Classes et niveaux","Ajouter une classe","class",db.classes,["Classe","Niveau","Capacité"]),
 parents:()=>currentProfile?.role==="parent"?parentPortalPage():parentContactsPage(),
 payments:()=>paymentsPage(),
 "finance-movements":()=>financeMovementsPage(),
 grades:()=>pedagogicGridPage("class"),
 "ped-assign-teachers":()=>pedagogicAssignmentsPage("teachers"),
 "ped-assign-subjects":()=>pedagogicAssignmentsPage("subjects"),
 "ped-interrogations":()=>interrogationEntryPage(),
 "ped-student-averages":()=>pedagogicGridPage("student"),
 "ped-subject-averages":()=>pedagogicGridPage("subject"),
 "ped-term-averages":()=>pedagogySessionAveragesPage(), "ped-statistics":()=>pedagogyClassStatsPage(), "ped-statistics":()=>pedagogyClassStatsPage(),
 "ped-annual":()=>pedagogicAveragePage("annual"),
 "edition-list":()=>editionRosterPage(),
 "edition-grades":()=>editionGradeSheetPage(),
 "edition-debtors":()=>editionDebtorsPage(),
 "edition-em-list":()=>editionEducMasterListPage(),
 "edition-em-notes":()=>editionEducMasterNotesPage(),
 attendance:()=>attendancePage(),
 reports:()=>pageShell("Rapports","Synthèse de l'établissement","","",`<div class="cards">${stat("Total élèves",db.students.length)}${stat("Total enseignants",db.teachers.length)}${stat("Total classes",db.classes.length)}${stat("Paiements enregistrés",db.payments.length)}</div><div class="card" style="margin-top:15px"><h3>Exporter les données</h3><p class="muted">Téléchargez une copie JSON de la base locale pour sauvegarde.</p><button class="btn primary" onclick="exportData()">Exporter la sauvegarde</button></div>`),
 schedule:()=>schedulePage(),
 access:()=>accessPage(),
 "recycle-bin":()=>recycleBinPage(),
 hr:()=>hrPage(),
 educmaster:()=>educMasterPage(),
 settings:()=>{const s=currentSite()||{};return pageShell("Paramètres","Informations de l'établissement sélectionné","Enregistrer","saveSettings",`<div class="card"><div class="form-grid"><label>Nom de l'établissement<input id="setSchool" value="${esc(s.nom||db.settings.school)}"></label><label>Directeur<input id="setDirector" value="${esc(s.directeur||db.settings.director)}"></label><label>Téléphone<input id="setPhone" value="${esc(s.telephone||db.settings.phone)}"></label><label>Adresse<input id="setAddress" value="${esc(s.adresse||db.settings.address)}"></label></div></div>`) }
};
function recycleBinPage(){return pageShell("Corbeille générale","Restauration des notes et présences archivées — accès administrateur général","Actualiser","refreshRecycleBin()",'<div id="recycleBinContent" class="notice">Chargement de la corbeille…</div>');}
async function refreshRecycleBin(){
 if(currentProfile?.role!=="administrateur_general")return;
 const target=document.getElementById("recycleBinContent");if(!target)return;
 const {data,error}=await supabaseClient.from("corbeille_generale").select("id,table_origine,enregistrement_id,donnees,supprime_le,restaure_le,purge_le").eq("etablissement_id",activeSiteId).is("restaure_le",null).is("purge_le",null).order("supprime_le",{ascending:false});
 if(error){target.innerHTML=`Impossible de charger la corbeille : ${esc(error.message)}`;return;}
 const rows=(data||[]).map(x=>{const d=x.donnees||{};const label=x.table_origine==="notes"?`Note de l’élève #${d.eleve_id} — ${d.note??""}/20`:`Présence de l’élève #${d.eleve_id} — ${d.statut||""} (${d.date_presence||""})`;return `<tr><td>${esc(x.table_origine)}</td><td>${esc(label)}</td><td>${new Date(x.supprime_le).toLocaleString("fr-FR")}</td><td><button class="btn primary" onclick="restoreRecycleItem('${x.id}')">Restaurer</button> <button class="btn danger" onclick="purgeRecycleItem('${x.id}')">Supprimer définitivement</button></td></tr>`}).join("");
 target.innerHTML=`<div class="notice">Les notes et présences archivées sont conservées ici. Les autres catégories (élèves, personnel, classes, paiements et reçus) ne sont pas encore prises en charge par cette corbeille.</div><div class="table-wrap"><table class="table"><thead><tr><th>Type</th><th>Élément</th><th>Date d’archivage</th><th>Actions</th></tr></thead><tbody>${rows||'<tr><td colspan="4" class="empty">Aucun élément archivé.</td></tr>'}</tbody></table></div>`;
}
async function restoreRecycleItem(id){if(currentProfile?.role!=="administrateur_general")return alert("Accès réservé à l’administrateur général.");if(!confirm("Restaurer cet élément ?"))return;const {error}=await supabaseClient.rpc("corbeille_restaurer",{p_corbeille_id:id});if(error){notifyError("Restauration",error);return;}await loadLiveData();showPage("recycle-bin");}
async function purgeRecycleItem(id){if(currentProfile?.role!=="administrateur_general")return alert("Accès réservé à l’administrateur général.");if(!confirm("Suppression définitive irréversible. Confirmez-vous ?"))return;const {error}=await supabaseClient.rpc("corbeille_purger",{p_corbeille_id:id});if(error){notifyError("Suppression définitive",error);return;}showPage("recycle-bin");}

function parentPortalPage(){
 const p=liveParentPortal||{parent:null,enfants:[]};
 const periodKey=v=>{const x=String(v||"").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase().replace(/\\s+/g," ").trim();if(x.includes("1")||x.includes("premier"))return "1er trimestre";if(x.includes("2")||x.includes("deux"))return "2e trimestre";if(x.includes("3")||x.includes("trois"))return "3e trimestre";return String(v||"Période non précisée").trim();};
 const periods=["1er trimestre","2e trimestre","3e trimestre"];
 const fmtNote=v=>v===null||v===undefined||v===""?"Indisponible pour le moment":String(v).replace(".",",")+"/20";
 const children=(p.enfants||[]).map(e=>{
  const allGrades=e.notes||[];
  const subjects=[...new Set(allGrades.map(n=>String(n.matiere||"Matière")))].sort((a,b)=>a.localeCompare(b,"fr"));
  const gradeSections=periods.map(period=>{
   const rows=subjects.map(subject=>{
    const g=allGrades.find(n=>periodKey(n.periode)===period&&String(n.matiere||"Matière")===subject);
    const ev=g?.evaluations||{};
    return `<tr><td>${esc(subject)}</td><td>${fmtNote(ev.interrogation)}</td><td>${fmtNote(ev.devoir1)}</td><td>${fmtNote(ev.devoir2)}</td></tr>`;
   }).join("");
   return `<h4 style="margin-top:16px">${esc(period)}</h4><div class="table-wrap"><table class="table"><thead><tr><th>Matière</th><th>Moyenne d'interrogation</th><th>Premier devoir</th><th>Deuxième devoir</th></tr></thead><tbody>${rows||'<tr><td colspan="4" class="empty">Indisponible pour le moment</td></tr>'}</tbody></table></div>`;
  }).join("");
  const bulletins=(e.bulletins||[]).map(b=>{
   const content=b.contenu_public||{}, mats=Array.isArray(content.matieres)?content.matieres:[];
   const detail=mats.length?`<div class="table-wrap"><table class="table"><thead><tr><th>Matière</th><th>Moyenne</th><th>Coefficient</th><th>Résultat</th></tr></thead><tbody>${mats.map(m=>`<tr><td>${esc(m.matiere||m.nom||"")}</td><td>${esc(m.moyenne??m.note??"—")}</td><td>${esc(m.coefficient??"—")}</td><td>${esc(m.appreciation||"—")}</td></tr>`).join("")}</tbody></table></div>`:'<p class="muted">Le détail du bulletin est enregistré. Contactez le secrétariat pour obtenir une copie imprimée.</p>';
   return `<details class="card" style="margin:10px 0"><summary><b>${esc(b.periode)}</b> — Moyenne : ${b.moyenne_generale===null?"—":esc(b.moyenne_generale)+"/20"} — ${esc(b.appreciation||"")}</summary><p>Rang : ${b.rang?esc(b.rang):"Non renseigné"}</p>${detail}</details>`;
  }).join("");
  const fees=(e.echeances||[]).map(x=>`<tr><td>${esc(x.tranche)} · ${esc(x.libelle||"")}</td><td>${x.date?new Date(x.date+"T00:00:00").toLocaleDateString("fr-FR"):"À l'inscription"}</td><td>${Number(x.net||0).toLocaleString("fr-FR")} F</td><td>${Number(x.paye||0).toLocaleString("fr-FR")} F</td><td><b>${Number(x.reste||0).toLocaleString("fr-FR")} F</b></td></tr>`).join("");
  const today=new Date();today.setHours(0,0,0,0);
  const outstanding=(e.echeances||[]).filter(x=>Number(x.reste||0)>0&&(!x.date||new Date(x.date+'T00:00:00')<=today)).sort((a,b)=>Number(a.numero_tranche||String(a.tranche||'').match(/\d+/)?.[0]||0)-Number(b.numero_tranche||String(b.tranche||'').match(/\d+/)?.[0]||0));
  let paymentNotice='';
  if(!outstanding.length){
   paymentNotice='<div class="notice" style="border-left:5px solid #16803c"><b>Merci beaucoup !</b> Les échéances arrivées à terme sont réglées. Nous vous remercions pour votre ponctualité et votre confiance.</div>';
  }else{
   const last=outstanding[outstanding.length-1],n=Number(last.numero_tranche||String(last.tranche||'').match(/\d+/)?.[0]||0),next=(e.echeances||[]).find(x=>Number(x.numero_tranche||String(x.tranche||'').match(/\d+/)?.[0]||0)===n+1);
   const arrears=outstanding.reduce((sum,x)=>sum+Number(x.reste||0),0),due=last.date?new Date(last.date+'T00:00:00'):null,cut11=due?new Date(due.getFullYear(),due.getMonth()+1,11):null,after11=!!(cut11&&today>=cut11),nextBalance=after11?Number(next?.reste||0):0,amount=arrears+nextBalance;
   const detail=outstanding.map(x=>'<li>'+esc(x.libelle||('Tranche '+x.numero_tranche))+ ' : reste '+Number(x.reste||0).toLocaleString('fr-FR')+' FCFA</li>').join('');
   const rule='À partir du 05 du mois suivant l’échéance, le renvoi est applicable jusqu’à régularisation. À partir du 11, le parent doit également régler la tranche suivante avant la reprise des cours.';
   paymentNotice='<div class="notice" style="border-left:5px solid #b45309"><b>AVIS DE PAIEMENT — CUMUL DES TRANCHES ÉCHUES (jusqu’à la '+n+'ème tranche)</b><ul style="margin:8px 0 8px 18px">'+detail+'</ul><b>Total des restes échus : '+arrears.toLocaleString('fr-FR')+' FCFA</b>'+(after11&&next?'<br>Tranche suivante à régler : <b>'+nextBalance.toLocaleString('fr-FR')+' FCFA</b>':'')+'<br><b>Total à régler maintenant : '+amount.toLocaleString('fr-FR')+' FCFA</b><p>'+rule+'</p></div>';
  }
  const pres=(e.presences||[]).map(x=>`<tr><td>${x.date?new Date(x.date+"T00:00:00").toLocaleDateString("fr-FR"):"—"}</td><td>${esc(x.statut)}</td><td>${esc(x.motif||"—")}</td></tr>`).join("");
  return `<section class="card" style="margin-top:16px"><h3>${esc(e.nom)} ${esc(e.prenoms)}</h3><p class="muted">${esc(e.etablissement||"")} · ${esc(e.classe||"Classe non affectée")} · Matricule ${esc(e.matricule||"—")} · Numéro EducMaster ${esc(e.numero_educmaster||"—")}</p><h4>Notes scolaires par matière et par trimestre</h4>${gradeSections}<h4 style="margin-top:20px">Bulletins disponibles</h4>${bulletins||'<p class="empty">Aucun bulletin n’est encore disponible.</p>'}<h4 style="margin-top:18px">Avis et situation de paiement</h4>${paymentNotice}<h4 style="margin-top:18px">Situation de scolarité</h4><div class="table-wrap"><table class="table"><thead><tr><th>Tranche</th><th>Échéance</th><th>Net dû</th><th>Payé</th><th>Reste</th></tr></thead><tbody>${fees||'<tr><td colspan="5" class="empty">Aucun échéancier disponible.</td></tr>'}</tbody></table></div><h4 style="margin-top:18px">Présences récentes</h4><div class="table-wrap"><table class="table"><thead><tr><th>Date</th><th>Statut</th><th>Motif</th></tr></thead><tbody>${pres||'<tr><td colspan="3" class="empty">Aucune présence enregistrée.</td></tr>'}</tbody></table></div></section>`;
 }).join("");
 const contacts=(p.contacts||[]).map(c=>`<tr><td>${esc(c.fonction||"Administration")}</td><td>${esc(c.nom||"")}</td><td>${esc(c.telephone||"Non renseigné")}</td></tr>`).join("");
 return pageShell("Espace parents","Consultation privée des notes, bulletins et de la scolarité","Actualiser","refreshParentPortal()",`<div class="notice">Bienvenue ${esc([p.parent?.nom,p.parent?.prenoms].filter(Boolean).join(" ")||"")}. Vous consultez uniquement les dossiers des enfants associés à votre compte.</div>${children||'<div class="card"><p>Aucun enfant n’est encore associé à ce compte. Contactez le secrétariat de l’établissement.</p></div>'}<section class="card" style="margin-top:16px"><h3>Contacts de l’administration</h3><p class="muted">Pour joindre la direction et les services de l’établissement.</p><div class="table-wrap"><table class="table"><thead><tr><th>Fonction</th><th>Nom</th><th>Téléphone</th></tr></thead><tbody>${contacts||'<tr><td colspan="3">Les contacts ne sont pas encore renseignés par l’administration.</td></tr>'}</tbody></table></div></section>`);
}
async function refreshParentPortal(){const {data,error}=await supabaseClient.rpc("portail_parent_donnees");if(error){notifyError("Actualisation de l'espace parents",error);return;}liveParentPortal=data||{parent:null,enfants:[]};showPage("dashboard");}

function hrPersonName(id){const p=liveHR.personnel.find(x=>Number(x.id)===Number(id));return p?[p.nom,p.prenoms].filter(Boolean).join(" "):"Personnel #"+id;}
function hrPage(){
 const fmt=n=>Number(n||0).toLocaleString("fr-FR");
 const staff=liveHR.personnel.map(p=>`<tr><td>${esc(p.matricule||"—")}</td><td>${esc(p.nom)} ${esc(p.prenoms)}</td><td>${esc(p.fonction)}</td><td>${esc(p.telephone||"—")}</td><td>${esc(p.mode_remuneration)}</td><td>${esc(p.statut)}</td></tr>`).join("");
 const payroll=liveHR.paies.map(p=>`<tr><td>${esc(hrPersonName(p.personnel_id))}</td><td>${new Date(p.periode+"T00:00:00").toLocaleDateString("fr-FR",{month:"long",year:"numeric"})}</td><td>${fmt(p.net_a_payer)} F</td><td>${fmt(p.montant_paye)} F</td><td>${esc(p.statut)}</td><td>${p.statut==="paye"?`<button class="btn light" onclick="printPayrollSlip(${p.id})">Imprimer</button>`:`<button class="btn light" onclick="markPayrollPaid(${p.id})">Marquer payée</button>`}</td></tr>`).join("");
 const abs=liveHR.absences.map(a=>`<tr><td>${esc(hrPersonName(a.personnel_id))}</td><td>${esc(a.type_absence)}</td><td>${new Date(a.date_debut).toLocaleDateString("fr-FR")}</td><td>${a.date_fin?new Date(a.date_fin).toLocaleDateString("fr-FR"):"—"}</td><td>${esc(a.statut)}</td><td>${esc(a.motif||"")}</td><td>${a.statut==="en_attente"?`<button class="btn light" onclick="reviewHRAbsence(${a.id},'approuvee')">Approuver</button> <button class="btn danger" onclick="reviewHRAbsence(${a.id},'refusee')">Refuser</button>`:"—"}</td></tr>`).join("");
 const apps=liveHR.candidatures.map(a=>`<tr><td>${esc(a.nom)} ${esc(a.prenoms)}</td><td>${esc(a.poste_souhaite)}</td><td>${esc(a.telephone||"—")}</td><td><select onchange="updateCandidateStatus(${a.id},this.value)">${["nouveau","a_etudier","entretien","attente","accepte","refuse"].map(v=>`<option value="${v}" ${a.statut===v?"selected":""}>${v.replaceAll("_"," ")}</option>`).join("")}</select></td><td>${a.statut==="accepte"?"Converti si besoin":`<button class="btn light" onclick="convertCandidate(${a.id})">Créer le dossier du personnel</button>`}</td></tr>`).join("");
 return pageShell("Gestion du personnel et RH","Dossiers du personnel, contrats, vacations, paies, avances, absences et recrutement","Actualiser","refreshHR()",`<div class="cards">${stat("Personnel actif",liveHR.personnel.filter(x=>x.statut==="actif").length)}${stat("Candidatures",liveHR.candidatures.length)}${stat("Absences en attente",liveHR.absences.filter(x=>x.statut==="en_attente").length)}${stat("Paies à régler",liveHR.paies.filter(x=>x.statut!=="paye").length)}</div>
 <div class="card" style="margin-top:15px"><div class="toolbar"><h3>Dossiers du personnel</h3><button class="btn primary" onclick="openHRForm('personnel')">Ajouter un membre du personnel</button></div><div class="table-wrap"><table class="table"><thead><tr><th>Matricule</th><th>Nom</th><th>Fonction</th><th>Téléphone</th><th>Rémunération</th><th>Statut</th></tr></thead><tbody>${staff||`<tr><td colspan="6" class="empty">Aucun dossier du personnel dans cet établissement.</td></tr>`}</tbody></table></div></div>
 <div class="card" style="margin-top:15px"><div class="toolbar"><h3>Recrutement et candidatures</h3><button class="btn primary" onclick="openHRForm('candidature')">Nouvelle candidature</button></div><div class="table-wrap"><table class="table"><thead><tr><th>Candidat</th><th>Poste</th><th>Téléphone</th><th>Statut</th><th>Action</th></tr></thead><tbody>${apps||`<tr><td colspan="5" class="empty">Aucune candidature.</td></tr>`}</tbody></table></div></div>
 <div class="card" style="margin-top:15px"><div class="toolbar"><h3>Contrats et rémunérations</h3><button class="btn light" onclick="openHRForm('contrat')">Ajouter un contrat</button><button class="btn light" onclick="openHRForm('vacation')">Saisir une vacation</button><button class="btn light" onclick="openHRForm('paie')">Préparer une paie</button></div><div class="table-wrap"><table class="table"><thead><tr><th>Personnel</th><th>Période</th><th>Net à payer</th><th>Versé</th><th>État</th><th>Action</th></tr></thead><tbody>${payroll||`<tr><td colspan="6" class="empty">Aucune paie préparée.</td></tr>`}</tbody></table></div></div>
 <div class="card" style="margin-top:15px"><div class="toolbar"><h3>Congés, absences et permissions</h3><button class="btn primary" onclick="openHRForm('absence')">Enregistrer une absence / permission</button></div><div class="table-wrap"><table class="table"><thead><tr><th>Personnel</th><th>Type</th><th>Début</th><th>Fin</th><th>Statut</th><th>Motif</th><th>Décision</th></tr></thead><tbody>${abs||`<tr><td colspan="7" class="empty">Aucune absence enregistrée.</td></tr>`}</tbody></table></div></div>
 <div class="card" style="margin-top:15px"><div class="toolbar"><h3>Avances et prêts</h3><button class="btn light" onclick="openHRForm('avance')">Enregistrer une avance / un prêt</button></div><div class="table-wrap"><table class="table"><thead><tr><th>Personnel</th><th>Type</th><th>Montant initial</th><th>Reste</th><th>Mensualité</th><th>Statut</th><th>Action</th></tr></thead><tbody>${liveHR.avances.map(a=>`<tr><td>${esc(hrPersonName(a.personnel_id))}</td><td>${esc(a.type_operation)}</td><td>${fmt(a.montant_initial)} F</td><td>${fmt(a.montant_restant)} F</td><td>${fmt(a.mensualite_prevue)} F</td><td>${esc(a.statut)}</td><td>${Number(a.montant_restant)>0?`<button class="btn light" onclick="openAdvanceRepayment(${a.id})">Rembourser</button>`:"Soldé"}</td></tr>`).join("")||`<tr><td colspan="7" class="empty">Aucune avance ou prêt.</td></tr>`}</tbody></table></div></div>`);
}
async function refreshHR(){await loadLiveData();showPage("hr")}
function openHRForm(type){
 const people=liveHR.personnel.map(p=>`<option value="${p.id}">${esc(p.nom)} ${esc(p.prenoms)} · ${esc(p.fonction)}</option>`).join("");
 const forms={
 personnel:`<div class="form-grid"><label>Nom<input id="hrNom" required></label><label>Prénoms<input id="hrPrenom" required></label><label>Fonction<input id="hrFonction" required></label><label>Téléphone<input id="hrPhone"></label><label>E-mail<input id="hrEmail" type="email"></label><label>Date de recrutement<input id="hrRecruit" type="date"></label><label>Mode de rémunération<select id="hrMode"><option value="mensuel">Mensuel</option><option value="vacation">Vacation</option><option value="mixte">Mixte</option></select></label></div>`,
 candidature:`<div class="form-grid"><label>Nom<input id="hrNom" required></label><label>Prénoms<input id="hrPrenom" required></label><label>Poste souhaité<input id="hrFonction" required></label><label>Téléphone<input id="hrPhone"></label><label>E-mail<input id="hrEmail" type="email"></label><label class="full">Expérience<textarea id="hrExperience"></textarea></label></div>`,
 contrat:`<div class="form-grid"><label>Personnel<select id="hrPerson">${people}</select></label><label>Type de contrat<input id="hrContractType" value="CDD"></label><label>Début<input id="hrStart" type="date" required></label><label>Fin (facultatif)<input id="hrEnd" type="date"></label><label>Salaire de base (FCFA)<input id="hrSalary" type="number" min="0" value="0"></label></div>`,
 vacation:`<div class="form-grid"><label>Personnel<select id="hrPerson">${people}</select></label><label>Date<input id="hrDate" type="date" value="${new Date().toISOString().slice(0,10)}"></label><label>Description<input id="hrDescription"></label><label>Quantité<input id="hrQty" type="number" min="0.01" step="0.01" value="1"></label><label>Unité<select id="hrUnit"><option value="heure">Heure</option><option value="cours">Cours</option><option value="jour">Jour</option></select></label><label>Tarif unitaire (FCFA)<input id="hrRate" type="number" min="0" value="0"></label></div>`,
 paie:`<div class="form-grid"><label>Personnel<select id="hrPerson">${people}</select></label><label>Période (1er du mois)<input id="hrPeriod" type="date" value="${new Date().toISOString().slice(0,7)}-01"></label><label>Salaire de base<input id="hrSalary" type="number" min="0" value="0"></label><label>Primes<input id="hrBonus" type="number" min="0" value="0"></label><label>Vacations<input id="hrVacation" type="number" min="0" value="0"></label><label>Retenues<input id="hrDeduct" type="number" min="0" value="0"></label></div>`,
 absence:`<div class="form-grid"><label>Personnel<select id="hrPerson">${people}</select></label><label>Type<select id="hrAbsType"><option value="conge">Congé</option><option value="maladie">Maladie</option><option value="permission">Permission</option><option value="sortie">Sortie</option><option value="absence">Absence</option></select></label><label>Début<input id="hrAbsStart" type="datetime-local" required></label><label>Fin<input id="hrAbsEnd" type="datetime-local"></label><label class="full">Motif<textarea id="hrAbsReason"></textarea></label></div>`,
 avance:`<div class="form-grid"><label>Personnel<select id="hrPerson">${people}</select></label><label>Type<select id="hrAdvanceType"><option value="avance">Avance</option><option value="pret">Prêt</option></select></label><label>Montant initial<input id="hrAmount" type="number" min="1"></label><label>Mensualité prévue<input id="hrMonthly" type="number" min="1"></label><label>Date d'accord<input id="hrDate" type="date" value="${new Date().toISOString().slice(0,10)}"></label><label class="full">Motif<textarea id="hrReason"></textarea></label></div>`
 };
 if(!liveHR.personnel.length&&!['personnel','candidature'].includes(type))return alert("Ajoutez d'abord un membre du personnel.");
 document.getElementById("modalTitle").textContent=({personnel:"Nouveau dossier du personnel",candidature:"Nouvelle candidature",contrat:"Nouveau contrat",vacation:"Prestation / vacation",paie:"Préparer une paie",absence:"Absence ou permission",avance:"Avance ou prêt"})[type];
 document.getElementById("modalBody").innerHTML=forms[type]+`<button class="btn primary" onclick="saveHRRecord('${type}')">Enregistrer</button>`;document.getElementById("modal").classList.remove("hidden");
}
async function saveHRRecord(type){
 const site=activeSiteId;let table,payload;
 if(type==='personnel'){table='personnel';payload={etablissement_id:site,nom:val('hrNom').trim(),prenoms:val('hrPrenom').trim(),fonction:val('hrFonction').trim(),telephone:val('hrPhone')||null,email:val('hrEmail')||null,date_recrutement:val('hrRecruit')||null,mode_remuneration:val('hrMode'),statut:'actif'};}
 if(type==='candidature'){table='candidatures_personnel';payload={etablissement_id:site,nom:val('hrNom').trim(),prenoms:val('hrPrenom').trim(),poste_souhaite:val('hrFonction').trim(),telephone:val('hrPhone')||null,email:val('hrEmail')||null,experience:val('hrExperience')||null,diplomes:{},statut:'nouveau'};}
 if(type==='contrat'){table='contrats_personnel';payload={etablissement_id:site,personnel_id:Number(val('hrPerson')),type_contrat:val('hrContractType'),date_debut:val('hrStart'),date_fin:val('hrEnd')||null,salaire_base:Number(val('hrSalary')),devise:'FCFA',actif:true};}
 if(type==='vacation'){const q=Number(val('hrQty')),rate=Number(val('hrRate'));table='prestations_vacations';payload={etablissement_id:site,personnel_id:Number(val('hrPerson')),date_prestation:val('hrDate'),description:val('hrDescription')||null,quantite:q,unite:val('hrUnit'),tarif_unitaire:rate,montant_total:q*rate,statut:'en_attente'};}
 if(type==='paie'){const base=Number(val('hrSalary')),bonus=Number(val('hrBonus')),vac=Number(val('hrVacation')),ded=Number(val('hrDeduct'));if(base+bonus+vac<ded)return alert('Les retenues dépassent la rémunération brute.');table='paies_personnel';payload={etablissement_id:site,personnel_id:Number(val('hrPerson')),periode:val('hrPeriod'),salaire_base:base,total_primes:bonus,total_vacations:vac,total_retenues:ded,net_a_payer:base+bonus+vac-ded,montant_paye:0,statut:'a_payer'};}
 if(type==='absence'){table='absences_personnel';const {data:u}=await supabaseClient.auth.getUser();payload={etablissement_id:site,personnel_id:Number(val('hrPerson')),type_absence:val('hrAbsType'),date_debut:new Date(val('hrAbsStart')).toISOString(),date_fin:val('hrAbsEnd')?new Date(val('hrAbsEnd')).toISOString():null,motif:val('hrAbsReason')||null,statut:'en_attente',demande_par:u.user.id};}
 if(type==='avance'){const amount=Number(val('hrAmount'));table='avances_prets_personnel';const {data:u}=await supabaseClient.auth.getUser();payload={etablissement_id:site,personnel_id:Number(val('hrPerson')),type_operation:val('hrAdvanceType'),montant_initial:amount,montant_restant:amount,date_accord:val('hrDate'),mensualite_prevue:Number(val('hrMonthly')),motif:val('hrReason')||null,autorise_par:u.user.id,statut:'en_cours'};}
 if(!payload||Object.values(payload).some(v=>v===undefined)||!site)return alert('Vérifiez les champs obligatoires.');
 if(['personnel','candidature'].includes(type)&&(!payload.nom||!payload.prenoms))return alert('Nom et prénoms obligatoires.');
 const {error}=await supabaseClient.from(table).insert(payload);if(error){notifyError('Enregistrement RH',error);return;}
 closeModal();await loadLiveData();showPage('hr');alert('Enregistrement effectué.');
}
async function reviewHRAbsence(id,status){const {data:u}=await supabaseClient.auth.getUser();if(!confirm("Confirmer cette décision ?"))return;const {error}=await supabaseClient.from("absences_personnel").update({statut,validee_par:u.user.id}).eq("id",id);if(error){notifyError("Validation absence",error);return;}await refreshHR();}
async function markPayrollPaid(id){const p=liveHR.paies.find(x=>Number(x.id)===Number(id));if(!p)return;const rest=Number(p.net_a_payer)-Number(p.montant_paye);if(rest<=0)return; if(!confirm(`Confirmer le règlement de ${rest.toLocaleString("fr-FR")} FCFA ?`))return;const ref="RH-"+new Date().toISOString().slice(0,10).replaceAll("-","")+"-"+Math.random().toString(36).slice(2,8).toUpperCase();const {error}=await supabaseClient.from("paies_personnel").update({montant_paye:p.net_a_payer,date_paiement:new Date().toISOString().slice(0,10),statut:"paye",reference:ref}).eq("id",id);if(error){notifyError("Règlement de paie",error);return;}await refreshHR();alert("Paie enregistrée comme réglée. Référence : "+ref);}
function openAdvanceRepayment(id){const a=liveHR.avances.find(x=>Number(x.id)===Number(id));if(!a)return;document.getElementById("modalTitle").textContent="Remboursement avance / prêt";document.getElementById("modalBody").innerHTML=`<p>Solde restant : <b>${Number(a.montant_restant).toLocaleString("fr-FR")} FCFA</b></p><label>Montant remboursé<input id="hrRepayAmount" type="number" min="1" max="${a.montant_restant}" value="${Math.min(Number(a.mensualite_prevue),Number(a.montant_restant))}"></label><label>Référence facultative<input id="hrRepayRef"></label><button class="btn primary" onclick="submitAdvanceRepayment(${id})">Enregistrer</button>`;document.getElementById("modal").classList.remove("hidden");}
async function submitAdvanceRepayment(id){const amount=Number(val("hrRepayAmount"));if(amount<=0)return alert("Montant invalide.");const {data,error}=await supabaseClient.rpc("enregistrer_remboursement_avance",{p_avance_id:Number(id),p_montant:amount,p_reference:val("hrRepayRef")||null});if(error){notifyError("Remboursement refusé",error);return;}closeModal();await refreshHR();alert("Solde restant : "+Number(data).toLocaleString("fr-FR")+" FCFA.");}
function printPayrollSlip(id){const p=liveHR.paies.find(x=>Number(x.id)===Number(id));if(!p)return;const person=liveHR.personnel.find(x=>Number(x.id)===Number(p.personnel_id));const w=window.open("","_blank");if(!w)return alert("Autorisez les fenêtres contextuelles.");w.document.write(`<!doctype html><html lang="fr"><meta charset="utf-8"><title>Bulletin de paie</title><style>body{font-family:Arial;padding:24px}.sheet{max-width:680px;margin:auto;border:1px solid #333;padding:24px}td{padding:8px;border-bottom:1px solid #ddd}</style><div class="sheet"><h2>GROUPE SCOLAIRE LA RÉFÉRENCE</h2><h3>BULLETIN DE PAIE</h3><p>${esc(person?.nom||"")} ${esc(person?.prenoms||"")} — ${esc(person?.fonction||"")}</p><p>Période : ${new Date(p.periode+"T00:00:00").toLocaleDateString("fr-FR",{month:"long",year:"numeric"})}</p><table><tr><td>Salaire de base</td><td>${Number(p.salaire_base).toLocaleString("fr-FR")} FCFA</td></tr><tr><td>Primes</td><td>${Number(p.total_primes).toLocaleString("fr-FR")} FCFA</td></tr><tr><td>Vacations</td><td>${Number(p.total_vacations).toLocaleString("fr-FR")} FCFA</td></tr><tr><td>Retenues</td><td>${Number(p.total_retenues).toLocaleString("fr-FR")} FCFA</td></tr><tr><td><b>Net à payer</b></td><td><b>${Number(p.net_a_payer).toLocaleString("fr-FR")} FCFA</b></td></tr><tr><td>Référence</td><td>${esc(p.reference||"—")}</td></tr></table><p style="margin-top:55px">Signature et cachet</p><button onclick="print()">Imprimer</button></div></html>`);w.document.close();w.print();}
async function updateCandidateStatus(id,status){const {error}=await supabaseClient.from('candidatures_personnel').update({statut}).eq('id',id);if(error){notifyError('Mise à jour candidature',error);return;}await refreshHR();}
async function convertCandidate(id){
 const c=liveHR.candidatures.find(x=>Number(x.id)===Number(id));if(!c)return;
 if(!confirm(`Créer un dossier du personnel pour ${c.nom} ${c.prenoms} ?`))return;
 const {data,error}=await supabaseClient.from('personnel').insert({etablissement_id:activeSiteId,nom:c.nom,prenoms:c.prenoms,telephone:c.telephone,email:c.email,fonction:c.poste_souhaite,mode_remuneration:'mensuel',statut:'actif'}).select('id').single();
 if(error){notifyError('Conversion candidature',error);return;}
 const {error:updateError}=await supabaseClient.from('candidatures_personnel').update({statut:'accepte',converti_personnel_id:data.id}).eq('id',id);
 if(updateError){notifyError('Dossier créé mais candidature non mise à jour',updateError);return;}
 await refreshHR();alert('Candidat converti en dossier du personnel.');
}
function editionClassFilter(id='editionClassFilter'){
 return `<label>Établissement<input value="${esc(currentSite()?.nom||'Établissement sélectionné')}" disabled></label><label>Année scolaire<input value="${esc(currentSchoolYear())}" disabled></label><label>Classe<select id="${id}" onchange="refreshEditionView()"><option value="">Toutes les classes</option>${classSelectOptions()}</select></label>`;
}
function editionActiveStudents(classId=''){
 return db.students.filter(s=>s.status!=='ancien'&&s.status!=='exclu'&&(!classId||String(s.classId)===String(classId))).sort((a,b)=>a.name.localeCompare(b.name,'fr'));
}
function editionSexCounts(students){const girls=students.filter(s=>String(s.sex||'').toLowerCase().startsWith('f')).length;return {girls,boys:students.length-girls,total:students.length};}
function editionCsv(filename,headers,rows){const csv='\uFEFF'+[headers,...rows].map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(';')).join('\r\n');const blob=new Blob([csv],{type:'text/csv;charset=utf-8'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;a.click();URL.revokeObjectURL(a.href);}
function editionPrint(title,headers,rows,landscape=false){const choice=window.prompt('Orientation d’impression : saisissez P pour Portrait ou L pour Paysage.',landscape?'L':'P');if(choice===null)return;landscape=/^l/i.test(String(choice).trim());const w=window.open('','_blank');if(!w)return alert('Autorisez les fenêtres contextuelles pour imprimer.');const th=headers.map(x=>`<th>${esc(x)}</th>`).join(''),tr=rows.map(r=>`<tr>${r.map(v=>`<td>${esc(v??'')}</td>`).join('')}</tr>`).join('');w.document.write(`<!doctype html><html lang="fr"><meta charset="utf-8"><title>${esc(title)}</title><style>@page{size:A4 ${landscape?'landscape':'portrait'};margin:10mm}body{font:10pt Arial;color:#172338}h2,h3{text-align:center;margin:4px}.meta{margin:12px 0}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{border:1px solid #64748b;padding:5px;text-align:left}th{background:#eaf0f7}tr{break-inside:avoid}</style><h2>GROUPE SCOLAIRE LA RÉFÉRENCE</h2><h3>${esc(currentSite()?.nom||'')}</h3><h3>${esc(title)}</h3><p class="meta">Année scolaire : ${esc(currentSchoolYear())}</p><table><thead><tr>${th}</tr></thead><tbody>${tr||`<tr><td colspan="${headers.length}">Aucune donnée</td></tr>`}</tbody></table><script>window.onload=()=>setTimeout(()=>window.print(),200)<\/script></html>`);w.document.close();}
function editionRosterPage(){
 const students=editionActiveStudents(),counts=editionSexCounts(students);
 return pageShell('Liste par classe','Liste nominative filtrée par établissement, année scolaire et classe. Impression et exportation.','','',`<div class="card"><div class="form-grid">${editionClassFilter()}<label>Recherche<input id="editionSearch" type="search" placeholder="Matricule, nom, téléphone…" oninput="refreshEditionView()"></label></div><div class="cards" id="editionCounts">${stat('Nombre de filles',counts.girls)}${stat('Nombre de garçons',counts.boys)}${stat('Effectif total',counts.total)}</div><div class="toolbar"><label>Afficher<select id="editionPageSize" onchange="refreshEditionView()"><option>10</option><option>25</option><option>50</option><option value="1000">Tout</option></select></label><button class="btn light" onclick="exportEditionRoster()">Exporter</button><button class="btn light" onclick="printEditionRoster()">Imprimer</button></div><div class="table-wrap"><table class="table"><thead><tr><th>N°</th><th>Matricule</th><th>Nom & Prénoms</th><th>Sexe</th><th>Téléphone apprenant</th><th>Téléphone parent</th><th>Total dû (FCFA)</th><th>Total payé (FCFA)</th><th>Reste (FCFA)</th><th>Date d'inscription</th></tr></thead><tbody id="editionRosterRows"></tbody></table></div><p class="muted" id="editionRosterCount"></p></div>`);
}
function editionRosterRows(){const id=val('editionClassFilter'),q=val('editionSearch').toLocaleLowerCase('fr'),size=Number(val('editionPageSize')||10),yearId=activeYearId();return editionActiveStudents(id).filter(s=>{const link=liveStudentParentLinks.find(p=>String(p.eleve_id)===String(s.id)),phone=link?.parents?.telephone||'';return [s.name,s.matricule,s.phone,s.educmasterId,phone].join(' ').toLocaleLowerCase('fr').includes(q)}).slice(0,size).map((s,i)=>{const schedules=liveStudentSchedules.filter(x=>String(x.eleve_id)===String(s.id)&&(!yearId||Number(x.annee_scolaire_id)===yearId)),due=schedules.reduce((a,x)=>a+Number(x.montant_net||0),0),paid=schedules.reduce((a,x)=>a+Number(x.montant_paye||0),0),rest=schedules.reduce((a,x)=>a+Number(x.reste_a_payer||0),0),link=liveStudentParentLinks.find(p=>String(p.eleve_id)===String(s.id)),parentPhone=link?.parents?.telephone||'—';return [i+1,s.matricule||'—',s.name,s.sex||'—',s.phone||'—',parentPhone,due.toLocaleString('fr-FR'),paid.toLocaleString('fr-FR'),rest.toLocaleString('fr-FR'),s.registrationDate?new Date(s.registrationDate+'T00:00:00').toLocaleDateString('fr-FR'):'—'];});}
function refreshEditionView(){const p=document.getElementById('editionRosterRows');if(p){const rows=editionRosterRows();p.innerHTML=rows.map(r=>`<tr>${r.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')||'<tr><td colspan="10" class="empty">Aucun élève trouvé.</td></tr>';const all=editionActiveStudents(val('editionClassFilter')).filter(s=>{const link=liveStudentParentLinks.find(p=>String(p.eleve_id)===String(s.id));return [s.name,s.matricule,s.phone,s.educmasterId,link?.parents?.telephone].join(' ').toLocaleLowerCase('fr').includes(val('editionSearch').toLocaleLowerCase('fr'))});const c=editionSexCounts(all);document.getElementById('editionCounts').innerHTML=stat('Nombre de filles',c.girls)+stat('Nombre de garçons',c.boys)+stat('Effectif total',c.total);document.getElementById('editionRosterCount').textContent=`Affichage de ${rows.length} sur ${all.length} élève(s).`;}}
function exportEditionRoster(){const rows=editionRosterRows();editionCsv('LA_REFERENCE_liste_par_classe.csv',['N°','Matricule','Nom & Prénoms','Sexe','Téléphone apprenant','Téléphone parent','Total dû FCFA','Total payé FCFA','Reste FCFA','Date inscription'],rows);}
function printEditionRoster(){editionPrint('LISTE DES APPRENANTS', ['N°','Matricule','Nom & Prénoms','Sexe','Téléphone apprenant','Téléphone parent','Total dû FCFA','Total payé FCFA','Reste FCFA','Date inscription'],editionRosterRows(),false);}
function editionGradeData(){const cls=val('editionGradeClass'),period=val('editionGradePeriod')||'1er trimestre',subjectId=val('editionGradeSubject');const yearId=Number(liveYears.find(y=>y.active)?.id||liveYears[0]?.id||0);const students=editionActiveStudents(cls);const subject=liveSubjects.find(m=>String(m.id)===String(subjectId));const rows=students.map(st=>{const find=type=>db.grades.find(g=>Number(g.studentId)===Number(st.id)&&Number(g.matterId)===Number(subjectId)&&g.period===period&&(!yearId||Number(g.yearId)===yearId)&&emNorm(g.type)===emNorm(type))?.note;const inter=find('Moyenne d’interrogation'),d1=find('Premier devoir'),d2=find('Deuxième devoir'),nums=[inter,d1,d2].filter(x=>x!==undefined&&x!==null&&x!=='').map(Number),avg=nums.length===3?nums.reduce((a,b)=>a+b,0)/3:null;return {st,inter,d1,d2,avg};});return {rows,subject,period};}
function editionGradeSheetPage(){const classOpts=db.classes.slice().sort((a,b)=>String(a.name).localeCompare(String(b.name),'fr',{numeric:true})).map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('');return pageShell('Fiche de notes','Toutes les matières affectées à la classe sont proposées, même sans note déjà saisie.','','',`<div class="card"><div class="form-grid"><label>Établissement<input value="${esc(currentSite()?.nom||'')}" disabled></label><label>Année scolaire<input value="${esc(currentSchoolYear())}" disabled></label><label>Classe<select id="editionGradeClass" onchange="refreshEditionGradeSubjects()"><option value="">Choisir une classe</option>${classOpts}</select></label><label>Période<select id="editionGradePeriod" onchange="refreshEditionGradeSheet()"><option>1er trimestre</option><option>2e trimestre</option><option>3e trimestre</option><option>1er semestre</option><option>2e semestre</option></select></label><label>Matière<select id="editionGradeSubject" onchange="refreshEditionGradeSheet()"><option value="">Choisir une matière</option></select></label></div><div class="cards" id="editionGradeCounts"></div><div class="toolbar"><button class="btn light" onclick="printEditionGradeSheet()">Imprimer</button><button class="btn light" onclick="exportEditionGradeSheet()">Exporter</button></div><div class="table-wrap"><table class="table"><thead><tr><th>N°</th><th>Nom & Prénoms</th><th>Moy. interro</th><th>1er devoir</th><th>2ème devoir</th><th>Moyenne</th></tr></thead><tbody id="editionGradeRows"><tr><td colspan="6">Choisissez une matière.</td></tr></tbody></table></div></div>`);}
function refreshEditionGradeSubjects(){const cls=Number(val('editionGradeClass')),yearId=Number(liveYears.find(y=>y.active)?.id||liveYears[0]?.id||0),sel=document.getElementById('editionGradeSubject');if(!sel)return;const allAssigned=liveClassSubjects.filter(x=>Number(x.classe_id)===cls&&x.actif!==false),currentAssigned=allAssigned.filter(x=>Number(x.annee_scolaire_id)===yearId),assigned=currentAssigned.length?currentAssigned:allAssigned;const ids=[...new Set(assigned.map(x=>Number(x.matiere_id)))];sel.innerHTML='<option value="">Choisir une matière</option>'+ids.map(id=>{const m=liveSubjects.find(z=>Number(z.id)===id);return m?`<option value="${m.id}">${esc(m.nom)}</option>`:''}).join('');refreshEditionGradeSheet();}
function refreshEditionGradeSheet(){const id=val('editionGradeSubject'),body=document.getElementById('editionGradeRows');if(!body)return;const {rows,subject}=editionGradeData();if(!subject){body.innerHTML='<tr><td colspan="6">Choisissez une matière.</td></tr>';return;}body.innerHTML=rows.map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x.st.name)}</td><td>${x.inter??'—'}</td><td>${x.d1??'—'}</td><td>${x.d2??'—'}</td><td>${x.avg===null?'—':x.avg.toFixed(2)}</td></tr>`).join('');const c=editionSexCounts(rows.map(x=>x.st));document.getElementById('editionGradeCounts').innerHTML=stat('Nombre de filles',c.girls)+stat('Nombre de garçons',c.boys)+stat('Effectif total',c.total);}
function editionGradeRowsForOutput(){const {rows,subject,period}=editionGradeData();return {subject,period,rows:rows.map((x,i)=>[i+1,x.st.name,x.inter??'',x.d1??'',x.d2??'',x.avg===null?'':x.avg.toFixed(2)])};}
function printEditionGradeSheet(){const x=editionGradeRowsForOutput();if(!x.subject)return alert('Choisissez une matière.');editionPrint(`FICHE DE NOTES — ${x.subject.nom} — ${x.period}`,['N°','Nom & Prénoms','Moy. interro','1er devoir','2ème devoir','Moyenne'],x.rows);}
function exportEditionGradeSheet(){const x=editionGradeRowsForOutput();if(!x.subject)return alert('Choisissez une matière.');editionCsv('LA_REFERENCE_fiche_notes.csv',['N°','Nom & Prénoms','Moy. interro','1er devoir','2ème devoir','Moyenne'],x.rows);}
function editionDebtorsPage(){return pageShell('Liste des débiteurs par tranche','Impayés cumulés par élève : toutes les tranches échues jusqu’à la tranche sélectionnée sont additionnées.','','',`<div class="card"><div class="form-grid"><label>Établissement<input value="${esc(currentSite()?.nom||'')}" disabled></label><label>Année scolaire<input value="${esc(currentSchoolYear())}" disabled></label><label>Classe<select id="editionDebtClass" onchange="refreshEditionDebtors()"><option value="">Toutes les classes</option>${classSelectOptions()}</select></label><label>Tranche<select id="editionDebtTranche" required onchange="refreshEditionDebtors()"><option value="">Choisir obligatoirement une tranche</option>${[1,2,3,4,5,6,7].map(n=>`<option value="${n}" ${n===4?"selected":""}>${n}ème tranche — cumul des tranches échues</option>`).join('')}</select></label><label>Date de situation<input id="editionDebtAsOf" type="date" value="${new Date().toISOString().slice(0,10)}" onchange="refreshEditionDebtors()"></label><label>Recherche<input id="editionDebtSearch" oninput="refreshEditionDebtors()" placeholder="Nom ou matricule"></label></div><p class="muted">Renvoi applicable à partir du 5 du mois suivant la date limite de la tranche. À partir du 11, la reprise exige le paiement de la tranche échue et de la suivante.</p><div class="cards" id="editionDebtStats"></div><div class="toolbar"><button class="btn light" onclick="printEditionDebtors()">Imprimer A4</button><button class="btn light" onclick="exportEditionDebtors()">Exporter CSV</button></div><div class="table-wrap"><table class="table"><thead><tr><th>N°</th><th>Matricule</th><th>Nom & Prénoms</th><th>Classe</th><th>Tranche</th><th>Date limite</th><th>Net dû</th><th>Payé</th><th>Reste</th><th>Situation</th></tr></thead><tbody id="editionDebtRows"></tbody></table></div><p id="editionDebtCount" class="muted"></p></div>`);}
function editionDebtThreshold(schedule){if(!schedule.date_echeance)return null;const d=new Date(schedule.date_echeance+'T00:00:00');if(Number.isNaN(d.getTime()))return null;return d;}
function editionDebtData(){const classId=val('editionDebtClass'),tranche=Number(val('editionDebtTranche')||4),q=val('editionDebtSearch').toLocaleLowerCase('fr'),asOf=val('editionDebtAsOf')||new Date().toISOString().slice(0,10),today=new Date(asOf+'T23:59:59');const out=[];for(const st of editionActiveStudents(classId)){const schedules=liveStudentSchedules.filter(x=>String(x.eleve_id)===String(st.id)).sort((a,b)=>Number(a.numero_tranche)-Number(b.numero_tranche));const dueUnpaid=schedules.filter(e=>Number(e.numero_tranche)<=tranche&&Number(e.reste_a_payer||0)>0&&editionDebtThreshold(e)&&today>=editionDebtThreshold(e));if(!dueUnpaid.length||![st.name,st.matricule,st.educmasterId,st.class].join(' ').toLocaleLowerCase('fr').includes(q))continue;const balance=dueUnpaid.reduce((sum,e)=>sum+Number(e.reste_a_payer||0),0),latest=dueUnpaid[dueUnpaid.length-1],lastDue=editionDebtThreshold(latest),renvoiDate=new Date(lastDue.getFullYear(),lastDue.getMonth()+1,5),repriseDate=new Date(lastDue.getFullYear(),lastDue.getMonth()+1,11),reprise=today>=repriseDate,next=schedules.find(e=>Number(e.numero_tranche)===Number(latest.numero_tranche)+1),nextBalance=reprise?Math.max(0,Number(next?.reste_a_payer||0)):0;out.push({st,e:latest,balance,threshold:lastDue,dueUnpaid,reprise,renvoi:today>=renvoiDate,next,nextBalance,montantReprise:balance+nextBalance});}return out.sort((a,b)=>(a.st.class||'').localeCompare(b.st.class||'','fr',{numeric:true})||a.st.name.localeCompare(b.st.name,'fr'));}
function refreshEditionDebtors(){const body=document.getElementById('editionDebtRows');if(!body)return;const data=editionDebtData(),total=data.reduce((n,x)=>n+x.balance,0),reprise=data.filter(x=>x.reprise).length,totalReprise=data.filter(x=>x.reprise).reduce((n,x)=>n+x.montantReprise,0);body.innerHTML=data.map((x,i)=>{const tranches=x.dueUnpaid.map(e=>esc(e.libelle||('Tranche '+e.numero_tranche))).join(', '),dates=x.dueUnpaid.map(e=>e.date_echeance?new Date(e.date_echeance+'T00:00:00').toLocaleDateString('fr-FR'):'—').join(', '),due=x.dueUnpaid.reduce((n,e)=>n+Number(e.montant_net||0),0),paid=x.dueUnpaid.reduce((n,e)=>n+Number(e.montant_paye||0),0);return '<tr><td>'+(i+1)+'</td><td>'+esc(x.st.matricule||'—')+'</td><td>'+esc(x.st.name)+'</td><td>'+esc(x.st.class||'—')+'</td><td>'+tranches+'</td><td>'+dates+'</td><td>'+due.toLocaleString('fr-FR')+'</td><td>'+paid.toLocaleString('fr-FR')+'</td><td><b>'+x.balance.toLocaleString('fr-FR')+'</b></td><td><b>'+(x.reprise?'Reprise conditionnée (cumul + tranche suivante)':x.renvoi?'Renvoi applicable':'Impayé — délai de régularisation')+'</b>'+(x.reprise?'<small style="display:block">Tranche suivante : '+x.nextBalance.toLocaleString('fr-FR')+' FCFA restant<br>À régler pour reprise : '+x.montantReprise.toLocaleString('fr-FR')+' FCFA</small>':'')+'</td></tr>';}).join('')||'<tr><td colspan="10" class="empty">Aucun apprenant ne présente d’impayé sur les tranches échues jusqu’à la tranche sélectionnée.</td></tr>';document.getElementById('editionDebtStats').innerHTML=stat('Élèves débiteurs',data.length)+stat('Total cumulé restant dû',total.toLocaleString('fr-FR')+' FCFA')+stat('Reprises conditionnées',reprise)+stat('Total à régler pour reprise',totalReprise.toLocaleString('fr-FR')+' FCFA');document.getElementById('editionDebtCount').textContent=data.length+' élève(s) débiteur(s) ; les soldes de toutes les tranches échues jusqu’à la tranche sélectionnée sont cumulés.';}
function editionDebtOutput(){return editionDebtData().map((x,i)=>[i+1,x.st.matricule||'',x.st.name,x.st.class||'',x.dueUnpaid.map(e=>e.libelle||('Tranche '+e.numero_tranche)).join(' + '),x.dueUnpaid.map(e=>e.date_echeance||'').filter(Boolean).join(' ; '),x.dueUnpaid.reduce((n,e)=>n+Number(e.montant_net||0),0),x.dueUnpaid.reduce((n,e)=>n+Number(e.montant_paye||0),0),x.balance,x.reprise?'Reprise conditionnée':x.renvoi?'Renvoi applicable':'Délai de régularisation',x.reprise?x.montantReprise:'']);}
function printEditionDebtors(){editionPrint('LISTE DES DÉBITEURS — SOLDES CUMULÉS',['N°','Matricule','Nom & Prénoms','Classe','Tranches impayées cumulées','Dates limites','Net dû cumulé (FCFA)','Payé cumulé (FCFA)','Reste cumulé (FCFA)','Situation','À régler pour reprise (FCFA)'],editionDebtOutput(),false);}
function exportEditionDebtors(){editionCsv('LA_REFERENCE_debiteurs_soldes_cumules.csv',['N°','Matricule','Nom & Prénoms','Classe','Tranches impayées cumulées','Dates limites','Net dû cumulé (FCFA)','Payé cumulé (FCFA)','Reste cumulé (FCFA)','Situation','À régler pour reprise (FCFA)'],editionDebtOutput());}
function editionEducMasterListPage(){return pageShell('Liste pour EDUCMASTER','Préparer la liste nominative avec les informations des dossiers élèves. Les champs absents restent vides.','','',`<div class="card"><div class="form-grid"><label>Établissement<input value="${esc(currentSite()?.nom||'')}" disabled></label><label>Année scolaire<input value="${esc(currentSchoolYear())}" disabled></label><label>Classe<select id="emListClass" onchange="refreshEmList()">${classSelectOptions()}</select></label><label>Recherche<input id="emListSearch" oninput="refreshEmList()" placeholder="Matricule, nom…"></label></div><div class="cards" id="emListCounts"></div><div class="toolbar"><button class="btn light" onclick="printEmList()">Imprimer</button><button class="btn light" onclick="exportEmList()">Exporter Excel / CSV</button></div><div class="table-wrap"><table class="table"><thead><tr><th>N°</th><th>Matricule</th><th>Nom</th><th>Prénoms</th><th>Sexe</th><th>Date naissance</th><th>Lieu naissance</th><th>Nationalité</th><th>Contact</th><th>Option écrit</th><th>TRIM 1</th><th>TRIM 2</th><th>TRIM 3</th></tr></thead><tbody id="emListRows"></tbody></table></div></div>`);}
function emTermAverage(st,period){const yearId=activeYearId();const ns=db.grades.filter(g=>Number(g.studentId)===Number(st.id)&&(!yearId||Number(g.yearId)===yearId)&&g.period===period);if(!ns.length)return '';const byMatter=new Map();for(const g of ns){const key=g.matterId??g.matter;const arr=byMatter.get(key)||[];arr.push(g);byMatter.set(key,arr);}const avgs=[...byMatter.values()].map(a=>{const vals=a.map(x=>Number(x.note)).filter(Number.isFinite);return vals.length?vals.reduce((x,y)=>x+y,0)/vals.length:null;}).filter(x=>x!==null);return avgs.length?(avgs.reduce((x,y)=>x+y,0)/avgs.length).toFixed(2):'';}
function emListData(){const q=val('emListSearch').toLocaleLowerCase('fr');return editionActiveStudents(val('emListClass')).filter(s=>[s.name,s.matricule,s.educmasterId].join(' ').toLocaleLowerCase('fr').includes(q)).map((s,i)=>[i+1,s.educmasterId||'',s.lastName||s.name,s.firstName||'',s.sex||'',s.birthDate||'',s.birthPlace||'',s.nationality||'',s.phone||'',s.optionEcrit||'',emTermAverage(s,'1er trimestre'),emTermAverage(s,'2e trimestre'),emTermAverage(s,'3e trimestre')]);}
function refreshEmList(){const b=document.getElementById('emListRows');if(!b)return;const rows=emListData();b.innerHTML=rows.map(r=>`<tr>${r.map(v=>`<td>${esc(v||'—')}</td>`).join('')}</tr>`).join('')||'<tr><td colspan="13">Aucun élève trouvé.</td></tr>';const st=editionActiveStudents(val('emListClass'));const c=editionSexCounts(st);document.getElementById('emListCounts').innerHTML=stat('Nombre de filles',c.girls)+stat('Nombre de garçons',c.boys)+stat('Effectif total',c.total);}
function printEmList(){editionPrint('LISTE DES APPRENANTS POUR EDUCMASTER',['N°','Matricule','Nom','Prénoms','Sexe','Date naissance','Lieu naissance','Nationalité','Contact','Option écrit','TRIM 1','TRIM 2','TRIM 3'],emListData(),true);}
function exportEmList(){editionCsv('LA_REFERENCE_LISTE_EDUCMASTER.csv',['N°','Matricule','Nom','Prénoms','Sexe','Date naissance','Lieu naissance','Nationalité','Contact','Option écrit','TRIM 1','TRIM 2','TRIM 3'],emListData());}
function editionEducMasterNotesPage(){return pageShell('Remplir le modèle Excel EDUCMASTER','Importez le modèle officiel demandé par EducMaster. LA RÉFÉRENCE le remplit avec les notes déjà enregistrées dans votre gestion scolaire.','','',`
 <div class="card"><h3>1. Charger le modèle Excel officiel EducMaster</h3><div class="form-grid">
 <label>Niveau<select id="emLevel" onchange="educMasterLevelChanged()"><option value="college">Secondaire (collège / lycée)</option><option value="primaire">Primaire</option></select></label>
 <label>Classe<select id="emClass">${classSelectOptions()}</select></label>
 <label>Période<select id="emPeriod"><option>1er trimestre</option><option>2e trimestre</option><option>3e trimestre</option><option>1er semestre</option><option>2e semestre</option></select></label>
 <label>Modèle Excel demandé par EducMaster<input id="emFile" type="file" accept=".xlsx,.xls" onchange="previewEducMasterImport()"></label></div>
 <div class="notice" id="emFormatHint">Le fichier importé sert uniquement de modèle. Les notes proviennent de LA RÉFÉRENCE ; aucune note du fichier modèle ne sera importée dans la gestion.</div>
 <div id="emPreview" style="margin-top:12px"></div><div class="toolbar"><button class="btn primary" id="emExportTemplateBtn" disabled onclick="exportEducMasterTemplate()">Remplir et télécharger le modèle EducMaster</button></div></div>
 <div class="card" style="margin-top:14px"><h3>2. Contrôler les notes enregistrées dans LA RÉFÉRENCE</h3><p class="muted">Les notes déjà enregistrées dans la classe, la période et l’année sélectionnées seront utilisées pour remplir le modèle.</p></div>`);}

function emNotesData(){const classId=val('emNotesClass'),period=val('emNotesPeriod'),mid=val('emNotesSubject'),students=editionActiveStudents(classId);const rows=students.map(st=>{const find=t=>db.grades.find(g=>Number(g.studentId)===Number(st.id)&&Number(g.matterId)===Number(mid)&&g.period===period&&String(g.yearId||"")===String(selectedSchoolYearId||"")&&emNorm(g.type)===emNorm(t))?.note;const i=find('Moyenne d’interrogation'),d1=find('Premier devoir'),d2=find('Deuxième devoir'),avg=[i,d1,d2].every(x=>x!==undefined&&x!==null&&x!=='')?(Number(i)+Number(d1)+Number(d2))/3:null;const n=liveSubjects.find(m=>String(m.id)===String(mid));return {st,i,d1,d2,avg,coef:n?.coefficient||1};}).sort((a,b)=>(b.avg??-1)-(a.avg??-1));return rows.map((x,i)=>({...x,rank:x.avg===null?'—':i+1,app:x.avg===null?'':x.avg>=16?'Très bien':x.avg>=14?'Bien':x.avg>=12?'Assez bien':x.avg>=10?'Passable':'Insuffisant'}));}
function refreshEmNotes(){const b=document.getElementById('emNotesRows');if(!b)return;const mid=val('emNotesSubject');if(!mid){b.innerHTML='<tr><td colspan="10">Choisissez une matière.</td></tr>';return;}b.innerHTML=emNotesData().map(x=>`<tr><td>${esc(x.st.educmasterId||x.st.matricule||'')}</td><td>${esc(x.st.lastName||x.st.name)}</td><td>${esc(x.st.firstName||'')}</td><td>${x.i??'—'}</td><td>${x.d1??'—'}</td><td>${x.d2??'—'}</td><td>${x.avg===null?'—':x.avg.toFixed(2)}</td><td>${x.coef}</td><td>${esc(x.app)}</td><td>${x.rank}</td></tr>`).join('')||'<tr><td colspan="10">Aucun élève dans cette classe.</td></tr>';}
function printEmNotes(){if(!val('emNotesSubject'))return alert('Choisissez une matière.');const rows=emNotesData().map(x=>[x.st.educmasterId||x.st.matricule||'',x.st.lastName||x.st.name,x.st.firstName||'',x.i??'',x.d1??'',x.d2??'',x.avg===null?'':x.avg.toFixed(2),x.coef,x.app,x.rank]);editionPrint('NOTES POUR EDUCMASTER',['Matricule','Nom','Prénoms','Moy. interro','Devoir 1','Devoir 2','Moyenne','Coef','Appréciation','Rang'],rows,true);}
function exportEmNotesWorkbook(){if(!val('emNotesSubject'))return alert('Choisissez une matière.');if(!window.XLSX)return alert('Le module Excel n’est pas chargé.');const subject=liveSubjects.find(m=>String(m.id)===String(val('emNotesSubject'))),rows=emNotesData();const data=[['Matricule','Nom','Prénoms','Moy. interro','Devoir 1','Devoir 2','Moyenne','Coef','Appréciation','Rang'],...rows.map(x=>[x.st.educmasterId||x.st.matricule||'',x.st.lastName||x.st.name,x.st.firstName||'',x.i??'',x.d1??'',x.d2??'',x.avg===null?'':Number(x.avg.toFixed(2)),x.coef,x.app,x.rank])];const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(data),String(subject.nom).slice(0,31));XLSX.writeFile(wb,`LA_REFERENCE_CONTROLE_NOTES_AVANT_EDUCMASTER_${String(subject.nom).replace(/[^a-z0-9]/gi,'_')}.xlsx`);}

function institutionalDocument(kind){
 const site=currentSite()||{},schoolYear=currentSchoolYear(),school='GROUPE SCOLAIRE LA RÉFÉRENCE';
 const escH=v=>esc(String(v??''));
 const header='<div class="inst-head"><b>'+school+'</b><br>COLLÈGE LA RÉFÉRENCE • EPP LA DIFFÉRENCE • MATERNELLE LUZ-CLARITA<br>Cotonou Gbèdjromèdé • Cotonou Saint Cécile • Abomey-Calavi<br>Année scolaire : '+escH(schoolYear)+'</div>';
 if(kind==='prospectus'){
  const primary=[['Inscription/Réinscription + Assurance',2000,2000,2000,2000],['Travaux dirigés de l’année (obligatoire)',0,5000,6000,7000],['Photocopie des travaux dirigés',0,1000,1000,2000],['Écolage',50000,52000,57000,62000],['1ère tranche à l’inscription',15000,15000,15000,15000],['2ème tranche + TD + photocopies (30 octobre 2026)',7000,9000,10000,11000],['3ème tranche (30 novembre 2026)',7000,9000,10000,11000],['4ème tranche (31 décembre 2026)',7000,9000,10000,11000],['5ème tranche (31 janvier 2027)',6000,7000,9000,11000],['6ème tranche (28 février 2027)',5000,6000,7000,9000],['7ème tranche (30 mars 2027)',5000,5000,5000,5000]];
  const college=[['Inscription/Réinscription + assurance',...Array(10).fill(2000)],['Travaux dirigés de l’année',[5000,5000,5000,7000,7000,7000,8000,8000,10000,10000]],['Photocopie des travaux dirigés',[2000,2000,2000,3000,3000,3000,3000,3000,3000,3000]],['Écolage',[67000,67000,72000,77000,77000,82000,92000,97000,105000,110000]],['1ère tranche à l’inscription',[17000,17000,17000,17000,17000,17000,17000,22000,22000,22000]],['2ème tranche + TD + photocopies (30 octobre 2026)',[11000,11000,13000,14000,14000,15000,16000,17000,18000,19000]],['3ème tranche (30 novembre 2026)',[11000,11000,13000,14000,14000,15000,16000,17000,18000,19000]],['4ème tranche (31 décembre 2026)',[11000,11000,13000,14000,14000,15000,16000,17000,18000,19000]],['5ème tranche (31 janvier 2027)',[11000,11000,11000,14000,14000,15000,16000,16000,18000,19000]],['6ème tranche (28 février 2027)',[10000,10000,9000,11000,11000,11000,16000,16000,17000,18000]],['7ème tranche (30 mars 2027)',[5000,5000,5000,5000,5000,6000,8000,5000,9000,9000]]];
  const fmt=n=>n?Number(n).toLocaleString('fr-FR')+' F':'—';
  const table=(heads,rows)=>'<table><thead><tr>'+heads.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((v,i)=>'<td>'+(i?fmt(v):escH(v))+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  const pTable=table(['Classes','Maternelle','CI–CP','CE1–CE2','CM1–CM2'],primary);
  const cTable=table(['Classes','6ème','5ème','4ème','3ème','2nde ABCD/G2','2nde G1-G3','1ère ABD/G2','1ère C G1/G3','Tle ABD/G2','Tle C G1/G3'],college.map(r=>[r[0],...(Array.isArray(r[1])?r[1]:r.slice(1))]));
  return header+'<h1>FICHE DE RENSEIGNEMENTS — PROSPECTUS 2026–2027</h1><h2>Pièces à fournir</h2><p>Photocopie non légalisée de l’acte de naissance, deux photos d’identité (bijoux), bulletins antérieurs, le tout dans une chemise dossier.</p><h2>Uniformes</h2><p><b>Maternelle :</b> 2 tissus + logo : 7 000 F.</p><p><b>Primaire :</b> garçon : Lacoste (3 000 F / 3 500 F) + culotte kaki ; fille : Lacoste (3 000 F / 3 500 F) + jupe kaki.</p><p><b>Collège :</b> garçon : Lacoste (3 500 F / 4 000 F) + pantalon bleu nuit ; fille : Lacoste (3 500 F / 4 000 F) + jupe bleu nuit.</p><p>Tee-shirt de sport (primaire et collège) : 1 500 F.</p><h2>Frais de quittance des examens</h2><p>CEP : 5 000 F ; BEPC : 6 000 F ; CAP : 7 000 F ; BAC : 13 000 F ; photo numérique EducMaster : 1 000 F. Carte d’identité scolaire : 1 500 F (EPP et collège), à la charge des parents. Bulletin : 500 F (EPP). Les travaux dirigés de l’année sont obligatoires.</p><h2>Contribution scolaire — Maternelle et primaire</h2>'+pTable+'<h2>Contribution scolaire — Collège</h2>'+cTable+'<h2>Travaux dirigés obligatoires</h2><p>Du CI au CM1 : les mercredis soir ; CM2 : les samedis matin (EPP). Au collège : en semaine pour les classes intermédiaires et les samedis matin pour les classes d’examen.</p><p>500 F sont payables sur chaque tranche de contribution pour les photocopies des supports de cours distribués par les professeurs dans toutes les matières.</p><p><b>Aucune négociation ne sera acceptée concernant les frais de scolarité.</b> Toute tranche non réglée au plus tard le 05 du mois entraîne le renvoi de l’élève jusqu’à régularisation. À partir du 11 du mois, la reprise des cours est conditionnée au paiement de la tranche passée et de la suivante.</p>';
 }
 if(kind==='reglement'){
  const raw="COTONOU — RÉPUBLIQUE DU BÉNIN\n\n\n\n\n                                « Former des citoyens responsables, disciplinés\n                                et respectueux des règles de la vie en société »\n             SOMMAIRE\n\nPréambule\n\nTitre I                                                     Dispositions générales\n\nTitre II                                               Droits et devoirs des élèves\n\nTitre III                            Assiduité, scolarité et organisation du travail\n\nTitre IV                                Horaires et présence dans l'établissement\n\nTitre V                                             Tenue scolaire et présentation\n\nTitre VI                                Discipline, comportement et vie collective\n\nTitre VII               Technologies, image de l'établissement et réseaux sociaux\n\nTitre VIII                                              Sécurité et objets interdits\n\nTitre IX                   Visiteurs, parents et collaboration avec l'établissement\n\nTitre X                         Sanctions, encouragements et dispositions finales\n                                                              ❖❖❖\n\n                                                     PRÉAMBULE\n\n\nL'\n        établissement scolaire est un cadre d'éducation, d'instruction et de formation morale. Il a pour mission de former des\n        citoyens responsables, disciplinés et respectueux des règles de la vie en société.\n\nLe présent règlement intérieur est élaboré conformément aux principes régissant les établissements d'enseignement au Bénin. Il\nvise à organiser la vie scolaire, garantir la discipline, assurer la sécurité des élèves et favoriser un environnement propice aux\napprentissages.\n\nLe Collège LA RÉFÉRENCE considère que la réussite scolaire repose sur une collaboration étroite entre l'établissement, les\nélèves et leurs familles. Cette collaboration implique le respect des règles communes, la responsabilisation de chacun et\nl'adhésion aux valeurs éducatives de l'établissement.\n\nTout élève inscrit au Collège LA RÉFÉRENCE, ainsi que ses parents ou tuteurs légaux, reconnaissent avoir pris connaissance du\nprésent règlement et s'engagent à en respecter les dispositions.\n   TITRE I\n\n   DISPOSITIONS GÉNÉRALES\n\n\nART. 1     Objet du règlement intérieur\n\nLe présent règlement intérieur définit les règles relatives à l'organisation de la vie scolaire, à la discipline, à la sécurité, aux droits et\nobligations des élèves ainsi qu'aux relations entre les différents acteurs de la communauté éducative.\nIl a pour finalité de garantir un cadre favorable au travail, à l'épanouissement des élèves et à leur réussite scolaire.\n\nART. 2     Champ d'application\n\nLe présent règlement s'applique :\n   à tous les élèves régulièrement inscrits au Collège LA RÉFÉRENCE ;\n   aux parents ou représentants légaux des élèves ;\n   à toute personne intervenant dans l'établissement.\nL'inscription d'un élève vaut acceptation des dispositions du présent règlement.\n\nART. 3     Valeurs et principes fondamentaux\n\nLa vie au sein du Collège LA RÉFÉRENCE repose sur les valeurs suivantes :\n   la discipline ;\n   le respect ;\n   le travail ;\n   la responsabilité ;\n   l'honnêteté ;\n   la tolérance ;\n   l'excellence.\nChaque élève doit adopter une attitude conforme à ces valeurs, aussi bien dans l'établissement qu'à l'extérieur lorsqu'il agit au nom du\ncollège.\n\n\n\n   TITRE II\n\n   DROITS ET DEVOIRS DES ÉLÈVES\n\n\nART. 4     Droit à l'éducation\nChaque élève a droit à un enseignement de qualité, à un environnement sécurisé et à des conditions favorables à son apprentissage.\nCe droit implique également le respect des règles permettant à tous les élèves de bénéficier pleinement des enseignements.\n\nART. 5     Devoir général de respect\n\nTout élève doit respecter :\n   les enseignants ;\n   le personnel administratif et technique ;\n   ses camarades ;\n   les visiteurs ;\n   les locaux, équipements et matériels de l'établissement.\nTout comportement portant atteinte à la dignité d'une personne ou au bon fonctionnement du collège constitue une faute disciplinaire.\n\nART. 6     Respect de l'autorité scolaire\nLes élèves sont tenus de respecter les décisions et consignes données par l'administration et le personnel éducatif.\nToute contestation doit être formulée dans le calme et selon les voies prévues par l'établissement.\nLes contestations publiques, les provocations ou les comportements visant à discréditer l'autorité scolaire sont interdits.\n\n\n\n   TITRE III\n\n   ASSIDUITÉ, SCOLARITÉ ET ORGANISATION DU TRAVAIL\nART. 7    Obligation d'assiduité\nLa présence régulière aux cours, devoirs, compositions, séances de travaux dirigés et autres activités pédagogiques organisées par\nl'établissement est obligatoire.\nL'élève absent doit rattraper les cours et travaux réalisés pendant son absence.\n\nART. 8    Gestion des absences\n\nToute absence doit être justifiée par le parent ou le représentant légal.\nLes absences répétées, injustifiées ou compromettant le suivi scolaire peuvent entraîner une convocation des parents.\n\nART. 9    Ponctualité\nLa ponctualité constitue une obligation essentielle.\nTout élève doit être présent en classe avant le début des cours afin de ne pas perturber le déroulement des enseignements.\n\nART. 10   Régime des retards\n\nTout élève arrivant en retard doit se présenter auprès de l'administration accompagné de son parent ou de son tuteur légal afin de justifier\nson retard.\nÀ défaut de justification, l'accès en classe peut lui être refusé.\nTout retard perturbe le fonctionnement pédagogique et constitue une faute disciplinaire.\n\nART. 11   Retards abusifs\nÀ partir de trois (03) retards constatés, l'élève peut être traduit devant le conseil de discipline.\nDes mesures appropriées peuvent être prises à l'encontre de l'élève et une convocation des parents peut être exigée.\n\nART. 12   Travail scolaire et évaluations\n\nLes élèves doivent :\n   assister régulièrement aux cours ;\n   effectuer les travaux demandés ;\n   participer aux évaluations ;\n   respecter les consignes des enseignants.\nToute fraude, tentative de fraude, tricherie ou comportement portant atteinte à l'intégrité des évaluations constitue une faute grave.\n\nART. 13   Fraude aux évaluations\n\nSont notamment considérés comme des actes de fraude :\n   l'utilisation de documents ou matériels interdits ;\n   la communication irrégulière entre élèves pendant une évaluation ;\n   toute tentative visant à obtenir frauduleusement une note.\nLes sanctions applicables sont celles prévues par le présent règlement intérieur.\n\n\n\n   TITRE IV\n\n   HORAIRES ET PRÉSENCE DANS L'ÉTABLISSEMENT\n\n\nART. 14   Horaires scolaires\n\nLes horaires des cours sont fixés par l'administration conformément à l'emploi du temps officiel.\nLes cours peuvent débuter à 07 heures ou 08 heures selon les classes.\nLes activités pédagogiques doivent impérativement prendre fin au plus tard à 19 heures.\n\nART. 15   Présence dans l'établissement\nAucun élève ne peut demeurer dans l'établissement en dehors des horaires prévus sans autorisation de l'administration.\n\nART. 16   Sortie des élèves\n\nLes élèves doivent quitter l'établissement dès la fin de leurs activités scolaires, sauf autorisation exceptionnelle.\nL'établissement décline toute responsabilité pour les élèves qui demeurent dans ses locaux sans autorisation.\n\n\n\n   TITRE V\n\n   TENUE SCOLAIRE ET PRÉSENTATION\nART. 17   Uniforme scolaire\nLa tenue scolaire participe à l'identité, à l'image et à la discipline du Collège LA RÉFÉRENCE.\nTout élève doit porter une tenue propre, correcte et conforme aux exigences de l'établissement.\n\nART. 18   Tenues et accessoires interdits\n\nSont interdits :\n   les pantalons serrés ;\n   les pantalons fantaisie ;\n   les tenues indécentes ;\n   les accessoires modifiant l'uniforme scolaire ;\n   les foulards ou ornements non prévus par la tenue officielle.\n\nART. 19   Coiffures et présentation\n\nLes coiffures extravagantes ou fantaisistes sont interdites.\nPour les filles, le port de mèches ainsi que toute coiffure fantaisiste sont strictement interdits pendant toute l'année scolaire.\nLes coiffures doivent rester simples, propres et adaptées au cadre scolaire.\n\nART. 20   Maquillage, bijoux et apparence\nLe maquillage est interdit dans l'établissement.\nLes bijoux et accessoires doivent rester discrets et compatibles avec l'image scolaire.\n\n\n\n   TITRE VI\n\n   DISCIPLINE, COMPORTEMENT ET VIE COLLECTIVE\n\n\nART. 21   Comportement général des élèves\n\nTout élève doit adopter, en toutes circonstances, un comportement respectueux, responsable et conforme aux valeurs éducatives du\nCollège LA RÉFÉRENCE.\nTout comportement susceptible de perturber les activités scolaires, de porter atteinte à la dignité d'une personne ou de nuire à l'image de\nl'établissement constitue une faute disciplinaire.\n\nART. 22   Relations entre élèves\n\nLes relations entre élèves doivent être fondées sur le respect, la courtoisie, la tolérance et l'entraide.\nSont strictement interdits :\n   les insultes ;\n   les menaces ;\n   les intimidations ;\n   les actes de harcèlement ;\n   les violences physiques ou morales ;\n   tout comportement portant atteinte à la dignité d'un autre élève.\n\nART. 23   Relations avec les enseignants et le personnel\n\nLes élèves doivent respecter les enseignants, le personnel administratif, les agents de service ainsi que toute personne intervenant dans\nl'établissement.\nToute attitude insolente, provocatrice ou irrespectueuse envers un membre du personnel constitue une faute disciplinaire.\n\nART. 24   Relations avec l'administration\n\nLes élèves doivent respecter les décisions et instructions de l'administration.\nToute difficulté, réclamation ou demande doit être formulée par les voies appropriées.\nIl est interdit de contourner l'autorité administrative, d'organiser des actions perturbatrices ou d'adopter des comportements visant à\nremettre en cause le fonctionnement de l'établissement.\n\nART. 25   Violences et comportements graves\n\nLes bagarres, agressions, menaces, intimidations et tout acte de violence sont strictement interdits dans l'enceinte de l'établissement et à\nses abords.\nLa gravité des faits peut entraîner la saisine du conseil de discipline.\nLa responsabilité de l'élève et de ses représentants légaux peut être engagée conformément aux règles applicables.\nART. 26   Dégradations et respect des biens\nTout élève doit prendre soin des locaux, équipements, matériels pédagogiques et biens appartenant à l'établissement ou à autrui.\nToute dégradation volontaire ou résultant d'une négligence constitue une faute.\nL'établissement peut demander la réparation ou le remplacement des biens endommagés conformément aux responsabilités prévues.\n\n\n\n   TITRE VII\n\n   TECHNOLOGIES, IMAGE DE L'ÉTABLISSEMENT ET RÉSEAUX SOCIAUX\n\n\nART. 27   Téléphone portable et appareils électroniques\n\nLe port et l'utilisation du téléphone portable sont strictement interdits dans l'enceinte de l'établissement.\nTout téléphone ou appareil électronique trouvé en possession d'un élève sera immédiatement confisqué.\nLa restitution se fera uniquement en mains propres au parent ou tuteur légal, après un échange avec l'administration et la signature d'un\nengagement écrit visant à prévenir toute récidive.\nEn cas de répétition des faits, des mesures disciplinaires plus sévères peuvent être prises conformément au présent règlement.\n\nART. 28   Photographies, vidéos et enregistrements\nIl est interdit de photographier, filmer ou enregistrer un élève, un enseignant, un membre du personnel ou une activité de l'établissement\nsans autorisation préalable.\nToute diffusion non autorisée d'images, de vidéos ou d'enregistrements portant atteinte à une personne ou à l'image du collège constitue\nune faute grave.\n\nART. 29   Réseaux sociaux et image du Collège LA RÉFÉRENCE\n\nLes élèves doivent adopter un comportement responsable dans l'utilisation des réseaux sociaux et des plateformes numériques.\nToute publication, diffusion, commentaire ou participation à un contenu portant atteinte :\n   à la réputation du Collège LA RÉFÉRENCE ;\n   à la dignité d'un membre de la communauté scolaire ;\n   à la sécurité ou au bon fonctionnement de l'établissement ;\npeut entraîner des mesures disciplinaires.\n\n\n\n   TITRE VIII\n\n   SÉCURITÉ ET OBJETS INTERDITS\n\n\nART. 30   Objets dangereux ou nuisibles\n\nIl est strictement interdit d'introduire dans l'établissement :\n   des armes ;\n   des objets dangereux ou susceptibles de blesser ;\n   des produits nuisibles ;\n   tout objet pouvant compromettre la sécurité des personnes.\n\nART. 31   Produits interdits\nL'introduction, la détention ou l'utilisation d'alcool, de produits illicites ou de substances dangereuses sont strictement interdites.\nTout manquement expose l'élève aux sanctions prévues par le présent règlement.\n\nART. 32   Jeux d'argent et pratiques interdites\n\nLes jeux d'argent, paris et toute pratique contraire aux valeurs éducatives de l'établissement sont interdits.\n\n\n\n   TITRE IX\n\n   VISITEURS, PARENTS ET COLLABORATION AVEC L'ÉTABLISSEMENT\n\n\nART. 33   Accueil des visiteurs\n\nToute personne étrangère à l'établissement doit obligatoirement se présenter à l'administration avant tout accès aux locaux.\nL'administration peut limiter ou refuser l'accès à toute personne dont la présence pourrait perturber la sécurité ou le fonctionnement du\ncollège.\nART. 34   Intervention des parents ou visiteurs\n\nIl est interdit à tout parent ou visiteur d'intervenir directement auprès d'un élève, d'un enseignant ou d'un membre du personnel pour\nrégler un différend.\nToute difficulté doit être portée à la connaissance de l'administration, seule habilitée à organiser la médiation nécessaire.\n\nART. 35   Responsabilité parentale\n\nLes parents ou représentants légaux demeurent les premiers responsables de l'éducation, du comportement et du suivi scolaire de leurs\nenfants.\nIls s'engagent à collaborer avec l'établissement dans l'intérêt de l'élève et à soutenir l'application du présent règlement.\n\nART. 36   Communication avec les familles\n\nLes parents doivent :\n   répondre aux convocations de l'administration ;\n   fournir des informations exactes concernant l'élève ;\n   signaler tout changement de coordonnées ;\n   maintenir un dialogue constructif avec l'établissement.\n\n\n\n   TITRE X\n\n   SANCTIONS, ENCOURAGEMENTS ET DISPOSITIONS FINALES\n\n\nART. 37   Principes des sanctions disciplinaires\nLes sanctions disciplinaires ont une finalité éducative.\nElles visent à rappeler les règles, responsabiliser l'élève et préserver un environnement favorable aux apprentissages.\nToute sanction est appréciée en fonction :\n   de la nature des faits ;\n   de leur gravité ;\n   des circonstances ;\n   de la répétition éventuelle du comportement.\n\nART. 38   Nature des sanctions\n\nSelon la gravité du manquement, les sanctions peuvent être :\n   l'avertissement ;\n   le blâme ;\n   le travail disciplinaire ;\n   la convocation des parents ;\n   l'exclusion temporaire ;\n   l'exclusion définitive.\n\nART. 39   Conseil de discipline\n\nLes fautes graves ou répétées peuvent être examinées par le conseil de discipline de l'établissement.\nLe conseil apprécie les faits et propose les mesures appropriées conformément au présent règlement.\n\nART. 40   Encouragements et valorisation des élèves\n\nLe Collège LA RÉFÉRENCE encourage les efforts, la progression et les comportements exemplaires des élèves.\nLes encouragements, félicitations ou distinctions accordés par l'établissement relèvent de l'appréciation de l'administration et tiennent\ncompte notamment :\n   des résultats scolaires ;\n   des efforts fournis ;\n   de l'assiduité ;\n   de la discipline ;\n   de l'attitude générale de l'élève.\nCes distinctions ne constituent pas un droit automatique et ne peuvent faire l'objet d'une contestation.\n\nART. 41   Engagement parental complémentaire\n\nLes dispositions relatives aux obligations financières, aux modalités de paiement, aux services complémentaires et aux engagements\nspécifiques des parents sont précisées dans l'Engagement parental de responsabilité et de collaboration signé par les représentants\nlégaux.\nCe document complète le présent règlement intérieur et participe au cadre de collaboration entre la famille et l'établissement.\nART. 42   Acceptation et entrée en vigueur\n\nL'inscription d'un élève au Collège LA RÉFÉRENCE implique l'acceptation du présent règlement par l'élève et ses représentants légaux.\nLe présent règlement entre en vigueur dès son adoption par l'administration du Collège LA RÉFÉRENCE.\nIl demeure applicable jusqu'à sa modification ou son remplacement par une nouvelle version.\n\n\n\n  SOURCES LÉGALES\n\n  Le présent règlement s'inspire notamment :\n\n     des textes législatifs et réglementaires régissant l'enseignement privé au Bénin ;\n     des prescriptions et orientations du Ministère des Enseignements Secondaire, Technique et de la Formation Professionnelle ;\n     des principes généraux applicables aux établissements privés d'enseignement.\n\n\n\n\n                                                                                                                  Fait à Cotonou, le …………………\n\n\n\n                      LE DIRECTEUR                                                                      LE CENSEUR\n\n\n\n\n                       Signature et cachet                                                                  Signature";
  const paras=raw.split(/\n\s*\n/).map(p=>p.trim()).filter(Boolean).map(p=>'<p>'+escH(p).replace(/\n/g,'<br>')+'</p>').join('');
  return '<div class="inst-head"><b>COLLÈGE LA RÉFÉRENCE</b><br>COTONOU — RÉPUBLIQUE DU BÉNIN</div><h1>RÈGLEMENT INTÉRIEUR</h1>'+paras;
 }
 const students=db.students||[],classes=db.classes||[],teachers=db.teachers||[],payments=db.payments||[],grades=db.grades||[];
 const active=students.filter(x=>x.status!=='ancien'&&x.status!=='exclu').length;
 const boys=students.filter(x=>String(x.sex||'').toLowerCase().startsWith('m')).length;
 const girls=students.filter(x=>String(x.sex||'').toLowerCase().startsWith('f')).length;
 const totalPaid=payments.reduce((a,p)=>a+Number(p.amount||p.montant_paye||0),0);
 const noteVals=grades.map(g=>Number(g.note)).filter(n=>Number.isFinite(n));
 const avg=noteVals.length?noteVals.reduce((a,b)=>a+b,0)/noteVals.length:null;
 return header+'<h1>RAPPORT DE FIN D’ANNÉE SCOLAIRE</h1><p><b>Année scolaire :</b> '+escH(schoolYear)+'</p><h2>I. Présentation générale</h2><p>Le présent rapport dresse une synthèse administrative, pédagogique et financière de l’année scolaire. Les chiffres ci-dessous sont calculés à partir des données disponibles dans AG.LA RÉFÉRENCE.</p><h2>II. Bilan administratif</h2><table><tr><th>Indicateur</th><th>Résultat</th></tr><tr><td>Apprenants actifs</td><td>'+active+'</td></tr><tr><td>Garçons renseignés</td><td>'+boys+'</td></tr><tr><td>Filles renseignées</td><td>'+girls+'</td></tr><tr><td>Classes</td><td>'+classes.length+'</td></tr><tr><td>Enseignants</td><td>'+teachers.length+'</td></tr></table><h2>III. Bilan pédagogique</h2><p>Nombre de notes enregistrées : '+grades.length+'. Moyenne simple des notes enregistrées : '+(avg===null?'Non disponible':avg.toFixed(2)+'/20')+'.</p><p>Appréciation générale, résultats aux examens, difficultés rencontrées et mesures d’amélioration : à compléter par la Direction.</p><h2>IV. Bilan financier</h2><p>Total des paiements enregistrés : '+totalPaid.toLocaleString('fr-FR')+' FCFA. Les dépenses, soldes et impayés détaillés doivent être joints à partir des états financiers de l’établissement.</p><h2>V. Difficultés et perspectives</h2><p>Difficultés rencontrées : ........................................................................................................................</p><p>Mesures correctives et perspectives pour la prochaine année : ........................................................................................................................</p><h2>VI. Conclusion</h2><p>Fait à Cotonou, le ........................................</p><p style="text-align:right">Le Directeur<br><br>ATTOLOU Germain Maxime<br>Signature et cachet</p>';
}
async function saveQuarterlyReport(){
 if(!liveMode||!supabaseClient||!activeSiteId)return alert('Connectez-vous à un établissement pour enregistrer le bilan.');
 const yearId=selectedSchoolYearId||liveYears.find(y=>y.active)?.id||liveYears[0]?.id;
 if(!yearId)return alert('Aucune année scolaire active n’est disponible.');
 const term=Number(val('annualTerm')),period=['','1er trimestre','2e trimestre','3e trimestre'][term];
 const notes=(db.grades||[]).filter(g=>String(g.period||'').toLowerCase()===period.toLowerCase());
 const values=notes.filter(g=>g.note!==null&&g.note!==undefined&&g.note!=='').map(g=>Number(g.note)).filter(Number.isFinite);
 const active=(db.students||[]).filter(x=>x.status!=='ancien'&&x.status!=='exclu');
 const snapshot={effectif_actif:active.length,garcons:active.filter(x=>String(x.sex||'').toUpperCase().startsWith('M')).length,filles:active.filter(x=>String(x.sex||'').toUpperCase().startsWith('F')).length,classes:(db.classes||[]).length,enseignants:(db.teachers||[]).length,notes_enregistrees:notes.length,moyenne_notes:values.length?values.reduce((a,b)=>a+b,0)/values.length:null};
 const {data:userData}=await supabaseClient.auth.getUser();
 const payload={etablissement_id:activeSiteId,annee_scolaire_id:yearId,trimestre:term,donnees:snapshot,commentaires:val('annualComments')||'',difficultes:val('annualDifficulties')||'',actions_correctives:val('annualActions')||'',perspectives:val('annualPerspectives')||'',updated_by:userData?.user?.id||null,updated_at:new Date().toISOString()};
 const {error}=await supabaseClient.from('rapports_trimestriels').upsert(payload,{onConflict:'etablissement_id,annee_scolaire_id,trimestre'});
 if(error)return notifyError('Enregistrement du bilan trimestriel',error);
 const feedback=document.getElementById('annualReportFeedback');if(feedback)feedback.textContent='Bilan du '+period+' enregistré. Il sera repris dans le rapport de fin d’année.';
 alert('Bilan du '+period+' enregistré avec succès.');
}
async function loadQuarterlyReportForm(){
 if(!liveMode||!supabaseClient||!activeSiteId)return;
 const yearId=selectedSchoolYearId||liveYears.find(y=>y.active)?.id||liveYears[0]?.id,term=Number(val('annualTerm')||1);
 if(!yearId)return;
 const {data,error}=await supabaseClient.from('rapports_trimestriels').select('commentaires,difficultes,actions_correctives,perspectives,updated_at').eq('etablissement_id',activeSiteId).eq('annee_scolaire_id',yearId).eq('trimestre',term).maybeSingle();
 if(error){const feedback=document.getElementById('annualReportFeedback');if(feedback)feedback.textContent='Chargement impossible : '+error.message;return;}
 const row=data||{};
 for(const [id,key] of [['annualComments','commentaires'],['annualDifficulties','difficultes'],['annualActions','actions_correctives'],['annualPerspectives','perspectives']]){const el=document.getElementById(id);if(el)el.value=row[key]||'';}
 const feedback=document.getElementById('annualReportFeedback');if(feedback)feedback.textContent=data?'Bilan enregistré le '+new Date(data.updated_at).toLocaleString('fr-FR')+'.':'Aucun bilan enregistré pour ce trimestre.';
}
async function downloadInstitutionalDocument(kind,format){
 const labels={prospectus:'Prospectus_2026-2027',reglement:'Reglement_interieur_LA_REFERENCE',annual:'Rapport_fin_annee_scolaire'};
 let body=institutionalDocument(kind);
 if(kind==='annual'&&liveMode&&supabaseClient&&activeSiteId){
  const yearId=selectedSchoolYearId||liveYears.find(y=>y.active)?.id||liveYears[0]?.id;
  const {data,error}=await supabaseClient.from('rapports_trimestriels').select('trimestre,donnees,commentaires,difficultes,actions_correctives,perspectives').eq('etablissement_id',activeSiteId).eq('annee_scolaire_id',yearId).order('trimestre');
  if(error)return notifyError('Chargement des bilans trimestriels',error);
  const byTerm=new Map((data||[]).map(x=>[Number(x.trimestre),x])),safe=v=>esc(String(v??''));
  body+='<h2>VII. Bilans successifs des trimestres</h2>';
  for(let n=1;n<=3;n++){
   const r=byTerm.get(n),d=r?.donnees||{},label=['','Premier','Deuxième','Troisième'][n]+' trimestre';
   body+='<h3>'+label+'</h3>';
   if(!r){body+='<p><i>Bilan non encore enregistré à la fin de ce trimestre.</i></p>';continue;}
   body+='<table><tr><th>Indicateur</th><th>Donnée enregistrée</th></tr><tr><td>Effectif actif</td><td>'+safe(d.effectif_actif??'—')+'</td></tr><tr><td>Garçons</td><td>'+safe(d.garcons??'—')+'</td></tr><tr><td>Filles</td><td>'+safe(d.filles??'—')+'</td></tr><tr><td>Classes</td><td>'+safe(d.classes??'—')+'</td></tr><tr><td>Enseignants</td><td>'+safe(d.enseignants??'—')+'</td></tr><tr><td>Notes enregistrées</td><td>'+safe(d.notes_enregistrees??'—')+'</td></tr><tr><td>Moyenne des notes disponibles</td><td>'+(d.moyenne_notes==null?'Non disponible':Number(d.moyenne_notes).toFixed(2)+'/20')+'</td></tr></table>';
   for(const [title,value] of [['Résultats et faits marquants',r.commentaires],['Difficultés rencontrées',r.difficultes],['Actions correctives réalisées',r.actions_correctives],['Perspectives et recommandations',r.perspectives]])body+='<p><b>'+title+' :</b> '+(value?safe(value).replace(/\\n/g,'<br>'):'À compléter.')+'</p>';
  }
 }
 const prospectus=kind==='prospectus';
 const pageCss=prospectus?'@page{size:A3 landscape;margin:5mm}body{width:405mm;font:6.8pt Arial,sans-serif;line-height:1.08;color:#172033}h1{font-size:12pt;margin:5px 0}h2{font-size:8pt;margin:4px 0}p{margin:2px 0}.inst-head{font-size:7pt;padding-bottom:3px}table{width:100%;border-collapse:collapse;margin:3px 0;font-size:5.4pt;table-layout:fixed}th,td{border:0.4pt solid #7890aa;padding:1.2px 2px;text-align:left;overflow-wrap:anywhere}th{background:#e8f0fa}':'';
 const normalCss='@page{size:A4;margin:12mm}body{font:10pt Arial,sans-serif;line-height:1.28;color:#172033}.inst-head{text-align:center;font-size:9pt;border-bottom:2px solid #245a9b;padding-bottom:8px}h1{text-align:center;color:#174d83;font-size:16pt;margin:18px 0}h2{color:#174d83;font-size:11pt;margin:14px 0 6px}table{width:100%;border-collapse:collapse;margin:8px 0;font-size:8pt}th,td{border:1px solid #7890aa;padding:4px;text-align:left}th{background:#e8f0fa}p{margin:6px 0}';
 const html='<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>'+(prospectus?pageCss:normalCss)+'</style></head><body>'+body+'</body></html>';
 if(format==='pdf'){
  const frame=document.createElement('iframe');frame.style.cssText='position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0';document.body.appendChild(frame);const w=frame.contentWindow;w.document.open();w.document.write(html.replace('</body>','<script>window.onload=()=>setTimeout(()=>window.print(),300)<\\/script></body>'));w.document.close();setTimeout(()=>{try{w.focus();w.print();}finally{setTimeout(()=>frame.remove(),1200);}},450);return;
 }
 const link=document.createElement('a'),blob=new Blob(['\\ufeff',html],{type:'application/msword;charset=utf-8'});link.href=URL.createObjectURL(blob);link.download=labels[kind]+'.doc';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);
}

let schoolDocState={kind:"",zip:null,doc:null,items:[]};
const SCHOOL_DOCS={programme:{label:"Programme des activités pédagogiques",file:"programme-activites.docx"},surveillance:{label:"Surveillance des devoirs",file:"surveillance-devoirs.docx"}};
function schoolDocCanManage(){return ["administrateur_general","administrateur","direction","directeur","secretariat","secretaire","censeur"].includes(String(currentProfile&&currentProfile.role||"").toLowerCase());}
function schoolDocsPanel(){return '<div class="card" style="margin-bottom:16px"><h3>Documents Word modifiables — modèles originaux</h3><p class="muted">Importez chaque fichier Word original une seule fois. Vous pourrez ensuite modifier les informations, enregistrer, télécharger en Word ou imprimer en PDF. Le modèle original reste conservé.</p><div class="form-grid"><label>Document<select id="schoolDocKind" onchange="schoolDocSelectChanged()"><option value="programme">Programme des activités pédagogiques</option><option value="surveillance">Surveillance des devoirs</option></select></label><label>Fichier Word original (.docx)<input id="schoolDocUpload" type="file" accept=".docx"></label></div><div class="button-row"><button class="btn primary" onclick="schoolDocUploadTemplate()">Enregistrer le modèle original</button><button class="btn light" onclick="schoolDocLoad()">Ouvrir le document</button><button class="btn light" onclick="schoolDocReset()">Restaurer l’original</button></div><div id="schoolDocEditorStatus" class="notice">Importez le fichier Word original pour l’installer.</div><div id="schoolDocEditor"></div><div id="schoolDocActions" class="button-row" style="display:none"><button class="btn primary" onclick="schoolDocSaveCurrent()">Enregistrer</button><button class="btn light" onclick="schoolDocDownload(\'docx\')">Télécharger Word</button><button class="btn light" onclick="schoolDocDownload(\'pdf\')">Imprimer PDF</button></div></div>';}
function schoolDocPaths(k){var n=SCHOOL_DOCS[k].file.replace(".docx","");return {original:"modeles/"+n+"-original.docx",current:"modeles/"+n+"-courant.docx"};}
function schoolDocSelectChanged(){schoolDocState={kind:"",zip:null,doc:null,items:[]};document.getElementById("schoolDocEditor").innerHTML="";document.getElementById("schoolDocActions").style.display="none";}
async function schoolDocUploadTemplate(){if(!schoolDocCanManage())return alert("Droits insuffisants.");var k=document.getElementById("schoolDocKind").value,file=document.getElementById("schoolDocUpload").files[0];if(!file)return alert("Choisissez le fichier Word original.");if(!/\.docx$/i.test(file.name))return alert("Le fichier doit être .docx.");var p=schoolDocPaths(k),b=supabaseClient.storage.from("school-word-models"),o={contentType:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",upsert:true};var st=document.getElementById("schoolDocEditorStatus");st.textContent="Enregistrement…";var r=await b.upload(p.original,file,o);if(r.error)return st.textContent="Erreur : "+r.error.message;r=await b.upload(p.current,file,o);if(r.error)return st.textContent="Erreur copie : "+r.error.message;st.textContent="Modèle original enregistré.";await schoolDocLoad();}
async function schoolDocLoad(){if(!window.JSZip)return alert("Module Word non chargé.");var k=document.getElementById("schoolDocKind").value,p=schoolDocPaths(k),r=await supabaseClient.storage.from("school-word-models").download(p.current);if(r.error)return document.getElementById("schoolDocEditorStatus").textContent="Modèle absent : importez le fichier original.";var zip=await JSZip.loadAsync(r.data),xml=await zip.file("word/document.xml").async("string"),doc=new DOMParser().parseFromString(xml,"application/xml"),ns="http://schemas.openxmlformats.org/wordprocessingml/2006/main",ps=Array.from(doc.getElementsByTagNameNS(ns,"p"));schoolDocState={kind:k,zip:zip,doc:doc,items:ps.map(function(p,i){return {index:i,text:Array.from(p.getElementsByTagNameNS(ns,"t")).map(function(t){return t.textContent||"";}).join("")};})};schoolDocRenderEditor();document.getElementById("schoolDocEditorStatus").textContent="Document chargé. Modifiez les champs nécessaires.";document.getElementById("schoolDocActions").style.display="flex";}
function schoolDocRenderEditor(){var h=document.getElementById("schoolDocEditor");h.innerHTML="<p class=muted>Modifiez uniquement les informations nécessaires. Les tableaux et styles du modèle restent dans le fichier Word.</p>";schoolDocState.items.forEach(function(it,i){var l=document.createElement("label"),a=document.createElement("textarea"),t=document.createElement("span");l.style.cssText="display:block;margin:7px 0";t.textContent="Élément "+(i+1);t.style.display="block";a.value=it.text;a.dataset.schoolDocIndex=i;a.style.width="100%";a.rows=2;l.append(t,a);h.append(l);});}
async function schoolDocBlob(){var st=schoolDocState,ns="http://schemas.openxmlformats.org/wordprocessingml/2006/main",ps=Array.from(st.doc.getElementsByTagNameNS(ns,"p"));document.querySelectorAll("[data-school-doc-index]").forEach(function(a){var p=ps[Number(a.dataset.schoolDocIndex)],ts=Array.from(p.getElementsByTagNameNS(ns,"t"));if(ts.length){ts[0].textContent=a.value;ts.slice(1).forEach(function(t){t.textContent="";});}});st.zip.file("word/document.xml",new XMLSerializer().serializeToString(st.doc));return await st.zip.generateAsync({type:"blob",mimeType:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"});}
async function schoolDocSaveCurrent(){if(!schoolDocCanManage())return alert("Droits insuffisants.");var blob=await schoolDocBlob(),p=schoolDocPaths(schoolDocState.kind),r=await supabaseClient.storage.from("school-word-models").upload(p.current,blob,{upsert:true,contentType:"application/vnd.openxmlformats-officedocument.wordprocessingml.document"});document.getElementById("schoolDocEditorStatus").textContent=r.error?"Erreur : "+r.error.message:"Modifications enregistrées.";}
async function schoolDocReset(){var p=schoolDocPaths(document.getElementById("schoolDocKind").value),b=supabaseClient.storage.from("school-word-models"),r=await b.download(p.original);if(r.error)return alert(r.error.message);await b.upload(p.current,r.data,{upsert:true});await schoolDocLoad();}
async function schoolDocDownload(format){var blob=await schoolDocBlob(),name=SCHOOL_DOCS[schoolDocState.kind].file.replace(".docx","-modifie");if(format==="docx"){var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name+".docx";a.click();setTimeout(function(){URL.revokeObjectURL(a.href);},2000);return;}if(!window.docx){alert("Téléchargez le Word puis ouvrez-le dans Word ou LibreOffice pour enregistrer en PDF.");return;}var frame=document.createElement("iframe");frame.style.cssText="position:fixed;left:0;top:0;width:100vw;height:100vh;border:0;background:#fff;z-index:2147483647";document.body.append(frame);var d=frame.contentDocument;d.open();d.write("<!doctype html><html><head><meta charset=utf-8><style>@page{size:A4;margin:0}html,body{margin:0!important;padding:0!important;background:#fff!important}.docx-wrapper{background:#fff!important;padding:0!important}.docx{margin:0 auto!important;box-shadow:none!important;page-break-after:always;break-after:page}.docx:last-child{page-break-after:auto;break-after:auto}@media print{html,body{width:auto!important;height:auto!important}.docx-wrapper{padding:0!important}.docx{margin:0 auto!important;box-shadow:none!important}}</style></head><body></body></html>");d.close();try{await window.docx.renderAsync(await blob.arrayBuffer(),d.body,undefined,{inWrapper:true,ignoreWidth:false,ignoreHeight:false,breakPages:true,ignoreLastRenderedPageBreak:false});await new Promise(function(resolve){frame.contentWindow.requestAnimationFrame(function(){frame.contentWindow.requestAnimationFrame(resolve);});});frame.contentWindow.focus();frame.contentWindow.print();}catch(e){frame.remove();alert("Impossible de préparer l’impression A4 : "+(e.message||e));return;}frame.addEventListener("afterprint",function(){frame.remove();},{once:true});setTimeout(function(){if(frame.isConnected)frame.remove();},60000);}

function annualWorkbookPanel(){return '<div class="card" style="margin-bottom:16px"><h3>Rapport de fin d’année — canevas officiel Excel</h3><p class="muted">Sélectionnez le canevas Excel original. La plateforme conserve les 15 feuilles, la mise en forme, les formules et les paramètres d’impression. Les listes de passage et de redoublement sont alimentées avec les moyennes réellement enregistrées. Les autres rubriques restent intactes lorsqu’elles nécessitent des informations administratives non saisies dans la plateforme.</p><label>Fichier canevas Excel (.xlsx)<input id="annualWorkbookFile" type="file" accept=".xlsx"></label><div class="button-row" style="margin-top:12px"><button class="btn primary" onclick="exportAnnualWorkbook()">Remplir et télécharger le rapport annuel</button></div><p class="muted" id="annualWorkbookStatus" aria-live="polite"></p></div>';}
function annualClassKey(name){const n=String(name||"").toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").replace(/[^a-z0-9]/g,"");if(/^(6|six)/.test(n))return "6";if(/^(5|cinq)/.test(n))return "5";if(/^(4|quatre)/.test(n))return "4";if(/^(3|trois)/.test(n))return "3";if(/^(2|seconde)/.test(n))return "2";if(/^(1|premiere)/.test(n))return "1";if(/^(tle|terminale|t)/.test(n))return "T";return null;}
function annualStudentResult(st){const t=["1er trimestre","2e trimestre","3e trimestre"].map(p=>studentPeriodAverage(st.id,p));const complete=t.every(v=>v!==null&&v!==undefined&&Number.isFinite(Number(v)));return {t,annual:complete?(2*Number(t[2])+((Number(t[0])+Number(t[1]))/2))/3:null};}
async function exportAnnualWorkbook(){
 const input=document.getElementById("annualWorkbookFile"),status=document.getElementById("annualWorkbookStatus"),file=input?.files?.[0];
 if(!file){status.textContent="Choisissez d’abord le canevas Excel original.";return;}
 if(!window.ExcelJS){status.textContent="Le module Excel n’a pas été chargé. Actualisez la page et réessayez.";return;}
 status.textContent="Lecture du canevas et calcul des moyennes…";
 try{
  const wb=new ExcelJS.Workbook();await wb.xlsx.load(await file.arrayBuffer());
  const sections=[["6",7,8,19,3],["5",26,27,38,22],["4",45,46,57,41],["3",64,65,83,60],["2",89,90,101,85],["1",107,108,119,103],["T",125,126,135,121]];
  const students=db.students.filter(st=>!["ancien","exclu","abandonne"].includes(String(st.status||"").toLowerCase()));
  const className=st=>String(st.class||db.classes.find(c=>Number(c.id)===Number(st.classId))?.name||"");
  const data=students.map(st=>{const t=["1er trimestre","2e trimestre","3e trimestre"].map(p=>studentPeriodAverage(st.id,p));const complete=t.every(v=>v!==null&&v!==undefined&&Number.isFinite(Number(v)));return {st,t,annual:complete?(2*Number(t[2])+((Number(t[0])+Number(t[1]))/2))/3:null};}).filter(x=>x.annual!==null);
  // Vérifier les capacités avant toute modification du classeur : aucun élève ne doit être perdu silencieusement.
  for(const [key,headerRow,firstRow,lastRow] of sections){
   const capacity=lastRow-firstRow+1;
   for(const passed of [true,false]){
    const count=data.filter(x=>annualClassKey(className(x.st))===key&&(x.annual>=10)===passed).length;
    if(count>capacity)throw new Error("La rubrique "+(passed?"PASSAGES":"REDOUBLEMENT")+" de la classe "+key+" contient "+count+" élèves, mais le canevas ne prévoit que "+capacity+" lignes. Aucun fichier n’a été modifié. Il faut agrandir le tableau du canevas.");
   }
  }
  const fillList=(sheetName,passed)=>{
   const sh=wb.getWorksheet(sheetName);if(!sh)return;
   for(const [key,headerRow,firstRow,lastRow,statsRow] of sections){
    const group=data.filter(x=>annualClassKey(className(x.st))===key&&(x.annual>=10)===passed).sort((a,b)=>b.annual-a.annual||String(a.st.name).localeCompare(String(b.st.name),"fr"));
    const boys=group.filter(x=>String(x.st.sex||"").toLowerCase().startsWith("m")).length,girls=group.filter(x=>String(x.st.sex||"").toLowerCase().startsWith("f")).length;
    sh.getCell(statsRow,7).value="G="+boys;sh.getCell(statsRow+1,7).value="F="+girls;sh.getCell(statsRow+2,7).value="T="+group.length;
    for(let r=firstRow;r<=lastRow;r++)for(let c=1;c<=8;c++)sh.getCell(r,c).value=null;
    group.slice(0,lastRow-firstRow+1).forEach((x,i)=>{const r=firstRow+i;sh.getCell(r,1).value=i+1;sh.getCell(r,2).value=x.st.name||"";sh.getCell(r,3).value=x.st.sex||"";x.t.forEach((v,j)=>sh.getCell(r,4+j).value=Number(Number(v).toFixed(2)));sh.getCell(r,7).value=Number(x.annual.toFixed(2));sh.getCell(r,8).value=passed?"Proposé au passage":"Proposé au redoublement";});
   }
  };
  fillList("PASSAGES",true);fillList("REDOUBLEMENT",false);
  const blob=new Blob([await wb.xlsx.writeBuffer()],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="RAPPORT_FIN_ANNEE_LA_REFERENCE_"+String(currentSchoolYear()).replace(/[^0-9-]/g,"_")+".xlsx";a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
  status.textContent="Fichier généré. Les listes PASSAGES et REDOUBLEMENT sont alimentées avec les moyennes trimestrielles complètes et le seuil de 10,00/20. Les 13 autres feuilles du canevas sont conservées dans leur présentation d’origine et restent à compléter selon les données administratives disponibles.";
 }catch(e){console.error(e);status.textContent="Échec du remplissage : "+(e?.message||String(e));}
}
function classEditionPage(){
 const opts=classSelectOptions();
 return pageShell('Édition par classe','Préparer et imprimer les documents scolaires d’une classe sur papier A4','Imprimer le document individuel choisi (PDF)',"downloadAdminStudentDocument('pdf')",`${annualWorkbookPanel()}${schoolDocsPanel()}<div class="card" style="margin-bottom:16px">
 <h3>Documents individuels de l’apprenant</h3>
 <p class="muted">Choisissez d’abord la classe, puis l’élève. Son identité et son numéro EDUCMASTER seront récupérés automatiquement depuis son dossier.</p>
 <div class="form-grid">
  <label>Classe de l’élève<select id="adminDocClass" onchange="refreshAdminDocStudents()"><option value="">Choisir une classe</option>${opts}</select></label>
  <label id="adminDocStudentLabel">Apprenant<select id="adminDocStudent" onchange="refreshAdminDocIdentity()"><option value="">Choisir d’abord une classe</option></select></label>
  <label>Document à préparer<select id="adminDocType" onchange="updateAdminDocActions()"><option value="convocation">Convocation des parents</option><option value="certificate">Certificat de scolarité</option><option value="absence">Fiche de justification d’absence</option></select></label>\n  <label id="adminDocScopeWrap">Destinataire de la convocation<select id="adminDocScope" onchange="updateAdminDocActions()"><option value="student">Un seul élève</option><option value="class">Toute la classe</option></select></label>
  <label id="adminDocStageWrap" style="display:none">Type d’établissement (certificat)<select id="adminDocStage"><option value="secondaire">Secondaire</option><option value="primaire">Primaire</option><option value="maternelle">Maternelle</option></select></label>
 </div>
 <div id="adminDocIdentity" class="notice" style="margin-top:12px">Sélectionnez une classe et un apprenant pour afficher son identité.</div>
 <div class="form-grid" style="margin-top:12px">
  <label>Date / période / date de délivrance<input id="adminDocDate" placeholder="À compléter à la main"></label>
  <label>Heure (convocation)<input id="adminDocTime" placeholder="À compléter à la main"></label>
  <label>Objet / motif / observations<textarea id="adminDocReason" rows="2" placeholder="À compléter à la main"></textarea></label>
  <label>Lieu (convocation)<input id="adminDocPlace" placeholder="Au sein de l’établissement"></label>
 </div>
 <div id="adminDocActions" class="button-row" style="margin-top:14px">
  <button class="btn primary" type="button" onclick="downloadAdminStudentDocument('word')">Télécharger la convocation en Word</button>
  <button class="btn light" type="button" onclick="downloadAdminStudentDocument('pdf')">Imprimer la convocation en PDF</button>
 </div>
 <p class="muted">Après avoir choisi le document ci-dessus, utilisez directement le bouton Word ou PDF correspondant. Seul le document choisi sera exporté ou imprimé.</p>
 <p class="muted">Les champs laissés vides restent à compléter manuellement dans Word ou sur le document imprimé.</p>
 </div>
 <div class="card" style="margin-bottom:16px"><h3>Documents institutionnels</h3><p class="muted">Choisissez le format demandé pour chaque document.</p><div class="button-row"><button class="btn primary" onclick="downloadInstitutionalDocument('prospectus','word')">Prospectus en Word</button><button class="btn light" onclick="downloadInstitutionalDocument('prospectus','pdf')">Prospectus en PDF</button><button class="btn light" onclick="downloadInstitutionalDocument('reglement','pdf')">Règlement intérieur en PDF</button><button class="btn light" onclick="downloadInstitutionalDocument('annual','word')">Rapport annuel en Word</button><button class="btn light" onclick="downloadInstitutionalDocument('annual','pdf')">Rapport annuel en PDF</button></div><h3 style="margin-top:18px">Bilan à enregistrer à la fin de chaque trimestre</h3><p class="muted">Les trois bilans sont conservés séparément. Le rapport de fin d’année reprend automatiquement les informations enregistrées pour chaque trimestre.</p><div class="form-grid"><label>Trimestre<select id="annualTerm" onchange="loadQuarterlyReportForm()"><option value="1">1er trimestre</option><option value="2">2e trimestre</option><option value="3">3e trimestre</option></select></label><label>Année scolaire<input value="${esc(currentSchoolYear())}" readonly></label></div><label>Résultats et faits marquants<textarea id="annualComments" rows="3" placeholder="Résultats, activités, examens, événements et observations du trimestre"></textarea></label><label>Difficultés rencontrées<textarea id="annualDifficulties" rows="2" placeholder="Difficultés pédagogiques, administratives ou matérielles"></textarea></label><label>Actions correctives réalisées<textarea id="annualActions" rows="2" placeholder="Mesures prises pendant le trimestre"></textarea></label><label>Perspectives et recommandations<textarea id="annualPerspectives" rows="2" placeholder="Priorités pour le trimestre suivant"></textarea></label><div class="button-row"><button class="btn primary" onclick="saveQuarterlyReport()">Enregistrer le bilan du trimestre</button><button class="btn light" onclick="loadQuarterlyReportForm()">Charger le bilan enregistré</button></div><p id="annualReportFeedback" class="muted">Les informations seront conservées dans la base de données de l’établissement.</p></div>
 <div class="card"><div class="form-grid"><label>Classe à éditer<select id="editionClass">${opts}</select></label><label>Période des notes et bulletins<select id="editionPeriod"><option>1er trimestre</option><option>2e trimestre</option><option>3e trimestre</option><option>1er semestre</option><option>2e semestre</option></select></label></div><h3 style="margin-top:18px">Documents à imprimer</h3><div class="form-grid"><label><input type="checkbox" class="edition-doc" value="roster" checked> Liste nominative de la classe</label><label><input type="checkbox" class="edition-doc" value="grades" checked> Fiches de notes par élève</label><label><input type="checkbox" class="edition-doc" value="bulletins" checked> Bulletins scolaires</label><label><input type="checkbox" class="edition-doc" value="cards" checked> Cartes scolaires</label><label><input type="checkbox" class="edition-doc" value="timetable" checked> Emploi du temps de la classe</label><label><input type="checkbox" class="edition-doc" value="debts" checked> Grille de scolarité et liste des impayés</label></div><p class="muted" style="margin-top:12px">Les documents sont préparés à partir des données réellement enregistrées. Les notes, photos ou horaires absents ne seront pas inventés. Chaque document commence sur une nouvelle page A4 lorsque nécessaire.</p><button class="btn primary" onclick="printClassEdition()">Imprimer les documents sélectionnés</button></div>`);
}
function updateAdminDocActions(){
 const kind=val('adminDocType'),scope=val('adminDocScope')||'student';
 const labels={convocation:'la convocation',certificate:'le certificat de scolarité',absence:'la fiche de justification d’absence'};
 const label=labels[kind]||'le document choisi',box=document.getElementById('adminDocActions');
 const scopeWrap=document.getElementById('adminDocScopeWrap'),studentLabel=document.getElementById('adminDocStudentLabel'),stageWrap=document.getElementById('adminDocStageWrap');
 const classMode=kind==='convocation'&&scope==='class';
 if(scopeWrap)scopeWrap.style.display=kind==='convocation'?'':'none';
 if(studentLabel)studentLabel.style.display=classMode?'none':'';
 if(stageWrap)stageWrap.style.display=kind==='certificate'?'':'none';
 if(box)box.innerHTML='<button class="btn primary" type="button" onclick="downloadAdminStudentDocument(&quot;word&quot;)">Télécharger '+(classMode?'les convocations de la classe':label)+' en Word</button><button class="btn light" type="button" onclick="downloadAdminStudentDocument(&quot;pdf&quot;)">Imprimer '+(classMode?'les convocations de la classe':label)+' en PDF</button>';
}
function refreshAdminDocStudents(){
 const classId=String(val('adminDocClass')||''),select=document.getElementById('adminDocStudent');
 if(!select)return;
 const list=db.students.filter(st=>String(st.classId||'')===classId&&st.status!=='ancien'&&st.status!=='exclu').sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'fr'));
 select.innerHTML='<option value="">Choisir un apprenant</option>'+list.map(st=>`<option value="${Number(st.id)}">${esc(st.name||'Élève')} — ${esc(st.educmasterId||'Sans numéro EDUCMASTER')}</option>`).join('');
 const box=document.getElementById('adminDocIdentity');if(box)box.textContent=list.length?'Choisissez l’apprenant concerné.':'Aucun apprenant actif dans cette classe.';
}
function refreshAdminDocIdentity(){
 const st=db.students.find(x=>String(x.id)===String(val('adminDocStudent'))),box=document.getElementById('adminDocIdentity');
 if(!box)return;
 if(!st){box.textContent='Sélectionnez une classe et un apprenant pour afficher son identité.';return;}
 box.innerHTML='<strong>'+esc(st.name||'')+'</strong> · Classe : '+esc(st.class||db.classes.find(c=>String(c.id)===String(st.classId))?.name||'')+' · N° EDUCMASTER : '+esc(st.educmasterId||'Non renseigné');
}
function adminStudentDocumentHtml(st,kind){
 const cls=db.classes.find(c=>String(c.id)===String(st.classId));
 const year=currentSchoolYear(),name=esc(st.name||''),className=esc(st.class||cls?.name||'');
 const educ=esc(st.educmasterId||'................................'),matricule=esc(st.matricule||'................................');
 const birth=esc(st.birthDate?new Date(st.birthDate+'T00:00:00').toLocaleDateString('fr-FR'):'................................');
 const date=esc(val('adminDocDate')||'…… / …… / …………'),time=esc(val('adminDocTime')||'................................');
 const reason=esc(val('adminDocReason')||'................................................................................');
 const place=esc(val('adminDocPlace')||'Au sein du Collège LA RÉFÉRENCE');
 const stage=val('adminDocStage')||'secondaire';
 const site=currentSite()||{};
 const tel=esc(site.telephone||'01 95 71 00 71 • 01 97 87 87 50');
 const commonStyle='font-family:Arial,sans-serif;color:#111;font-size:11pt;line-height:1.35';
 const header='<div style="text-align:center"><b>COLLÈGE LA RÉFÉRENCE</b><br>07 BP 1345 Cotonou<br>Année scolaire : '+esc(year)+'<hr></div>';
 if(kind==='convocation')return `<div style="${commonStyle}"><div style="text-align:center"><b>COLLÈGE LA RÉFÉRENCE</b><br>07 BP 1345 Cotonou<br>Année scolaire : ${esc(year)}</div><p style="text-align:right">Cotonou, le ${date}</p><h2 style="text-align:center">CONVOCATION DES PARENTS D’ÉLÈVES</h2><p>Madame, Monsieur,</p><p>La Direction du Collège La RÉFÉRENCE vous prie de bien vouloir prendre part à une rencontre avec l’administration de l’établissement, afin d’échanger au sujet de la scolarité et du suivi de votre enfant.</p><p>Nom et prénoms de l’élève : <b>${name}</b></p><p>Classe : <b>${className}</b></p><p>Date de la rencontre : ${date}</p><p>Heure : ${time}</p><p>Lieu : ${place}</p><p>Objet de la convocation : ${reason}</p><p>Votre présence est vivement souhaitée. En cas d’empêchement, nous vous prions de prendre contact avec l’administration de l’établissement.</p><p>Veuillez agréer, Madame, Monsieur, l’expression de nos salutations distinguées.</p><p style="text-align:right;margin-top:30px">La Direction<br><br>Signature et cachet</p><hr><h3>Partie à retourner à l’établissement</h3><p>Je soussigné(e), ................................................................................, parent/tuteur de l’élève <b>${name}</b>, en classe de <b>${className}</b>, reconnais avoir reçu la présente convocation.</p><p>Date : ${date} <span style="float:right">Signature du parent : ........................................</span></p></div>`;
 if(kind==='certificate'){
  if(stage==='maternelle'||stage==='primaire'){
   const isMat=stage==='maternelle',schoolName=isMat?'Ecole Maternelle « LUZ CLARITA »':'Ecole Primaire Privée LA DIFFERENCE';
   const ministry=isMat?'MATERNELLE ET PRIMAIRE':'PRIMAIRE ET SECONDAIRE';
   return `<div style="${commonStyle}"><table style="width:100%;border:0"><tr><td style="width:50%;vertical-align:top">REPUBLIQUE DU BENIN<br>---------------<br>MINISTERE DES ENSEIGNEMENTS<br>${ministry}<br>-----------------<br>DEPARTEMENT DE L’ENSEIGNEMENT DE<br>L’ATLANTIQUE ET DU LITTORAL<br>-----------------<br>${isMat?'Ecole Maternelle « LUZ-CLARITA »':'Ecole Primaire Privée LA DIFFERENCE'}<br>07 BP 1345 COTONOU</td><td style="text-align:right;vertical-align:top">CERTIFICAT DE SCOLARITE N°………</td></tr></table><h2 style="text-align:center">CERTIFICAT DE SCOLARITE</h2><p>Le Directeur de ${schoolName}</p><p>certifie que l’élève <b>${name}</b></p><p>Née le ${birth} à -----------------------------------</p><p>Inscrit(e) sous le N° matricule <b>${matricule}</b> a fréquenté l’école</p><p>Du ------------------------------------------ au ----------------------------------------------</p><p>Elève du cours <b>${className}</b> depuis</p><p>Le ------------------------------------ il (elle) mérite les notes suivantes :</p><p style="margin-left:35px">Assiduité : -------------------------------------------<br>Conduite : --------------------------------------------<br>Travail : --------------------------------------------</p><h3 style="text-align:center">OBSERVATIONS PARTICULIERES</h3><p style="height:65px"></p><p style="text-align:right">Abomey Calavi, le ${date}<br>Le Directeur<br><br><b>ATTOLOU Germain Maxime</b></p></div>`;
  }
  return `<div style="${commonStyle}"><div style="position:relative;text-align:center;min-height:95px;padding-left:95px"><img src="logo-gauche.jpg" alt="Logo LA RÉFÉRENCE" style="position:absolute;left:0;top:0;width:82px;height:92px;object-fit:contain"><div>REPUBLIQUE DU BENIN<br>MINISTERE DES ENSEIGNEMENTS PRIMAIRE ET SECONDAIRE<br>Département de l’Enseignement, De l’Atlantique et du Littoral<br>Collège d ’Enseignement Secondaire, Technique Commercial Professionnel et Général<br><b>"LA REFERENCE"</b><br>07 BP 1345 Cotonou/Calavi<br>01 97 87 87 50 / 01 47 47 50 50</div></div><h2 style="text-align:center">CERTIFICAT DE SCOLARITE</h2><p>Je soussigné Mr Germain Maxime ATTOLOU, Directeur du collège d’Enseignement Général Technique Commercial et Professionnel "LA REFERENCE"</p><p>certifie que l….. Nommé(e) <b>${name}</b></p><p>Certifie que ${name}</p><p style="display:flex;align-items:baseline;gap:4px;width:100%">Né(e) le ${birth} à <span style="display:inline-block;flex:1;min-width:0;border-bottom:1px dotted #111;height:1em"></span></p><p style="display:flex;align-items:baseline;gap:4px;width:100%">Département de/du/de la <span style="display:inline-block;flex:1;min-width:0;border-bottom:1px dotted #111;height:1em"></span></p><p style="display:flex;align-items:baseline;gap:4px;width:100%">Fils/Fille de <span style="display:inline-block;flex:1;min-width:0;border-bottom:1px dotted #111;height:1em"></span></p><p style="display:flex;align-items:baseline;gap:4px;width:100%">Et de <span style="display:inline-block;flex:1;min-width:0;border-bottom:1px dotted #111;height:1em"></span></p><p>Suit assidûment les cours de <b>${className}</b> au titre de l’année académique ${esc(year)}</p><p style="display:flex;align-items:baseline;gap:4px;width:100%">Dans mon Etablissement ou il ou elle est inscrit (e) sous le numéro Educ Master <b>${educ}</b> depuis le <span style="display:inline-block;flex:1;min-width:0;border-bottom:1px dotted #111;height:1em"></span></p><p>Il (elle) mérite les notes suivantes :</p><div style="margin-left:40px;width:calc(100% - 40px)"><p style="display:flex;gap:8px;align-items:baseline">Assiduité : <span style="flex:1;border-bottom:1px dotted #111;height:1em"></span></p><p style="display:flex;gap:8px;align-items:baseline">Conduite : <span style="flex:1;border-bottom:1px dotted #111;height:1em"></span></p><p style="display:flex;gap:8px;align-items:baseline">Travail : <span style="flex:1;border-bottom:1px dotted #111;height:1em"></span></p></div><h3 style="text-align:center">OBSERVATION PARTICULIERE</h3><p style="width:100%;border-bottom:1px dotted #111;height:1.5em"></p><p style="width:100%;border-bottom:1px dotted #111;height:1.5em"></p><p style="text-align:right">………………….le ${date}<br>Le Directeur<br><br>Germain Maxime ATTOLOU</p></div>`;
 }
 return `<div style="${commonStyle}"><div style="text-align:center"><b>COLLÈGE LA RÉFÉRENCE</b><br>07 BP 1345 – COTONOU<br>Tél. : 01 95 71 00 71 • 01 97 87 87 50 • 01 51 73 22 60 • 01 47 52 10 35<br>01 40 04 15 58 • 01 53 95 50 08 • 01 66 19 71 75 • 01 48 09 06 18</div><h2 style="text-align:center">FICHE DE JUSTIFICATION D’ABSENCE<br>ET DE RÉGULARISATION DES ÉVALUATIONS</h2><p>Année scolaire : ${esc(year)} <span style="float:right">N° de fiche : ................................</span></p><h3>1. IDENTIFICATION DE L’ÉLÈVE</h3><p>Nom et prénoms : <b>${name}</b></p><p>Classe : <b>${className}</b>　Matricule (facultatif) : <b>${matricule}</b></p><p>N° EDUCMASTER : <b>${educ}</b></p><h3>2. INFORMATIONS RELATIVES À L’ABSENCE</h3><p>Période d’absence : du ${date} au ........ / ........ / ................</p><p>Motif de l’absence : cocher la case correspondante</p><p>□ Maladie / raison de santé　 □ Raison familiale　 □ Autorisation préalable de l’administration</p><p>Autre motif : ${reason}</p><h3>3. ÉVALUATIONS À RÉGULARISER</h3><p>Préciser les matières et les évaluations manquées (interrogation, devoir ou ensemble des évaluations de la période).</p><p style="line-height:2.3">..............................................................................................................................................................................................<br>..............................................................................................................................................................................................<br>..............................................................................................................................................................................................<br>..............................................................................................................................................................................................</p><h3>4. À L’ATTENTION DE L’ENSEIGNANT(E)</h3><p>L’administration, après examen du motif présenté, reconnaît le caractère justifié de l’absence de l’élève désigné(e) ci-dessus. Nous vous prions de bien vouloir prendre les dispositions pédagogiques appropriées afin de permettre à l’élève de régulariser les évaluations qu’il/elle n’a pu effectuer durant cette période. Selon la situation, cette régularisation pourra prendre la forme d’une interrogation ou d’un devoir de remplacement, ou de la reprise des évaluations manquées sur la période concernée.</p><p>Fait à Cotonou, le ${date}<span style="float:right">LA DIRECTION<br><br>Signature et cachet</span></p><p style="text-align:center;margin-top:35px">Document administratif à présenter à l’enseignant(e) concerné(e).</p></div>`;
}
function downloadAdminStudentDocument(format){
 const classId=String(val('adminDocClass')||''),kind=val('adminDocType'),scope=val('adminDocScope')||'student';
 if(!classId)return alert('Choisissez d’abord la classe.');
 const classStudents=db.students.filter(x=>String(x.classId)===classId&&x.status!=='ancien'&&x.status!=='exclu').sort((a,b)=>String(a.name||'').localeCompare(String(b.name||''),'fr'));
 let selectedStudents=[];
 if(kind==='convocation'&&scope==='class')selectedStudents=classStudents;
 else{
  const st=db.students.find(x=>String(x.id)===String(val('adminDocStudent')));
  if(!st)return alert('Choisissez l’apprenant concerné.');
  if(String(st.classId)!==classId)return alert('L’apprenant ne correspond pas à la classe sélectionnée.');
  selectedStudents=[st];
 }
 if(!selectedStudents.length)return alert('Aucun apprenant actif dans cette classe.');
 const labels={convocation:'Convocation des parents',certificate:'Certificat de scolarité',absence:'Fiche de justification d’absence'};
 const pages=selectedStudents.map(st=>'<section class="document-page '+kind+'">'+adminStudentDocumentHtml(st,kind)+'</section>').join('');
 const html=`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${labels[kind]}</title><style>
@page{size:A4 portrait;margin:0}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
html,body{margin:0;padding:0;font-family:"Times New Roman",serif;color:#111}
.document-page{width:210mm;height:297mm;min-height:297mm;max-height:297mm;overflow:hidden;box-sizing:border-box;padding:17mm 15mm 15mm;page-break-after:always;break-after:page;background:#fff;font-size:12pt;line-height:1.38}
.document-page:last-child{page-break-after:auto;break-after:auto}
.document-page p{margin:0 0 11pt}
.document-page h2{font-size:14pt;margin:18pt 0 12pt}
.document-page h3{font-size:11pt;margin:13pt 0 5pt}
.document-page hr{margin:12pt 0}
.document-page table{font-size:11.5pt}
.document-page.convocation{font-size:12pt;line-height:1.4;padding-top:14mm}
.document-page.convocation p{margin:0 0 12pt}
.document-page.convocation h2{font-size:15pt;text-align:center;margin:24pt 0 28pt}
.document-page.convocation h3{font-size:12pt;margin:25pt 0 12pt}
.document-page.convocation div:first-child{text-align:center;font-size:13pt;line-height:1.55}
.document-page.convocation table{width:100%;border-collapse:collapse;margin:12pt 0 18pt}
.document-page.convocation td{padding:4pt 3pt;vertical-align:top}
.document-page.certificate{font-size:12pt;line-height:1.5;padding:13mm 14mm}
.document-page.certificate p{margin:0 0 13pt}
.document-page.certificate h2{text-align:center;font-size:15pt;margin:22pt 0 20pt}
.document-page.certificate h3{text-align:center;font-size:13pt;margin:28pt 0 12pt}
.document-page.certificate div{font-size:12pt!important;line-height:1.5!important}
.document-page.absence{font-family:Arial,sans-serif;font-size:9.5pt;line-height:1.3;padding:12mm 11mm}
.document-page.absence p{margin:0 0 8pt}
.document-page.absence h2{text-align:center;font-size:13pt;margin:12pt 0;background:#edf4f7;border:1px solid #2991bd;padding:8pt}
.document-page.absence h3{font-size:10pt;color:#2584b3;background:#eaf2f6;border:1px solid #c3d0d7;padding:6pt;margin:10pt 0 0}
.document-page.absence div{font-size:9.5pt!important;line-height:1.3!important}
@media screen{body{background:#ddd}.document-page{margin:8mm auto;box-shadow:0 1px 8px #999}}
</style></head><body>${pages}</body></html>`;
 const cleanName=String(selectedStudents[0].name||'eleve').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/[^a-z0-9]+/gi,'_');
 const base='LA_REFERENCE_'+kind+(selectedStudents.length>1?'_'+selectedStudents.length+'_eleves':'_'+cleanName);
 if(format==='word'){
  const blob=new Blob(['\\ufeff',html],{type:'application/msword;charset=utf-8'}),link=document.createElement('a');
  link.href=URL.createObjectURL(blob);link.download=base+'.doc';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1500);return;
 }
 const frame=document.createElement('iframe');frame.setAttribute('aria-hidden','true');
 frame.style.cssText='position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0';document.body.appendChild(frame);
 const w=frame.contentWindow;w.document.open();w.document.write(html.replace('</body>','<script>window.onload=()=>setTimeout(()=>window.print(),300)<\\/script></body>'));w.document.close();
 setTimeout(()=>{try{w.focus();w.print();}catch(e){alert('Impossible d’ouvrir l’impression. Utilisez le téléchargement Word ou vérifiez les paramètres du navigateur.');}finally{setTimeout(()=>frame.remove(),1200);}},450);
}

function printClassEdition(){
 const id=Number(val('editionClass')),period=val('editionPeriod'),cls=db.classes.find(c=>Number(c.id)===id);
 if(!cls)return alert('Choisissez une classe.');
 const students=db.students.filter(s=>Number(s.classId)===id).sort((a,b)=>a.name.localeCompare(b.name,'fr'));
 if(!students.length)return alert('Aucun élève enregistré dans cette classe.');
 const selected=[...document.querySelectorAll('.edition-doc:checked')].map(x=>x.value);if(!selected.length)return alert('Cochez au moins un document.');
 const title=`GROUPE SCOLAIRE LA RÉFÉRENCE`;
 const heading=(t)=>`<header class="doc-head"><h2>${title}</h2><h3>${esc(t)}</h3><p>Classe : <b>${esc(cls.name)}</b> · Année scolaire : ${esc(currentSchoolYear())}</p></header>`;
 const table=(heads,rows)=>`<table><thead><tr>${heads.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows||`<tr><td colspan="${heads.length}">Aucune donnée enregistrée</td></tr>`}</tbody></table>`;
 let docs='';
 if(selected.includes('roster')){const rows=students.map((s,i)=>{const parentLink=liveStudentParentLinks.find(p=>String(p.eleve_id)===String(s.id));return `<tr><td>${i+1}</td><td>${esc(s.name)}</td><td>${esc(s.sex||'—')}</td><td>${esc(s.birthDate||'—')}</td><td>${esc(s.matricule||'—')}</td><td>${esc(s.educmasterId||'—')}</td><td>${esc(s.phone||'—')}</td><td>${esc(parentLink?.parents?.telephone||'—')}</td><td></td></tr>`}).join('');docs+=`<section class="sheet">${heading('LISTE NOMINATIVE DES ÉLÈVES')}${table(['N°','Nom et prénoms','Sexe','Date de naissance','Matricule','N° ÉducMaster','Téléphone apprenant','Téléphone parent','Signature'],rows)}<p class="count">Effectif : ${students.length} élève(s)</p></section>`;}
 if(selected.includes('grades')){docs+=students.map(st=>{const ns=db.grades.filter(g=>g.student===st.name&&g.period===period);const subjects=[...new Set(ns.map(g=>g.matter))];const rows=subjects.map(m=>{const a=ns.filter(g=>g.matter===m),get=t=>a.find(g=>String(g.type||'').toLowerCase()===t.toLowerCase())?.note, i=get('Moyenne d’interrogation'),d1=get('Premier devoir'),d2=get('Deuxième devoir'),vals=[i,d1,d2].filter(v=>v!==undefined&&v!==null&&v!=='').map(Number),avg=vals.length===3?vals.reduce((x,y)=>x+y,0)/3:null;return `<tr><td>${esc(m)}</td><td>${i??'—'}</td><td>${d1??'—'}</td><td>${d2??'—'}</td><td><b>${avg===null?'—':avg.toFixed(2)}</b></td><td>${a[0]?.coeff??1}</td></tr>`}).join('');return `<section class="sheet">${heading('FICHE DE NOTES — SECONDAIRE') }<p><b>Élève :</b> ${esc(st.name)} · <b>Matricule :</b> ${esc(st.matricule||'—')}</p><p><b>Période :</b> ${esc(period)}</p>${table(['Matière','Moy. interrogation','1er devoir','2e devoir','Moyenne /20','Coeff.'],rows)}<p style="margin-top:35px">Moyenne matière = (interrogation + devoir 1 + devoir 2) ÷ 3. Les moyennes ne sont calculées que lorsque les trois notes existent.</p><p>Signature du professeur principal : ____________________</p></section>`;}).join('');}
 if(selected.includes('bulletins')){docs+=students.map(st=>{const ns=db.grades.filter(g=>g.student===st.name&&g.period===period);const names=[...new Set(ns.map(n=>n.matter))];let sum=0,coSum=0;const rows=names.map(name=>{const arr=ns.filter(n=>n.matter===name),co=Number(liveSubjects.find(m=>m.nom===name)?.coefficient||arr[0]?.coeff||1),find=t=>arr.find(n=>String(n.type||'').toLowerCase()===t.toLowerCase())?.note,i=find('Moyenne d’interrogation'),d1=find('Premier devoir'),d2=find('Deuxième devoir'),complete=[i,d1,d2].every(v=>v!==undefined&&v!==null&&v!==''),avg=complete?(Number(i)+Number(d1)+Number(d2))/3:null;if(avg!==null){sum+=avg*co;coSum+=co;}return `<tr><td>${esc(name)}</td><td>${co}</td><td>${i??'—'}</td><td>${d1??'—'}</td><td>${d2??'—'}</td><td>${avg===null?'—':avg.toFixed(2)+'/20'}</td></tr>`}).join('');const avg=coSum?sum/coSum:null;const appreciation=avg===null?'Non calculable':avg>=16?'Très bien':avg>=14?'Bien':avg>=12?'Assez bien':avg>=10?'Passable':'Insuffisant';return `<section class="sheet">${heading('BULLETIN SCOLAIRE') }<div class="student-line">${st.photo_url?`<img src="${esc(st.photo_url)}" class="student-photo">`:''}<p><b>Élève :</b> ${esc(st.name)}<br><b>Matricule :</b> ${esc(st.matricule||'—')}<br><b>N° ÉducMaster :</b> ${esc(st.educmasterId||'—')}<br><b>Période :</b> ${esc(period)}</p></div>${table(['Matière','Coeff.','Interrogation','Devoir 1','Devoir 2','Moyenne'],rows)}<h3>Moyenne générale : ${avg===null?'Non calculable':avg.toFixed(2)+'/20'}</h3><p>Appréciation : <b>${appreciation}</b></p><p class="signatures">Le professeur principal ____________________　Le chef d’établissement ____________________</p></section>`;}).join('');}
 if(selected.includes('cards')){docs+=students.map(st=>`<section class="card-print"><h3>${title}</h3><b>CARTE SCOLAIRE</b>${st.photo_url?`<img src="${esc(st.photo_url)}">`:''}<p><b>${esc(st.name)}</b></p><p>Classe : ${esc(cls.name)}</p><p>Matricule : ${esc(st.matricule||'—')}</p><p>N° ÉducMaster : ${esc(st.educmasterId||'—')}</p><p>Année scolaire : 2026-2027</p></section>`).join('');}
 if(selected.includes('timetable')){const ts=liveTimetable.filter(t=>Number(t.classe_id)===id).sort((a,b)=>String(a.jour).localeCompare(String(b.jour),'fr')||String(a.heure_debut).localeCompare(String(b.heure_debut)));const rows=ts.map(t=>{const m=liveSubjects.find(x=>Number(x.id)===Number(t.matiere_id)),teacher=db.teachers.find(x=>Number(x.id)===Number(t.enseignant_id));return `<tr><td>${esc(t.jour)}</td><td>${String(t.heure_debut||'').slice(0,5)} – ${String(t.heure_fin||'').slice(0,5)}</td><td>${esc(m?.nom||'—')}</td><td>${esc(teacher?.name||'—')}</td><td>${esc(t.salle||'—')}</td></tr>`}).join('');docs+=`<section class="sheet">${heading('EMPLOI DU TEMPS')}${table(['Jour','Horaire','Matière','Enseignant','Salle'],rows)}</section>`;}
 if(selected.includes('debts')){const debtItems=liveStudentSchedules.filter(x=>Number(x.reste_a_payer)>0&&students.some(st=>String(st.id)===String(x.eleve_id)));const debtRows=debtItems.map(x=>{const st=students.find(z=>String(z.id)===String(x.eleve_id));return `<tr><td>${esc(st?.name||'—')}</td><td>${esc(x.libelle||('Tranche '+x.numero_tranche))}</td><td>${x.date_echeance?new Date(x.date_echeance+'T00:00:00').toLocaleDateString('fr-FR'):'À l’inscription'}</td><td>${Number(x.montant_net||0).toLocaleString('fr-FR')} FCFA</td><td>${Number(x.montant_paye||0).toLocaleString('fr-FR')} FCFA</td><td><b>${Number(x.reste_a_payer||0).toLocaleString('fr-FR')} FCFA</b></td></tr>`}).join('');const total=debtItems.reduce((a,x)=>a+Number(x.reste_a_payer||0),0);docs+=`<section class="sheet">${heading('ÉTAT DES IMPAYÉS DE SCOLARITÉ')}${table(['Élève','Tranche','Échéance','Net dû','Payé','Reste à payer'],debtRows)}<h3>Total restant dû pour la classe : ${total.toLocaleString('fr-FR')} FCFA</h3></section>`;}
 const orientation=window.prompt('Orientation d’impression : saisissez P pour Portrait ou L pour Paysage.','P');if(orientation===null)return;const landscape=/^l/i.test(String(orientation).trim());
 const w=window.open('','_blank');if(!w)return alert('Autorisez les fenêtres contextuelles pour imprimer.');
 w.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Édition ${esc(cls.name)}</title><style>@page{size:A4 ${landscape?'landscape':'portrait'};margin:12mm}body{font-family:Arial,sans-serif;color:#111;font-size:11pt}.sheet{page-break-after:always;break-after:page;min-height:${landscape?'170mm':'260mm'}}.doc-head{text-align:center;margin-bottom:18px}.doc-head h2{font-size:18px;margin:0 0 8px}.doc-head h3{font-size:15px;margin:4px}.doc-head p{text-align:center}table{width:100%;border-collapse:collapse;margin:14px 0}th,td{border:1px solid #555;padding:6px;text-align:left}th{background:#eee}.count{text-align:right;font-weight:bold}.student-line{display:flex;gap:16px;align-items:center}.student-photo{width:75px;height:90px;object-fit:cover}.signatures{margin-top:45px}.card-print{display:inline-block;vertical-align:top;width:46%;min-height:180px;border:2px solid #234;padding:10px;margin:1%;box-sizing:border-box;page-break-inside:avoid}.card-print h3{text-align:center;font-size:13px}.card-print img{float:right;width:60px;height:75px;object-fit:cover}@media print{button{display:none}}</style></head><body>${docs}<script>window.onload=()=>setTimeout(()=>window.print(),350)<\/script></body></html>`);w.document.close();
}
function classSelectOptions(){return db.classes.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('');}
function bulletinsPage(){
 const years=liveYears.map(y=>`<option value="${y.id}" ${y.active?'selected':''}>${esc(y.libelle)}</option>`).join('');
 return pageShell('Bulletins scolaires','Bulletin officiel A4 — impression individuelle ou par classe','Imprimer tous les bulletins','printClassBulletins(\'class\')',`<div class="card"><div class="form-grid"><label>Année scolaire<select id="bulletinYear">${years}</select></label><label>Classe<select id="bulletinClass" onchange="refreshBulletinStudents()">${classSelectOptions()}</select></label><label>Période<select id="bulletinPeriod"><option>1er trimestre</option><option>2e trimestre</option><option>3e trimestre</option></select></label><label>Apprenant<select id="bulletinStudent"><option value="">Choisir un apprenant</option></select></label></div><div class="toolbar" style="margin-top:14px"><button class="btn primary" onclick="printClassBulletins('student')">Imprimer le bulletin de l’apprenant choisi</button><button class="btn primary" onclick="printClassBulletins('class')">Imprimer tous les bulletins de la classe</button><button class="btn light" onclick="printSubjectWorkStats()">Imprimer statistiques du travail par matière</button><button class="btn light" onclick="printBulletinWithdrawalSheets()">Imprimer fiches de retrait</button></div><p class="muted">Pour un seul bulletin, choisissez d’abord la classe puis l’apprenant. Pour toute la classe, utilisez le deuxième bouton. Chaque bulletin est imprimé sur une page A4.</p></div>`);
}
function refreshBulletinStudents(){
 const select=document.getElementById('bulletinStudent');if(!select)return;
 const classId=Number(val('bulletinClass')),list=db.students.filter(st=>Number(st.classId)===classId).sort((a,b)=>String(a.name).localeCompare(String(b.name),'fr'));
 select.innerHTML='<option value="">Toute la classe</option>'+list.map(st=>`<option value="${st.id}">${esc(st.name)}</option>`).join('');
}
function bulletinPrintWindow(title,body,landscape=false){const frame=document.createElement('iframe');frame.setAttribute('aria-hidden','true');frame.style.cssText='position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none';document.body.appendChild(frame);const w=frame.contentWindow;w.document.open();w.document.write(`<!doctype html><html lang="fr"><meta charset="utf-8"><title>${esc(title)}</title><style>@page{size:A4 ${landscape?'landscape':'portrait'};margin:10mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font:10px Arial;color:#111}h1,h2{text-align:center;color:#174b78;margin:5px 0}h2{font-size:16px}.meta{display:flex;gap:22px;align-items:center;margin:12px 0;font-size:11px}.meta span{white-space:nowrap}table{width:100%;border-collapse:collapse;margin-top:10px}th,td{border:1px solid #555;padding:5px 4px;text-align:center}th{background:#e9b85c;color:#111;font-weight:bold}.stats th,.stats td{font-size:9px}.stats .subject,.withdraw .student{text-align:left}.withdraw th,.withdraw td{font-size:9px;padding:5px 3px}.sign{height:25px;min-width:58px}.summary th,.summary td{font-size:9px;padding:6px 3px}.count{margin-top:12px}.foot{margin-top:18px;display:flex;justify-content:space-between;font-size:10px}h3{text-align:center;margin:18px 0 5px}</style><h1>GROUPE SCOLAIRE LA RÉFÉRENCE</h1>${body}<script>window.onload=()=>setTimeout(()=>window.print(),250)<\\/script></html>`);w.document.close();setTimeout(()=>{try{w.focus();w.print();}catch(e){notifyError('Impression',e);}finally{setTimeout(()=>frame.remove(),1500);}},500);}
function bulletinClassAnalysis(classId,yearId,period){
 const students=db.students.filter(s=>Number(s.classId)===Number(classId));
 const mappings=liveClassSubjects.filter(x=>Number(x.classe_id)===Number(classId)&&Number(x.annee_scolaire_id)===Number(yearId)&&x.actif!==false);
 const subjects=mappings.length?mappings.map(x=>({subject:liveSubjects.find(m=>Number(m.id)===Number(x.matiere_id)),coef:Number(x.coefficient)||1})).filter(x=>x.subject):liveSubjects.map(subject=>({subject,coef:Number(subject.coefficient)||1}));
 const norm=t=>String(t||'').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().trim();
 const subjectRows=subjects.map(({subject,coef})=>{
  const averages=students.map(st=>{
   const ns=db.grades.filter(g=>Number(g.studentId)===Number(st.id)&&Number(g.matterId)===Number(subject.id)&&Number(g.yearId)===Number(yearId)&&g.period===period);
   const get=names=>ns.find(n=>names.some(t=>norm(n.type)===norm(t)))?.note;
   const vals=[get(['Moyenne d’interrogation','Moyenne interrogation','Interrogation']),get(['Premier devoir','Devoir 1']),get(['Deuxième devoir','Devoir 2'])];
   return vals.every(v=>v!==undefined&&v!==null&&v!=='')?vals.reduce((sum,v)=>sum+Number(v),0)/3:null;
  });
  const assessed=averages.filter(v=>v!==null),pass=assessed.filter(v=>v>=10).length,fail=assessed.length-pass;
  return {id:Number(subject.id),name:subject.nom,coef,assessed:assessed.length,pass,fail,passRate:assessed.length?pass/assessed.length*100:0,failRate:assessed.length?fail/assessed.length*100:0,low:assessed.length?Math.min(...assessed):null,high:assessed.length?Math.max(...assessed):null,mean:assessed.length?assessed.reduce((x,y)=>x+y,0)/assessed.length:null};
 });
 const pupilRows=students.map(st=>{
  let points=0,coefTotal=0,assessedSubjects=0;
  for(const subject of subjectRows){
   const ns=db.grades.filter(g=>Number(g.studentId)===Number(st.id)&&Number(g.matterId)===subject.id&&Number(g.yearId)===Number(yearId)&&g.period===period);
   const get=names=>ns.find(n=>names.some(t=>norm(n.type)===norm(t)))?.note;
   const vals=[get(['Moyenne d’interrogation','Moyenne interrogation','Interrogation']),get(['Premier devoir','Devoir 1']),get(['Deuxième devoir','Devoir 2'])];
   if(vals.every(v=>v!==undefined&&v!==null&&v!=='')){const avg=vals.reduce((x,y)=>x+Number(y),0)/3;points+=avg*subject.coef;coefTotal+=subject.coef;assessedSubjects++;}
  }
  return {st,points,coefTotal,avg:coefTotal?points/coefTotal:null,assessedSubjects};
 }).sort((a,b)=>{if(a.avg===null&&b.avg===null)return String(a.st.name).localeCompare(String(b.st.name),'fr');if(a.avg===null)return 1;if(b.avg===null)return -1;return b.avg-a.avg||String(a.st.name).localeCompare(String(b.st.name),'fr');});
 let currentRank=0,lastAverage=null;
 pupilRows.forEach(x=>{if(x.avg===null){x.rank=null;return;}if(lastAverage===null||x.avg!==lastAverage)currentRank++;x.rank=currentRank;lastAverage=x.avg;});
 const means=pupilRows.map(x=>x.avg).filter(v=>v!==null);
 return {students,subjectRows,pupilRows,effectif:students.length,assessed:pupilRows.length,pass:pupilRows.filter(x=>x.avg>=10).length,fail:pupilRows.filter(x=>x.avg<10).length,classMean:means.length?means.reduce((a,b)=>a+b,0)/means.length:null,high:means.length?Math.max(...means):null,low:means.length?Math.min(...means):null};
}
function bulletinSelection(){
 const classId=Number(val('bulletinClass')),yearId=Number(val('bulletinYear')),period=val('bulletinPeriod'),cls=db.classes.find(c=>Number(c.id)===classId);
 if(!cls||!yearId||!period){alert('Choisissez une année scolaire, une classe et une période.');return null;}
 const analysis=bulletinClassAnalysis(classId,yearId,period);
 if(!analysis.students.length){alert('Aucun élève dans cette classe.');return null;}
 return {classId,yearId,period,cls,analysis,year:liveYears.find(y=>Number(y.id)===yearId)};
}
function printSubjectWorkStats(){
 const selected=bulletinSelection();if(!selected)return;
 const {cls,year,period,analysis}=selected,fmt=v=>v===null?'—':Number(v).toFixed(2).replace('.',',');
 const rows=analysis.subjectRows.map(x=>'<tr><td class="subject">'+esc(x.name)+'</td><td>'+x.assessed+'</td><td>'+x.pass+'</td><td>'+fmt(x.passRate)+'%</td><td>'+x.fail+'</td><td>'+fmt(x.failRate)+'%</td><td>'+fmt(x.low)+'</td><td>'+fmt(x.high)+'</td><td>'+fmt(x.mean)+'</td></tr>').join('');
 const body=`<h2>BILAN DU ${esc(period.toUpperCase())}</h2><div class="meta"><b>Classe :</b> ${esc(cls.name)} <span><b>Effectif :</b> ${analysis.effectif}</span><span><b>Année scolaire :</b> ${esc(year?.libelle||'')}</span></div><table class="stats"><thead><tr><th>Disciplines</th><th>Effectif</th><th>Avant la moy.</th><th>% moy.</th><th>Non moy.</th><th>% non moy.</th><th>Moy. faible</th><th>Moy. forte</th><th>Moy. classe</th></tr></thead><tbody>${rows}</tbody></table><h3>Bilan de la classe</h3><table class="summary"><tr><th>Effectif</th><th>Élèves évalués</th><th>Moyens (≥10)</th><th>Non moyens</th><th>% réussite</th><th>Moyenne forte</th><th>Moyenne faible</th><th>Moyenne classe</th></tr><tr><td>${analysis.effectif}</td><td>${analysis.assessed}</td><td>${analysis.pass}</td><td>${analysis.fail}</td><td>${analysis.assessed?fmt(analysis.pass/analysis.assessed*100)+'%':'—'}</td><td>${fmt(analysis.high)}</td><td>${fmt(analysis.low)}</td><td>${fmt(analysis.classMean)}</td></tr></table><div class="foot"><span>Le Censeur : __________________</span><span>Le Directeur : __________________</span></div>`;
 bulletinPrintWindow('Bilan du trimestre par matière',body,true);
}
function printBulletinWithdrawalSheets(){
 const selected=bulletinSelection();if(!selected)return;
 const {cls,year,period,analysis}=selected,fmt=v=>v===null?'—':Number(v).toFixed(2).replace('.',',');
 const rows=analysis.pupilRows.map((x,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(x.st.matricule||'—')+'</td><td class="student">'+esc(x.st.name)+'</td><td>'+fmt(x.points)+'</td><td>'+fmt(x.coefTotal)+'</td><td>'+fmt(x.avg)+'</td><td>'+x.rank+(x.rank===1?'ère':'ème')+'</td><td class="sign"></td><td class="sign"></td></tr>').join('');
 const body=`<h2>${esc(year?.libelle||'')} — ${esc(period.toUpperCase())}</h2><h2>FICHE DE RETRAIT DE BULLETIN</h2><div class="meta"><b>Classe :</b> ${esc(cls.name)} <span><b>Effectif :</b> ${analysis.effectif}</span></div><table class="withdraw"><thead><tr><th>N°</th><th>Matricule</th><th>Nom et prénom</th><th>Total / Moy. × Coef.</th><th>Total des Coef.</th><th>Moyenne</th><th>Rang</th><th>Date</th><th>Signature</th></tr></thead><tbody>${rows}</tbody></table><p class="count">Nombre de lignes : ${analysis.students.length}</p><div class="foot"><span>Secrétariat : __________________</span><span>Direction : __________________</span></div>`;
 bulletinPrintWindow('Fiche de retrait des bulletins',body,true);
}
async function printClassBulletins(mode='class'){
 if(!liveMode||!supabaseClient)return alert('Connectez-vous à la plateforme pour imprimer les bulletins.');
 const classId=Number(val('bulletinClass')),bulletinPeriodValue=String(val('bulletinPeriod')||'').trim(),yearId=Number(val('bulletinYear'));
 if(!bulletinPeriodValue)return alert('Choisissez une période avant l’impression des bulletins.');
 const cls=db.classes.find(c=>Number(c.id)===classId),year=liveYears.find(y=>Number(y.id)===yearId);
 if(!year)return alert('Choisissez une année scolaire.'); if(!cls)return alert('Choisissez une classe.');
 const allStudents=db.students.filter(s=>Number(s.classId)===classId);
 const selectedStudentId=Number(val('bulletinStudent')||0);
 if(mode==='student'&&!selectedStudentId)return alert('Choisissez un apprenant dans la classe avant de lancer son bulletin.');
 const students=mode==='student'?allStudents.filter(s=>Number(s.id)===selectedStudentId):allStudents;
 if(!students.length)return alert(mode==='student'?'L’apprenant choisi ne figure pas dans cette classe.':'Aucun élève dans cette classe.');
 const site=currentSite(); if(!site)return alert('Établissement actif introuvable.');
 const orientation=window.prompt('Orientation du bulletin : saisissez P pour Portrait ou L pour Paysage.','P');if(orientation===null)return;const landscape=/^l/i.test(String(orientation).trim());
 const printFrame=document.createElement('iframe');
 printFrame.setAttribute('aria-hidden','true');
 printFrame.style.cssText='position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
 document.body.appendChild(printFrame);
 const printWindow=printFrame.contentWindow;
 printWindow.document.open();
 printWindow.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Préparation du bulletin</title></head><body style="font-family:Arial;padding:30px">Préparation du bulletin en cours…</body></html>');
 printWindow.document.close();
 const girls=allStudents.filter(s=>/^(f|féminin|female)/i.test(String(s.sex||'').trim())).length;
 const boys=allStudents.filter(s=>/^(m|masculin|male|garçon)/i.test(String(s.sex||'').trim())).length;
 const btns=[...document.querySelectorAll('button[onclick*="printClassBulletins"]')],btn=btns.find(x=>x.getAttribute('onclick')?.includes("'"+mode+"'"))||null;btns.forEach(x=>{x.disabled=true;});
 try{
  const prepared=students.map(st=>{
   const ns=db.grades.filter(g=>Number(g.studentId)===Number(st.id)&&g.period===bulletinPeriodValue&&Number(g.yearId)===yearId);
   const subjects=[...new Set(ns.map(n=>n.matter))]; let weighted=0,coeffTotal=0; const qrSubjects=[];
   const rows=subjects.map(name=>{
    const arr=ns.filter(n=>n.matter===name),matterId=arr[0]?.matterId;
    const mapping=liveClassSubjects.find(m=>Number(m.classe_id)===classId&&Number(m.matiere_id)===Number(matterId)&&Number(m.annee_scolaire_id)===yearId);
    const co=Number(mapping?.coefficient||liveSubjects.find(m=>m.nom===name)?.coefficient||arr[0]?.coeff||1);
    const norm=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const find=t=>arr.find(n=>norm(n.type)===norm(t))?.note;
    const interrogation=find('Moyenne d’interrogation')??find('Moyenne interrogation')??find('Interrogation');
    const d1=find('Premier devoir')??find('Devoir 1'); const d2=find('Deuxième devoir')??find('Devoir 2');
    const complete=[interrogation,d1,d2].every(v=>v!==undefined&&v!==null&&v!=='');
    const avg=complete?(Number(interrogation)+Number(d1)+Number(d2))/3:null;
    if(avg!==null){weighted+=avg*co;coeffTotal+=co;}
    const appreciation=avg===null?'—':avg>=16?'TRÈS BIEN':avg>=14?'BIEN':avg>=12?'ASSEZ BIEN':avg>=10?'PASSABLE':'INSUFFISANT';
    qrSubjects.push({nom:name,moyenne_interrogation:interrogation??null,devoir1:d1??null,devoir2:d2??null,moyenne:avg===null?null:Number(avg.toFixed(2)),coefficient:co,moyenne_coefficiente:avg===null?null:Number((avg*co).toFixed(2)),appreciation});
    return `<tr><td>${esc(name)}</td><td>${interrogation??'—'}</td><td>${d1??'—'}</td><td>${d2??'—'}</td><td>${avg===null?'—':avg.toFixed(2)}</td><td>${co}</td><td>${avg===null?'—':(avg*co).toFixed(2)}</td><td>—</td><td>${appreciation}</td></tr>`;
   }).join('');
   const avg=coeffTotal?weighted/coeffTotal:null;
   const classifySubject=name=>{
    const n=String(name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    if(/math|mathem|svt|biolog|pct|physique|chimie|science|informatique|technolog/.test(n))return 'scientifique';
    if(/communication|lecture|franc|litter|histoire|geograph|anglais|espagnol|allemand|philosoph|langue/.test(n))return 'litteraire';
    return null;
   };
   const groupBalance=kind=>{
    const list=qrSubjects.filter(x=>classifySubject(x.nom)===kind&&x.moyenne!==null);
    const totalCoef=list.reduce((sum,x)=>sum+Number(x.coefficient||0),0);
    const totalPoints=list.reduce((sum,x)=>sum+Number(x.moyenne||0)*Number(x.coefficient||0),0);
    return {points:totalPoints,coef:totalCoef,mean:totalCoef?totalPoints/totalCoef:null};
   };
   const scientific=groupBalance('scientifique'),literary=groupBalance('litteraire');
   const termAvgs=['1er trimestre','2e trimestre','3e trimestre'].map(p=>studentPeriodAverage(st.id,p,yearId));
   const annual=termAvgs.every(v=>v!==null)?(2*termAvgs[2]+((termAvgs[0]+termAvgs[1])/2))/3:null;
   return {st,rows,avg,termAvgs,annual,qrSubjects,scientific,literary};
  });
  const subjectRanks=new Map();
  for(const subject of liveSubjects){const scores=prepared.map(item=>({studentId:Number(item.st.id),avg:item.qrSubjects.find(x=>x.nom===subject.nom)?.moyenne??null})).filter(x=>x.avg!==null).sort((a,b)=>b.avg-a.avg);scores.forEach((x,i)=>subjectRanks.set(`${x.studentId}:${subject.id}`,i+1));}
  // Les rangs sont calculés après la préparation des moyennes de tous les élèves.
  // On reconstruit ensuite les lignes du bulletin pour éviter toute référence prématurée.
  for(const item of prepared){
   item.rows=item.qrSubjects.map(x=>{
    const subject=liveSubjects.find(m=>m.nom===x.nom),subjectRank=subject?subjectRanks.get(`${Number(item.st.id)}:${Number(subject.id)}`):null;
    return `<tr><td>${esc(x.nom)}</td><td>${x.moyenne_interrogation??'—'}</td><td>${x.devoir1??'—'}</td><td>${x.devoir2??'—'}</td><td>${x.moyenne===null?'—':Number(x.moyenne).toFixed(2)}</td><td>${x.coefficient}</td><td>${x.moyenne_coefficiente===null?'—':Number(x.moyenne_coefficiente).toFixed(2)}</td><td>${subjectRank?subjectRank+'e':'—'}</td><td>${esc(x.appreciation)}</td></tr>`;
   }).join('');
  }
  const classAvgs=allStudents.map(st=>studentPeriodAverage(st.id,bulletinPeriodValue,yearId)).filter(v=>v!==null&&v!==undefined).map(Number);
  const annualAvgs=allStudents.map(st=>{const a=['1er trimestre','2e trimestre','3e trimestre'].map(p=>studentPeriodAverage(st.id,p,yearId));return a.every(v=>v!==null)?(2*a[2]+((a[0]+a[1])/2))/3:null;}).filter(v=>v!==null&&v!==undefined).map(Number);
  const fmt=v=>v===null||v===undefined?'—':Number(v).toFixed(2);
  // Émettre un jeton neuf par bulletin : toute réimpression révoque automatiquement l'ancien.
  for(const item of prepared){
   const rank=item.avg===null?null:prepared.filter(x=>x.avg!==null&&x.avg>item.avg).length+1;
   const payload={apprenant:item.st.name,classe:cls.name,matricule:item.st.matricule||null,numero_educmaster:item.st.educmasterId||null,annee_scolaire:year.libelle,effectif:allStudents.length,matieres:item.qrSubjects.map(x=>({...x,rang:subjectRanks.get(`${Number(item.st.id)}:${Number(liveSubjects.find(m=>m.nom===x.nom)?.id)}`)||null})),bilan_scientifique:{total_points:fmt(item.scientific.points),total_coefficients:fmt(item.scientific.coef),moyenne:fmt(item.scientific.mean)},bilan_litteraire:{total_points:fmt(item.literary.points),total_coefficients:fmt(item.literary.coef),moyenne:fmt(item.literary.mean)},moyenne_generale:item.avg===null?null:fmt(item.avg),rang:rank,forte_moyenne:fmt(classAvgs.length?Math.max(...classAvgs):null),faible_moyenne:fmt(classAvgs.length?Math.min(...classAvgs):null),appreciation:item.avg===null?'Non calculable':item.avg>=16?'Très bien':item.avg>=14?'Bien':item.avg>=12?'Assez bien':item.avg>=10?'Passable':'Insuffisant'};
   // Le QR code est facultatif : sa panne ne doit jamais bloquer l'impression du bulletin.
   try{
    const issued=await supabaseClient.functions.invoke('bulletin-qr',{body:{action:'issue',eleve_id:Number(item.st.id),annee_scolaire_id:yearId,etablissement_id:site.id,periode:bulletinPeriodValue,moyenne_generale:item.avg,appreciation:payload.appreciation,bulletin_data:payload}});
    item.verificationUrl=!issued.error?issued.data?.verification_url||'':'';
   item.payload=payload;
   }catch(qrError){item.verificationUrl='';}
  }
  const pages=prepared.map(({st,rows,avg,termAvgs,annual,verificationUrl,scientific,literary,payload})=>{
   const itemScientific=scientific||{points:0,coef:0,mean:null},itemLiterary=literary||{points:0,coef:0,mean:null};
   const rank=avg===null?'—':(classAvgs.filter(v=>v>avg).length+1)+'e';
   const annualRank=annual===null?'—':(annualAvgs.filter(v=>v>annual).length+1)+'e';
   const decision=avg===null?'':avg>=16?'Félicitation':avg>=14?'Encouragement':avg>=12?'Tableau d’honneur':avg>=10?'':'Avertissement';
   return `<section class="sheet">
    <header class="school-head"><img class="school-logo left-logo" src="/logo-gauche.jpg" alt="Logo LA RÉFÉRENCE"><div class="school-title"><b>RÉPUBLIQUE DU BÉNIN</b><br>Ministère de l’Enseignement Secondaire, Technique et de la Formation Professionnelle<br><b>GROUPE SCOLAIRE LA RÉFÉRENCE (GSR)</b><br><b>${esc(site.nom||'ÉTABLISSEMENT')}</b><br><small>Fondateur : 95710071 / 97878750 (Message)</small></div><img class="school-logo right-logo" src="/logo-droit.jpg" alt="Armoiries du Bénin"></header>
    <div class="banner"><b>BULLETIN DE NOTES</b><span>Année Scolaire : ${esc(year.libelle)}</span></div>
    <div class="term">${esc(bulletinPeriodValue.toUpperCase())}</div>
    <div class="identity"><div class="student-photo"></div><div class="student-details"><div><b>Nom :</b> ${esc(st.lastName||st.name||'')}</div><div><b>Prénom :</b> ${esc(st.firstName||'')}</div><div><b>Date de naissance :</b> ${esc(st.birthDate||'—')}</div><div><b>Lieu de naissance :</b> ${esc(st.birthPlace||'—')}</div><div><b>Sexe :</b> ${esc(st.sex||'—')}</div><div><b>Matricule :</b> ${esc(st.matricule||'—')}</div></div><span class="qr-wrap">${'<img class="qr-code" src="https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(verificationUrl||JSON.stringify(payload||{}))}" alt="Code de vérification du bulletin">'}<small>Vérification du bulletin</small></span><div class="student-school"><div><b>Classe :</b> ${esc(cls.name)}</div><div><b>Effectif :</b> ${allStudents.length}</div><div><b>Statut :</b> ${avg===null?'Non évalué':avg>=10?'Passant':'Insuffisant'}</div><div><b>Année scolaire :</b> ${esc(year.libelle)}</div><div><b>N° Educmaster :</b> ${esc(st.educmasterId||'—')}</div><div><b>Filles :</b> ${girls} &nbsp; <b>Garçons :</b> ${boys}</div></div></div>
    <table class="marks"><thead><tr><th>Matières</th><th>Moy Int</th><th>Dev 1</th><th>Dev 2</th><th>Moy.</th><th>Coef</th><th>Moy. Coef.</th><th>Rang</th><th>Appréciation</th></tr></thead><tbody>${rows||'<tr><td colspan="9">Aucune note saisie pour cette période</td></tr>'}</tbody></table>
    <div class="lower"><div class="leftcol"><table class="summary"><tr><th>MOY TRIMESTRIELLE</th><td class="highlight">${fmt(avg)} / 20</td></tr><tr><th>RANG</th><td class="highlight">${rank}</td></tr><tr><th>FORTE MOYENNE</th><td>${fmt(classAvgs.length?Math.max(...classAvgs):null)}</td></tr><tr><th>FAIBLE MOYENNE</th><td>${fmt(classAvgs.length?Math.min(...classAvgs):null)}</td></tr></table><table class="summary"><tr><th>MOY. 1er TRIM</th><td>${fmt(termAvgs[0])}</td></tr><tr><th>MOY. 2e TRIM</th><td>${fmt(termAvgs[1])}</td></tr><tr><th>MOY. 3e TRIM</th><td>${fmt(termAvgs[2])}</td></tr></table><table class="summary"><tr><th>MOY ANNUELLE</th><td>${fmt(annual)}</td></tr><tr><th>FORTE MOY. ANNUELLE</th><td>${fmt(annualAvgs.length?Math.max(...annualAvgs):null)}</td></tr><tr><th>FAIBLE MOY. ANNUELLE</th><td>${fmt(annualAvgs.length?Math.min(...annualAvgs):null)}</td></tr><tr><th>RANG ANNUEL</th><td>${annualRank}</td></tr></table></div>
     <div class="middlecol"><table class="council"><thead><tr><th colspan="2">Conseil des enseignants</th></tr></thead><tbody>${[['Félicitation','Félicitation'],['Encouragement','Encouragement'],['Tableau d’honneur','Tableau d’honneur'],['Avertissement','Avertissement'],['Blâme','Blâme'],['Renvoi','Renvoi']].map(([label,key])=>`<tr><td>${label}</td><td class="check">${decision===key?'☑':'□'}</td></tr>`).join('')}</tbody></table></div>
     <div class="rightcol"><div class="assessment"><b>Bilan scientifique</b><table class="group-balance"><tr><th>Total points</th><th>Total coef.</th><th>Moyenne</th></tr><tr><td>${fmt(itemScientific.points)}</td><td>${fmt(itemScientific.coef)}</td><td>${fmt(itemScientific.mean)}</td></tr></table><b>Bilan littéraire</b><table class="group-balance"><tr><th>Total points</th><th>Total coef.</th><th>Moyenne</th></tr><tr><td>${fmt(itemLiterary.points)}</td><td>${fmt(itemLiterary.coef)}</td><td>${fmt(itemLiterary.mean)}</td></tr></table></div><div class="signature"><b><u>Signature et cachet<br>Directeur</u></b><strong>Germain Maxime ATTOLOU</strong></div></div></div>
    <footer class="page-foot"><span>Date d’impression : ${new Date().toLocaleDateString('fr-FR')}</span><span>Copyright GSR</span></footer></section>`;
  }).join('');
  const w=printWindow;
  w.document.open();
  w.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bulletins ${esc(cls.name)}</title><style>
   @page{size:A4 ${landscape?'landscape':'portrait'};margin:7mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}html,body{margin:0;padding:0;background:#fff;color:#111;font-family:Arial,sans-serif}.sheet{width:${landscape?'283mm':'196mm'};height:${landscape?'196mm':'283mm'};margin:0 auto;position:relative;padding:0 2mm 13mm;overflow:hidden;page-break-after:always;break-after:page;font-size:${landscape?'8pt':'9pt'}}
   .school-head{height:${landscape?'19mm':'24mm'};display:grid;grid-template-columns:25mm 1fr 25mm;align-items:center;text-align:center}.school-logo{object-fit:contain;display:block;margin:auto}.left-logo{width:24mm;height:20mm}.right-logo{width:19mm;height:22mm}.school-title{font-family:Georgia,serif;font-size:8pt;line-height:1.2;font-weight:bold}.school-title small{font-size:7pt}
   .banner{height:8mm;background:#fff2c7;border-top:2px solid #174b78;border-bottom:2px solid #d6ad26;display:flex;align-items:center;justify-content:space-between;padding:0 4mm}.banner b{font:bold 15pt Georgia;color:#174b78}.banner span{font-size:8pt;font-weight:bold;color:#174b78}.term{margin:10mm 0 3mm 7mm}.identity{display:grid;grid-template-columns:25mm 1.3fr 25mm 1fr;gap:2mm;margin:0 3mm 4mm;font-size:8pt;border:1px solid #333;border-radius:3mm;padding:2mm;min-height:29mm}.student-photo{border:1px solid #777;border-radius:2mm;min-height:24mm}.student-details,.student-school{display:flex;flex-direction:column;justify-content:space-around;line-height:1.35}.qr-wrap{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-size:6pt}.qr-code{width:23mm;height:23mm;object-fit:contain}.qr-wrap small{max-width:25mm}.group-balance{width:100%;border-collapse:collapse;margin:1mm 0 2mm;font-size:7pt}.group-balance th,.group-balance td{border:1px solid #555;padding:1mm;text-align:center}.group-balance th{background:#fff2c7}
   .marks{width:100%;border-collapse:collapse;table-layout:fixed;font-size:8pt}.marks th,.marks td{border:1px solid #333;padding:1.1mm .7mm;text-align:center;white-space:nowrap;overflow:hidden}.marks th{background:#174b78;color:#fff}.marks th:first-child,.marks td:first-child{text-align:left;width:27%}.marks tbody tr:nth-child(even){background:#eaf1fb}.marks tbody tr:nth-child(odd){background:#fff7df}.marks th:nth-child(2),.marks th:nth-child(3),.marks th:nth-child(4),.marks th:nth-child(5){width:8%}.marks th:nth-child(6){width:6%}.marks th:nth-child(7){width:10%}.marks th:nth-child(8){width:7%}.marks th:nth-child(9){width:13%}
   .lower{display:grid;grid-template-columns:${landscape?'34% 31% 31%':'32% 31% 33%'};gap:2%;margin-top:${landscape?'3mm':'5mm'};align-items:start}.summary,.council{width:100%;border-collapse:collapse;font-size:8pt;margin-bottom:4mm}.summary th,.summary td,.council th,.council td{border:1px solid #333;padding:1.1mm}.summary th{text-align:left;font-weight:normal}.summary td{text-align:center}.summary tr:nth-child(even),.council tr:nth-child(even){background:#eaf1fb}.summary .highlight{color:#174b78;font-weight:bold}.council th{background:#174b78;color:#fff;text-align:center;font-size:10pt}.council td:last-child{text-align:center;font-size:13pt}.assessment{background:#fff7df;border:1px solid #174b78;padding:3mm;min-height:29mm;font-size:9pt}.assessment div{height:8mm}.signature{border:1px solid #174b78;height:43mm;margin-top:12mm;display:flex;flex-direction:column;justify-content:space-between;align-items:center;padding:4mm 1mm;text-align:center;font-size:9pt}.signature strong{text-decoration:underline}.page-foot{position:absolute;bottom:4mm;left:3mm;right:3mm;border-top:1px solid #174b78;padding-top:2mm;display:flex;justify-content:space-between;font-size:7pt;font-style:italic}@media print{.sheet{margin:0;box-shadow:none}}
  </style></head><body>${pages}</body></html>`);
  w.document.close();
  printFrame.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;border:0;background:#fff;z-index:2147483647;display:block';
  const cleanup=()=>{try{printFrame.remove();}catch(_){}};
  if('onafterprint' in w)w.addEventListener('afterprint',()=>setTimeout(cleanup,500),{once:true});
  setTimeout(()=>{try{w.focus();w.print();}catch(printError){notifyError('Impression des bulletins',printError);}finally{setTimeout(cleanup,60000);}},900);
  // Impression lancée : aucune notification externe n'est nécessaire ici.
 }catch(e){notifyError('Impression des bulletins',e)}finally{btns.forEach(x=>{x.disabled=false;});}
}
function cardsPage(){const years=['2026-2027','2027-2028','2025-2026'];return pageShell('Cartes scolaires','Cartes individuelles ou par classe, avec photo et impression A4','Imprimer les cartes','printClassCards()',`<div class="card"><div class="form-grid"><label>Classe<select id="cardClass">${classSelectOptions()}</select></label><label>Apprenant (facultatif)<select id="cardStudent"><option value="">Toute la classe</option>${db.students.map(s=>`<option value="${s.id}">${esc(s.name)} · ${esc(s.class||'')}</option>`).join('')}</select></label><label>Année scolaire<input id="cardYear" value="${esc(currentSchoolYear())}"></label></div><p class="muted">Les cartes utilisent les photos, matricules et numéros ÉducMaster réellement enregistrés. Les champs absents restent indiqués par un tiret.</p></div>`);}
function currentSchoolYear(){const selected=liveYears.find(y=>String(y.id)===String(selectedSchoolYearId));if(selected)return selected.libelle;const active=liveYears.find(y=>y.active)||liveYears[0];if(active)return active.libelle;const d=new Date(),y=d.getFullYear();return d.getMonth()>=8?`${y}-${y+1}`:`${y-1}-${y}`;}
function printClassCards(){const classId=Number(val('cardClass')),one=val('cardStudent'),cls=db.classes.find(c=>Number(c.id)===classId),students=db.students.filter(s=>(!classId||Number(s.classId)===classId)&&(!one||String(s.id)===String(one)));if(!students.length)return alert('Aucun apprenant correspondant aux critères.');const year=val('cardYear')||currentSchoolYear(),school=currentSite()?.nom||'GROUPE SCOLAIRE LA RÉFÉRENCE';const html=students.map(s=>{const c=db.classes.find(x=>Number(x.id)===Number(s.classId));return `<article class="school-card"><header><b>${esc(school)}</b><small>CARTE SCOLAIRE · ${esc(year)}</small></header><div class="card-content">${s.photo_url?`<img src="${esc(s.photo_url)}" alt="Photo de ${esc(s.name)}">`:'<div class="photo-placeholder">PHOTO</div>'}<div><h3>${esc(s.name)}</h3><p><b>Classe :</b> ${esc(c?.name||'—')}</p><p><b>Matricule :</b> ${esc(s.matricule||'—')}</p><p><b>N° ÉducMaster :</b> ${esc(s.educmasterId||'—')}</p><p><b>Né(e) le :</b> ${esc(s.birthDate||'—')}</p></div></div><footer>GROUPE SCOLAIRE LA RÉFÉRENCE</footer></article>`}).join('');const w=window.open('','_blank');if(!w)return alert('Autorisez les fenêtres contextuelles.');w.document.write(`<!doctype html><html lang="fr"><meta charset="utf-8"><title>Cartes scolaires</title><style>@page{size:A4;margin:10mm}*{box-sizing:border-box}body{font:10px Arial;display:grid;grid-template-columns:1fr 1fr;gap:8mm}.school-card{height:55mm;border:1.5px solid #174a36;border-radius:7px;padding:8px;break-inside:avoid;overflow:hidden}.school-card header{text-align:center;border-bottom:1px solid #174a36;padding-bottom:5px;color:#174a36}.school-card header b{display:block;font-size:12px}.school-card header small{font-size:9px}.card-content{display:flex;gap:9px;padding:8px 0}.card-content img,.photo-placeholder{width:24mm;height:29mm;object-fit:cover;border:1px solid #aaa;flex-shrink:0}.photo-placeholder{display:grid;place-items:center;color:#777}.card-content h3{font-size:12px;margin:0 0 5px}.card-content p{margin:3px 0;font-size:9px}.school-card footer{text-align:right;font-size:8px;border-top:1px solid #ddd;padding-top:4px}@media print{body{gap:6mm}}</style>${html}<script>window.onload=()=>setTimeout(()=>window.print(),250)<\/script></html>`);w.document.close();}
function pedagogyFilters(){return `<div class="form-grid card"><label>Année scolaire<input id="pedYear" value="${esc(currentSchoolYear())}"></label><label>Période<select id="pedPeriod"><option>1er trimestre</option><option>2e trimestre</option><option>3e trimestre</option></select></label><label>Classe<select id="pedClass"><option value="">Toutes les classes</option>${classSelectOptions()}</select></label></div>`;}
function pedagogyRows(period, classId){return db.grades.filter(g=>(!period||g.period===period)&&(!classId||Number(db.students.find(s=>Number(s.id)===Number(g.studentId))?.classId)===Number(classId)));}
function activeYearId(){return Number(selectedSchoolYearId||liveYears.find(y=>y.active)?.id||liveYears[0]?.id||0);}
function subjectAverageFor(studentId,subjectId,period,yearId=activeYearId()){const a=db.grades.filter(g=>Number(g.studentId)===Number(studentId)&&Number(g.matterId)===Number(subjectId)&&g.period===period&&(!yearId||Number(g.yearId)===Number(yearId)));const get=t=>a.find(g=>emNorm(g.type)===emNorm(t))?.note;const i=get('Moyenne d’interrogation'),d1=get('Premier devoir'),d2=get('Deuxième devoir');if([i,d1,d2].some(v=>v===undefined||v===null||v===''))return null;return (Number(i)+Number(d1)+Number(d2))/3;}
function studentPeriodAverage(studentId,period,yearId=activeYearId()){let sum=0,coSum=0;const st=db.students.find(x=>Number(x.id)===Number(studentId));const mappings=liveClassSubjects.filter(x=>Number(x.classe_id)===Number(st?.classId)&&(!yearId||Number(x.annee_scolaire_id)===Number(yearId)));const subjects=mappings.length?mappings.map(x=>({id:x.matiere_id,coefficient:x.coefficient})):liveSubjects.map(x=>({id:x.id,coefficient:x.coefficient}));subjects.forEach(m=>{const avg=subjectAverageFor(studentId,m.id,period,yearId);if(avg!==null){const co=Number(m.coefficient)||1;sum+=avg*co;coSum+=co;}});return coSum?sum/coSum:null;}
function pedagogicAssignmentsPage(kind){
 const isTeacher=kind==='teachers',yearOptions=liveYears.map(y=>`<option value="${y.id}" ${y.active?'selected':''}>${esc(y.libelle)}</option>`).join(''),classOptions=db.classes.map(c=>`<option value="${c.id}" ${Number(pedagogySelectedClassId)===Number(c.id)?'selected':''}>${esc(c.name)}</option>`).join(''),subjectOptions=liveSubjects.map(m=>`<option value="${m.id}">${esc(m.nom)}</option>`).join('');
 const selectedClass=Number(pedagogySelectedClassId||0);
 const rows=isTeacher?liveTeacherAssignments.filter(a=>!selectedClass||Number(a.classe_id)===selectedClass).map(a=>{const t=db.teachers.find(x=>Number(x.id)===Number(a.enseignant_id)),c=db.classes.find(x=>Number(x.id)===Number(a.classe_id)),m=liveSubjects.find(x=>Number(x.id)===Number(a.matiere_id)),y=liveYears.find(x=>Number(x.id)===Number(a.annee_scolaire_id));return `<tr><td>${esc(t?.name||'Enseignant')}</td><td>${esc(c?.name||'—')}</td><td>${esc(m?.nom||'—')}</td><td>${esc(y?.libelle||'—')}</td></tr>`}).join(''):liveClassSubjects.filter(a=>selectedClass&&Number(a.classe_id)===selectedClass).map(a=>{const m=liveSubjects.find(x=>Number(x.id)===Number(a.matiere_id)),y=liveYears.find(x=>Number(x.id)===Number(a.annee_scolaire_id));return `<tr><td>${esc(m?.nom||'—')}</td><td>${Number(a.coefficient).toLocaleString('fr-FR')}</td><td>${esc(y?.libelle||'—')}</td><td><button class="btn light" onclick="editClassSubject(${Number(a.id)})">Modifier</button> <button class="btn danger" onclick="deleteClassSubject(${Number(a.id)})">Supprimer</button></td></tr>`}).join('');
 const form=isTeacher?`<div class="form-grid"><label>Année scolaire<select id="assignYear">${yearOptions}</select></label><label>Classe<select id="assignClass" onchange="pedagogySelectedClassId=Number(this.value);showPage('ped-assign-teachers')">${classOptions}</select></label><label>Matière<select id="assignSubject">${subjectOptions}</select></label><label>Enseignant<select id="assignTeacher">${db.teachers.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></label></div><button class="btn primary" onclick="saveTeacherAssignment()">Enregistrer l’affectation</button>`:`<div class="form-grid"><label>Année scolaire<select id="assignYear">${yearOptions}</select></label><label>Classe<select id="assignClass" onchange="pedagogySelectedClassId=Number(this.value);showPage('ped-assign-subjects')"><option value="">Choisir une classe</option>${classOptions}</select></label><label>Matière<select id="assignSubject">${subjectOptions}</select></label><label>Coefficient<input id="assignCoeff" type="number" min="0.01" step="0.01" value="1"></label></div><div class="toolbar" style="gap:10px;flex-wrap:wrap"><button class="btn primary" onclick="saveClassSubject()">Enregistrer la matière dans cette classe</button><button class="btn light" onclick="openSubjectForm()">+ Ajouter une nouvelle matière</button></div><p class="muted">Les matières affectées sont consultables et modifiables directement dans la classe sélectionnée. Les classes homologues du premier cycle sont également alimentées automatiquement.</p>`;
 const tableHead=isTeacher?'<th>Enseignant</th><th>Classe</th><th>Matière</th><th>Année</th>':'<th>Matière</th><th>Coefficient</th><th>Année</th><th>Actions</th>';
 return pageShell(isTeacher?'Affectation des enseignants':'Affectation des matières par classe',isTeacher?'Associer un enseignant à une classe, une matière et une année scolaire.':'Choisissez une classe pour gérer uniquement les matières qui lui sont affectées.','','',`<div class="card">${form}</div><div class="card" style="margin-top:15px"><h3>${isTeacher?'Affectations de la classe sélectionnée':'Matières de la classe sélectionnée'}</h3>${!selectedClass?'<p class="empty">Choisissez une classe pour afficher ses matières.</p>':`<div class="table-wrap"><table class="table"><thead><tr>${tableHead}</tr></thead><tbody>${rows||`<tr><td colspan="${isTeacher?4:4}" class="empty">Aucune matière affectée à cette classe pour le moment.</td></tr>`}</tbody></table></div>`}</div>`);
}
function homologousFirstCycleClasses(selectedClassId){
 const selected=db.classes.find(c=>Number(c.id)===Number(selectedClassId));
 if(!selected)return [];
 const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/\\s+/g,' ').trim();
 const text=norm(selected.name);
 const gradeMatch=text.match(/\\b(6e|6eme|5e|5eme|4e|4eme|3e|3eme)\\b/);
 if(!gradeMatch)return [selected];
 const grade=gradeMatch[1].replace('eme','e');
 const base=text.replace(/\\b(6e|6eme|5e|5eme|4e|4eme|3e|3eme)\\b/g,grade).replace(/\\s*(?:[-/]?\\s*)?(?:m\\s*\\d+|[a-f]|\\d+)$/,'').trim();
 return db.classes.filter(c=>{
  const n=norm(c.name),g=n.match(/\\b(6e|6eme|5e|5eme|4e|4eme|3e|3eme)\\b/);
  if(!g||g[1].replace('eme','e')!==grade)return false;
  const b=n.replace(/\\b(6e|6eme|5e|5eme|4e|4eme|3e|3eme)\\b/g,grade).replace(/\\s*(?:[-/]?\\s*)?(?:m\\s*\\d+|[a-f]|\\d+)$/,'').trim();
  return b===base;
 });
}
async function saveClassSubject(){
 const classe_id=Number(val('assignClass')),matiere_id=Number(val('assignSubject')),annee_scolaire_id=Number(val('assignYear')),coefficient=Number(val('assignCoeff'));
 if(!classe_id||!matiere_id||!annee_scolaire_id||!Number.isFinite(coefficient)||coefficient<=0)return alert('Choisissez une année, une classe, une matière et un coefficient positif.');pedagogySelectedClassId=classe_id;
 const targets=homologousFirstCycleClasses(classe_id);
 for(const cls of targets){
  const {data:existing,error:checkError}=await supabaseClient.from('classes_matieres').select('id').eq('classe_id',cls.id).eq('matiere_id',matiere_id).eq('annee_scolaire_id',annee_scolaire_id).eq('etablissement_id',activeSiteId).limit(1);
  if(checkError){notifyError('Vérification de la matière',checkError);return;}
  if(existing?.length){
   const {error}=await supabaseClient.from('classes_matieres').update({coefficient,actif:true}).eq('id',existing[0].id).eq('etablissement_id',activeSiteId);
   if(error){notifyError('Mise à jour de la matière',error);return;}
  }else{
   const {error}=await supabaseClient.from('classes_matieres').insert({classe_id:cls.id,matiere_id,annee_scolaire_id,coefficient,etablissement_id:activeSiteId,actif:true});
   if(error){notifyError('Enregistrement de la matière',error);return;}
  }
 }
 await loadLiveData();showPage('ped-assign-subjects');
 if(targets.length>1)alert('Matière enregistrée dans '+targets.length+' classes homologues du premier cycle.');
}
async function saveTeacherAssignment(){const enseignant_id=Number(val('assignTeacher')),classe_id=Number(val('assignClass')),matiere_id=Number(val('assignSubject')),annee_scolaire_id=Number(val('assignYear'));if(!enseignant_id||!classe_id||!matiere_id||!annee_scolaire_id)return alert('Complétez tous les champs.');const {error}=await supabaseClient.from('affectations').insert({enseignant_id,classe_id,matiere_id,annee_scolaire_id,etablissement_id:activeSiteId});if(error){notifyError('Affectation enseignant',error);return;}await loadLiveData();showPage('ped-assign-teachers');}

function interrogationEntryPage(){
 const yearId=Number(val("interroYear")||liveYears.find(y=>y.active)?.id||liveYears[0]?.id||0),period=val("interroPeriod")||"1er trimestre",classId=Number(val("interroClass")||0),subjectId=Number(val("interroSubject")||0),scale=Math.max(1,Number(val("interroScale")||20));
 const mappings=liveClassSubjects.filter(x=>Number(x.classe_id)===classId&&Number(x.annee_scolaire_id)===yearId&&x.actif!==false),subjects=liveSubjects.filter(m=>mappings.some(x=>Number(x.matiere_id)===Number(m.id))),roster=db.students.filter(s=>classId&&Number(s.classId)===classId).sort((a,b)=>String(a.name).localeCompare(String(b.name),"fr"));
 const rows=roster.map((st,i)=>{const g=db.grades.find(x=>Number(x.studentId)===Number(st.id)&&Number(x.matterId)===subjectId&&Number(x.yearId)===yearId&&String(x.period)===period&&emNorm(x.type)===emNorm("Moyenne d’interrogation"));return `<tr><td>${i+1}</td><td>${esc(st.name)}</td><td><input class="interro-value" data-student="${Number(st.id)}" type="number" min="0" max="${scale}" step="0.01" value="${esc(g?.note??"")}" placeholder="—" style="max-width:120px"></td></tr>`}).join("");
 return pageShell("Moyenne des interrogations","Saisissez la moyenne retenue pour chaque élève. Elle sera reprise automatiquement dans les moyennes par matière.","Enregistrer les moyennes","saveInterrogationAverages()",`<div class="card"><div class="form-grid">
 <label>Établissement<input value="${esc(currentSite()?.nom||"")}" readonly></label>
 <label>Année scolaire<select id="interroYear" onchange="showPage('ped-interrogations')">${liveYears.map(y=>`<option value="${y.id}" ${yearId===Number(y.id)?"selected":""}>${esc(y.libelle)}</option>`).join("")}</select></label>
 <label>Session académique<select id="interroPeriod" onchange="showPage('ped-interrogations')">${["1er trimestre","2e trimestre","3e trimestre"].map(p=>`<option ${period===p?"selected":""}>${p.toUpperCase()}</option>`).join("")}</select></label>
 <label>Classe<select id="interroClass" onchange="showPage('ped-interrogations')"><option value="">Choisir une classe</option>${classesForSchoolYear(yearId).map(c=>`<option value="${c.id}" ${classId===Number(c.id)?"selected":""}>${esc(c.name)}</option>`).join("")}</select></label>
 <label>Matière<select id="interroSubject" onchange="showPage('ped-interrogations')"><option value="">Choisir une matière</option>${subjects.map(m=>`<option value="${m.id}" ${subjectId===Number(m.id)?"selected":""}>${esc(m.nom)}</option>`).join("")}</select></label>
 <label>Nombre d'interrogations retenues<input id="interroCount" type="number" min="1" max="20" value="${Math.max(1,Number(val("interroCount")||1))}"></label><label>Barème<input id="interroScale" type="number" min="1" max="100" value="${scale}"></label>
 </div><div class="table-wrap"><table class="table"><thead><tr><th>N°</th><th>Apprenant</th><th>Moy Inter</th></tr></thead><tbody>${!classId?'<tr><td colspan="3">Choisissez une classe.</td></tr>':!subjectId?'<tr><td colspan="3">Choisissez une matière.</td></tr>':rows||'<tr><td colspan="3">Aucun élève.</td></tr>'}</tbody></table></div><p class="muted">Les notes sont enregistrées sur 20 après conversion du barème choisi.</p></div>`);
}
async function saveInterrogationAverages(){
 const yearId=Number(val("interroYear")),period=val("interroPeriod"),classId=Number(val("interroClass")),subjectId=Number(val("interroSubject")),scale=Math.max(1,Number(val("interroScale")||20));
 if(!yearId||!classId||!subjectId)return alert("Choisissez l'année, la classe et la matière.");
 const filled=[...document.querySelectorAll(".interro-value")].filter(x=>x.value.trim()!=="");if(!filled.length)return alert("Saisissez au moins une moyenne.");
 for(const x of filled){const n=Number(x.value);if(!Number.isFinite(n)||n<0||n>scale)return alert(`Chaque note doit être comprise entre 0 et ${scale}.`);}
 if(!confirm(`Enregistrer ${filled.length} moyenne(s) d'interrogation ?`))return;
 const coef=Number(liveClassSubjects.find(x=>Number(x.classe_id)===classId&&Number(x.matiere_id)===subjectId)?.coefficient)||1;
 for(const x of filled){const studentId=Number(x.dataset.student),note=Number(x.value)*20/scale;
  const {data,error}=await supabaseClient.from("notes").select("id").eq("etablissement_id",activeSiteId).eq("annee_scolaire_id",yearId).eq("eleve_id",studentId).eq("matiere_id",subjectId).eq("periode",period).eq("type_evaluation","Moyenne d’interrogation").limit(1);
  if(error){notifyError("Recherche des notes",error);return;}
  const result=data?.length?await supabaseClient.from("notes").update({note,coefficient_applique:coef}).eq("id",data[0].id).eq("etablissement_id",activeSiteId):await supabaseClient.from("notes").insert({etablissement_id:activeSiteId,annee_scolaire_id:yearId,eleve_id:studentId,matiere_id:subjectId,note,type_evaluation:"Moyenne d’interrogation",periode:period,coefficient_applique:coef});
  if(result.error){notifyError("Enregistrement",result.error);return;}
 }
 await loadLiveData();showPage("ped-interrogations");alert(`${filled.length} moyenne(s) enregistrée(s).`);
}
function pedagogySessionAveragesPage(){
 const yearId=Number(val("sessionYear")||liveYears.find(y=>y.active)?.id||liveYears[0]?.id||0),period=val("sessionPeriod")||"1er trimestre",classId=Number(val("sessionClass")||0),mappings=liveClassSubjects.filter(x=>Number(x.classe_id)===classId&&Number(x.annee_scolaire_id)===yearId&&x.actif!==false),subjects=liveSubjects.filter(m=>mappings.some(x=>Number(x.matiere_id)===Number(m.id))),roster=db.students.filter(s=>classId&&Number(s.classId)===classId).sort((a,b)=>String(a.name).localeCompare(String(b.name),"fr"));
 const avgFor=(sid,mid)=>{const gs=db.grades.filter(g=>Number(g.studentId)===Number(sid)&&Number(g.matterId)===Number(mid)&&Number(g.yearId)===yearId&&String(g.period)===period),get=t=>gs.find(g=>emNorm(g.type)===emNorm(t))?.note,v=[get("Moyenne d’interrogation"),get("Premier devoir"),get("Deuxième devoir")];return v.every(x=>x!==undefined&&x!==null&&x!=="")?v.reduce((s,x)=>s+Number(x),0)/3:null;};
 const data=roster.map(st=>{let sum=0,cs=0;const vals=subjects.map(m=>{const v=avgFor(st.id,m.id),c=Number(mappings.find(x=>Number(x.matiere_id)===Number(m.id))?.coefficient)||1;if(v!==null){sum+=v*c;cs+=c;}return v;});return {st,vals,avg:cs?sum/cs:null};}),ranked=data.filter(x=>x.avg!==null).sort((a,b)=>b.avg-a.avg);
 const headers=subjects.map(m=>`<th>${esc(m.nom)}<br><small>Coef. ${Number(mappings.find(x=>Number(x.matiere_id)===Number(m.id))?.coefficient)||1}</small></th>`).join("");
 const rows=data.map(x=>`<tr><td>${esc(x.st.name)}</td>${x.vals.map(v=>`<td>${v===null?"—":v.toFixed(2)}</td>`).join("")}<td><strong>${x.avg===null?"—":x.avg.toFixed(2)}</strong></td><td>${x.avg===null?"—":ranked.findIndex(y=>Number(y.st.id)===Number(x.st.id))+1}</td></tr>`).join("");
 const avgClass=ranked.length?ranked.reduce((s,x)=>s+x.avg,0)/ranked.length:null;
 return pageShell("Moyennes générales par classe et par session","Résultats de toute la classe calculés à partir des moyennes par matière et des coefficients.","Recalculer les moyennes","showPage('ped-term-averages')",`<div class="card"><div class="form-grid">
 <label>Établissement<input value="${esc(currentSite()?.nom||"")}" readonly></label><label>Année scolaire<select id="sessionYear" onchange="showPage('ped-term-averages')">${liveYears.map(y=>`<option value="${y.id}" ${yearId===Number(y.id)?"selected":""}>${esc(y.libelle)}</option>`).join("")}</select></label>
 <label>Session académique<select id="sessionPeriod" onchange="showPage('ped-term-averages')">${["1er trimestre","2e trimestre","3e trimestre"].map(p=>`<option ${period===p?"selected":""}>${p.toUpperCase()}</option>`).join("")}</select></label><label>Classe<select id="sessionClass" onchange="showPage('ped-term-averages')"><option value="">Choisir une classe</option>${classesForSchoolYear(yearId).map(c=>`<option value="${c.id}" ${classId===Number(c.id)?"selected":""}>${esc(c.name)}</option>`).join("")}</select></label></div>
 <div class="toolbar"><strong>Effectif : ${roster.length}</strong><button class="btn light" onclick="printCurrentPage()">Imprimer</button><button class="btn light" onclick="exportCurrentCSV()">Exporter</button></div>
 <div class="table-wrap"><table class="table"><thead><tr><th>Apprenant</th>${headers}<th>Moy. Session</th><th>Rang</th></tr></thead><tbody>${!classId?'<tr><td colspan="4">Choisissez une classe.</td></tr>':rows||'<tr><td colspan="4">Aucun élève dans cette classe.</td></tr>'}</tbody></table></div><div class="notice">Moyenne de classe : ${avgClass===null?"—":avgClass.toFixed(2)+"/20"} · ${ranked.length} élève(s) classé(s).</div></div>`);
}
function pedagogicAveragePage(kind){const period=val('pedPeriod')||'1er trimestre',classId=val('pedClass');let rows='',title='',heads=[];if(kind==='interrogations'){title='Moyenne des interrogations';heads=['Apprenant','Classe','Matière','Note interrogation'];rows=db.grades.filter(g=>String(g.type).toLowerCase()==='moyenne d’interrogation'&&(!classId||Number(db.students.find(s=>Number(s.id)===Number(g.studentId))?.classId)===Number(classId))).map(g=>{const st=db.students.find(s=>Number(s.id)===Number(g.studentId));return `<tr><td>${esc(g.student)}</td><td>${esc(st?.class||'—')}</td><td>${esc(g.matter)}</td><td>${esc(g.note??'—')}</td></tr>`}).join('');}
else if(kind==='students'){title='Moyenne par apprenant';heads=['Apprenant','Classe','Matière','Moy. interrogation','Devoir 1','Devoir 2','Moyenne matière','Coeff.','Appréciation','Rang'];const roster=db.students.filter(s=>!classId||Number(s.classId)===Number(classId));const ranked=roster.map(st=>({st,avg:studentPeriodAverage(st.id,period)})).filter(x=>x.avg!==null).sort((a,b)=>b.avg-a.avg);const rankOf=id=>{const i=ranked.findIndex(x=>Number(x.st.id)===Number(id));return i<0?'—':i+1};rows=roster.map(st=>liveSubjects.map(m=>{const a=db.grades.filter(g=>Number(g.studentId)===Number(st.id)&&Number(g.matterId)===Number(m.id)&&g.period===period),get=t=>a.find(g=>emNorm(g.type)===emNorm(t))?.note,i=get('Moyenne d’interrogation'),d1=get('Premier devoir'),d2=get('Deuxième devoir'),avg=subjectAverageFor(st.id,m.id,period),app=avg===null?'À compléter':avg>=16?'Très bien':avg>=14?'Bien':avg>=12?'Assez bien':avg>=10?'Passable':'Insuffisant';return `<tr><td>${esc(st.name)}</td><td>${esc(st.class||'—')}</td><td>${esc(m.nom)}</td><td>${i??'—'}</td><td>${d1??'—'}</td><td>${d2??'—'}</td><td>${avg===null?'—':avg.toFixed(2)}</td><td>${esc(m.coefficient||1)}</td><td>${app}</td><td>${rankOf(st.id)}</td></tr>`}).join('')).join('');}
else if(kind==='subjects'){
 title='Moyennes par matière';
 const roster=db.students.filter(s=>!classId||Number(s.classId)===Number(classId)).sort((a,b)=>String(a.name).localeCompare(String(b.name),'fr'));
 const assigned=liveClassSubjects.filter(a=>!classId||Number(a.classe_id)===Number(classId));
 const subjectIds=[...new Set(assigned.map(a=>Number(a.matiere_id)))];
 const subjects=liveSubjects.filter(m=>subjectIds.includes(Number(m.id)));
 if(!pedagogySelectedSubjectId||!subjects.some(m=>Number(m.id)===Number(pedagogySelectedSubjectId)))pedagogySelectedSubjectId=Number(subjects[0]?.id||0);
 const selected=subjects.find(m=>Number(m.id)===Number(pedagogySelectedSubjectId));
 heads=['N°','Apprenant','Moy. Int','Dev1','Dev2','Moyenne','Coef','Appréciation','Rang'];
 const values=roster.map(st=>{const a=db.grades.filter(g=>Number(g.studentId)===Number(st.id)&&Number(g.matterId)===Number(selected?.id)&&g.period===period),get=t=>a.find(g=>emNorm(g.type)===emNorm(t))?.note,i=get('Moyenne d’interrogation'),d1=get('Premier devoir'),d2=get('Deuxième devoir'),avg=subjectAverageFor(st.id,selected?.id,period),mapping=assigned.find(x=>Number(x.matiere_id)===Number(selected?.id)&&Number(x.classe_id)===Number(st.classId)),coef=Number(mapping?.coefficient)||1,app=avg===null?'À compléter':avg>=16?'Très bien':avg>=14?'Bien':avg>=12?'Assez bien':avg>=10?'Passable':avg>=8?'Faible':'Insuffisant';return {st,i,d1,d2,avg,coef,app};});
 const ranked=[...values].filter(x=>x.avg!==null).sort((a,b)=>b.avg-a.avg);
 rows=values.map((x,index)=>`<tr><td>${index+1}</td><td>${esc(x.st.name)}</td><td>${x.i??'—'}</td><td>${x.d1??'—'}</td><td>${x.d2??'—'}</td><td>${x.avg===null?'—':x.avg.toFixed(2)}</td><td>${x.coef}</td><td>${x.app}</td><td>${x.avg===null?'—':ranked.findIndex(y=>Number(y.st.id)===Number(x.st.id))+1}</td></tr>`).join('');
}
else if(kind==='terms'){title='Moyennes générales par trimestre';heads=['Apprenant','Classe','Période','Moyenne générale','Rang'];const roster=db.students.filter(s=>!classId||Number(s.classId)===Number(classId));const rank=roster.map(st=>({st,avg:studentPeriodAverage(st.id,period)})).filter(x=>x.avg!==null).sort((a,b)=>b.avg-a.avg);rows=roster.map(st=>{const avg=studentPeriodAverage(st.id,period),r=rank.findIndex(x=>Number(x.st.id)===Number(st.id));return `<tr><td>${esc(st.name)}</td><td>${esc(st.class||'—')}</td><td>${esc(period)}</td><td>${avg===null?'—':avg.toFixed(2)+'/20'}</td><td>${r<0?'—':r+1}</td></tr>`}).join('');}
else{title='Moyennes annuelles et décisions de passage';heads=['Apprenant','Classe','T1','T2','T3','Moyenne annuelle','Décision'];rows=db.students.filter(s=>!classId||Number(s.classId)===Number(classId)).map(st=>{const a=['1er trimestre','2e trimestre','3e trimestre'].map(p=>studentPeriodAverage(st.id,p));const annual=a.every(v=>v!==null)?(2*a[2]+((a[0]+a[1])/2))/3:null;return `<tr><td>${esc(st.name)}</td><td>${esc(st.class||'—')}</td>${a.map(v=>`<td>${v===null?'—':v.toFixed(2)}</td>`).join('')}<td>${annual===null?'—':annual.toFixed(2)}</td><td>${annual===null?'À compléter':annual>=10?'Proposition : admis':'Proposition : redoublement'}</td></tr>`}).join('');}
const pageKey=kind==='interrogations'?'ped-interrogations':kind==='students'?'ped-student-averages':kind==='subjects'?'ped-subject-averages':kind==='terms'?'ped-term-averages':'ped-annual';return pageShell(title,'Calculs établis à partir des notes réellement enregistrées. Une note absente n’est jamais assimilée à zéro.','Recalculer',`showPage('${pageKey}')`,`${pedagogyFilters()}${kind==='subjects'?`<div class="card"><label>Matière<select id="pedSubject" onchange="pedagogySelectedSubjectId=Number(this.value);showPage('ped-subject-averages')">${liveSubjects.filter(m=>liveClassSubjects.some(a=>Number(a.matiere_id)===Number(m.id)&&(!Number(val('pedClass')||0)||Number(a.classe_id)===Number(val('pedClass'))))).map(m=>`<option value="${m.id}" ${Number(m.id)===Number(pedagogySelectedSubjectId)?'selected':''}>${esc(m.nom)}</option>`).join('')}</select></label></div>`:''}<div class="card"><p class="muted">Pour le secondaire : moyenne matière = (moyenne interrogation + devoir 1 + devoir 2) ÷ 3. Moyenne générale pondérée par les coefficients enregistrés. Le primaire garde son barème distinct.</p><div class="table-wrap"><table class="table"><thead><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows||`<tr><td colspan="${heads.length}">Aucune donnée suffisante pour les critères sélectionnés.</td></tr>`}</tbody></table></div>${kind==='annual'?'<p class="notice">Les décisions affichées sont des propositions indicatives. La direction doit les valider avant publication.</p>':''}</div>`);}
function pedagogicGridPage(mode){
 const yearId=Number(val('pedGridYear')||liveYears.find(y=>y.active)?.id||liveYears[0]?.id||0);
 const period=val('pedGridPeriod')||'1er trimestre';
 const classId=Number(val('pedGridClass')||0);
 const studentId=Number(val('pedGridStudent')||0);
 const subjectId=Number(val('pedGridSubject')||0);
 const cls=db.classes.find(c=>Number(c.id)===classId);
 const mappings=liveClassSubjects.filter(a=>Number(a.classe_id)===classId&&Number(a.annee_scolaire_id)===yearId&&a.actif!==false);
 // Si la classe n'a aucune affectation, afficher les matières de l'établissement pour permettre la saisie.
 const subjects=classSubjectList(classId,yearId).map(x=>x.subject);
 const roster=db.students.filter(st=>classId&&Number(st.classId)===classId).sort((a,b)=>String(a.name).localeCompare(String(b.name),'fr'));
 const selectedStudent=roster.find(st=>Number(st.id)===studentId);
 const selectedSubject=subjects.find(m=>Number(m.id)===subjectId);
 const types=[['Moyenne d’interrogation','Interrogation'],['Premier devoir','Devoir 1'],['Deuxième devoir','Devoir 2']];
 const getNote=(sid,mid,type)=>db.grades.find(g=>Number(g.studentId)===Number(sid)&&Number(g.matterId)===Number(mid)&&Number(g.yearId)===yearId&&String(g.period)===period&&emNorm(g.type)===emNorm(type))?.note;
 const input=(sid,mid,type)=>{const v=getNote(sid,mid,type);return `<input class="ped-grid-note" data-student="${Number(sid)}" data-subject="${Number(mid)}" data-type="${esc(type)}" type="number" min="0" max="20" step="0.25" value="${v??''}" placeholder="—" aria-label="${esc(type)}" style="width:92px;min-width:76px">`;};
 let title=mode==='class'?'Saisie de notes par matière / classe':mode==='student'?'Moyenne par apprenant — saisie et consultation':'Moyennes par matière — saisie et consultation';
 let table='';
 if(mode==='student'){
  const rows=selectedStudent?subjects.map((m,i)=>{const vals=types.map(t=>getNote(selectedStudent.id,m.id,t[0]));const avg=vals.every(v=>v!==undefined&&v!==null&&v!=='')?vals.reduce((a,v)=>a+Number(v),0)/3:null;return `<tr><td>${i+1}</td><td>${esc(m.nom)}</td>${types.map(t=>`<td>${input(selectedStudent.id,m.id,t[0])}</td>`).join('')}<td>${avg===null?'—':avg.toFixed(2)}</td><td>${Number(mappings.find(a=>Number(a.matiere_id)===Number(m.id))?.coefficient)||1}</td></tr>`}).join(''):'';
  table=`<div class="table-wrap"><table class="table"><thead><tr><th>N°</th><th>Matière</th><th>Moy. interrogation</th><th>Devoir 1</th><th>Devoir 2</th><th>Moyenne</th><th>Coef.</th></tr></thead><tbody>${!classId?'<tr><td colspan="7">Choisissez une classe.</td></tr>':!studentId?'<tr><td colspan="7">Choisissez un apprenant.</td></tr>':rows||'<tr><td colspan="7">Aucune matière affectée à cette classe pour cette année.</td></tr>'}</tbody></table></div>`;
 }else{
  const list=mode==='class'?(selectedSubject?roster:[]):(selectedSubject?roster:[]);
  const rows=list.map((st,i)=>{const vals=types.map(t=>getNote(st.id,selectedSubject.id,t[0]));const avg=vals.every(v=>v!==undefined&&v!==null&&v!=='')?vals.reduce((a,v)=>a+Number(v),0)/3:null;return `<tr><td>${i+1}</td><td>${esc(st.name)}</td>${types.map(t=>`<td>${input(st.id,selectedSubject.id,t[0])}</td>`).join('')}<td>${avg===null?'—':avg.toFixed(2)}</td></tr>`}).join('');
  table=`<div class="table-wrap"><table class="table"><thead><tr><th>N°</th><th>Apprenant</th><th>Moy. interrogation</th><th>Devoir 1</th><th>Devoir 2</th><th>Moyenne matière</th></tr></thead><tbody>${!classId?'<tr><td colspan="6">Choisissez une classe.</td></tr>':!subjectId?'<tr><td colspan="6">Choisissez une matière.</td></tr>':rows||'<tr><td colspan="6">Aucun apprenant dans cette classe.</td></tr>'}</tbody></table></div>`;
 }
 const classOptions=classesForSchoolYear(yearId).map(c=>`<option value="${c.id}" ${classId===Number(c.id)?'selected':''}>${esc(c.name)}</option>`).join('');
 const subjectOptions=subjects.map(m=>`<option value="${m.id}" ${subjectId===Number(m.id)?'selected':''}>${esc(m.nom)}</option>`).join('');
 const studentOptions=roster.map(st=>`<option value="${st.id}" ${studentId===Number(st.id)?'selected':''}>${esc(st.name)}</option>`).join('');
 return pageShell(title,'Les trois notes sont modifiables ici. Les valeurs enregistrées alimentent automatiquement les moyennes, les classements et les bulletins.','Enregistrer les notes',`savePedagogicGrid('${mode}')`, `<div class="card"><div class="form-grid"><label>Établissement<input value="${esc(currentSite()?.nom||'')}" readonly></label><label>Année scolaire<select id="pedGridYear" onchange="showPage('${mode==='class'?'grades':mode==='student'?'ped-student-averages':'ped-subject-averages'}')">${liveYears.map(y=>`<option value="${y.id}" ${yearId===Number(y.id)?'selected':''}>${esc(y.libelle)}</option>`).join('')}</select></label><label>Trimestre<select id="pedGridPeriod" onchange="showPage('${mode==='class'?'grades':mode==='student'?'ped-student-averages':'ped-subject-averages'}')">${['1er trimestre','2e trimestre','3e trimestre'].map(x=>`<option value="${x}" ${period===x?'selected':''}>${x}</option>`).join('')}</select></label><label>Classe<select id="pedGridClass" onchange="showPage('${mode==='class'?'grades':mode==='student'?'ped-student-averages':'ped-subject-averages'}')"><option value="">Choisir une classe</option>${classOptions}</select></label>${mode==='student'?`<label>Apprenant<select id="pedGridStudent" onchange="showPage('ped-student-averages')"><option value="">Choisir un apprenant</option>${studentOptions}</select></label>`:`<label>Matière<select id="pedGridSubject" onchange="showPage('${mode==='class'?'grades':'ped-subject-averages'}')"><option value="">Choisir une matière</option>${subjectOptions}</select></label>`}</div><div class="notice" style="margin:12px 0">Barème sur 20. Moyenne matière = (interrogation + devoir 1 + devoir 2) ÷ 3. Une note vide reste non renseignée et n'est pas considérée comme zéro.</div><div class="notice" style="margin:12px 0"><strong>Publication des résultats aux parents — ${esc(period)}</strong><p>Choisissez le secteur concerné. Le réglage est indépendant pour le primaire et le collège.</p><label>Secteur<select id="parentNotesSector" onchange="showParentNotesAccess()"><option value="primaire">Primaire</option><option value="college" selected>Collège</option></select></label><p>Les parents ne peuvent consulter ni les notes ni le bulletin de ce trimestre tant que l'accès n'est pas débloqué pour ce secteur.</p><div class="toolbar"><button type="button" class="btn light" onclick="setParentNotesAccess(false)">Verrouiller l'accès parents</button><button type="button" class="btn primary" onclick="setParentNotesAccess(true)">Débloquer l'accès parents</button><button type="button" class="btn light" onclick="showParentNotesAccess()">Vérifier l'état</button></div><small id="parentNotesAccessStatus">Cliquez sur « Vérifier l'état » pour connaître le statut actuel.</small></div>${table}<div class="toolbar"><button class="btn primary" onclick="savePedagogicGrid('${mode}')">Enregistrer les notes</button><button class="btn light" onclick="printCurrentPage()">Imprimer</button><button class="btn light" onclick="exportCurrentTables()">Exporter Excel (CSV)</button></div></div>`);
}
async function savePedagogicGrid(mode){
 const yearId=Number(val('pedGridYear')),period=val('pedGridPeriod');
 const inputs=[...document.querySelectorAll('.ped-grid-note')].filter(x=>x.value.trim()!=='');
 if(!yearId||!period)return alert('Choisissez une année scolaire et un trimestre.');
 if(!inputs.length)return alert('Saisissez au moins une note avant d’enregistrer.');
 for(const x of inputs){const n=Number(x.value);if(!Number.isFinite(n)||n<0||n>20)return alert('Chaque note doit être comprise entre 0 et 20.');}
 if(!confirm(`Enregistrer ou mettre à jour ${inputs.length} note(s) ?`))return;
 for(const x of inputs){
  const studentId=Number(x.dataset.student),matterId=Number(x.dataset.subject),type=x.dataset.type,note=Number(x.value);
  const student=db.students.find(st=>Number(st.id)===studentId),mapping=liveClassSubjects.find(a=>Number(a.classe_id)===Number(student?.classId)&&Number(a.matiere_id)===matterId&&Number(a.annee_scolaire_id)===yearId);
  const coefficient_applique=classSubjectCoefficient(student?.classId,matterId,yearId);
  const {data:found,error:findError}=await supabaseClient.from('notes').select('id').eq('etablissement_id',activeSiteId).eq('annee_scolaire_id',yearId).eq('eleve_id',studentId).eq('matiere_id',matterId).eq('periode',period).eq('type_evaluation',type).limit(1);
  if(findError){notifyError('Recherche des notes',findError);return;}
  const result=found?.length?await supabaseClient.from('notes').update({note,coefficient_applique}).eq('id',found[0].id).eq('etablissement_id',activeSiteId):await supabaseClient.from('notes').insert({etablissement_id:activeSiteId,annee_scolaire_id:yearId,eleve_id:studentId,matiere_id:matterId,note,type_evaluation:type,periode:period,coefficient_applique});
  if(result.error){notifyError('Enregistrement des notes',result.error);return;}
 }
 await loadLiveData();showPage(mode==='class'?'grades':mode==='student'?'ped-student-averages':'ped-subject-averages');alert(`${inputs.length} note(s) enregistrée(s) ou mise(s) à jour.`);
}

function pedagogyClassStatsPage(){
 const period=val('classStatsPeriod')||'1er trimestre',classId=Number(val('classStatsClass')||0);
 const classes=db.classes.filter(c=>!classId||Number(c.id)===classId);
 const rows=classes.map(c=>{
  const roster=db.students.filter(st=>Number(st.classId)===Number(c.id));
  const averages=roster.map(st=>studentPeriodAverage(st.id,period)).filter(v=>v!==null);
  const avg=averages.length?averages.reduce((a,b)=>a+b,0)/averages.length:null;
  const passed=averages.filter(v=>v>=10).length,failed=averages.filter(v=>v<10).length;
  const best=averages.length?Math.max(...averages):null,lowest=averages.length?Math.min(...averages):null;
  return `<tr><td>${esc(c.name)}</td><td>${roster.length}</td><td>${averages.length}</td><td>${avg===null?'—':avg.toFixed(2)+'/20'}</td><td>${passed}</td><td>${failed}</td><td>${best===null?'—':best.toFixed(2)}</td><td>${lowest===null?'—':lowest.toFixed(2)}</td></tr>`;
 }).join('');
 return pageShell('Statistiques scolaires trimestrielles par classe','Synthèse calculée à partir des notes enregistrées et des coefficients affectés à chaque classe. Les élèves sans notes suffisantes ne sont pas comptés dans la moyenne.','','',`<div class="card"><div class="form-grid"><label>Année scolaire<input value="${esc(currentSchoolYear())}" disabled></label><label>Trimestre<select id="classStatsPeriod" onchange="showPage('ped-term-averages')"><option ${period==='1er trimestre'?'selected':''}>1er trimestre</option><option ${period==='2e trimestre'?'selected':''}>2e trimestre</option><option ${period==='3e trimestre'?'selected':''}>3e trimestre</option></select></label><label>Classe<select id="classStatsClass" onchange="showPage('ped-term-averages')"><option value="">Toutes les classes</option>${db.classes.map(c=>`<option value="${c.id}" ${classId===Number(c.id)?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label></div></div><div class="card"><div class="table-wrap"><table class="table"><thead><tr><th>Classe</th><th>Effectif</th><th>Notes complètes</th><th>Moyenne de classe</th><th>Admis (≥10)</th><th>En difficulté (<10)</th><th>Meilleure moyenne</th><th>Plus faible moyenne</th></tr></thead><tbody>${rows||'<tr><td colspan="8" class="empty">Aucune classe ou donnée disponible.</td></tr>'}</tbody></table></div></div>`);
}
function schedulePage(){const cls=val('scheduleClass'),day=val('scheduleDay'),teacherId=val('scheduleTeacher');const list=liveTimetable.filter(t=>(!cls||String(t.classe_id)===cls)&&(!teacherId||String(t.enseignant_id)===teacherId)&&(!day||t.jour===day)).sort((a,b)=>String(a.heure_debut).localeCompare(String(b.heure_debut)));const rows=list.map(t=>{const c=db.classes.find(x=>Number(x.id)===Number(t.classe_id)),m=liveSubjects.find(x=>Number(x.id)===Number(t.matiere_id)),teacher=db.teachers.find(x=>Number(x.id)===Number(t.enseignant_id));return `<tr><td>${esc(c?.name||'Classe')}</td><td>${esc(t.jour)}</td><td>${String(t.heure_debut||'').slice(0,5)}–${String(t.heure_fin||'').slice(0,5)}</td><td>${esc(m?.nom||'—')}</td><td>${esc(teacher?.name||'—')}</td><td>${esc(t.salle||'—')}</td></tr>`}).join('');return pageShell('Emplois du temps','Filtres par établissement actif, classe et jour ; cours du lundi au samedi','Ajouter un cours','openTimetableForm()',`<div class="card"><div class="form-grid"><label>Établissement<input value="${esc(currentSite()?.nom||'')}" disabled></label><label>Année scolaire<input value="${esc(db.settings?.schoolYear||currentSchoolYear())}" disabled></label><label>Classe<select id="scheduleClass" onchange="showPage('schedule')"><option value="">Toutes les classes</option>${classSelectOptions().replace(`value="${cls}"`,`value="${cls}" selected`)}</select></label><label>Professeur<select id="scheduleTeacher" onchange="showPage('schedule')"><option value="">Tous les professeurs</option>${db.teachers.map(t=>`<option value="${t.id}" ${teacherId===String(t.id)?'selected':''}>${esc(t.name)}</option>`).join('')}</select></label><label>Jour<select id="scheduleDay" onchange="showPage('schedule')"><option value="">Tous les jours</option>${['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'].map(d=>`<option ${day===d?'selected':''}>${d}</option>`).join('')}</select></label></div></div><div class="card"><div class="table-wrap"><table class="table"><thead><tr><th>Classe</th><th>Jour</th><th>Horaire</th><th>Matière</th><th>Enseignant</th><th>Salle</th></tr></thead><tbody>${rows||'<tr><td colspan="6" class="empty">Aucun cours planifié pour ces critères.</td></tr>'}</tbody></table></div></div>`);}
function openTimetableForm(){if(!db.classes.length)return alert('Créez d’abord les classes.');if(!liveSubjects.length)return alert('Ajoutez d’abord les matières.');document.getElementById('modalTitle').textContent='Ajouter un cours à l’emploi du temps';document.getElementById('modalBody').innerHTML=`<div class="form-grid"><label>Classe<select id="ttClass">${db.classes.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label><label>Jour<select id="ttDay">${['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'].map(d=>`<option>${d}</option>`).join('')}</select></label><label>Heure début<input id="ttStart" type="time" value="08:00"></label><label>Heure fin<input id="ttEnd" type="time" value="10:00"></label><label>Matière<select id="ttSubject">${liveSubjects.map(m=>`<option value="${m.id}">${esc(m.nom)}</option>`).join('')}</select></label><label>Enseignant<select id="ttTeacher"><option value="">Non affecté</option>${db.teachers.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></label><label>Salle<input id="ttRoom"></label></div><button class="btn primary" onclick="saveTimetableEntry()">Enregistrer</button>`;document.getElementById('modal').classList.remove('hidden');}
async function saveTimetableEntry(){const start=val('ttStart'),end=val('ttEnd');if(!start||!end||end<=start)return alert('Vérifiez les heures du cours.');const {error}=await supabaseClient.from('emplois_temps').insert({etablissement_id:activeSiteId,classe_id:Number(val('ttClass')),jour:val('ttDay'),heure_debut:start,heure_fin:end,matiere_id:Number(val('ttSubject')),enseignant_id:val('ttTeacher')?Number(val('ttTeacher')):null,salle:val('ttRoom')||null});if(error){notifyError('Création du cours',error);return;}closeModal();await loadLiveData();showPage('schedule');}
function gradesPage(){
 const classId=Number(gradeEntryState.classId||0);
 const yearId=Number(gradeEntryState.yearId||0);
 const period=gradeEntryState.period||'1er trimestre';
 const studentId=Number(gradeEntryState.studentId||0);
 const classOptions=classesForSchoolYear(yearId).map(c=>`<option value="${c.id}" ${classId===Number(c.id)?'selected':''}>${esc(c.name)}</option>`).join('');
 const yearOptions=`<option value="">Choisir une année scolaire</option>`+liveYears.map(y=>`<option value="${y.id}" ${yearId===Number(y.id)?'selected':''}>${esc(y.libelle)}</option>`).join('');
 const students=db.students.filter(s=>yearId&&classId&&Number(s.classId)===classId).sort((a,b)=>String(a.name).localeCompare(String(b.name),'fr'));
 const studentOptions=students.map(s=>`<option value="${s.id}" ${studentId===Number(s.id)?'selected':''}>${esc(s.name)}${s.matricule?' — '+esc(s.matricule):''}</option>`).join('');
 let mappings=classId&&yearId?classSubjectList(classId,yearId).sort((a,b)=>String(a.subject.nom).localeCompare(String(b.subject.nom),'fr')).map(x=>({mapping:{coefficient:x.coefficient},subject:x.subject})):[];
 const types=[{key:'Moyenne d’interrogation',short:'Moy. Int'},{key:'Premier devoir',short:'Dev1'},{key:'Deuxième devoir',short:'Dev2'}];
 const selected=students.find(s=>Number(s.id)===studentId);
 const rows=selected?mappings.map(({mapping,subject},i)=>{
  const get=t=>db.grades.find(g=>Number(g.studentId)===studentId&&Number(g.matterId)===Number(subject.id)&&Number(g.yearId)===yearId&&String(g.period||'')===period&&emNorm(g.type)===emNorm(t));
  const values=types.map(t=>get(t.key)?.note??'');
  const nums=values.map(v=>v===''?null:Number(v));
  const complete=nums.every(v=>v!==null&&Number.isFinite(v));
  const avg=complete?nums.reduce((a,b)=>a+b,0)/3:null;
  const coef=Number(mapping.coefficient)||1;
  const appreciation=avg===null?'—':avg>=16?'Très bien':avg>=14?'Bien':avg>=12?'Assez bien':avg>=10?'Passable':'Insuffisant';
  const peerAverages=students.map(st=>subjectAverageFor(st.id,subject.id,period,yearId)).filter(v=>v!==null).sort((a,b)=>b-a);
  const rank=avg===null?'—':(peerAverages.findIndex(v=>v<=avg)+1)||'—';
  return `<tr data-subject-row="${Number(subject.id)}"><td>${i+1}</td><td><strong>${esc(subject.nom)}</strong></td>${types.map((t,j)=>`<td><input class="class-average-input" data-subject="${Number(subject.id)}" data-type="${esc(t.key)}" type="number" min="0" max="20" step="0.25" value="${values[j]===''?'':esc(values[j])}" style="width:78px" oninput="recalculateSelectedStudentAverages()" aria-label="${esc(subject.nom)} ${t.short}"></td>`).join('')}<td><input class="class-average-result" data-average="${Number(subject.id)}" value="${avg===null?'':avg.toFixed(2)}" readonly style="width:78px"></td><td><input value="${coef}" readonly style="width:55px"></td><td><input class="class-average-appreciation" data-appreciation="${Number(subject.id)}" value="${appreciation}" readonly style="width:110px"></td><td><input class="class-average-rank" data-rank="${Number(subject.id)}" value="${rank}" readonly style="width:48px"></td></tr>`;
 }).join(''):'';
 const savedRows=selected&&yearId?db.grades.filter(g=>Number(g.studentId)===studentId&&Number(g.yearId)===yearId&&String(g.period||'')===period).map(g=>`<tr><td>${esc(g.matter)}</td><td>${esc(g.type)}</td><td>${esc(g.note)}</td><td><button class="btn light" onclick="editGrade(${Number(g.id)})">Modifier</button> <button class="btn danger" onclick="deleteGrade(${Number(g.id)})">Supprimer</button></td></tr>`).join(''):'';
 return pageShell('Saisie des moyennes par classe','Sélectionnez une classe et un apprenant : toutes les matières affectées apparaissent sur une seule fiche.','', '',`
 <div class="card">
  <div class="form-grid">
   <label>Établissement<input value="${esc(currentSite()?.nom||'')}" readonly></label>
   <label>Année scolaire<select id="gradeYearSelect" onchange="gradeEntryState.yearId=Number(this.value);gradeEntryState.classId=0;gradeEntryState.studentId=0;showPage('grades')" required>${yearOptions}</select></label>
   <label>Session académique<select id="gradePeriodSelect" onchange="gradeEntryState.period=this.value;showPage('grades')">${['1er trimestre','2e trimestre','3e trimestre'].map(p=>`<option value="${p}" ${period===p?'selected':''}>${p.toUpperCase()}</option>`).join('')}</select></label>
   <div class="full notice" style="margin-top:8px"><strong>Accès des parents aux notes — ${esc(period)}</strong><p>Les parents ne voient ni les notes ni le bulletin de cette période tant que la direction ne l'a pas débloquée.</p><div class="toolbar"><button type="button" class="btn light" onclick="setParentNotesAccess(false)">Verrouiller l'accès parents</button><button type="button" class="btn primary" onclick="setParentNotesAccess(true)">Débloquer l'accès parents</button><button type="button" class="btn light" onclick="showParentNotesAccess()">Vérifier l'état</button></div><small id="parentNotesAccessStatus">État de consultation à vérifier.</small></div>
   <label>Classe<select id="gradeClassFilter" ${yearId?'':'disabled'} onchange="gradeEntryState.classId=Number(this.value);gradeEntryState.studentId=0;showPage('grades')"><option value="">${yearId?'Choisir une classe':'Choisir d’abord l’année scolaire'}</option>${classOptions}</select></label>
   <label>Apprenant<select id="gradeStudentSelect" ${classId&&yearId?'':'disabled'} onchange="gradeEntryState.studentId=Number(this.value);showPage('grades')"><option value="">-- Sélectionnez l'apprenant --</option>${studentOptions}</select></label>
   <div style="display:flex;align-items:end"><button class="btn primary" onclick="recalculateSelectedStudentAverages()">Recalculer la moyenne</button></div>
  </div>
  <p class="muted">Calcul de la moyenne générale d'un apprenant par session académique. Moyenne matière = (moyenne interrogation + devoir 1 + devoir 2) ÷ 3. La moyenne générale tient compte des coefficients des matières.</p>
 </div>
 <div class="card" style="margin-top:14px">
  <div class="table-wrap" style="overflow-x:auto"><table class="table"><thead><tr><th>N°</th><th>Matière</th><th>Moy. Int</th><th>Dev1</th><th>Dev2</th><th>Moyenne</th><th>Coef</th><th>Appréciation</th><th>Rang</th></tr></thead><tbody>${!yearId?'<tr><td colspan="9" class="empty">Choisissez d’abord une année scolaire pour activer la saisie des notes.</td></tr>':!classId?'<tr><td colspan="9" class="empty">Choisissez une classe pour afficher les apprenants.</td></tr>':!selected?'<tr><td colspan="9" class="empty">Choisissez un apprenant pour afficher les champs de saisie des notes.</td></tr>':rows||'<tr><td colspan="9" class="empty">Aucune matière n’est affectée à cette classe. Affectez d’abord les matières.</td></tr>'}</tbody></table></div>
  ${selected?`<div class="toolbar" style="margin-top:14px"><strong>Moyenne générale :</strong><input id="classGeneralAverage" readonly style="max-width:110px"><strong>Rang :</strong><input id="classGeneralRank" readonly style="max-width:80px"><button class="btn primary" onclick="saveClassAverageSheet()">Enregistrer</button></div>`:''}
 </div>
 ${selected?`<div class="card" style="margin-top:14px"><h3>Notes déjà enregistrées pour ${esc(selected.name)}</h3><div class="table-wrap"><table class="table"><thead><tr><th>Matière</th><th>Évaluation</th><th>Note</th><th>Actions</th></tr></thead><tbody>${savedRows||'<tr><td colspan="4" class="empty">Aucune note enregistrée pour cette période.</td></tr>'}</tbody></table></div></div>`:''}`);
}
function recalculateSelectedStudentAverages(){
 const inputs=[...document.querySelectorAll('.class-average-input')],bySubject={};
 for(const input of inputs){const id=input.dataset.subject;(bySubject[id]??={})[emNorm(input.dataset.type)]=input.value.trim()===''?null:Number(input.value);}
 let weighted=0,coeffSum=0,completeCount=0;
 for(const [id,v] of Object.entries(bySubject)){
  const values=[v[emNorm('Moyenne d’interrogation')],v[emNorm('Premier devoir')],v[emNorm('Deuxième devoir')]];
  const complete=values.every(x=>x!==null&&Number.isFinite(x)&&x>=0&&x<=20);
  const avg=complete?values.reduce((a,b)=>a+b,0)/3:null;
  const avgInput=document.querySelector(`[data-average="${id}"]`),appInput=document.querySelector(`[data-appreciation="${id}"]`);
  if(avgInput)avgInput.value=avg===null?'':avg.toFixed(2);
  if(appInput)appInput.value=avg===null?'—':avg>=16?'Très bien':avg>=14?'Bien':avg>=12?'Assez bien':avg>=10?'Passable':'Insuffisant';
  if(complete){const row=document.querySelector(`[data-subject-row="${id}"]`),coef=Number(row?.querySelector('td:nth-child(7) input')?.value)||1;weighted+=avg*coef;coeffSum+=coef;completeCount++;}
 }
 const general=coeffSum?weighted/coeffSum:null,field=document.getElementById('classGeneralAverage');
 if(field)field.value=general===null?'':general.toFixed(2);
 const rankField=document.getElementById('classGeneralRank');
 if(rankField){
  if(general===null)rankField.value='—';
  else{
   const currentId=Number(gradeEntryState.studentId);
   const peerValues=db.students.filter(st=>Number(st.classId)===Number(gradeEntryState.classId)&&Number(st.id)!==currentId).map(st=>studentPeriodAverage(st.id,gradeEntryState.period,Number(gradeEntryState.yearId))).filter(v=>v!==null);
   rankField.value=1+peerValues.filter(v=>v>general).length;
  }
 }
}
function parentNotesAccessContext(){
 const yearId=Number(val('pedGridYear')||gradeEntryState.yearId||0);
 const period=val('pedGridPeriod')||gradeEntryState.period||'1er trimestre';
 const secteur=val('parentNotesSector')||'college';
 return {yearId,period,secteur};
}
async function showParentNotesAccess(){
 const {yearId,period,secteur}=parentNotesAccessContext();
 if(!yearId||!activeSiteId)return alert('Choisissez une année scolaire et vérifiez l’établissement actif.');
 const {data,error}=await supabaseClient.rpc('get_parent_notes_access',{p_etablissement_id:activeSiteId,p_annee_scolaire_id:yearId,p_periode:period,p_secteur:secteur});
 const el=document.getElementById('parentNotesAccessStatus');
 if(error){if(el)el.textContent='État indisponible : '+error.message;else notifyError('État d’accès parents',error);return;}
 if(el)el.textContent=data?'Accès parents DÉBLOQUÉ — '+secteur.toUpperCase()+' — '+period+'.':'Accès parents VERROUILLÉ — '+secteur.toUpperCase()+' — '+period+'.';
}
async function setParentNotesAccess(unlock){
 const {yearId,period,secteur}=parentNotesAccessContext();
 if(!yearId||!activeSiteId)return alert('Choisissez une année scolaire et vérifiez l’établissement actif.');
 const action=unlock?'débloquer':'verrouiller';
 if(!confirm(`Confirmer : ${action} l'accès des parents au ${period} pour le secteur ${secteur.toUpperCase()} ?`))return;
 const {data,error}=await supabaseClient.rpc('set_parent_notes_access',{p_etablissement_id:activeSiteId,p_annee_scolaire_id:yearId,p_periode:period,p_secteur:secteur,p_debloque:!!unlock});
 if(error){notifyError('Gestion de l’accès parents',error);return;}
 await showParentNotesAccess();
 alert(unlock?'Accès parents débloqué pour '+secteur+' — '+period+'.':'Accès parents verrouillé pour '+secteur+' — '+period+'.');
}
async function saveClassAverageSheet(){
 const classId=Number(gradeEntryState.classId),studentId=Number(gradeEntryState.studentId),yearId=Number(gradeEntryState.yearId||0),period=gradeEntryState.period;
 if(!classId||!studentId||!yearId)return alert('Choisissez une classe, une année scolaire et un apprenant.');
 const inputs=[...document.querySelectorAll('.class-average-input')],filled=inputs.filter(x=>x.value.trim()!=='');
 if(!filled.length)return alert('Saisissez au moins une note.');
 for(const input of filled){const n=Number(input.value);if(!Number.isFinite(n)||n<0||n>20)return alert('Toutes les notes doivent être comprises entre 0 et 20.');}
 if(!confirm(`Enregistrer les notes de ${db.students.find(s=>Number(s.id)===studentId)?.name||'cet apprenant'} pour toutes les matières renseignées ?`))return;
 let saved=0;
 for(const input of filled){
  const matterId=Number(input.dataset.subject),type=input.dataset.type,note=Number(input.value),coefficient_applique=classSubjectCoefficient(classId,matterId,yearId);
  const {data:existing,error:findError}=await supabaseClient.from('notes').select('id').eq('etablissement_id',activeSiteId).eq('annee_scolaire_id',yearId).eq('eleve_id',studentId).eq('matiere_id',matterId).eq('periode',period).eq('type_evaluation',type).limit(1);
  if(findError){notifyError('Recherche des notes existantes',findError);return;}
  const result=existing?.length?await supabaseClient.from('notes').update({note,coefficient_applique}).eq('id',existing[0].id).eq('etablissement_id',activeSiteId):await supabaseClient.from('notes').insert({etablissement_id:activeSiteId,annee_scolaire_id:yearId,eleve_id:studentId,matiere_id:matterId,note,type_evaluation:type,periode:period,coefficient_applique});
  if(result.error){notifyError('Enregistrement des notes',result.error);return;}saved++;
 }
 await loadLiveData();showPage('grades');alert(`${saved} note(s) enregistrée(s) ou mise(s) à jour.`);
}

function openSubjectForm(){document.getElementById('modalTitle').textContent='Ajouter une matière';document.getElementById('modalBody').innerHTML=`<div class="form-grid"><label>Code<input id="subjectCode" required></label><label>Nom<input id="subjectName" required></label><label>Coefficient<input id="subjectCoeff" type="number" min="0.01" step="0.01" value="1"></label><label class="full">Description<input id="subjectDescription"></label></div><button class="btn primary" onclick="saveSubject()">Enregistrer</button>`;document.getElementById('modal').classList.remove('hidden');}
async function saveSubject(){const code=val('subjectCode').trim(),nom=val('subjectName').trim(),coefficient=Number(val('subjectCoeff'));if(!code||!nom||!Number.isFinite(coefficient)||coefficient<=0)return alert('Code, matière et coefficient positif obligatoires.');const {data:dup,error:checkError}=await supabaseClient.from('matieres').select('id').eq('etablissement_id',activeSiteId).ilike('code',code).limit(1);if(checkError){notifyError('Vérification matière',checkError);return;}if(dup?.length)return alert('Ce code matière existe déjà dans cet établissement.');const {error}=await supabaseClient.from('matieres').insert({etablissement_id:activeSiteId,code,nom,coefficient,description:val('subjectDescription')||null});if(error){notifyError('Création matière',error);return;}closeModal();await loadLiveData();showPage('ped-assign-subjects');}
function classSubjectCoefficient(classId,matterId,yearId){const a=liveClassSubjects.find(x=>Number(x.classe_id)===Number(classId)&&Number(x.matiere_id)===Number(matterId)&&(!yearId||Number(x.annee_scolaire_id)===Number(yearId))&&x.actif!==false);const m=liveSubjects.find(x=>Number(x.id)===Number(matterId));return Number(a?.coefficient||m?.coefficient)||1;}
function classSubjectList(classId,yearId){const assigned=liveClassSubjects.filter(x=>Number(x.classe_id)===Number(classId)&&(!yearId||Number(x.annee_scolaire_id)===Number(yearId))&&x.actif!==false);return assigned.length?assigned.map(a=>({subject:liveSubjects.find(m=>Number(m.id)===Number(a.matiere_id)),coefficient:Number(a.coefficient)||1})).filter(x=>x.subject):liveSubjects.map(subject=>({subject,coefficient:Number(subject.coefficient)||1}));}
function gradeSubjectOptions(classId,selectedId){const assigned=liveClassSubjects.filter(x=>Number(x.classe_id)===Number(classId)&&x.actif!==false);const list=assigned.length?assigned.map(x=>({subject:liveSubjects.find(s=>Number(s.id)===Number(x.matiere_id)),coefficient:x.coefficient})):liveSubjects.map(subject=>({subject,coefficient:subject.coefficient||1}));return list.map(x=>x.subject?`<option value="${x.subject.id}" ${Number(selectedId)===Number(x.subject.id)?'selected':''}>${esc(x.subject.nom)} · coeff. ${esc(x.coefficient)}</option>`:'').join('');}
function refreshGradeSubjects(selectedId){const student=db.students.find(s=>Number(s.id)===Number(val('gradeStudent'))),sel=document.getElementById('gradeSubject');if(sel)sel.innerHTML=gradeSubjectOptions(student?.classId,selectedId)||'<option value="">Aucune matière affectée à cette classe</option>';}
function openGradeForm(){showPage('grades');}
async function saveBulkGrades(){return saveClassAverageSheet();}
async function saveGrade(){const note=Number(val('gradeValue'));if(!Number.isFinite(note)||note<0||note>20)return alert('La note doit être comprise entre 0 et 20.');const student=db.students.find(s=>Number(s.id)===Number(val('gradeStudent'))),subjectId=Number(val('gradeSubject'));if(!student||!liveSubjects.some(m=>Number(m.id)===subjectId))return alert('Choisissez un apprenant et une matière valide.');const coefficient_applique=classSubjectCoefficient(student.classId,subjectId,Number(val('gradeYear')));const {error}=await supabaseClient.from('notes').insert({etablissement_id:activeSiteId,annee_scolaire_id:Number(val('gradeYear')),eleve_id:Number(val('gradeStudent')),matiere_id:Number(val('gradeSubject')),note,type_evaluation:val('gradeType'),periode:val('gradePeriod'),coefficient_applique,observation:val('gradeObservation')||null});if(error){notifyError('Enregistrement de la note',error);return;}closeModal();await loadLiveData();showPage('ped-assign-subjects');}
async function editGrade(id){const g=db.grades.find(x=>Number(x.id)===Number(id));if(!g)return alert('Note introuvable.');const student=db.students.find(s=>Number(s.id)===Number(g.studentId));document.getElementById('modalTitle').textContent='Modifier la note';document.getElementById('modalBody').innerHTML=`<div class="form-grid"><label>Apprenant<input value="${esc(g.student)}" disabled></label><label>Matière<input value="${esc(g.matter)}" disabled></label><label>Note sur 20<input id="editGradeValue" type="number" min="0" max="20" step="0.25" value="${Number(g.note)}"></label><label>Type d’évaluation<select id="editGradeType">${['Moyenne d’interrogation','Premier devoir','Deuxième devoir','Composition','Examen'].map(t=>`<option ${t===g.type?'selected':''}>${t}</option>`).join('')}</select></label><label>Période<select id="editGradePeriod">${['1er trimestre','2e trimestre','3e trimestre','1er semestre','2e semestre'].map(t=>`<option ${t===g.period?'selected':''}>${t}</option>`).join('')}</select></label><label class="full">Observation<textarea id="editGradeObservation">${esc(g.observation||'')}</textarea></label></div><button class="btn primary" onclick="updateGrade(${Number(g.id)})">Enregistrer les modifications</button>`;document.getElementById('modal').classList.remove('hidden');}
async function updateGrade(id){const note=Number(val('editGradeValue'));if(!Number.isFinite(note)||note<0||note>20)return alert('La note doit être comprise entre 0 et 20.');const {error}=await supabaseClient.from('notes').update({note,type_evaluation:val('editGradeType'),periode:val('editGradePeriod'),observation:val('editGradeObservation')||null}).eq('id',id).eq('etablissement_id',activeSiteId);if(error){notifyError('Modification de la note',error);return;}closeModal();await loadLiveData();showPage('ped-assign-subjects');}
async function deleteGrade(id){if(currentProfile?.role!=="administrateur_general"){alert("Seul l’administrateur général peut supprimer une note. Contactez la direction.");return;}if(!confirm('Archiver cette note ? Elle pourra être restaurée depuis la corbeille.'))return;const {error}=await supabaseClient.rpc("corbeille_archiver",{p_table:"notes",p_id:Number(id)});if(error){notifyError('Archivage de la note',error);return;}await loadLiveData();showPage('recycle-bin');}
function printGrade(id){const g=db.grades.find(x=>Number(x.id)===Number(id));if(!g)return alert('Note introuvable.');const st=db.students.find(x=>Number(x.id)===Number(g.studentId)),w=window.open('','_blank');if(!w)return alert('Autorisez les fenêtres contextuelles pour imprimer.');w.document.write(`<!doctype html><html lang="fr"><meta charset="utf-8"><title>Fiche de note</title><style>@page{size:A4 portrait;margin:12mm}*{box-sizing:border-box}html,body{margin:0;padding:0;font-family:Arial,sans-serif;color:#172033;font-size:10pt}.sheet{width:100%;max-width:186mm;margin:0 auto;border:1px solid #ccd5e0;padding:10mm;page-break-inside:avoid;break-inside:avoid}h2{text-align:center;color:#174a8b;font-size:17pt;margin:0 0 8mm}h3{font-size:13pt;text-align:center;margin:5mm 0}table{width:100%;border-collapse:collapse;margin-top:8mm}td,th{border:1px solid #ccd5e0;padding:4mm;text-align:left}.note{font-size:22pt;font-weight:bold;text-align:center}@media print{button{display:none!important}.sheet{page-break-inside:avoid;break-inside:avoid}}@media screen{body{padding:10px;background:#f4f6f8}.sheet{background:#fff}}</style><div class="sheet"><h2>GROUPE SCOLAIRE LA RÉFÉRENCE</h2><h3>FICHE DE NOTE</h3><p><b>Apprenant :</b> ${esc(g.student)}<br><b>Classe :</b> ${esc(st?.class||'—')}<br><b>Période :</b> ${esc(g.period||'—')}</p><table><tr><th>Matière</th><th>Évaluation</th><th>Note / 20</th><th>Coefficient</th></tr><tr><td>${esc(g.matter)}</td><td>${esc(g.type)}</td><td class="note">${esc(g.note)}</td><td>${esc(g.coeff)}</td></tr></table><p><b>Observation :</b> ${esc(g.observation||'—')}</p><p style="margin-top:55px;text-align:right">La Direction</p><button onclick="window.print()">Imprimer</button></div></html>`);w.document.close();setTimeout(()=>{try{w.focus();w.print();}catch(e){}},350);}
function editClassSubject(id){
 const a=liveClassSubjects.find(x=>Number(x.id)===Number(id));if(!a)return alert('Affectation introuvable.');pedagogySelectedClassId=Number(a.classe_id);
 document.getElementById('modalTitle').textContent='Modifier la matière de cette classe';
 document.getElementById('modalBody').innerHTML=`<div class="form-grid"><label>Matière<select id="editAssignSubject">${liveSubjects.map(m=>`<option value="${m.id}" ${Number(m.id)===Number(a.matiere_id)?'selected':''}>${esc(m.nom)}</option>`).join('')}</select></label><label>Coefficient<input id="editAssignCoeff" type="number" min="0.01" step="0.01" value="${esc(a.coefficient)}"></label></div><button class="btn primary" onclick="updateClassSubject(${Number(a.id)})">Enregistrer les modifications</button>`;
 document.getElementById('modal').classList.remove('hidden');
}
async function updateClassSubject(id){
 const a=liveClassSubjects.find(x=>Number(x.id)===Number(id)),matiere_id=Number(val('editAssignSubject')),coefficient=Number(val('editAssignCoeff'));
 if(!a||!matiere_id||!Number.isFinite(coefficient)||coefficient<=0)return alert('Choisissez une matière et un coefficient positif.');pedagogySelectedClassId=Number(a.classe_id);
 const {data:dup,error:checkError}=await supabaseClient.from('classes_matieres').select('id').eq('classe_id',a.classe_id).eq('matiere_id',matiere_id).eq('annee_scolaire_id',a.annee_scolaire_id).eq('etablissement_id',activeSiteId).neq('id',id).limit(1);
 if(checkError){notifyError('Vérification de la matière',checkError);return;}
 if(dup?.length)return alert('Cette matière est déjà enregistrée dans cette classe pour cette année.');
 const {error}=await supabaseClient.from('classes_matieres').update({matiere_id,coefficient,actif:true}).eq('id',id).eq('etablissement_id',activeSiteId);
 if(error){notifyError('Modification de la matière',error);return;}
 closeModal();await loadLiveData();showPage('ped-assign-subjects');
}
async function deleteClassSubject(id){const a=liveClassSubjects.find(x=>Number(x.id)===Number(id));if(!a)return alert('Affectation introuvable.');pedagogySelectedClassId=Number(a.classe_id);if(!confirm('Retirer uniquement cette matière de cette classe ? Les autres matières et les notes déjà enregistrées seront conservées.'))return;const {error}=await supabaseClient.from('classes_matieres').update({actif:false}).eq('id',id).eq('classe_id',a.classe_id).eq('matiere_id',a.matiere_id).eq('annee_scolaire_id',a.annee_scolaire_id).eq('etablissement_id',activeSiteId);if(error){notifyError('Suppression de la matière de la classe',error);return;}await loadLiveData();showPage('ped-assign-subjects');}
function attendanceToday(){const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function attendancePage(){
 const selectedDate=val("attendanceQuickDate")||attendanceToday();const rows=db.attendance.filter(a=>String(a.state||"").toLowerCase().includes("absent")&&a.date===selectedDate).sort((a,b)=>String(b.date||"").localeCompare(String(a.date||""))).map(a=>{const st=db.students.find(x=>String(x.id)===String(a.studentId));return `<tr><td>${esc(a.student)}</td><td>${esc(st?.class||"—")}</td><td>${a.date?new Date(a.date+"T00:00:00").toLocaleDateString("fr-FR"):""}</td><td>${esc(a.reason||"—")}</td></tr>`}).join("");
 return pageShell("Présences et absences","Appel quotidien : choisissez une classe et cochez uniquement les élèves absents.","Faire l’appel de la classe","openAttendanceForm()",`<div class="card"><div class="toolbar"><label>Date du jour<input type="date" id="attendanceQuickDate" value="${attendanceToday()}" onchange="refreshAttendanceDate()"></label><button class="btn primary" onclick="openAttendanceForm()">Faire l’appel</button></div><h3>Absences enregistrées</h3><div class="table-wrap"><table class="table"><thead><tr><th>Élève</th><th>Classe</th><th>Date</th><th>Motif</th></tr></thead><tbody>${rows||'<tr><td colspan="4" class="empty">Aucune absence enregistrée.</td></tr>'}</tbody></table></div></div>`);
}
function refreshAttendanceDate(){showPage("attendance");}
function openAttendanceForm(){
 if(!db.students.length)return alert("Aucun élève dans cet établissement.");
 const classOptions=db.classes.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join("");
 document.getElementById("modalTitle").textContent="Appel quotidien — absences par classe";
 document.getElementById("modalBody").innerHTML=`<div class="form-grid"><label>Classe<select id="attendanceClass" onchange="loadAttendanceClass()"><option value="">Choisir une classe</option>${classOptions}</select></label><label>Date du pointage<input id="attendanceDate" type="date" value="${attendanceToday()}" onchange="loadAttendanceClass()"></label></div><p class="muted">La liste complète de la classe apparaît. Cochez uniquement les élèves absents ; les autres seront enregistrés comme présents.</p><div id="attendanceRoster" class="table-wrap"><p class="empty">Choisissez une classe pour afficher les élèves.</p></div><button class="btn primary" style="margin-top:12px" onclick="saveAttendanceClass()">Enregistrer l’appel</button>`;
 document.getElementById("modal").classList.remove("hidden");
}
function loadAttendanceClass(){
 const classId=val("attendanceClass"),date=val("attendanceDate"),target=document.getElementById("attendanceRoster");if(!target)return;
 if(!classId){target.innerHTML='<p class="empty">Choisissez une classe pour afficher les élèves.</p>';return;}
 const students=db.students.filter(s=>String(s.classId)===String(classId)&&s.status!=="ancien"&&s.status!=="exclu"&&s.status!=="transfere").sort((a,b)=>String(a.name).localeCompare(String(b.name),"fr"));
 if(!students.length){target.innerHTML='<p class="empty">Aucun élève actif dans cette classe.</p>';return;}
 target.innerHTML=`<table class="table"><thead><tr><th>N°</th><th>Nom et prénoms</th><th>Absent ?</th><th>Motif (facultatif)</th></tr></thead><tbody>${students.map((st,i)=>{const old=db.attendance.find(a=>String(a.studentId)===String(st.id)&&a.date===date);return `<tr><td>${i+1}</td><td>${esc(st.name)}</td><td><input type="checkbox" class="attendance-absent" data-student="${st.id}" ${old&&String(old.state).toLowerCase().includes("absent")?"checked":""}></td><td><input class="attendance-reason" data-reason-student="${st.id}" value="${esc(old?.reason||"")}" placeholder="Motif"></td></tr>`}).join("")}</tbody></table><p>${students.length} élève(s) dans cette classe.</p>`;
}
async function saveAttendanceClass(){
 const classId=val("attendanceClass"),date=val("attendanceDate");if(!classId||!date)return alert("Choisissez une classe et une date.");
 const students=db.students.filter(s=>String(s.classId)===String(classId)&&s.status!=="ancien"&&s.status!=="exclu"&&s.status!=="transfere");if(!students.length)return alert("Aucun élève à pointer.");
 const {data:u,error:userError}=await supabaseClient.auth.getUser();if(userError||!u?.user)return alert("Session expirée. Reconnectez-vous.");
 const checks=[...document.querySelectorAll(".attendance-absent")],reasons=[...document.querySelectorAll(".attendance-reason")];
 for(const st of students){
  const absent=checks.find(x=>String(x.dataset.student)===String(st.id))?.checked||false;
  const reason=reasons.find(x=>String(x.dataset.reasonStudent)===String(st.id))?.value?.trim()||null;
  const old=db.attendance.find(a=>String(a.studentId)===String(st.id)&&a.date===date);
  if(old){const {error}=await supabaseClient.from("presences").update({statut:absent?"absent":"present",motif:absent?reason:null}).eq("id",old.id).eq("etablissement_id",activeSiteId);if(error){notifyError("Mise à jour du pointage de "+st.name,error);return;}}
  else {const {error}=await supabaseClient.from("presences").insert({etablissement_id:activeSiteId,eleve_id:Number(st.id),date_presence:date,statut:absent?"absent":"present",motif:absent?reason:null,saisi_par:u.user.id});if(error){notifyError("Enregistrement du pointage de "+st.name,error);return;}}
 }
 alert("Appel enregistré pour "+students.length+" élève(s). Les absences cochées ont été enregistrées et les autres élèves marqués présents.");closeModal();await loadLiveData();showPage("attendance");
}


function parentContactsPage(){
 const active=db.students.filter(st=>st.status!=="ancien"&&st.status!=="exclu"&&st.status!=="transfere");
 const linked=active.filter(st=>liveStudentParentLinks.some(x=>String(x.eleve_id)===String(st.id))).length;
 const rows=active.map(st=>{
  const link=liveStudentParentLinks.find(x=>String(x.eleve_id)===String(st.id)),parent=link?.parents||{};
  const cls=db.classes.find(c=>String(c.id)===String(st.classId))?.name||"Sans classe";
  const id=Number(st.id);
  return `<tr data-parent-contact-row="${id}" data-search="${esc([st.name,cls,parent.nom,parent.prenoms,parent.telephone].join(" ").toLocaleLowerCase("fr"))}"><td>${esc(st.name)}</td><td>${esc(cls)}</td><td><input id="pc_last_${id}" value="${esc(parent.nom||"")}" placeholder="Nom du parent"></td><td><input id="pc_first_${id}" value="${esc(parent.prenoms||"")}" placeholder="Prénoms"></td><td><input id="pc_phone_${id}" inputmode="tel" value="${esc(parent.telephone||"")}" placeholder="+229…"></td><td><input id="pc_email_${id}" type="email" value="${esc(parent.email||"")}" placeholder="Email (facultatif)"></td><td><select id="pc_link_${id}"><option ${link?.lien==="Père"?"selected":""}>Père</option><option ${link?.lien==="Mère"?"selected":""}>Mère</option><option ${!link?.lien||link?.lien==="Tuteur"?"selected":""}>Tuteur</option><option ${link?.lien==="Autre"?"selected":""}>Autre</option></select></td><td><button class="btn primary" onclick="saveParentContactRow(${id})">Enregistrer</button></td></tr>`;
 }).join("");
 return pageShell("Contacts des parents","Saisie et mise à jour des coordonnées des parents/tuteurs — les dossiers des élèves sont conservés.","","",`<div class="notice">${linked} contact(s) parent lié(s) sur ${active.length} apprenant(s) actif(s). Les anciens numéros absents de la base ne peuvent pas être retrouvés automatiquement : utilisez les fiches d'inscription ou les informations fournies par les familles.</div><div class="card" style="margin:12px 0"><input id="parentContactsSearch" placeholder="Rechercher un élève, une classe ou un téléphone…" oninput="filterParentContacts()" style="width:100%"></div><div class="table-wrap"><table class="table"><thead><tr><th>Apprenant</th><th>Classe</th><th>Nom parent</th><th>Prénoms</th><th>Téléphone parent</th><th>Email</th><th>Lien</th><th>Action</th></tr></thead><tbody>${rows||'<tr><td colspan="8">Aucun apprenant actif.</td></tr>'}</tbody></table></div>`);
}
function filterParentContacts(){const q=(val("parentContactsSearch")||"").toLocaleLowerCase("fr");document.querySelectorAll("[data-parent-contact-row]").forEach(row=>row.style.display=(!q||row.dataset.search.includes(q))?"":"none");}
async function saveParentContactRow(studentId){
 const last=val("pc_last_"+studentId).trim(),first=val("pc_first_"+studentId).trim(),phone=val("pc_phone_"+studentId).trim(),email=val("pc_email_"+studentId).trim();
 if(!last&&!first&&!phone&&!email)return alert("Saisissez au moins le nom ou le téléphone du parent.");
 if(phone&&!/^[+0-9().\s-]{6,25}$/.test(phone))return alert("Vérifiez le numéro de téléphone.");
 const notice={value:""};
 try{await saveStudentParentContact(studentId,activeSiteId,notice,{last,first,phone,email,relation:val("pc_link_"+studentId)||"Tuteur"});await loadLiveData();showPage("parents");alert("Contact parent enregistré et lié à l'apprenant.");}
 catch(e){alert("Échec de l'enregistrement du contact : "+(e?.message||e));}
}

async function importEducmasterCatalogue(){
 if(!liveMode||!supabaseClient){alert("Connectez-vous avec un compte autorisé pour importer le catalogue.");return;}
 if(!confirm("Importer les 513 élèves du catalogue EducMaster dans LA RÉFÉRENCE ? Les dossiers scolaires existants ne seront pas supprimés."))return;
 try{
  const response=await fetch("/educmaster_catalogue.json?v=1",{cache:"no-store"});if(!response.ok)throw new Error("Le fichier du catalogue est absent du déploiement. Vérifiez le ZIP publié.");
  const catalogue=await response.json();if(!Array.isArray(catalogue)||catalogue.length!==513)throw new Error("Le catalogue reçu est incomplet (513 élèves attendus).");
  const rows=catalogue.map(x=>({numero_educmaster:String(x.numero_educmaster),nom:x.nom,prenoms:x.prenoms,sexe:x.sexe||null,date_naissance:x.date_naissance?x.date_naissance.split("/").reverse().join("-"):null,lieu_naissance:x.lieu_naissance||null,promotions:x.promotions||[],annees_scolaires:x.annees_scolaires||[],updated_at:new Date().toISOString()}));
  for(let i=0;i<rows.length;i+=100){const {error}=await supabaseClient.from("referentiel_educmaster").upsert(rows.slice(i,i+100),{onConflict:"numero_educmaster"});if(error)throw error;}
  const {data,error}=await supabaseClient.from("referentiel_educmaster").select("numero_educmaster,nom,prenoms,sexe,date_naissance,lieu_naissance,promotions,annees_scolaires").order("nom").limit(1000);if(error)throw error;
  liveEducmasterCatalog=data||[];
  // Relier uniquement les correspondances uniques et enregistrer le numéro dans le dossier principal de l'élève.
  const norm=v=>String(v??"").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").trim().toLocaleUpperCase("fr").replace(/\\s+/g," ");
  let linked=0,conflicts=0,ambiguous=0,failed=0;
  for(const c of liveEducmasterCatalog){
   const full=norm(c.nom+" "+c.prenoms);
   const matches=db.students.filter(st=>norm(st.name||[st.lastName,st.firstName].filter(Boolean).join(" "))===full);
   const exact=matches.filter(st=>!st.birthDate||!c.date_naissance||String(st.birthDate).slice(0,10)===String(c.date_naissance).slice(0,10));
   if(exact.length!==1){if(exact.length>1)ambiguous++;continue;}
   const st=exact[0];
   const {data:current,error:readError}=await supabaseClient.from("eleves").select("id,numero_educmaster").eq("id",Number(st.id)).eq("etablissement_id",activeSiteId).maybeSingle();
   if(readError||!current){failed++;continue;}
   const existing=String(current.numero_educmaster||"").trim(),incoming=String(c.numero_educmaster||"").trim();
   if(!incoming){failed++;continue;}
   const {data:owner,error:ownerError}=await supabaseClient.from("eleves").select("id").eq("numero_educmaster",incoming).neq("id",Number(st.id)).limit(1);
   if(ownerError){failed++;continue;}
   if(owner?.length){conflicts++;continue;}
   if(existing!==incoming){
    const {error:saveError}=await supabaseClient.from("eleves").update({numero_educmaster:incoming}).eq("id",Number(st.id)).eq("etablissement_id",activeSiteId);
    if(saveError){failed++;continue;}
   }
   const {error:linkError}=await supabaseClient.from("referentiel_educmaster").update({linked_eleve_id:Number(st.id)}).eq("numero_educmaster",incoming);
   if(linkError)failed++;else linked++;
  }
  await loadLiveData();
  alert("Importation terminée : "+liveEducmasterCatalog.length+" références chargées. "+linked+" dossiers élèves reliés et numéros enregistrés dans leur dossier principal. "+conflicts+" conflit(s) protégés, "+ambiguous+" correspondance(s) ambiguë(s), "+failed+" erreur(s).");
 }catch(e){alert("Importation non terminée : "+(e?.message||e));}
}
function applyEducmasterCatalog(numero){
 const x=liveEducmasterCatalog.find(r=>String(r.numero_educmaster)===String(numero));if(!x)return;
 const set=(id,v)=>{const el=document.getElementById(id);if(el)el.value=v??"";};
 set("f_last",x.nom);set("f_first",x.prenoms);set("f_sex",x.sexe||"M");set("f_birth",x.date_naissance?String(x.date_naissance).slice(0,10):"");set("f_birthplace",x.lieu_naissance||"");set("f_educ",x.numero_educmaster);
}
function studentsPage(){
 const selectedYear=String(activeYearId()||"");
 const rows=studentDirectoryRows(selectedYear);
 const yearOptions=liveYears.map(y=>`<option value="${y.id}" ${String(y.id)===selectedYear?"selected":""}>${esc(y.libelle)}${y.active?" — Active":""}</option>`).join("");
 const baseStudents=selectedYear?db.students.filter(s=>liveStudentSchedules.some(x=>String(x.eleve_id)===String(s.id)&&String(x.annee_scolaire_id)===selectedYear)):db.students;
 const girls=baseStudents.filter(s=>s.sex==="F").length,boys=baseStudents.filter(s=>s.sex==="M").length;
 const classOptions=db.classes.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join("");
 const body=`<div class="card student-directory-head" style="margin-bottom:14px"><div class="form-grid"><label>Établissement<input value="${esc(currentSite()?.nom||"")}" disabled></label><label>Année scolaire<select id="studentDirectoryYearFilter" onchange="changeStudentDirectoryYear()"><option value="">Toutes les années</option>${yearOptions}</select></label><label>Classe<select id="studentClassFilter" onchange="filterStudentDirectory()"><option value="">Toutes les classes</option>${classOptions}</select></label></div><div class="toolbar" style="margin-top:12px;align-items:center"><div class="button-row"><button class="btn primary" onclick="openForm('student')">＋ Nouveau</button><label class="btn light" for="emIdentityFile" style="display:inline-flex;align-items:center;cursor:pointer">Importer le catalogue EducMaster (Excel)</label><input id="emIdentityFile" type="file" accept=".xlsx,.xls" style="display:none" onchange="previewEducMasterIdentities()"><div id="emIdentityPreview" style="width:100%;margin-top:10px"></div><button class="btn primary" id="emIdentityApplyBtn" type="button" disabled onclick="applyEducMasterIdentities()">Mettre à jour les dossiers identifiés</button><button class="btn light" onclick="openReenrollment()">Réinscription</button><button class="btn light" onclick="printStudentCardsFromDirectory()">Cartes</button><button class="btn light" onclick="generateMissingClassSchedules()">Créer les échéanciers manquants de la classe</button></div><div class="student-counts"><b>Filles : <span id="studentGirls">${girls}</span></b><b>Garçons : <span id="studentBoys">${boys}</span></b><b>Effectif total : <span id="studentTotal">${baseStudents.length}</span></b></div></div></div><div class="toolbar"><input id="studentDirectorySearch" placeholder="Rechercher un apprenant..." oninput="filterStudentDirectory()"><span class="muted" id="studentDirectoryCount">${baseStudents.length} apprenant(s)</span></div><div class="table-wrap"><table class="table student-directory-table"><thead><tr><th>N°</th><th>ÉDUCMASTER</th><th>Photo</th><th>Nom & prénoms</th><th>Date de naissance</th><th>Total à payer</th><th>Total payé</th><th>Reste à payer</th><th>Contact parent</th><th>Code d'accès parent</th><th>Situation</th><th>Action</th></tr></thead><tbody id="studentDirectoryBody">${rows}</tbody></table></div>`;
 return pageShell("Apprenants","Liste des apprenants de "+(currentSite()?.nom||"l’établissement")+" — inscriptions, réinscriptions et suivi de scolarité","","",body);
}
function studentDirectoryRows(yearId=""){
 const yearStudents=yearId?db.students.filter(s=>liveStudentSchedules.some(x=>String(x.eleve_id)===String(s.id)&&String(x.annee_scolaire_id)===String(yearId))):db.students;
 return yearStudents.filter(s=>s.status!=="ancien"&&s.status!=="exclu").map((s,i)=>{const schedules=liveStudentSchedules.filter(x=>String(x.eleve_id)===String(s.id)&&(!yearId||String(x.annee_scolaire_id)===String(yearId)));const due=schedules.reduce((a,x)=>a+Number(x.montant_net||0),0),paid=schedules.reduce((a,x)=>a+Number(x.montant_paye||0),0),rest=schedules.reduce((a,x)=>a+Number(x.reste_a_payer||0),0);const link=liveStudentParentLinks.find(p=>String(p.eleve_id)===String(s.id)),parent=link?.parents;return `<tr data-class="${s.classId||""}" data-sex="${s.sex||""}" data-search="${esc([s.name,s.educmasterId,s.matricule,s.class,s.phone,parent?.telephone].join(" ").toLowerCase())}"><td>${i+1}</td><td>${esc(s.educmasterId||"—")}</td><td>${s.photo_url?`<img src="${esc(s.photo_url)}" alt="Photo" style="width:38px;height:44px;object-fit:cover;border-radius:4px">`:"—"}</td><td><b>${esc(s.name)}</b><small style="display:block;color:#64748b">${esc(s.class||"Sans classe")}</small></td><td>${s.birthDate?new Date(s.birthDate+"T00:00:00").toLocaleDateString("fr-FR"):"—"}</td><td>${due.toLocaleString("fr-FR")} FCFA</td><td>${paid.toLocaleString("fr-FR")} FCFA</td><td><b>${rest.toLocaleString("fr-FR")} FCFA</b></td><td>${esc(parent?.telephone||"—")}</td><td>—</td><td><button class="btn light" onclick="openStudentSituation(${Number(s.id)})">Voir le dossier</button></td><td class="actions"><button class="btn light" onclick="openEdit('student',${Number(s.id)})">Modifier dossier</button><button class="btn light" onclick="openEdit('student',${Number(s.id)})">Modifier inscription</button><button class="btn light" onclick="openStudentPayment(${Number(s.id)})">Paiement</button><button class="btn light" onclick="openClassTransfer(${Number(s.id)})">Changer de classe</button><button class="btn light" onclick="printStudentCard(${Number(s.id)})">Carte</button><button class="btn danger" onclick="removeItem('student',${Number(s.id)})">Supprimer</button></td></tr>`}).join("")||'<tr><td colspan="12" class="empty">Aucun apprenant enregistré pour cette année scolaire dans cet établissement.</td></tr>';
}
function changeStudentDirectoryYear(){const yearId=val("studentDirectoryYearFilter")||"";const body=document.getElementById("studentDirectoryBody");if(body)body.innerHTML=studentDirectoryRows(yearId);const filtered=yearId?db.students.filter(s=>liveStudentSchedules.some(x=>String(x.eleve_id)===String(s.id)&&String(x.annee_scolaire_id)===String(yearId))):db.students;const girls=filtered.filter(s=>s.sex==="F").length,boys=filtered.filter(s=>s.sex==="M").length;const set=(id,n)=>{const el=document.getElementById(id);if(el)el.textContent=n};set("studentGirls",girls);set("studentBoys",boys);set("studentTotal",filtered.length);filterStudentDirectory();}

function openClassTransfer(studentId){
 const st=db.students.find(x=>Number(x.id)===Number(studentId));if(!st)return alert("Apprenant introuvable.");
 const opts=db.classes.map(c=>`<option value="${c.id}" ${Number(c.id)===Number(st.classId)?"selected":""}>${esc(c.name||c.level||"Classe")}</option>`).join("");
 document.getElementById("modalTitle").textContent="Changer l'apprenant de classe";
 document.getElementById("modalBody").innerHTML=`<p><strong>${esc(st.name)}</strong> · Classe actuelle : ${esc(st.class||"Sans classe")}</p><label>Nouvelle classe<select id="transferClass">${opts}</select></label><p class="muted">Le dossier, le matricule et l'historique des paiements sont conservés. Le changement de classe est enregistré sur le même apprenant.</p><button class="btn primary" onclick="saveClassTransfer(${Number(st.id)})">Confirmer le changement</button>`;
 document.getElementById("modal").classList.remove("hidden");
}
async function saveClassTransfer(studentId){
 const classId=Number(val("transferClass"));if(!classId)return alert("Choisissez la nouvelle classe.");
 const {error}=await supabaseClient.from("eleves").update({classe_id:classId}).eq("id",studentId).eq("etablissement_id",activeSiteId);
 if(error){notifyError("Changement de classe",error);return;}
 closeModal();await loadLiveData();showPage("students");alert("Classe de l'apprenant mise à jour. Son historique est conservé.");
}
function openStudentSituation(studentId){
 const st=db.students.find(x=>Number(x.id)===Number(studentId));if(!st)return alert("Apprenant introuvable.");
 const parents=liveStudentParentLinks.filter(x=>String(x.eleve_id)===String(studentId)).map(x=>x.parents).filter(Boolean);
 const schedules=liveStudentSchedules.filter(x=>String(x.eleve_id)===String(studentId));
 const grades=db.grades.filter(x=>String(x.studentId)===String(studentId));
 const totalDue=schedules.reduce((a,x)=>a+Number(x.montant_net||0),0),paid=schedules.reduce((a,x)=>a+Number(x.montant_paye||0),0),remaining=schedules.reduce((a,x)=>a+Number(x.reste_a_payer||0),0);
 const fmt=n=>Number(n||0).toLocaleString("fr-FR")+" FCFA";
 const parentHtml=parents.map(p=>`<tr><td>${esc([p.nom,p.prenoms].filter(Boolean).join(" "))}</td><td>${esc(p.lien||"Parent/tuteur")}</td><td>${esc(p.telephone||"—")}</td><td>${esc(p.email||"—")}</td></tr>`).join("")||`<tr><td colspan="4" class="empty">Aucun parent ou tuteur associé.</td></tr>`;
 const feeHtml=schedules.map(x=>`<tr><td>${esc(x.libelle||"Échéance")}</td><td>${x.date_echeance?new Date(x.date_echeance+"T00:00:00").toLocaleDateString("fr-FR"):"À l'inscription"}</td><td>${fmt(x.montant_net)}</td><td>${fmt(x.montant_paye)}</td><td><b>${fmt(x.reste_a_payer)}</b></td></tr>`).join("")||`<tr><td colspan="5" class="empty">Aucun échéancier. Utilisez le bouton de création des échéanciers de la classe.</td></tr>`;
 const gradeHtml=grades.map(x=>`<tr><td>${esc(x.matter||"—")}</td><td>${esc(x.note??"—")}/20</td><td>${esc(x.period||"—")}</td><td>${esc(x.type||"—")}</td></tr>`).join("")||`<tr><td colspan="4" class="empty">Aucune note enregistrée.</td></tr>`;
 document.getElementById("modalTitle").textContent="Dossier complet — "+st.name;
 document.getElementById("modalBody").innerHTML=`<div class="student-situation"><div class="notice"><b>${esc(st.name)}</b> · ${esc(st.class||"Sans classe")}<br>Matricule : ${esc(st.matricule||"—")} · N° ÉducMaster : ${esc(st.educmasterId||"Non attribué")}</div><h4>Coordonnées de l'apprenant</h4><div class="form-grid"><p><b>Date de naissance :</b> ${esc(st.birthDate||"—")}</p><p><b>Sexe :</b> ${esc(st.sex||"—")}</p><p><b>Téléphone :</b> ${esc(st.phone||"—")}</p><p><b>Adresse :</b> ${esc(st.address||"—")}</p><p class="full"><b>E-mail :</b> ${esc(st.email||"—")}</p></div><h4>Parents et tuteurs associés</h4><div class="table-wrap"><table class="table"><thead><tr><th>Nom</th><th>Lien</th><th>Téléphone</th><th>E-mail</th></tr></thead><tbody>${parentHtml}</tbody></table></div><h4>Situation financière</h4><div class="student-counts"><b>Total dû : ${fmt(totalDue)}</b><b>Total payé : ${fmt(paid)}</b><b>Reste : ${fmt(remaining)}</b></div><div class="table-wrap"><table class="table"><thead><tr><th>Échéance</th><th>Date limite</th><th>Dû</th><th>Payé</th><th>Reste</th></tr></thead><tbody>${feeHtml}</tbody></table></div><h4>Notes scolaires</h4><div class="table-wrap"><table class="table"><thead><tr><th>Matière</th><th>Note</th><th>Période</th><th>Évaluation</th></tr></thead><tbody>${gradeHtml}</tbody></table></div></div>`;
 document.getElementById("modal").classList.remove("hidden");
}
async function generateMissingClassSchedules(){
 if(!liveMode)return alert("Connexion à la base officielle requise.");
 const classId=Number(val("studentClassFilter"));if(!classId)return alert("Choisissez d'abord une classe.");
 const selected=db.students.filter(s=>Number(s.classId)===classId&&s.status!=="ancien"&&s.status!=="exclu");
 if(!selected.length)return alert("Aucun apprenant actif dans cette classe.");
 const incomplete=selected.filter(s=>{const rows=liveStudentSchedules.filter(e=>String(e.eleve_id)===String(s.id));return rows.length===0||rows.length<7;});
 if(!incomplete.length)return alert("Les 7 tranches sont déjà présentes pour tous les apprenants de cette classe.");
 if(!confirm(`Vérifier et compléter les tranches manquantes pour les ${selected.length} apprenant(s) actifs de cette classe ? Les tranches existantes, remises et paiements seront conservés. Seules les tranches absentes seront ajoutées.`))return;
 let studentsUpdated=0,installmentsAdded=0,errors=[];
 for(const st of selected){
  const code=tariffCodeForStudent(st);if(!code){errors.push(st.name+" : classe/niveau non reconnu");continue;}
  const {data,error}=await supabaseClient.rpc("creer_echeancier_eleve",{p_eleve_id:Number(st.id),p_code_niveau:code});
  if(error)errors.push(st.name+" : "+error.message);
  else if(Number(data||0)>0){studentsUpdated++;installmentsAdded+=Number(data||0);}
 }
 await loadLiveData();showPage("students");
 alert(`${installmentsAdded} tranche(s) manquante(s) ajoutée(s) pour ${studentsUpdated} apprenant(s). Les paiements et tranches déjà enregistrés n'ont pas été modifiés.`+(errors.length?"\nÀ vérifier :\n"+errors.slice(0,10).join("\n"):""));
}
function openStudentPayment(studentId){
 const st=db.students.find(x=>Number(x.id)===Number(studentId));if(!st)return alert("Apprenant introuvable.");
 const schedules=liveStudentSchedules.filter(x=>Number(x.eleve_id)===Number(studentId));
 if(!schedules.length){if(confirm("Aucun échéancier n'est associé à cet apprenant. Voulez-vous le générer selon sa classe ?"))generateStudentSchedule(studentId);return;}
 document.getElementById("modalTitle").textContent="Paiement de scolarité — "+st.name;
 document.getElementById("modalBody").innerHTML=`<button class="btn primary" onclick="openStudentCombinedPayment(${Number(studentId)})">Encaisser plusieurs tranches + photocopies/supports</button><div class="table-wrap" style="margin-top:12px"><table class="table"><thead><tr><th>Échéance</th><th>Dû</th><th>Payé</th><th>Reste</th><th>Action</th></tr></thead><tbody>${schedules.map(e=>`<tr><td>${esc(e.libelle)}</td><td>${Number(e.montant_net||0).toLocaleString("fr-FR")}</td><td>${Number(e.montant_paye||0).toLocaleString("fr-FR")}</td><td>${Number(e.reste_a_payer||0).toLocaleString("fr-FR")}</td><td><button class="btn light" onclick="closeModal();openLedgerPayment(${Number(e.id)})">Encaisser cette tranche</button></td></tr>`).join("")}</tbody></table></div>`;
 document.getElementById("modal").classList.remove("hidden");
}
function openStudentCombinedPayment(studentId){
 const st=db.students.find(x=>Number(x.id)===Number(studentId));if(!st)return alert("Apprenant introuvable.");
 document.getElementById("modalTitle").textContent="Encaissement groupé — "+st.name;
 document.getElementById("modalBody").innerHTML=`<p>Le paiement de scolarité sera réparti automatiquement sur les tranches impayées, même futures. Les frais de photocopies/support seront encaissés séparément, mais au cours de la même opération.</p><div class="form-grid"><label>Scolarité à encaisser (FCFA)<input id="combinedSchoolAmount" type="number" min="0" step="1" value="0"></label><label>Photocopies et supports à encaisser (FCFA)<input id="combinedSupportAmount" type="number" min="0" step="1" value="0"></label><label>Mode de paiement<select id="combinedMode"><option>Espèces</option><option>Mobile Money</option><option>Virement</option><option>Chèque</option><option>Autre</option></select></label><label>Référence externe<input id="combinedExternal"></label><label class="full">Observation<textarea id="combinedObservation" rows="2"></textarea></label></div><p class="muted">Les deux montants resteront distincts dans la comptabilité et sur le reçu A4.</p><button class="btn primary" onclick="submitStudentCombinedPayment(${Number(studentId)})">Valider les deux encaissements</button>`;
 document.getElementById("modal").classList.remove("hidden");
}
async function submitStudentCombinedPayment(studentId){
 const school=Number(val("combinedSchoolAmount")||0),support=Number(val("combinedSupportAmount")||0),mode=val("combinedMode"),external=val("combinedExternal")||null,obs=val("combinedObservation")||null;
 if(!Number.isFinite(school)||!Number.isFinite(support)||school<0||support<0||school+support<=0)return alert("Saisissez un montant positif pour la scolarité, les supports, ou les deux.");
 const receiptWindow=window.open("about:blank","_blank");if(!receiptWindow)return alert("Autorisez les fenêtres contextuelles pour imprimer le reçu.");
 let versement=null,supportCollected=0,supportRefs=[],supportRowsToPay=[];
 if(support>0){const q=await supabaseClient.from("v_echeances_support_eleves").select("id,reste_a_payer,numero_tranche").eq("eleve_id",Number(studentId)).eq("etablissement_id",activeSiteId).gt("reste_a_payer",0).order("numero_tranche");if(q.error){receiptWindow.close();notifyError("Chargement des frais de supports",q.error);return;}supportRowsToPay=q.data||[];const available=supportRowsToPay.reduce((sum,row)=>sum+Number(row.reste_a_payer||0),0);if(support>available){receiptWindow.close();return alert("Le montant photocopies/support dépasse le solde disponible de "+available.toLocaleString("fr-FR")+" FCFA. Aucun encaissement n'a été effectué.");}}
 if(school>0){const r=await supabaseClient.rpc("enregistrer_versement_eleve",{p_eleve_id:Number(studentId),p_montant:school,p_mode:mode,p_reference_externe:external,p_observation:obs||"Encaissement groupé avec frais de photocopies/support"});if(r.error){receiptWindow.close();notifyError("Encaissement de scolarité refusé",r.error);return;}versement=Array.isArray(r.data)?r.data[0]:r.data;}
 if(support>0){let left=support;for(const row of supportRowsToPay){if(left<=0)break;const part=Math.min(left,Number(row.reste_a_payer||0));if(part<=0)continue;const r=await supabaseClient.rpc("encaisser_support_eleve",{p_echeance_id:Number(row.id),p_montant:part,p_mode:mode,p_observation:obs||"Encaissement groupé avec scolarité"});if(r.error){receiptWindow.close();notifyError("Encaissement photocopies/support interrompu après "+supportCollected+" FCFA",r.error);return;}const rec=Array.isArray(r.data)?r.data[0]:r.data;supportCollected+=part;if(rec?.reference_recu)supportRefs.push(rec.reference_recu);left-=part;}
 if(left>0){receiptWindow.close();alert("La scolarité a été enregistrée, mais il reste "+left.toLocaleString("fr-FR")+" FCFA de frais support non affectés : aucun frais futur n'a été inventé.");await loadLiveData();return;}}
 closeModal();await loadLiveData();showPage("payments");
 if(versement){versement.support_encaisse_dans_operation=supportCollected;versement.support_references=supportRefs;await printVersementReceipt(versement,studentId,mode,receiptWindow);}else{receiptWindow.close();alert("Encaissement des supports enregistré. Référence(s) : "+supportRefs.join(", "));}
}
function filterStudentDirectory(){const cls=val('studentClassFilter'),q=val('studentDirectorySearch').toLowerCase();let visible=0,g=0,b=0;document.querySelectorAll('#studentDirectoryBody tr[data-class]').forEach(r=>{const ok=(!cls||r.dataset.class===cls)&&(!q||r.dataset.search.includes(q));r.style.display=ok?'':'none';if(ok){visible++;if(r.dataset.sex==='F')g++;if(r.dataset.sex==='M')b++;}});const set=(id,v)=>{const e=document.getElementById(id);if(e)e.textContent=v};set('studentDirectoryCount',visible+' apprenant(s) affiché(s)');set('studentGirls',g);set('studentBoys',b);set('studentTotal',visible);}
function printStudentCardsFromDirectory(){const id=Number(val('studentClassFilter'));if(!id)return alert('Choisissez une classe pour imprimer les cartes.');const sel=document.getElementById('cardClass');if(sel)sel.value=String(id);printClassCardsForId(id);}
function printStudentCard(id){const s=db.students.find(x=>Number(x.id)===Number(id));if(!s)return;const cls=db.classes.find(x=>Number(x.id)===Number(s.classId));const w=window.open('','_blank');if(!w)return alert('Autorisez les fenêtres contextuelles.');w.document.write(`<!doctype html><html lang="fr"><meta charset="utf-8"><title>Carte scolaire</title><style>@page{size:A4;margin:12mm}body{font:14px Arial}.card{width:85mm;min-height:52mm;border:2px solid #166534;border-radius:8px;padding:12px}.card img{width:65px;height:78px;object-fit:cover;float:right}h3{text-align:center;color:#166534}</style><article class="card"><h3>GROUPE SCOLAIRE LA RÉFÉRENCE</h3><b>CARTE SCOLAIRE</b>${s.photo_url?`<img src="${esc(s.photo_url)}">`:''}<p><b>${esc(s.name)}</b></p><p>Classe : ${esc(cls?.name||'—')}</p><p>Matricule : ${esc(s.matricule||'—')}</p><p>N° ÉducMaster : ${esc(s.educmasterId||'—')}</p></article><script>window.onload=()=>setTimeout(()=>window.print(),200)<\/script></html>`);w.document.close();}
function printClassCardsForId(id){const cls=db.classes.find(c=>Number(c.id)===Number(id)),students=db.students.filter(s=>Number(s.classId)===Number(id));if(!cls||!students.length)return alert('Aucun apprenant dans cette classe.');const html=students.map(s=>`<article class="card"><h3>GROUPE SCOLAIRE LA RÉFÉRENCE</h3><b>CARTE SCOLAIRE</b><p>${esc(s.name)}</p><p>Classe : ${esc(cls.name)}</p><p>Matricule : ${esc(s.matricule||'—')}</p><p>N° ÉducMaster : ${esc(s.educmasterId||'—')}</p></article>`).join('');const w=window.open('','_blank');if(!w)return alert('Autorisez les fenêtres contextuelles.');w.document.write(`<!doctype html><html lang="fr"><meta charset="utf-8"><title>Cartes ${esc(cls.name)}</title><style>@page{size:A4;margin:10mm}body{font:12px Arial;display:grid;grid-template-columns:1fr 1fr;gap:10px}.card{border:2px solid #166534;border-radius:8px;padding:12px;min-height:145px;page-break-inside:avoid}h3{text-align:center;color:#166534}</style>${html}<script>window.onload=()=>setTimeout(()=>window.print(),200)<\/script></html>`);w.document.close();}
function openReenrollment(){const archived=db.students.filter(s=>s.status==='ancien');if(!archived.length)return alert('Aucun ancien apprenant archivé à réinscrire.');const opts=archived.map(s=>`<option value="${s.id}">${esc(s.name)} · ${esc(s.class||'Ancienne classe')}</option>`).join('');document.getElementById('modalTitle').textContent='Réinscription d’un ancien apprenant';document.getElementById('modalBody').innerHTML=`<p class="muted">Le matricule et l’historique seront conservés. Un nouvel échéancier sera créé selon le tarif de la nouvelle classe.</p><label>Ancien apprenant<select id="reenrollStudent">${opts}</select></label><label>Nouvelle classe<select id="reenrollClass">${db.classes.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label><label>Montant payé à la réinscription (FCFA)<input id="reenrollAmount" type="number" min="0" step="1" value="0"></label><label>Mode de paiement<select id="reenrollMode"><option>Espèces</option><option>Mobile Money</option><option>Virement</option><option>Chèque</option><option>Autre</option></select></label><button class="btn primary" onclick="saveReenrollment()">Confirmer la réinscription</button>`;document.getElementById('modal').classList.remove('hidden');}
async function saveReenrollment(){if(!liveMode)return alert('Connectez-vous à la base officielle pour réinscrire.');const id=Number(val('reenrollStudent')),cls=Number(val('reenrollClass')),amount=Number(val('reenrollAmount')||0),mode=val('reenrollMode')||'Espèces';if(!id||!cls||amount<0||!Number.isFinite(amount))return alert('Vérifiez l’apprenant, la classe et le montant.');if(!confirm('Confirmer la réinscription ? Le matricule et l’historique antérieur seront conservés.'))return;const {data:c,error:ce}=await supabaseClient.from('classes').select('id,nom,niveau,serie,etablissement_id').eq('id',cls).eq('etablissement_id',activeSiteId).maybeSingle();if(ce||!c){notifyError('Classe de réinscription',ce||new Error('Classe introuvable'));return;}const code=tariffCodeForStudent({class:c.nom,level:c.niveau,series:c.serie,classId:c.id});if(!code)return alert('Aucun tarif ne correspond à cette classe. Vérifiez la grille tarifaire avant de réinscrire.');const {data:n,error:se}=await supabaseClient.rpc('creer_echeancier_eleve',{p_eleve_id:id,p_code_niveau:code});if(se){notifyError('Création de l’échéancier',se);return;}const {error}=await supabaseClient.from('eleves').update({classe_id:cls,statut:'actif'}).eq('id',id).eq('etablissement_id',activeSiteId);if(error){notifyError('Réinscription',error);return;}let receipt=null;if(amount>0){const {data:pd,error:pe}=await supabaseClient.rpc('enregistrer_versement_eleve',{p_eleve_id:id,p_montant:amount,p_mode:mode,p_reference_externe:null,p_observation:'Paiement effectué à la réinscription'});if(pe){alert('Réinscription faite, mais paiement non encaissé : '+pe.message);}else receipt=Array.isArray(pd)?pd[0]:pd;}closeModal();await loadLiveData();showPage('students');if(receipt){const w=window.open('about:blank','_blank');printVersementReceipt(receipt,id,mode,w);}alert('Réinscription enregistrée. '+n+' échéance(s) créée(s).'+(amount>0&&!receipt?' Le paiement reste à enregistrer.':''));}

async function loadTransferClasses(){const site=val("transferSite"),sel=document.getElementById("transferClass");if(!sel)return;sel.innerHTML='<option value="">Sans classe</option>';const {data,error}=await supabaseClient.from("classes").select("id,nom,niveau").eq("etablissement_id",site).order("nom");if(error){notifyError("Chargement des classes de destination",error);return;}sel.innerHTML+=(data||[]).map(c=>`<option value="${c.id}">${esc(c.nom)}${c.niveau?" · "+esc(c.niveau):""}</option>`).join("");}
async function executeStudentTransfer(){const id=Number(val("transferStudent")),site=val("transferSite"),cls=val("transferClass")?Number(val("transferClass")):null,motif=val("transferReason").trim();if(!id||!site||motif.length<5)return alert("Choisissez l’élève, la destination et indiquez un motif (5 caractères minimum).");const {data,error}=await supabaseClient.rpc("executer_transfert_eleve",{p_eleve_id:id,p_etablissement_destination:site,p_classe_destination:cls,p_motif:motif,p_date_effective:val("transferDate")||new Date().toISOString().slice(0,10)});if(error){notifyError("Transfert de l’élève",error);return;}alert("Transfert enregistré. L’historique scolaire et financier antérieur est conservé.");await loadLiveData();showPage("students");}
function refreshBulkGroups(){
 const classId=val("bulkClass"),sel=document.getElementById("bulkGroup");if(!sel)return;
 const groups=liveGroups.filter(g=>String(g.classe_id)===String(classId));
 sel.innerHTML='<option value="">Aucun groupe</option>'+groups.map(g=>`<option value="${g.id}">${esc(g.nom)}</option>`).join("");
}
async function bulkEnrollStudents(){
 if(!liveMode){alert("Connectez-vous pour inscrire les élèves dans la base officielle.");return;}
 const classId=Number(val("bulkClass")),groupId=val("bulkGroup")?Number(val("bulkGroup")):null;
 const feedback=document.getElementById("bulkFeedback");
 const source=val("bulkStudents").trim();
 if(!classId||!source){feedback.textContent="Choisissez une classe et saisissez au moins un élève.";return;}
 const cls=db.classes.find(c=>Number(c.id)===classId);
 if(!cls||String(cls.establishment)!==String(activeSiteId)){feedback.textContent="La classe ne correspond pas à l'établissement sélectionné.";return;}
 if(groupId&&!liveGroups.some(g=>Number(g.id)===groupId&&Number(g.classe_id)===classId)){feedback.textContent="Le groupe ne correspond pas à la classe choisie.";return;}
 const lines=source.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 const rows=[];
 for(let i=0;i<lines.length;i++){
  const parts=lines[i].split(";").map(x=>x.trim());
  if(parts.length<2||!parts[0]||!parts[1]){feedback.textContent=`Ligne ${i+1} invalide : indiquez au minimum le nom et les prénoms séparés par un point-virgule.`;return;}
  const sex=(parts[2]||"").toUpperCase();
  if(sex&&!['M','F'].includes(sex)){feedback.textContent=`Ligne ${i+1} : le sexe doit être M ou F.`;return;}
  rows.push({matricule:`LR-${new Date().getFullYear()}-${Date.now().toString().slice(-5)}-${i+1}`,nom:parts[0],prenoms:parts[1],sexe:sex||null,telephone:parts[3]||null,numero_educmaster:parts[4]||null,classe_id:classId,groupe_pedagogique_id:groupId,etablissement_id:activeSiteId,statut:"actif"});
 }
 const {data:createdRows,error}=await supabaseClient.from("eleves").insert(rows).select("id");
 if(error){notifyError("Inscription groupée",error);return;}
 const code=tariffCodeForStudent({class:cls.name,classId:cls.id});let schedules=0;
 if(code){for(const student of (createdRows||[])){const result=await supabaseClient.rpc("creer_echeancier_eleve",{p_eleve_id:student.id,p_code_niveau:code});if(!result.error)schedules+=Number(result.data||0);}}
 feedback.textContent=`${rows.length} inscription(s) enregistrée(s). ${schedules?`${schedules} échéances créées.`:"Échéanciers non générés : vérifiez la grille tarifaire."}`;
 document.getElementById("bulkStudents").value="";
 await loadLiveData();showPage("students");alert(`${rows.length} élève(s) inscrit(s) dans ${cls.name}.`);
}
function baseAdministrativeClassName(name){return String(name||"").trim().replace(/\s+M[123]$/i,"").trim();}
function groupsPage(){
 const baseClasses=db.classes.filter(c=>!db.classes.some(other=>String(other.id)!==String(c.id)&&baseAdministrativeClassName(other.name).toLowerCase()===String(c.name||"").trim().toLowerCase()&&/\sM[123]$/i.test(other.name||"")));
 const opts=baseClasses.map(c=>`<option value="${c.id}">${esc(baseAdministrativeClassName(c.name))}${c.level?" · "+esc(c.level):""}</option>`).join("");
 const rows=liveGroups.map(g=>{const c=db.classes.find(x=>String(x.id)===String(g.classe_id));return `<tr><td>${esc(baseAdministrativeClassName(c?.name)||"Classe inconnue")}</td><td>${esc(g.nom)}</td><td>${g.annee_scolaire_id||"Année active"}</td><td>${g.actif?"Actif":"Inactif"}</td></tr>`}).join("");
 return pageShell("Groupes pédagogiques","Les groupes sont rattachés à une classe administrative : ils ne créent pas de nouvelles classes.","Créer M1, M2 et M3","createGroupsForClass()",`<div class="card"><label>Classe concernée<select id="groupClass">${opts}</select></label><p class="muted">Exemple : sélectionner 6ème crée 6ème M1, 6ème M2 et 6ème M3. Les groupes déjà présents ne seront pas dupliqués.</p></div><div class="card" style="margin-top:15px"><h3>Groupes existants</h3><div class="table-wrap"><table class="table"><thead><tr><th>Classe principale</th><th>Groupe</th><th>Année scolaire</th><th>État</th></tr></thead><tbody>${rows||`<tr><td colspan="4" class="empty">Aucun groupe créé pour cet établissement.</td></tr>`}</tbody></table></div></div>`);
}
async function createGroupsForClass(){
 if(!liveMode){alert("Connectez-vous pour créer les groupes dans la base officielle.");return;}
 const classId=Number(val("groupClass"));const c=db.classes.find(x=>Number(x.id)===classId);if(!c){alert("Sélectionnez une classe.");return;}
 if(!/^(6e|6ème|5e|5ème|4e|4ème|3e|3ème)\b/i.test(c.name.trim())){alert("Les groupes M1, M2 et M3 sont prévus ici pour les classes du premier cycle du secondaire (6ème à 3ème). ");return;}
 const baseName=baseAdministrativeClassName(c.name);const names=["M1","M2","M3"].map(s=>`${baseName} ${s}`);
 const existing=liveGroups.map(g=>g.nom);const missing=names.filter(n=>!existing.includes(n));
 if(!missing.length){alert("Les trois groupes existent déjà pour cette classe.");return;}
 const payload=missing.map(n=>({classe_id:classId,etablissement_id:activeSiteId,nom:n,actif:true}));
 const {error}=await supabaseClient.from("groupes_pedagogiques").insert(payload);if(error){notifyError("Création des groupes",error);return;}
 await loadLiveData();showPage("groups");alert("Groupes pédagogiques créés.");
}
function refreshStudentGroups(selectedId=null){
 const cls=val("f_class"),sel=document.getElementById("f_group");if(!sel)return;
 const opts=liveGroups.filter(g=>String(g.classe_id)===String(cls)).map(g=>`<option value="${g.id}" ${String(g.id)===String(selectedId)?"selected":""}>${esc(g.nom)}</option>`).join("");
 sel.innerHTML=`<option value="">${opts?"Choisir un groupe":"Aucun groupe créé pour cette classe"}</option>`+opts;
}

function paymentsPage(){
 const fmt=n=>Number(n||0).toLocaleString("fr-FR");
 const schedulesByStudent=new Map();
 liveStudentSchedules.forEach(x=>{const k=String(x.eleve_id);schedulesByStudent.set(k,(schedulesByStudent.get(k)||0)+1)});
 // Afficher aussi les dossiers partiels : les apprenants avec 1 à 6 tranches doivent pouvoir être régularisés.
 const noSchedule=db.students.filter(x=>x.classId&&x.status!=="ancien"&&x.status!=="exclu"&&(schedulesByStudent.get(String(x.id))||0)<7);
 const totalDue=liveStudentSchedules.reduce((a,x)=>a+Number(x.montant_net||0),0);
 const totalPaid=liveStudentSchedules.reduce((a,x)=>a+Number(x.montant_paye||0),0);
 const totalBalance=liveStudentSchedules.reduce((a,x)=>a+Number(x.reste_a_payer||0),0);
 const rows=liveStudentSchedules.map(x=>{const st=db.students.find(s=>String(s.id)===String(x.eleve_id));return `<tr><td>${esc(st?.name||"Élève")}</td><td>${esc(st?.class||"—")}</td><td>${x.numero_tranche} · ${esc(x.libelle)}</td><td>${x.date_echeance?new Date(x.date_echeance+"T00:00:00").toLocaleDateString("fr-FR"):"À l'inscription"}</td><td>${fmt(x.montant_net)} F</td><td>${fmt(x.montant_paye)} F</td><td><b>${fmt(x.reste_a_payer)} F</b></td><td>${esc(x.etat_calcul)}<br><small>${({en_delai:"Dans le délai",exclusion_temporaire:"Exclusion à appliquer",reprise_conditionnee:"Reprise conditionnée",regularise:"Régularisé"})[x.statut_sanction]||""}</small></td><td>${Number(x.reste_a_payer)>0?`<button class="btn primary" onclick="openLedgerPayment(${x.id})">Encaisser</button> <button class="btn light" onclick="openDiscount(${x.id})">Remise</button>`:`Soldé <button class="btn light" onclick="openDiscount(${x.id})">Remise</button>`}</td></tr>`}).join("");
 const receipts=liveReceipts.slice(0,50).map(x=>`<tr><td>${esc(x.reference_recu)}</td><td>${esc(x.student)}</td><td>${fmt(x.montant)} F</td><td>${new Date(x.date_encaissement).toLocaleString("fr-FR")}</td><td>${esc(x.mode_paiement)}</td><td>${x.annule?`<b style="color:#b42318">ANNULÉ</b><br><small>${esc(x.motif_annulation||"")}</small>`:`Valide`}</td><td><button class="btn light" onclick="printLedgerReceipt(${x.id})">Imprimer</button>${!x.annule?` <button class="btn light" onclick="openEditLedgerPayment(${x.id})">Modifier</button> <button class="btn danger" onclick="cancelLedgerReceipt(${x.id})">Supprimer</button>`:""}</td></tr>`).join("");
 const groupedRows=liveVersements.slice(0,50).map(v=>{const cancelled=!!v.annule||((v.versements_affectations||[]).length>0&&(v.versements_affectations||[]).every(a=>a.encaissements?.annule===true));return `<tr><td>${esc(v.reference_recu)}</td><td>${esc(v.student)}</td><td>${fmt(v.montant_recu)} F</td><td>${new Date(v.created_at).toLocaleString("fr-FR")}</td><td>${esc(v.mode_paiement)}</td><td>${cancelled?`<b style="color:#b42318">ANNULÉ — archive</b><br><small>${esc(v.motif_annulation||"")}</small>`:"Versement groupé"}</td><td><button class="btn light" onclick="printStoredVersementReceipt(${v.id})">Réimprimer</button>${!cancelled?` <button class="btn light" onclick="openGroupedPaymentEditor(${v.id})">Modifier</button> <button class="btn danger" onclick="cancelGroupedVersement(${v.id})">Supprimer</button>`:""}</td></tr>`}).join("");
 const allReceiptRows=receipts+groupedRows;
 const groupedEncaissementIds=new Set(liveVersements.flatMap(v=>(v.versements_affectations||[]).map(a=>Number(a.encaissements?.id)).filter(Boolean)));
 const feePaymentRecords=[
  ...liveReceipts.filter(x=>!groupedEncaissementIds.has(Number(x.id))).map(x=>({kind:"simple",id:x.id,ref:x.reference_recu,date:x.date_encaissement,student:x.student,studentId:x.eleve_id,amount:x.montant,category:"FRAIS DE SCOLARITÉ",cancelled:!!x.annule,mode:x.mode_paiement})),
  ...liveVersements.map(v=>({kind:"group",id:v.id,ref:v.reference_recu,date:v.created_at,student:v.student,studentId:v.eleve_id,amount:v.montant_recu,category:"FRAIS DE SCOLARITÉ",cancelled:!!v.annule,mode:v.mode_paiement}))
 ].sort((a,b)=>new Date(b.date||0)-new Date(a.date||0));
 const feePaymentRows=feePaymentRecords.map((x,index)=>{const st=db.students.find(s=>String(s.id)===String(x.studentId));return `<tr data-finance-search="${esc([x.ref,x.student,x.category,x.amount,x.mode,st?.class].join(" ").toLowerCase())}" data-finance-class="${esc(st?.classId||"")}"><td>${index+1}</td><td>${new Date(x.date).toLocaleDateString("fr-FR")}</td><td>${esc(x.category)}</td><td>${fmt(x.amount)} FCFA</td><td>${esc(x.student||"—")}</td><td class="actions">${x.kind==="group"?`<button class="btn light" onclick="printStoredVersementReceipt(${x.id})">Imprimer</button>${!x.cancelled?`<button class="btn light" onclick="openGroupedPaymentEditor(${x.id})">Modifier</button><button class="btn danger" onclick="cancelGroupedVersement(${x.id})">Annuler</button>`:""}`:`<button class="btn light" onclick="printLedgerReceipt(${x.id})">Imprimer</button>${!x.cancelled?`<button class="btn light" onclick="openEditLedgerPayment(${x.id})">Modifier</button><button class="btn danger" onclick="cancelLedgerReceipt(${x.id})">Annuler</button>`:""}`}</td></tr>`}).join("");
 const tariffRows=liveTariffs.map(g=>`<tr><td>${esc(g.libelle)}<br><small>${g.valide?"Tarif validé":"À confirmer avant encaissement"}</small></td><td>${fmt(g.frais_inscription_assurance)}</td><td>${fmt(g.frais_td)}</td><td>${fmt(g.frais_photocopie_td)}</td><td>${fmt(g.ecolage_annuel)}</td><td>${(g.echeances_tarifaires||[]).sort((a,b)=>a.numero_tranche-b.numero_tranche).map(e=>fmt(e.montant)).join(" / ")}</td></tr>`).join("");
 return pageShell("Finances et impayés","Échéanciers individuels, encaissements réels et reçus", "Actualiser", "refreshFinance()", `<div class="card" style="margin:16px 0"><div class="toolbar" style="justify-content:space-between;align-items:center"><div><h3>Liste des paiements de frais de scolarité</h3><p class="muted">Année scolaire : ${esc(currentSchoolYear())} · Effectif : <b id="feePaymentEffectif">${db.students.filter(x=>x.status!=="ancien"&&x.status!=="exclu").length} élèves</b> · Établissement : ${esc(currentSite()?.nom||"")}</p></div><button class="btn primary" onclick="openGroupPayment()">Nouveau</button></div><div class="toolbar"><label>Classe<select id="feePaymentClassFilter" onchange="filterFinancePaymentRows()"><option value="">Toutes les classes</option>${db.classes.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></label><label>Recherche<input id="feePaymentSearch" type="search" placeholder="Nom, matricule ou référence…" oninput="filterFinancePaymentRows()"></label><label>Afficher<select id="feePaymentPageSize" onchange="filterFinancePaymentRows()"><option>10</option><option>25</option><option>50</option><option value="1000">Tout</option></select></label></div><div class="table-wrap"><table class="table"><thead><tr><th>N°</th><th>Date règlement</th><th>Rubrique</th><th>Montant réglé</th><th>Payé par</th><th>Action</th></tr></thead><tbody id="feePaymentRows">${feePaymentRows||`<tr><td colspan="6" class="empty">Aucun paiement enregistré.</td></tr>`}</tbody></table></div><p class="muted" id="feePaymentCount">${feePaymentRecords.length} paiement(s) enregistré(s).</p></div>
 <div class="card" style="margin:16px 0"><h3>Avis de paiement par classe — 8 avis par feuille A4</h3><p class="muted">Les avis cumulent automatiquement tous les restes impayés des tranches échues jusqu’à la tranche choisie. Au 2 janvier 2027, la 4ème tranche (31 décembre 2026) est incluse.</p><div class="form-grid"><label>Classe<select id="paymentNoticeClass">${db.classes.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label><label>Tranche<select id="paymentNoticeTranche">${[{n:1,label:'1ère tranche — à l’inscription'},{n:2,label:'2ème tranche — 30 octobre 2026'},{n:3,label:'3ème tranche — 30 novembre 2026'},{n:4,label:'4ème tranche — 31 décembre 2026'},{n:5,label:'5ème tranche — 31 janvier 2027'},{n:6,label:'6ème tranche — 28 février 2027'},{n:7,label:'7ème tranche — 30 mars 2027'}].map(x=>`<option value="${x.n}" ${x.n===4?"selected":""}>${x.label}</option>`).join('')}</select></label></div><button class="btn primary" style="margin-top:12px" onclick="printClassPaymentNotices()">Imprimer les avis de paiement de la classe</button></div>
 <div class="card" style="margin:16px 0"><h3>Créer ou compléter les échéanciers des élèves</h3><p class="muted">Tous les apprenants actifs sans échéancier complet (de 0 à 6 tranches) sont affichés. L'action ajoute uniquement les tranches manquantes et conserve les montants, remises et paiements déjà enregistrés.</p><div class="table-wrap"><table class="table"><thead><tr><th>Élève</th><th>Classe</th><th>Action</th></tr></thead><tbody>${noSchedule.map(st=>{const code=tariffCodeForStudent(st),tariff=liveTariffs.find(g=>g.code_niveau===code&&g.valide);return `<tr><td>${esc(st.name)}</td><td>${esc(st.class||"Sans classe")}</td><td>${tariff?`<button class="btn light" onclick="generateStudentSchedule(${st.id})">${(schedulesByStudent.get(String(st.id))||0)>0?"Compléter les tranches":"Créer l'échéancier"}</button>`:`<span class="muted">Tarif à confirmer</span>`}</td></tr>`}).join("")||`<tr><td colspan="3" class="empty">Tous les apprenants actifs classés ont leurs sept tranches, ou aucune classe n'est renseignée.</td></tr>`}</tbody></table></div></div>
 <div class="card" style="margin:16px 0"><div class="toolbar" style="justify-content:space-between"><div><h3>Paiement de plusieurs tranches</h3><p class="muted">Le montant est réparti automatiquement sur les tranches impayées. Un reçu récapitulatif unique est créé ; tout surplus devient un crédit élève.</p></div><button class="btn primary" onclick="openGroupPayment()">Encaissement et reçu unique</button></div></div> <div class="card" style="margin:16px 0"><h3>États journaliers des encaissements — format A4</h3><p class="muted">Choisissez une date pour réimprimer les états du jour, même pour une date passée. Un état séparé est disponible pour chaque cycle.</p><div class="toolbar"><label>Date des encaissements<input id="dailyFinanceDate" type="date" value="${new Date().toISOString().slice(0,10)}"></label><button class="btn light" onclick="printDailyFinanceStatements('MATERNELLE')">Maternelle</button><button class="btn light" onclick="printDailyFinanceStatements('PRIMAIRE')">Primaire</button><button class="btn light" onclick="printDailyFinanceStatements('SECONDAIRE')">Secondaire</button><button class="btn light" onclick="printDailyFinanceStatements('LYCÉE')">Lycée</button></div><hr><h3>Recettes mensuelles et annuelles — impression et réimpression</h3><div class="toolbar"><label>Mois<input id="financeReportMonth" type="month" value="${new Date().toISOString().slice(0,7)}"></label><label>Année<input id="financeReportYear" type="number" min="2000" max="2100" value="${new Date().getFullYear()}"></label><label>Cycle<select id="financeReportCycle"><option value="TOUS">Tous les cycles</option><option value="MATERNELLE">Maternelle</option><option value="PRIMAIRE">Primaire</option><option value="SECONDAIRE">Secondaire</option><option value="LYCÉE">Lycée</option></select></label><button class="btn primary" onclick="printFinancePeriodReport('month')">Imprimer / Réimprimer le mois</button><button class="btn primary" onclick="printFinancePeriodReport('year')">Imprimer / Réimprimer l’année</button></div><p class="muted">Les états peuvent être réimprimés à tout moment en choisissant un mois ou une année déjà écoulée. Les recettes annulées sont exclues des totaux.</p></div>
<div class="card"><h3>Échéances et soldes des élèves</h3><div class="table-wrap"><table class="table"><thead><tr><th>Élève</th><th>Classe</th><th>Tranche</th><th>Échéance</th><th>Net dû</th><th>Payé</th><th>Solde</th><th>État / règle de retard</th><th>Action</th></tr></thead><tbody>${rows||`<tr><td colspan="9" class="empty">Aucun échéancier. Créez-en pour les élèves concernés.</td></tr>`}</tbody></table></div></div>
 <div class="card" style="margin-top:16px"><h3>Derniers reçus d'encaissement</h3><div class="table-wrap"><table class="table"><thead><tr><th>Référence</th><th>Élève</th><th>Montant</th><th>Date</th><th>Mode</th><th>État</th><th>Reçu / action</th></tr></thead><tbody>${allReceiptRows||`<tr><td colspan="7" class="empty">Aucun encaissement enregistré.</td></tr>`}</tbody></table></div></div>
 <div class="card" style="margin-top:16px"><div class="toolbar" style="justify-content:space-between"><div><h3>Dérogations et autorisations exceptionnelles</h3><p class="muted">Délais, reprise des cours et paiement partiel. Chaque demande exige un motif et conserve l'auteur et les dates.</p></div><button class="btn primary" onclick="openPaymentDerogation()">Nouvelle dérogation</button></div><div class="table-wrap"><table class="table"><thead><tr><th>Élève</th><th>Tranche</th><th>Type</th><th>Motif</th><th>Période</th><th>État</th></tr></thead><tbody>${liveDerogations.map(d=>`<tr><td>${esc(d.student)}</td><td>${esc(d.tranche_concernee)}</td><td>${esc(d.type_derogation)}</td><td>${esc(d.motif)}</td><td>${new Date(d.date_debut+"T00:00:00").toLocaleDateString("fr-FR")} ${d.date_fin?"→ "+new Date(d.date_fin+"T00:00:00").toLocaleDateString("fr-FR"):""}</td><td>${esc(d.statut)}</td></tr>`).join("")||`<tr><td colspan="6" class="empty">Aucune dérogation enregistrée.</td></tr>`}</tbody></table></div></div>
 <div class="card" style="margin-top:16px"><h3>Grille tarifaire 2026-2027 · FCFA</h3><p class="muted">Les sanctions affichées sont calculées selon la règle : exclusion à partir du 5 du mois suivant l'échéance, reprise conditionnée à partir du 11. L'application automatique de ces sanctions à la présence reste volontairement désactivée tant que la direction n'a pas validé le fonctionnement. Les grilles maternelle/primaire sont activées. Les grilles collège/lycée restent désactivées pour les échéanciers tant que leurs montants n’ont pas été confirmés sur le document original.</p><div class="table-wrap"><table class="table"><thead><tr><th>Niveau</th><th>Inscription</th><th>TD</th><th>Photocopie TD</th><th>Écolage</th><th>Tranches 1 à 7</th></tr></thead><tbody>${tariffRows}</tbody></table></div></div>`);
}
function financeMovementsPage(){
 const fmt=n=>Number(n||0).toLocaleString("fr-FR");
 const outstanding=liveStudentSchedules.filter(x=>Number(x.reste_a_payer)>0);
 const receipts=liveReceipts.map(x=>`<tr><td>${esc(x.reference_recu||"—")}</td><td>${esc(x.student||studentName(x.eleve_id))}</td><td>${fmt(x.montant)} FCFA</td><td>${x.date_encaissement?new Date(x.date_encaissement).toLocaleString("fr-FR"):"—"}</td><td>${esc(x.mode_paiement||"—")}</td><td>${x.annule?`<b style="color:#b42318">ANNULÉ</b><br><small>${esc(x.motif_annulation||"")}</small>`:"Valide"}</td><td><button class="btn light" onclick="printLedgerReceipt(${Number(x.id)})">Imprimer</button>${!x.annule?` <button class="btn light" onclick="openEditLedgerPayment(${Number(x.id)})">Modifier</button> <button class="btn danger" onclick="cancelLedgerReceipt(${Number(x.id)})">Supprimer</button>`:""}</td></tr>`).join("");
 const groupedRows=liveVersements.map(v=>{const cancelled=!!v.annule||((v.versements_affectations||[]).length>0&&(v.versements_affectations||[]).every(a=>a.encaissements?.annule===true));return `<tr><td>${esc(v.reference_recu)}</td><td>${esc(v.student)}</td><td>${fmt(v.montant_recu)} FCFA</td><td>${new Date(v.created_at).toLocaleString("fr-FR")}</td><td>${esc(v.mode_paiement)}</td><td>${cancelled?`<b style="color:#b42318">ANNULÉ — archive</b><br><small>${esc(v.motif_annulation||"")}</small>`:"Versement groupé"}</td><td><button class="btn light" onclick="printStoredVersementReceipt(${v.id})">Réimprimer</button>${!cancelled?` <button class="btn light" onclick="openGroupedPaymentEditor(${v.id})">Modifier</button> <button class="btn danger" onclick="cancelGroupedVersement(${v.id})">Supprimer</button>`:""}</td></tr>`}).join("");
 const allReceiptRows=receipts+groupedRows;
 const debtRows=outstanding.map(x=>{const st=db.students.find(s=>String(s.id)===String(x.eleve_id));return `<tr><td>${esc(st?.name||"Élève")}</td><td>${esc(st?.class||"—")}</td><td>${esc(x.libelle||("Tranche "+x.numero_tranche))}</td><td>${x.date_echeance?new Date(x.date_echeance+"T00:00:00").toLocaleDateString("fr-FR"):"À l'inscription"}</td><td>${fmt(x.montant_net)} FCFA</td><td>${fmt(x.montant_paye)} FCFA</td><td><b>${fmt(x.reste_a_payer)} FCFA</b></td><td>${esc(x.etat_calcul||"À régler")}</td></tr>`}).join("");
 return pageShell("Mouvements et impayés","Historique des encaissements, reçus et soldes restant à recouvrer","Actualiser","refreshFinanceMovements()",`<div class="card" style="margin:16px 0"><h3>Historique des mouvements</h3><p class="muted">Chaque encaissement possède un reçu. Les reçus annulés restent visibles dans l'historique.</p><div class="table-wrap"><table class="table"><thead><tr><th>Référence</th><th>Élève</th><th>Montant</th><th>Date</th><th>Mode</th><th>État</th><th>Action</th></tr></thead><tbody>${allReceiptRows||`<tr><td colspan="7" class="empty">Aucun mouvement enregistré pour cet établissement.</td></tr>`}</tbody></table></div></div>
 <div class="card"><h3>Impayés par classe</h3><p class="muted">Choisissez une classe pour afficher et imprimer uniquement les élèves qui ont un solde restant.</p><div class="toolbar"><label>Classe<select id="debtClass">${classSelectOptions()}</select></label><button class="btn primary" onclick="printClassDebts()">Imprimer les impayés de cette classe (A4)</button></div><div class="table-wrap"><table class="table"><thead><tr><th>Élève</th><th>Classe</th><th>Tranche</th><th>Échéance</th><th>Net dû</th><th>Payé</th><th>Solde</th><th>État</th></tr></thead><tbody>${debtRows||`<tr><td colspan="8" class="empty">Aucun impayé calculé : aucun échéancier ou aucun solde restant.</td></tr>`}</tbody></table></div></div>`);
}
function printClassDebts(){const id=Number(val('debtClass')),cls=db.classes.find(c=>Number(c.id)===id);if(!cls)return alert('Choisissez une classe.');const sts=db.students.filter(s=>Number(s.classId)===id),items=liveStudentSchedules.filter(x=>Number(x.reste_a_payer)>0&&sts.some(st=>String(st.id)===String(x.eleve_id)));if(!items.length)return alert('Aucun impayé pour cette classe.');const rows=items.map(x=>{const st=sts.find(z=>String(z.id)===String(x.eleve_id));return `<tr><td>${esc(st?.name||'—')}</td><td>${esc(x.libelle||('Tranche '+x.numero_tranche))}</td><td>${x.date_echeance?new Date(x.date_echeance+'T00:00:00').toLocaleDateString('fr-FR'):'À l’inscription'}</td><td>${Number(x.montant_net||0).toLocaleString('fr-FR')}</td><td>${Number(x.montant_paye||0).toLocaleString('fr-FR')}</td><td><b>${Number(x.reste_a_payer||0).toLocaleString('fr-FR')}</b></td></tr>`}).join(''),total=items.reduce((a,x)=>a+Number(x.reste_a_payer||0),0),w=window.open('','_blank');if(!w)return alert('Autorisez les fenêtres contextuelles pour imprimer.');w.document.write(`<!doctype html><html lang="fr"><meta charset="utf-8"><title>Impayés ${esc(cls.name)}</title><style>@page{size:A4;margin:12mm}body{font:11pt Arial}h2,h3{text-align:center}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #555;padding:7px;text-align:left}th{background:#eee}</style><h2>GROUPE SCOLAIRE LA RÉFÉRENCE</h2><h3>ÉTAT DES IMPAYÉS DE SCOLARITÉ</h3><p>Classe : <b>${esc(cls.name)}</b> — Année scolaire 2026-2027</p><table><thead><tr><th>Élève</th><th>Tranche</th><th>Échéance</th><th>Net dû (FCFA)</th><th>Payé (FCFA)</th><th>Solde (FCFA)</th></tr></thead><tbody>${rows}</tbody></table><h3>Total restant dû : ${total.toLocaleString('fr-FR')} FCFA</h3><script>window.onload=()=>setTimeout(()=>window.print(),250)<\/script></html>`);w.document.close();}
async function refreshFinanceMovements(){await loadLiveData();showPage("finance-movements")}

function openPaymentDerogation(){
 const students=db.students.map(s=>`<option value="${s.id}">${esc(s.name)} · ${esc(s.class||"Sans classe")}</option>`).join("");
 document.getElementById("modalTitle").textContent="Nouvelle dérogation de paiement";
 document.getElementById("modalBody").innerHTML=`<div class="form-grid"><label>Élève<select id="derogStudent">${students}</select></label><label>Tranche concernée<input id="derogTranche" placeholder="Ex. Tranche 2" required></label><label>Type<select id="derogType"><option value="delai">Délai supplémentaire</option><option value="reprise_cours">Autorisation de reprise des cours</option><option value="paiement_partiel">Paiement partiel</option><option value="autre">Autre</option></select></label><label>Date de début<input id="derogStart" type="date" value="${new Date().toISOString().slice(0,10)}" required></label><label>Date de fin (facultatif)<input id="derogEnd" type="date"></label><label class="full">Motif obligatoire<textarea id="derogReason" rows="3" required></textarea></label></div><p class="muted">L'autorisation est soumise aux droits de votre compte sur cet établissement. Toute décision est historisée.</p><button class="btn primary" onclick="savePaymentDerogation()">Enregistrer l'autorisation</button>`;
 document.getElementById("modal").classList.remove("hidden");
}
async function savePaymentDerogation(){
 const studentId=Number(val("derogStudent")),tranche=val("derogTranche").trim(),type=val("derogType"),start=val("derogStart"),end=val("derogEnd")||null,motif=val("derogReason").trim();
 if(!studentId||!tranche||!start||motif.length<5)return alert("Renseignez l'élève, la tranche, la date et un motif précis.");
 if(end&&end<start)return alert("La date de fin ne peut pas précéder la date de début.");
 const {data:userRes,error:userErr}=await supabaseClient.auth.getUser();if(userErr||!userRes?.user)return alert("Session expirée. Reconnectez-vous.");
 const {error}=await supabaseClient.from("derogations_paiement").insert({eleve_id:studentId,etablissement_id:activeSiteId,tranche_concernee:tranche,type_derogation:type,motif,date_debut:start,date_fin:end,accordee_par:userRes.user.id,statut:"active"});
 if(error){notifyError("Dérogation non enregistrée",error);return;}
 closeModal();await loadLiveData();showPage("payments");alert("Dérogation enregistrée avec succès.");
}
function openDiscount(scheduleId){
 const e=liveStudentSchedules.find(x=>Number(x.id)===Number(scheduleId));if(!e)return alert("Échéance introuvable.");
 const st=db.students.find(x=>String(x.id)===String(e.eleve_id));
 document.getElementById("modalTitle").textContent="Accorder une remise exceptionnelle";
 document.getElementById("modalBody").innerHTML=`<p><b>${esc(st?.name||"Élève")}</b> · ${esc(e.libelle)}<br>Montant initial : ${Number(e.montant_initial).toLocaleString("fr-FR")} FCFA</p><div class="form-grid"><label>Type de remise<select id="discountType"><option value="montant">Montant fixe (FCFA)</option><option value="pourcentage">Pourcentage (%)</option><option value="exoneration">Exonération totale</option></select></label><label>Valeur<input id="discountValue" type="number" min="0" step="0.01" value="0"></label><label class="full">Motif obligatoire<textarea id="discountReason" rows="3" placeholder="Motif et justification de la décision"></textarea></label></div><p class="muted">Réservé à l'administration générale, à l'administration ou à la direction de l'établissement. La remise est enregistrée dans l'historique.</p><button class="btn primary" onclick="submitDiscount(${e.id})">Enregistrer la remise</button>`;
 document.getElementById("modal").classList.remove("hidden");
}
async function submitDiscount(scheduleId){
 const type=val("discountType"),value=Number(val("discountValue")),reason=val("discountReason").trim();
 if(type!=="exoneration"&&(!Number.isFinite(value)||value<=0))return alert("Indiquez une valeur de remise supérieure à zéro.");
 if(reason.length<5)return alert("Le motif doit comporter au moins 5 caractères.");
 const {data,error}=await supabaseClient.rpc("appliquer_remise_echeance",{p_echeance_id:Number(scheduleId),p_type:type,p_valeur:type==="exoneration"?0:value,p_motif:reason});
 if(error){notifyError("Remise refusée",error);return;}
 closeModal();await loadLiveData();showPage("payments");alert(`Remise enregistrée : ${Number(data?.[0]?.remise||0).toLocaleString("fr-FR")} FCFA. Nouveau montant net : ${Number(data?.[0]?.montant_net||0).toLocaleString("fr-FR")} FCFA.`);
}
function filterFinancePaymentRows(){
 const body=document.getElementById("feePaymentRows");if(!body)return;
 const q=(val("feePaymentSearch")||"").toLocaleLowerCase("fr"),cls=val("feePaymentClassFilter"),size=Number(val("feePaymentPageSize")||10);
 const rows=[...body.querySelectorAll("tr[data-finance-search]")];let visible=0;
 rows.forEach((r)=>{const ok=(!q||r.dataset.financeSearch.includes(q))&&(!cls||r.dataset.financeClass===cls);r.style.display=ok&&visible<size?"":"none";if(ok)visible++;});
 const count=document.getElementById("feePaymentCount");if(count)count.textContent=`${Math.min(visible,size)} paiement(s) affiché(s) sur ${visible} résultat(s).`;
 const effectif=document.getElementById("feePaymentEffectif");if(effectif){const students=db.students.filter(x=>x.status!=="ancien"&&x.status!=="exclu"&&(!cls||String(x.classId)===String(cls)));effectif.textContent=students.length+" élèves";}
}
async function refreshFinance(){await loadLiveData();showPage("payments")}
async function generateStudentSchedule(studentId){
 if(!liveMode)return alert("Connexion requise.");
 const st=db.students.find(x=>String(x.id)===String(studentId));const code=tariffCodeForStudent(st);
 if(!code)return alert("Le niveau ou la série de cet élève ne correspond pas à une grille tarifaire. Vérifiez sa classe.");
 const {data,error}=await supabaseClient.rpc("creer_echeancier_eleve",{p_eleve_id:Number(studentId),p_code_niveau:code});
 if(error){notifyError("Création de l'échéancier",error);return;}
 await loadLiveData();showPage("payments");alert(`${data} échéances créées pour ${st.name}.`);
}
function financeCycleForClass(className){
 const c=String(className||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
 if(c.includes("matern"))return "MATERNELLE";
 if(/\b(ci|cp|ce1|ce2|cm1|cm2)\b/.test(c)||c.includes("primaire"))return "PRIMAIRE";
 if(/\b(6e|6eme|5e|5eme|4e|4eme|3e|3eme)\b/.test(c)||c.includes("college"))return "SECONDAIRE";
 if(/\b(2nde|seconde|1ere|premiere|tle|terminal)\b/.test(c)||c.includes("lycee"))return "LYCÉE";
 return "NON CLASSÉ";
}
function financeLocalDateKey(value){const d=new Date(value);if(Number.isNaN(d.getTime()))return "";return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}
function printDailyFinanceStatements(cycle){
 const date=val("dailyFinanceDate");if(!date)return alert("Choisissez la date de l'état journalier.");
 const groupedIds=new Set(liveVersements.flatMap(v=>(v.versements_affectations||[]).map(a=>Number(a.encaissements?.id)).filter(Boolean)));
 const records=[];
 for(const x of liveReceipts){if(x.annule||groupedIds.has(Number(x.id))||financeLocalDateKey(x.date_encaissement)!==date)continue;const st=db.students.find(s=>String(s.id)===String(x.eleve_id));if(financeCycleForClass(st?.class)!==cycle)continue;records.push({ref:x.reference_recu,student:st?.name||studentName(x.eleve_id),matricule:st?.matricule||"",classe:st?.class||"",date:x.date_encaissement,mode:x.mode_paiement,montant:Number(x.montant||0),credit:0,kind:"Encaissement"});}
 for(const v of liveVersements){if(v.annule||(v.versements_affectations||[]).length>0&&(v.versements_affectations||[]).every(a=>a.encaissements?.annule===true))continue;if(financeLocalDateKey(v.created_at)!==date)continue;const st=db.students.find(s=>String(s.id)===String(v.eleve_id));if(financeCycleForClass(st?.class)!==cycle)continue;records.push({ref:v.reference_recu,student:st?.name||studentName(v.eleve_id),matricule:st?.matricule||"",classe:st?.class||"",date:v.created_at,mode:v.mode_paiement,montant:Number(v.montant_recu||0),credit:Number(v.credit_utilise||0),kind:"Versement groupé"});}
 records.sort((a,b)=>String(a.date).localeCompare(String(b.date)));
 const total=records.reduce((a,x)=>a+x.montant,0),credit=records.reduce((a,x)=>a+x.credit,0);
 const money=n=>Number(n||0).toLocaleString("fr-FR");
 const rows=records.map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x.ref||"")}</td><td>${esc(x.student)}</td><td>${esc(x.matricule)}</td><td>${esc(x.classe)}</td><td>${new Date(x.date).toLocaleTimeString("fr-FR")}</td><td>${esc(x.mode||"")}</td><td>${esc(x.kind)}</td><td style="text-align:right">${money(x.montant)}</td><td style="text-align:right">${money(x.credit)}</td></tr>`).join("");
 const site=currentSite(),w=window.open("","_blank");if(!w)return alert("Autorisez les fenêtres contextuelles pour imprimer l'état A4.");
 w.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>État journalier ${esc(cycle)} ${esc(date)}</title><style>@page{size:A4 landscape;margin:12mm}body{font-family:Arial;color:#172338;font-size:11px}.head{text-align:center;border-bottom:2px solid #174a8b;padding-bottom:10px}table{width:100%;border-collapse:collapse;margin-top:18px}th,td{border:1px solid #cbd5e1;padding:7px;text-align:left}th{background:#edf2f7}.totals{display:flex;gap:35px;margin-top:18px;font-size:14px;font-weight:bold}.sign{display:flex;justify-content:space-between;margin-top:45px}</style></head><body><div class="head"><h1>GROUPE SCOLAIRE LA RÉFÉRENCE</h1><div>${esc(site?.nom||"")} — ${esc(site?.adresse||"")}</div><h2>ÉTAT JOURNALIER DES ENCAISSEMENTS — ${esc(cycle)}</h2><b>Date : ${new Date(date+"T00:00:00").toLocaleDateString("fr-FR")}</b></div><table><thead><tr><th>N°</th><th>Référence</th><th>Élève</th><th>Matricule</th><th>Classe</th><th>Heure</th><th>Mode</th><th>Type</th><th>Montant reçu (FCFA)</th><th>Crédit utilisé (FCFA)</th></tr></thead><tbody>${rows||'<tr><td colspan="10">Aucun encaissement pour cette date et ce cycle.</td></tr>'}</tbody></table><div class="totals"><span>Nombre d'opérations : ${records.length}</span><span>Total reçu : ${money(total)} FCFA</span><span>Crédit antérieur utilisé : ${money(credit)} FCFA</span></div><div class="sign"><span>Agent de caisse</span><span>Comptabilité</span><span>Direction — Cachet et signature</span></div><script>window.onload=()=>window.print()<\/script></body></html>`);w.document.close();
}
function printFinancePeriodReport(period){
 const month=val("financeReportMonth"),year=Number(val("financeReportYear")),cycle=val("financeReportCycle")||"TOUS";
 if(period==="month"&&!/^\d{4}-\d{2}$/.test(month))return alert("Choisissez un mois valide.");
 if(period==="year"&&(!Number.isInteger(year)||year<2000||year>2100))return alert("Saisissez une année valide.");
 const start=period==="month"?month+"-01":String(year)+"-01-01";
 const end=period==="month"?new Date(Number(month.slice(0,4)),Number(month.slice(5,7)),1).toISOString().slice(0,10):String(year+1)+"-01-01";
 const groupedIds=new Set(liveVersements.flatMap(v=>(v.versements_affectations||[]).map(a=>Number(a.encaissements?.id)).filter(Boolean)));
 const records=[];
 for(const x of liveReceipts){
  if(x.annule||groupedIds.has(Number(x.id))||financeLocalDateKey(x.date_encaissement)<start||financeLocalDateKey(x.date_encaissement)>=end)continue;
  const st=db.students.find(s=>String(s.id)===String(x.eleve_id)),cy=financeCycleForClass(st?.class);
  if(cycle!=="TOUS"&&cy!==cycle)continue;
  records.push({ref:x.reference_recu,student:st?.name||studentName(x.eleve_id),matricule:st?.matricule||"",classe:st?.class||"",date:x.date_encaissement,mode:x.mode_paiement,montant:Number(x.montant||0),credit:0,cycle:cy,kind:"Encaissement"});
 }
 for(const v of liveVersements){
  if(v.annule||(v.versements_affectations||[]).length>0&&(v.versements_affectations||[]).every(a=>a.encaissements?.annule===true)||financeLocalDateKey(v.created_at)<start||financeLocalDateKey(v.created_at)>=end)continue;
  const st=db.students.find(s=>String(s.id)===String(v.eleve_id)),cy=financeCycleForClass(st?.class);
  if(cycle!=="TOUS"&&cy!==cycle)continue;
  records.push({ref:v.reference_recu,student:st?.name||studentName(v.eleve_id),matricule:st?.matricule||"",classe:st?.class||"",date:v.created_at,mode:v.mode_paiement,montant:Number(v.montant_recu||0),credit:Number(v.credit_utilise||0),cycle:cy,kind:"Versement groupé"});
 }
 records.sort((a,b)=>String(a.date).localeCompare(String(b.date)));
 const money=n=>Number(n||0).toLocaleString("fr-FR"),total=records.reduce((a,x)=>a+x.montant,0),credit=records.reduce((a,x)=>a+x.credit,0);
 const rows=records.map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x.ref||"")}</td><td>${esc(x.student)}</td><td>${esc(x.classe)}</td><td>${esc(x.cycle||"")}</td><td>${new Date(x.date).toLocaleString("fr-FR")}</td><td>${esc(x.mode||"")}</td><td>${esc(x.kind)}</td><td style="text-align:right">${money(x.montant)}</td><td style="text-align:right">${money(x.credit)}</td></tr>`).join("");
 const byCycle={};for(const r of records){const k=r.cycle||"Non classé";byCycle[k]=(byCycle[k]||0)+r.montant;}
 const summary=Object.entries(byCycle).map(([k,v])=>`<tr><td>${esc(k)}</td><td style="text-align:right">${money(v)} FCFA</td></tr>`).join("");
 const site=currentSite(),periodLabel=period==="month"?new Date(start+"T00:00:00").toLocaleDateString("fr-FR",{month:"long",year:"numeric"}):String(year);
 const w=window.open("","_blank");if(!w)return alert("Autorisez les fenêtres contextuelles pour imprimer l'état.");
 w.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Recettes ${esc(periodLabel)}</title><style>@page{size:A4 landscape;margin:10mm}body{font-family:Arial;color:#172338;font-size:10px}.head{text-align:center;border-bottom:2px solid #174a8b;padding-bottom:8px}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{border:1px solid #cbd5e1;padding:5px;text-align:left}th{background:#edf2f7}.totals{display:flex;gap:24px;margin:14px 0;font-size:13px;font-weight:bold}.sign{display:flex;justify-content:space-between;margin-top:32px}.summary{width:48%;margin-top:14px}</style></head><body><div class="head"><h1>GROUPE SCOLAIRE LA RÉFÉRENCE</h1><div>${esc(site?.nom||"")} — ${esc(site?.adresse||"")}</div><h2>ÉTAT DES RECETTES ${period==="month"?"MENSUELLES":"ANNUELLES"}</h2><b>Période : ${esc(periodLabel)} | ${esc(cycle==="TOUS"?"Tous les cycles":cycle)}</b></div><div class="totals"><span>Nombre d'opérations : ${records.length}</span><span>Total encaissé : ${money(total)} FCFA</span><span>Crédit antérieur utilisé : ${money(credit)} FCFA</span></div><table><thead><tr><th>N°</th><th>Référence</th><th>Élève</th><th>Classe</th><th>Cycle</th><th>Date</th><th>Mode</th><th>Type</th><th>Montant reçu (FCFA)</th><th>Crédit utilisé (FCFA)</th></tr></thead><tbody>${rows||'<tr><td colspan="10">Aucune recette pour cette période.</td></tr>'}</tbody></table><table class="summary"><thead><tr><th>Recettes par cycle</th><th>Total</th></tr></thead><tbody>${summary||'<tr><td colspan="2">Aucune recette</td></tr>'}</tbody></table><div class="sign"><span>Agent de caisse</span><span>Comptabilité</span><span>Direction — Cachet et signature</span></div><script>window.onload=()=>window.print()<\/script></body></html>`);w.document.close();
}

let groupPayStudentOptions=[];
let groupPaySelectedStudentId=0;
function chooseGroupPayStudent(id){
 const st=groupPayStudentOptions.find(x=>Number(x.id)===Number(id));
 if(!st)return;
 groupPaySelectedStudentId=Number(st.id);
 const hidden=document.getElementById("groupPayStudent");
 if(hidden)hidden.value=String(st.id);
 const chosen=document.getElementById("groupPayChosen");
 if(chosen)chosen.innerHTML=`<strong>Élève choisi :</strong> ${esc(st.name)} · ${esc(st.class||"Sans classe")}${st.matricule?` · ${esc(st.matricule)}`:""} <button type="button" class="btn light" onclick="clearGroupPayStudent()">Changer</button>`;
 const results=document.getElementById("groupPayResults");
 if(results)results.innerHTML="";
 const search=document.getElementById("groupPaySearch");
 if(search)search.value=st.name;
}
function clearGroupPayStudent(){
 groupPaySelectedStudentId=0;
 const hidden=document.getElementById("groupPayStudent");if(hidden)hidden.value="";
 const chosen=document.getElementById("groupPayChosen");if(chosen)chosen.textContent="Aucun élève sélectionné.";
 const search=document.getElementById("groupPaySearch");if(search)search.value="";
 renderGroupPayStudentOptions();
}
function renderGroupPayStudentOptions(){
 const q=String(document.getElementById("groupPaySearch")?.value||"").trim().toLocaleLowerCase("fr");
 const classId=String(document.getElementById("groupPayClass")?.value||"");
 const results=document.getElementById("groupPayResults");
 if(!results)return;
 if(groupPaySelectedStudentId){
  const selected=groupPayStudentOptions.find(st=>Number(st.id)===groupPaySelectedStudentId);
  if(selected&&q===String(selected.name||"").toLocaleLowerCase("fr")){results.innerHTML="";return;}
 }
 const filtered=groupPayStudentOptions.filter(st=>{
  const hay=[st.name,st.lastName,st.firstName,st.class,st.matricule,st.educmasterId].filter(Boolean).join(" ").toLocaleLowerCase("fr");
  return (!q||hay.includes(q))&&(!classId||String(st.classId||"")===classId);
 }).slice(0,30);
 if(!q&&!classId){results.innerHTML='<p class="muted">Saisissez le nom, le prénom ou le matricule pour afficher les élèves.</p>';return;}
 results.innerHTML=filtered.length?`<div class="student-search-results" style="border:1px solid #d0d7e2;border-radius:8px;max-height:220px;overflow:auto;margin-top:8px">${filtered.map(st=>`<button type="button" class="btn light" style="display:block;width:100%;text-align:left;margin:0;border-radius:0;border-bottom:1px solid #e5e7eb" onclick="chooseGroupPayStudent(${Number(st.id)})"><strong>${esc(st.name)}</strong><span class="muted"> · ${esc(st.class||"Sans classe")}${st.matricule?` · ${esc(st.matricule)}`:""}</span></button>`).join("")}</div>`:'<p class="muted">Aucun élève trouvé.</p>';
}
function openGroupPayment(){
 groupPayStudentOptions=[...db.students]
  .filter(st=>st.status!=="transfere" && st.status!=="ancien")
  .sort((a,b)=>String(a.name||"").localeCompare(String(b.name||""),"fr"));
 groupPaySelectedStudentId=0;
 if(!groupPayStudentOptions.length)return alert("Aucun élève n'est disponible dans l'établissement sélectionné.");
 const classOptions=db.classes.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join("");
 document.getElementById("modalTitle").textContent="Encaissement de plusieurs tranches";
 document.getElementById("modalBody").innerHTML=`<div class="form-grid">
 <label class="full">Classe (facultatif — pour filtrer les élèves)<select id="groupPayClass" onchange="clearGroupPayStudent()"><option value="">Toutes les classes</option>${classOptions}</select></label>
 <label class="full">Rechercher un élève<input id="groupPaySearch" type="search" placeholder="Saisir le nom, prénom ou matricule…" autocomplete="off" oninput="groupPaySelectedStudentId=0;document.getElementById('groupPayStudent').value='';document.getElementById('groupPayChosen').textContent='Aucun élève sélectionné.';renderGroupPayStudentOptions()"></label>
 <input id="groupPayStudent" type="hidden" value="">
 <div class="full"><div id="groupPayResults"><p class="muted">Saisissez le nom, le prénom ou le matricule pour afficher les élèves.</p></div><div id="groupPayChosen" class="muted" style="margin-top:8px">Aucun élève sélectionné.</div></div>
 <label>Montant versé — contribution scolaire (FCFA)<input id="groupPayAmount" type="number" min="0" step="1" value="0"></label><label>Photocopies / supports versés (FCFA)<input id="groupPaySupportAmount" type="number" min="0" step="1" value="0" placeholder="Ex. 500 à 3 500"></label>
 <label>Mode de paiement<select id="groupPayMode"><option>Espèces</option><option>Mobile Money</option><option>Virement</option><option>Chèque</option><option>Autre</option></select></label>
 <label>Référence externe<input id="groupPayExternal"></label>
 <label class="full">Observation<textarea id="groupPayObservation" rows="2"></textarea></label>
 </div><p class="muted">Tapez le nom de l'élève : les résultats apparaissent directement sous la recherche. Touchez le bon élève pour le sélectionner. Le montant est réparti automatiquement sur ses échéances impayées ; le surplus devient un crédit élève.</p><button class="btn primary" onclick="submitGroupPayment()">Valider et répartir le paiement</button>`;
 document.getElementById("modal").classList.remove("hidden");
}
function printSupportPaymentReceipt(studentId,amount,mode,references,targetWindow){
 const st=db.students.find(x=>String(x.id)===String(studentId)),site=currentSite(),w=targetWindow||window.open("about:blank","_blank");if(!w)return alert("Autorisez les fenêtres contextuelles pour imprimer le reçu photocopies/supports.");
 const money=Number(amount||0).toLocaleString("fr-FR");
 w.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Reçu photocopies/supports</title><style>@page{size:A4;margin:15mm}body{font:14px Arial;color:#182233}.receipt{border:2px solid #1d6b3a;padding:22px}.head{text-align:center;border-bottom:2px solid #1d6b3a;padding-bottom:14px}.head h1{color:#1d6b3a;margin:0}.amount{font-size:24px;font-weight:bold}.sign{display:flex;justify-content:space-between;margin-top:70px}</style></head><body><main class="receipt"><header class="head"><h1>GROUPE SCOLAIRE LA RÉFÉRENCE</h1><div>${esc(site?.nom||"")}</div><h2>REÇU — PHOTOCOPIES ET SUPPORTS</h2></header><p><b>Élève :</b> ${esc(st?.name||"—")}<br><b>Matricule :</b> ${esc(st?.matricule||"—")}<br><b>Classe :</b> ${esc(st?.class||"—")}<br><b>Date :</b> ${new Date().toLocaleString("fr-FR")}<br><b>Mode :</b> ${esc(mode||"—")}</p><p>Montant reçu :</p><p class="amount">${money} FCFA</p><p><b>Référence(s) :</b> ${esc((references||[]).join(", ")||"—")}</p><p>Ce paiement concerne uniquement les photocopies et supports. Il est distinct des frais de contribution scolaire.</p><div class="sign"><span>Cachet et signature</span><span>La comptabilité</span></div></main><script>window.onload=()=>setTimeout(()=>window.print(),250)</script></body></html>`);w.document.close();
}
async function submitGroupPayment(){
 const studentId=Number(val("groupPayStudent")),amount=Number(val("groupPayAmount")||0),supportAmount=Number(val("groupPaySupportAmount")||0),mode=val("groupPayMode"),external=val("groupPayExternal"),observation=val("groupPayObservation");
 if(!studentId||!Number.isFinite(amount)||!Number.isFinite(supportAmount)||amount<0||supportAmount<0||amount+supportAmount<=0)return alert("Sélectionnez un élève et saisissez un montant positif pour la contribution ou les photocopies/supports.");
 const receiptWindow=window.open("about:blank","_blank");
 let supportRows=[],supportRefs=[],supportCollected=0;
 if(supportAmount>0){
  const q=await supabaseClient.from("v_echeances_support_eleves").select("id,reste_a_payer,numero_tranche").eq("eleve_id",studentId).eq("etablissement_id",activeSiteId).gt("reste_a_payer",0).order("numero_tranche");
  if(q.error){if(receiptWindow&&!receiptWindow.closed)receiptWindow.close();notifyError("Chargement des frais photocopies/support",q.error);return;}
  supportRows=q.data||[];const available=supportRows.reduce((sum,x)=>sum+Number(x.reste_a_payer||0),0);
  if(supportAmount>available){if(receiptWindow&&!receiptWindow.closed)receiptWindow.close();return alert("Le solde photocopies/support disponible est de "+available.toLocaleString("fr-FR")+" FCFA. Aucun encaissement n'a été effectué.");}
 }
 let versement=null;
 if(amount>0){
  const {data,error}=await supabaseClient.rpc("enregistrer_versement_eleve",{p_eleve_id:studentId,p_montant:amount,p_mode:mode,p_reference_externe:external||null,p_observation:observation||null});
  if(error){if(receiptWindow&&!receiptWindow.closed)receiptWindow.close();notifyError("Versement de contribution refusé",error);return;}
  versement=Array.isArray(data)?data[0]:data;
 }
 if(supportAmount>0){
  let left=supportAmount;
  for(const row of supportRows){if(left<=0)break;const part=Math.min(left,Number(row.reste_a_payer||0));if(part<=0)continue;
   const r=await supabaseClient.rpc("encaisser_support_eleve",{p_echeance_id:Number(row.id),p_montant:part,p_mode:mode,p_observation:observation||"Paiement distinct de photocopies/support depuis Finance"});
   if(r.error){if(receiptWindow&&!receiptWindow.closed)receiptWindow.close();notifyError("Encaissement photocopies/support interrompu après "+supportCollected+" FCFA",r.error);return;}
   const rec=Array.isArray(r.data)?r.data[0]:r.data;supportCollected+=part;if(rec?.reference_recu)supportRefs.push(rec.reference_recu);left-=part;
  }
 }
 closeModal();await loadLiveData();showPage("payments");
 if(versement){versement.support_encaisse_dans_operation=supportCollected;versement.support_references=supportRefs;alert("Contribution enregistrée. Référence : "+versement.reference_recu+". Photocopies/supports encaissés séparément : "+supportCollected.toLocaleString("fr-FR")+" FCFA.");printVersementReceipt(versement,studentId,mode,receiptWindow);}
 else{if(supportCollected>0)printSupportPaymentReceipt(studentId,supportCollected,mode,supportRefs,receiptWindow);else if(receiptWindow&&!receiptWindow.closed)receiptWindow.close();alert("Photocopies/supports encaissés séparément : "+supportCollected.toLocaleString("fr-FR")+" FCFA. Référence(s) : "+supportRefs.join(", "));}
}
async function printStoredVersementReceipt(id){
 const v=liveVersements.find(x=>Number(x.id)===Number(id));if(!v)return alert("Reçu groupé introuvable.");
 const affects=(v.versements_affectations||[]).map(a=>({tranche:a.encaissements?.echeance_eleve_id,montant:a.encaissements?.montant,source:a.source==="credit"?"Crédit antérieur":"Versement du jour"}));
 printVersementReceipt({reference_recu:v.reference_recu,montant_recu:v.montant_recu,credit_utilise:v.credit_utilise,surplus_credite:v.surplus_credite,credit_disponible:v.credit_disponible_apres??0,affectations:affects,created_at:v.created_at,caissier_nom:v.caissier_nom,annule:!!v.annule||((v.versements_affectations||[]).length>0&&(v.versements_affectations||[]).every(a=>a.encaissements?.annule===true))},v.eleve_id,v.mode_paiement);
}
async function printVersementReceipt(v,studentId,mode,targetWindow){
 const st=db.students.find(x=>String(x.id)===String(studentId));const site=currentSite();
 let supportRows=[];
 try{const sr=await supabaseClient.from("v_echeances_support_eleves").select("*").eq("eleve_id",studentId).order("numero_tranche");if(!sr.error)supportRows=sr.data||[]}catch(err){console.warn("Détail photocopies/support indisponible sur le reçu :",err)}
 const money=n=>Number(n||0).toLocaleString("fr-FR");
 const schedules=liveStudentSchedules.filter(x=>String(x.eleve_id)===String(studentId)&&Number(x.reste_a_payer)>0).sort((a,b)=>{const da=a.date_echeance||null,db=b.date_echeance||null;if(!da&&!db)return Number(a.numero_tranche)-Number(b.numero_tranche);if(!da)return -1;if(!db)return 1;return String(da).localeCompare(String(db))||Number(a.numero_tranche)-Number(b.numero_tranche);});
 const allocations=(v.affectations||[]).map(a=>{const e=liveStudentSchedules.find(x=>Number(x.id)===Number(a.tranche));return `<tr><td>${esc(e?.libelle||("Échéance "+a.tranche))}</td><td>${esc(a.source||"")}</td><td style="text-align:right">${Number(a.montant||0).toLocaleString("fr-FR")} FCFA</td></tr>`}).join("");
 const allStudentSchedules=liveStudentSchedules.filter(x=>String(x.eleve_id)===String(studentId)).sort((a,b)=>Number(a.numero_tranche)-Number(b.numero_tranche));
 const totalDue=allStudentSchedules.reduce((sum,x)=>sum+Number(x.montant_net||0),0);
 const totalPaid=allStudentSchedules.reduce((sum,x)=>sum+Number(x.montant_paye||0),0);
 const totalRemaining=allStudentSchedules.reduce((sum,x)=>sum+Number(x.reste_a_payer||0),0);
 const installmentRows=allStudentSchedules.map(x=>`<tr><td>${esc(x.libelle||("Tranche "+x.numero_tranche))}</td><td style="text-align:right">${money(x.montant_net)} FCFA</td><td style="text-align:right">${money(x.montant_paye)} FCFA</td><td style="text-align:right">${money(x.reste_a_payer)} FCFA</td></tr>`).join("");
 const supportDue=supportRows.reduce((sum,x)=>sum+Number(x.montant_du||0),0),supportPaid=supportRows.reduce((sum,x)=>sum+Number(x.montant_paye||0),0),supportRemaining=supportRows.reduce((sum,x)=>sum+Number(x.reste_a_payer||0),0);
 const supportRowsHtml=supportRows.map(x=>`<tr><td>${esc(x.libelle||("Tranche "+x.numero_tranche))}</td><td style="text-align:right">${money(x.montant_du)} FCFA</td><td style="text-align:right">${money(x.montant_paye)} FCFA</td><td style="text-align:right">${money(x.reste_a_payer)} FCFA</td></tr>`).join("");
 const supportDetail=`<h3>Frais distincts — photocopies et supports de cours</h3><table><thead><tr><th>Tranche</th><th>Montant dû</th><th>Payé</th><th>Reste</th></tr></thead><tbody>${supportRowsHtml||'<tr><td colspan="4">Aucun frais distinct enregistré.</td></tr>'}</tbody><tfoot><tr><th>TOTAL SUPPORTS</th><th>${money(supportDue)} FCFA</th><th>${money(supportPaid)} FCFA</th><th>${money(supportRemaining)} FCFA</th></tr></tfoot></table><p><b>Encaissé en photocopies/support lors de cette opération :</b> ${money(v.support_encaisse_dans_operation||0)} FCFA ${v.support_references?.length?" · Référence(s) : "+v.support_references.map(esc).join(", "):""}</p><p><b>À noter :</b> les frais de photocopies et supports sont séparés de la scolarité et ne sont pas compris dans le montant reçu ci-dessus.</p>`;
 const nextDue=schedules[0]||null;const nextAfter=nextDue?schedules.find(x=>Number(x.numero_tranche)===Number(nextDue.numero_tranche)+1):null;
 let warning="Scolarité entièrement réglée.";
 if(nextDue){
  const due=nextDue.date_echeance?new Date(nextDue.date_echeance+"T00:00:00"):null;
  const cut5=due?new Date(due.getFullYear(),due.getMonth()+1,5):null;
  const cut6=due?new Date(due.getFullYear(),due.getMonth()+1,6):null;
  const cut11=due?new Date(due.getFullYear(),due.getMonth()+1,11):null;
  const today=new Date();today.setHours(0,0,0,0);
  const dateLabel=due?due.toLocaleDateString("fr-FR"):"À l’inscription (sans date fixe)";
  if(cut11&&today>=cut11){
   const required=Number(nextDue.reste_a_payer||0)+Number(nextAfter?.reste_a_payer||0);
   warning=`À partir du 11 : régler les deux tranches exigibles. ${esc(nextDue.libelle||"Tranche "+nextDue.numero_tranche)} : ${money(nextDue.reste_a_payer)} FCFA${nextAfter?` ; ${esc(nextAfter.libelle||"Tranche "+nextAfter.numero_tranche)} : ${money(nextAfter.reste_a_payer)} FCFA`:""}. Total à régler : ${money(required)} FCFA.`;
  }else if(cut6&&today>=cut6){
   warning=`Retard signalé : ${esc(nextDue.libelle||"Tranche "+nextDue.numero_tranche)} reste à régler (${money(nextDue.reste_a_payer)} FCFA).`;
  }else{
   warning=`Prochaine échéance : ${dateLabel} — ${esc(nextDue.libelle||"Tranche "+nextDue.numero_tranche)}. Montant restant : ${money(nextDue.reste_a_payer)} FCFA.`;
  }
  if(Number(nextDue.montant_paye||0)>0)warning+=` Déjà versé sur cette tranche : ${money(nextDue.montant_paye)} FCFA.`;
 }
 const w=targetWindow||window.open("","_blank");if(!w)return alert("Autorisez les fenêtres contextuelles pour imprimer le reçu.");
 w.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Reçu ${esc(v.reference_recu)}</title><style>
@page{size:A4 portrait;margin:6mm}
*{box-sizing:border-box}
html,body{margin:0!important;padding:0!important;width:100%;font-family:Arial,sans-serif;color:#172338;font-size:8pt;line-height:1.08}
body{print-color-adjust:exact;-webkit-print-color-adjust:exact}
.receipt{width:100%;max-width:198mm;height:285mm;max-height:285mm;margin:0 auto;border:1px solid #174a8b;padding:4mm;overflow:hidden}
.center{text-align:center;border-bottom:1px solid #174a8b;padding-bottom:1mm}
h1{font-size:14pt;margin:0 0 1mm}h2{font-size:10pt;margin:1mm 0}
h3{font-size:8.5pt;margin:1.5mm 0 .8mm}
p{margin:1mm 0}
table{width:100%;border-collapse:collapse;margin:1.2mm 0;table-layout:fixed}
td,th{padding:.8mm 1mm;border:1px solid #cbd5e1;text-align:left;font-size:7.2pt;line-height:1.05;overflow-wrap:anywhere}
.total{font-size:11pt;font-weight:bold}
.sign{display:flex;justify-content:space-between;gap:3mm;margin-top:2mm;padding-top:2mm;min-height:9mm}
.receipt button{display:none!important}
@media print{html,body{width:100%;height:285mm;overflow:hidden}.receipt{width:100%;height:285mm;max-height:285mm;max-width:none;margin:0;padding:4mm;overflow:hidden;page-break-inside:avoid;break-inside:avoid}table,tr,td,th{page-break-inside:avoid;break-inside:avoid}button{display:none!important}}
@media screen{body{padding:8px;background:#f3f6fa}.receipt{background:white;max-width:760px;height:auto;min-height:0;max-height:none;overflow:visible}}
</style></head><body><div class="receipt"><div class="center"><h1>GROUPE SCOLAIRE LA RÉFÉRENCE</h1><div>${esc(site?.nom||"")} · ${esc(site?.adresse||"")}</div><h2>REÇU DE VERSEMENT</h2>${v.annule?`<h2 style="color:#b42318">ANNULÉ — NE PAS ENCAISSER</h2>`:""}</div><p style="text-align:right"><b>N° ${esc(v.reference_recu)}</b></p><p><b>Élève :</b> ${esc(st?.name||"")} &nbsp; <b>Matricule :</b> ${esc(st?.matricule||"")}<br><b>Classe :</b> ${esc(st?.class||"")}<br><b>Date :</b> ${new Date(v.created_at||Date.now()).toLocaleString("fr-FR")} &nbsp; <b>Mode :</b> ${esc(mode||"")}</p><table><thead><tr><th>Tranche / échéance</th><th>Origine</th><th>Montant affecté</th></tr></thead><tbody>${allocations||'<tr><td colspan="3">Aucune échéance affectée</td></tr>'}</tbody></table><p>Montant reçu : <b class="total">${money(v.montant_recu)} FCFA</b></p><p>Crédit antérieur utilisé : ${money(v.credit_utilise)} FCFA<br>Surplus placé en crédit : ${money(v.surplus_credite)} FCFA<br><b>Crédit disponible après opération : ${money(v.credit_disponible)} FCFA</b></p><h3>Situation financière de la scolarité</h3><table><thead><tr><th>Tranche</th><th>Total dû</th><th>Total payé</th><th>Reste à payer</th></tr></thead><tbody>${installmentRows||'<tr><td colspan="4">Échéancier indisponible</td></tr>'}</tbody><tfoot><tr><th>TOTAL</th><th>${money(totalDue)} FCFA</th><th>${money(totalPaid)} FCFA</th><th>${money(totalRemaining)} FCFA</th></tr></tfoot></table>${supportDetail}<p><b>Situation après versement :</b> ${warning}</p><div class="sign"><span>Cachet et signature</span><span>Caissier : ${esc(v.caissier_nom||"Non renseigné")}<br>La comptabilité</span></div><p style="text-align:center">Merci pour votre confiance.</p><button onclick="window.print()">Imprimer le reçu A4</button></div></body></html>`);w.document.close();setTimeout(()=>{try{const r=w.document.querySelector(".receipt");if(r){const available=285*96/25.4;const needed=r.scrollHeight;const scale=Math.min(1,available/needed);if(scale<1)r.style.zoom=String(scale);}w.focus();w.print();}catch(e){try{w.print()}catch(_){}}},650);
}
async function cancelGroupedVersement(id){
 const motif=prompt("Motif obligatoire de l’annulation du versement (minimum 8 caractères) :");
 if(motif===null)return;
 if(motif.trim().length<8)return alert("Le motif doit comporter au moins 8 caractères.");
 if(!confirm("Confirmer l’annulation de tout le versement groupé ? Toutes ses affectations seront annulées et le crédit sera régularisé."))return;
 const {data,error}=await supabaseClient.rpc("annuler_versement_eleve",{p_versement_id:Number(id),p_motif:motif.trim()});
 if(error){notifyError("Annulation du versement groupé refusée",error);return;}
 await loadLiveData();showPage("payments");alert(data||"Versement groupé annulé. L’historique est conservé.");
}
function openEditLedgerPayment(id){
 const x=liveReceipts.find(r=>Number(r.id)===Number(id));
 if(!x)return alert("Paiement introuvable.");
 const localDate=x.date_encaissement?new Date(new Date(x.date_encaissement).getTime()-new Date(x.date_encaissement).getTimezoneOffset()*60000).toISOString().slice(0,16):"";
 const modes=["Espèces","MTN Mobile Money","Moov Money","Virement","Chèque","Autre"];
 const modeOptions=[...new Set([...modes,x.mode_paiement].filter(Boolean))].map(m=>`<option ${m===x.mode_paiement?'selected':''}>${esc(m)}</option>`).join("");
 document.getElementById("modalTitle").textContent="Modifier un paiement";
 document.getElementById("modalBody").innerHTML=`<div class="form-grid"><label>Référence<input value="${esc(x.reference_recu||"")}" disabled></label><label>Montant (FCFA)<input id="editReceiptAmount" type="number" min="1" step="1" value="${Number(x.montant||0)}"></label><label>Date et heure<input id="editReceiptDate" type="datetime-local" value="${localDate}"></label><label>Mode de paiement<select id="editReceiptMode">${modeOptions}</select></label><label>Référence externe<input id="editReceiptExternal" value="${esc(x.reference_externe||"")}"></label><label class="full">Observation<textarea id="editReceiptObservation">${esc(x.observation||"")}</textarea></label></div><p class="muted">La modification conserve le numéro du reçu et met à jour le paiement rattaché à son échéance.</p><button class="btn primary" onclick="saveEditLedgerPayment(${Number(x.id)})">Enregistrer les modifications</button>`;
 document.getElementById("modal").classList.remove("hidden");
}
async function saveEditLedgerPayment(id){
 const amount=Number(val("editReceiptAmount")),dateValue=val("editReceiptDate"),mode=val("editReceiptMode");
 if(!Number.isFinite(amount)||amount<=0)return alert("Le montant doit être supérieur à zéro.");
 if(!dateValue||!mode)return alert("La date et le mode de paiement sont obligatoires.");
 const date=new Date(dateValue);if(Number.isNaN(date.getTime()))return alert("Date de paiement invalide.");
 const {error}=await supabaseClient.from("encaissements").update({montant:amount,date_encaissement:date.toISOString(),mode_paiement:mode,reference_externe:val("editReceiptExternal")||null,observation:val("editReceiptObservation")||null}).eq("id",id).eq("etablissement_id",activeSiteId).eq("annule",false);
 if(error){notifyError("Modification du paiement",error);return;}
 closeModal();await loadLiveData();showPage("payments");alert("Paiement modifié. Les soldes seront recalculés à partir du nouvel encaissement.");
}
function openGroupedPaymentEditor(id){
 const v=liveVersements.find(x=>Number(x.id)===Number(id));if(!v)return alert("Versement groupé introuvable.");
 const parts=(v.versements_affectations||[]).filter(a=>a.encaissements&&!a.encaissements.annule);
 if(!parts.length)return alert("Aucun paiement actif à modifier dans ce versement.");
 document.getElementById("modalTitle").textContent="Modifier les paiements du reçu groupé";
 document.getElementById("modalBody").innerHTML=`<p><strong>${esc(v.reference_recu)}</strong> — ${esc(v.student)} — ${Number(v.montant_recu||0).toLocaleString("fr-FR")} FCFA</p><p class="muted">Sélectionnez le paiement individuel à modifier. Le reçu groupé reste disponible pour réimpression.</p><div class="table-wrap"><table class="table"><thead><tr><th>Échéance</th><th>Montant</th><th>Action</th></tr></thead><tbody>${parts.map(a=>`<tr><td>${esc(a.encaissements?.echeance_eleve_id||"—")}</td><td>${Number(a.encaissements?.montant||0).toLocaleString("fr-FR")} FCFA</td><td><button class="btn light" onclick="closeModal();openEditLedgerPayment(${Number(a.encaissements.id)})">Modifier</button></td></tr>`).join("")}</tbody></table></div>`;
 document.getElementById("modal").classList.remove("hidden");
}
async function cancelLedgerReceipt(id){
 const motif=prompt("Motif obligatoire de l’annulation du reçu (minimum 8 caractères) :");
 if(motif===null)return;
 if(motif.trim().length<8)return alert("Le motif doit comporter au moins 8 caractères.");
 if(!confirm("Confirmer l’annulation ? Le reçu sera conservé dans l’historique et le solde recalculé."))return;
 const {data,error}=await supabaseClient.rpc("annuler_encaissement",{p_encaissement_id:Number(id),p_motif:motif.trim()});
 if(error){notifyError("Annulation refusée",error);return;}
 await loadLiveData();showPage("payments");alert(data||"Reçu annulé.");
}
function printClassPaymentNotices(){
 const classId=Number(val('paymentNoticeClass')),trancheNo=Number(val('paymentNoticeTranche'));
 if(!classId||!trancheNo)return alert('Choisissez une classe et une tranche.');
 const cls=db.classes.find(c=>Number(c.id)===classId),site=currentSite();
 if(!cls)return alert('Classe introuvable.');
 const schedulesFor=studentId=>liveStudentSchedules.filter(x=>Number(x.eleve_id)===Number(studentId)).sort((a,b)=>Number(a.numero_tranche)-Number(b.numero_tranche));
 const today=new Date();today.setHours(0,0,0,0);
 const rows=db.students.filter(st=>Number(st.classId)===classId).map(st=>{
  const schedules=schedulesFor(st.id),selected=schedules.find(x=>Number(x.numero_tranche)===trancheNo);
  if(!selected)return null;
  const due=selected.date_echeance?new Date(selected.date_echeance+'T00:00:00'):null;
  const cutoff=due?new Date(due.getFullYear(),due.getMonth()+1,11):null;
  const after11=!!(cutoff&&today>=cutoff);
  const unpaid=schedules.filter(x=>Number(x.numero_tranche)<=trancheNo&&Number(x.reste_a_payer)>0);
  const arrears=unpaid.reduce((sum,x)=>sum+Number(x.reste_a_payer||0),0);
  const next=schedules.find(x=>Number(x.numero_tranche)===trancheNo+1);
  const nextBalance=after11?Number(next?.reste_a_payer||0):0;
  const total=arrears+nextBalance;
  return total>0?{student:st,selected,next,arrears,nextBalance,total,after11}:null;
 }).filter(Boolean).sort((a,b)=>String(a.student.name).localeCompare(String(b.student.name),'fr'));
 if(!rows.length)return alert('Aucun avis à imprimer : les élèves de cette classe sont à jour jusqu’à cette tranche.');
 const money=n=>Number(n||0).toLocaleString('fr-FR');
 const cardItems=rows.map(({student:st,selected:x,next,arrears,nextBalance,total,after11})=>{
  const n=Number(x.numero_tranche),due=x.date_echeance?new Date(x.date_echeance+'T00:00:00'):null;
  const dateLabel=due?due.toLocaleDateString('fr-FR'):'selon échéancier';
  const allDue=schedulesFor(st.id).filter(y=>Number(y.numero_tranche)<=n);
  const paymentLines=allDue.map(y=>'<tr><td>'+esc(y.libelle||('Tranche '+y.numero_tranche))+'<br><small>'+ (y.date_echeance?new Date(y.date_echeance+'T00:00:00').toLocaleDateString('fr-FR'):'À l’inscription') +'</small></td><td>'+money(y.montant_net)+' F</td><td>'+money(y.montant_paye)+' F</td><td>'+money(y.reste_a_payer)+' F</td></tr>').join('');
  return `<article class="notice"><header>GROUPE SCOLAIRE LA RÉFÉRENCE</header><b class="caption">AVIS DE PAIEMENT — ${esc(x.libelle||'Tranche '+n)}</b><p>Parent de : <strong>${esc(st.name)}</strong></p><p>Classe : ${esc(st.class||cls.name)}<br>Échéance de la tranche choisie : ${dateLabel}</p><table class="payment-detail"><thead><tr><th>Tranche / date</th><th>Dû</th><th>Déjà payé</th><th>Reste</th></tr></thead><tbody>${paymentLines}</tbody></table><p class="amount">Total des restes échus : ${money(arrears)} FCFA</p>${after11&&next?'<p class="small">Tranche suivante ('+esc(next.libelle||('Tranche '+next.numero_tranche))+') : reste '+money(nextBalance)+' FCFA</p>':''}<p class="total">TOTAL À PAYER : ${money(total)} FCFA</p><p class="rule">Tout retard au-delà du 05 entraîne le renvoi jusqu’à régularisation. À partir du 11, le parent doit obligatoirement payer le reste de la tranche échue et la tranche suivante avant que l’enfant puisse reprendre les cours.</p><footer>Direction — ${esc(site?.nom||'LA RÉFÉRENCE')}</footer></article>`;
 });
 const pages=[];for(let i=0;i<cardItems.length;i+=8)pages.push('<section class="grid">'+cardItems.slice(i,i+8).join('')+'</section>');
 const frame=document.createElement('iframe');frame.setAttribute('aria-hidden','true');frame.style.cssText='position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none';document.body.appendChild(frame);
 const w=frame.contentWindow;w.document.open();
 w.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Avis de paiement — ${esc(cls.name)}</title><style>
 @page{size:A4 landscape;margin:6mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}html,body{margin:0;padding:0;font:8px Arial;color:#172338}.grid{width:285mm;height:198mm;display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(2,1fr);gap:3mm;page-break-after:always;break-after:page}.grid:last-child{page-break-after:auto;break-after:auto}.notice{border:1px solid #174b78;padding:2.2mm;overflow:hidden;min-width:0}.notice header{text-align:center;font-weight:bold;font-size:9px;color:#174b78}.caption{display:block;text-align:center;background:#e9b85c;padding:1.3mm;margin:1mm 0}.notice p{margin:1.1mm 0;line-height:1.15}.payment-detail{width:100%;border-collapse:collapse;font-size:6.5px;margin:1.5mm 0}.payment-detail th,.payment-detail td{border:1px solid #9aa9b8;padding:.7mm;text-align:right}.payment-detail th:first-child,.payment-detail td:first-child{text-align:left}.payment-detail th{background:#e9eff7}.small{font-size:7px}.amount{font-size:10px;font-weight:bold;text-align:center;border:1px solid #174b78;padding:1.5mm}.total{font-size:11px;font-weight:bold;text-align:center;background:#fff2c7;padding:1.5mm}.rule{font-size:7px;font-weight:bold;color:#8a2c13}.notice footer{text-align:right;border-top:1px solid #ccd5e1;padding-top:1mm;margin-top:1mm;font-size:7px}@media print{.grid{page-break-after:always;break-after:page}.grid:last-child{page-break-after:auto;break-after:auto}}
 </style></head><body>${pages.join('')}</body></html>`);
 w.document.close();
 setTimeout(()=>{try{w.focus();w.print();}catch(e){notifyError('Impression des avis',e);}finally{setTimeout(()=>frame.remove(),2000);}},800);
}
function openLedgerPayment(scheduleId){
 const e=liveStudentSchedules.find(x=>Number(x.id)===Number(scheduleId));if(!e)return alert("Échéance introuvable.");
 const st=db.students.find(x=>String(x.id)===String(e.eleve_id));
 const html=`<div class="form-grid"><label>Élève<input value="${esc(st?.name||"")}" disabled></label><label>Échéance<input value="${esc(e.libelle)}" disabled></label><label>Montant net dû<input value="${Number(e.montant_net).toLocaleString("fr-FR")} FCFA" disabled></label><label>Déjà payé<input value="${Number(e.montant_paye).toLocaleString("fr-FR")} FCFA" disabled></label><label>Reste à payer<input id="ledgerRemaining" value="${Number(e.reste_a_payer)}" disabled></label><label>Montant versé (FCFA)<input id="ledgerAmount" type="number" min="1" max="${Number(e.reste_a_payer)}" value="${Number(e.reste_a_payer)}" required></label><label>Mode de paiement<select id="ledgerMode"><option>Espèces</option><option>Mobile Money</option><option>Virement</option><option>Chèque</option><option>Autre</option></select></label><label>Référence externe (facultatif)<input id="ledgerExternal"></label><label class="full">Observation<textarea id="ledgerObservation" rows="2"></textarea></label></div><button class="btn primary" onclick="submitLedgerPayment(${e.id})">Valider l'encaissement et créer le reçu</button>`;
 document.getElementById("modalTitle").textContent="Nouvel encaissement";document.getElementById("modalBody").innerHTML=html;document.getElementById("modal").classList.remove("hidden");
}
async function submitLedgerPayment(scheduleId){
 const amount=Number(val("ledgerAmount"));if(!Number.isFinite(amount)||amount<=0)return alert("Saisissez un montant positif.");
 const receiptWindow=window.open("about:blank","_blank");
 const {data,error}=await supabaseClient.rpc("enregistrer_encaissement",{p_echeance_id:Number(scheduleId),p_montant:amount,p_mode:val("ledgerMode"),p_reference_externe:val("ledgerExternal")||null,p_observation:val("ledgerObservation")||null});
 if(error){if(receiptWindow&&!receiptWindow.closed)receiptWindow.close();notifyError("Encaissement refusé",error);return;}
 closeModal();await loadLiveData();showPage("payments");const receipt=data?.[0];if(receipt){alert(`Encaissement enregistré. Reçu : ${receipt.reference_recu}. Solde restant : ${Number(receipt.solde_restant).toLocaleString("fr-FR")} FCFA.`);printLedgerReceiptByReference(receipt.reference_recu,receiptWindow);}
}
function printLedgerReceipt(id){const x=liveReceipts.find(r=>Number(r.id)===Number(id));if(x)printLedgerReceiptByReference(x.reference_recu);}
async function printLedgerReceiptByReference(ref,targetWindow){
 const x=liveReceipts.find(r=>r.reference_recu===ref);if(!x)return alert("Reçu introuvable après actualisation.");
 // Afficher séparément les frais de photocopies/support sur chaque reçu de scolarité.
 let supportRows=[];
 try{
  const supportResult=await supabaseClient.from("v_echeances_support_eleves").select("*").eq("eleve_id",x.eleve_id).order("numero_tranche");
  if(!supportResult.error)supportRows=supportResult.data||[];
 }catch(err){console.warn("Détail photocopies/support indisponible sur le reçu :",err)}
 const st=db.students.find(v=>String(v.id)===String(x.eleve_id));const e=liveStudentSchedules.find(v=>Number(v.id)===Number(x.echeance_eleve_id));const site=currentSite();
 const schedules=liveStudentSchedules.filter(v=>String(v.eleve_id)===String(x.eleve_id)).sort((a,b)=>Number(a.numero_tranche)-Number(b.numero_tranche));
 const money=n=>Number(n||0).toLocaleString("fr-FR");
 const due=schedules.reduce((a,z)=>a+Number(z.montant_net||0),0),paid=schedules.reduce((a,z)=>a+Number(z.montant_paye||0),0),balance=schedules.reduce((a,z)=>a+Number(z.reste_a_payer||0),0);
 const supportDue=supportRows.reduce((a,z)=>a+Number(z.montant_du||0),0),supportPaid=supportRows.reduce((a,z)=>a+Number(z.montant_paye||0),0),supportBalance=supportRows.reduce((a,z)=>a+Number(z.reste_a_payer||0),0);
 const supportDetail=supportRows.length?`<h3>Détail séparé — photocopies et supports de cours</h3><table class="details"><thead><tr><th>Tranche</th><th>Montant dû</th><th>Déjà payé</th><th>Reste à payer</th></tr></thead><tbody>${supportRows.map(z=>`<tr><td>${esc(z.libelle||("Tranche "+z.numero_tranche))}</td><td>${money(z.montant_du)} FCFA</td><td>${money(z.montant_paye)} FCFA</td><td>${money(z.reste_a_payer)} FCFA</td></tr>`).join("")}<tr><th>Total photocopies/support</th><th>${money(supportDue)} FCFA</th><th>${money(supportPaid)} FCFA</th><th>${money(supportBalance)} FCFA</th></tr></tbody></table>`:`<h3>Photocopies et supports de cours</h3><p>Aucun frais distinct enregistré pour cet élève.</p>`;
 const w=targetWindow||window.open("","_blank");if(!w)return alert("Autorisez les fenêtres contextuelles pour imprimer le reçu.");
 w.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Reçu ${esc(ref)}</title><style>
@page{size:A4 portrait;margin:7mm}*{box-sizing:border-box}html,body{margin:0;padding:0;font-family:Arial,sans-serif;color:#172338;font-size:9pt;line-height:1.15}.receipt{width:100%;max-width:196mm;height:282mm;max-height:282mm;margin:0 auto;border:1.5px solid #174a8b;padding:5mm;overflow:hidden}.head{text-align:center;border-bottom:2px solid #174a8b;padding-bottom:4mm}.head h1{font-size:17pt;margin:0 0 2mm;color:#174a8b}.head h2{font-size:13pt;margin:2mm 0}.meta{display:flex;justify-content:space-between;gap:6mm;margin:3mm 0}.meta p{margin:1mm 0}.ref{text-align:right;font-weight:bold;color:#174a8b}.details{width:100%;border-collapse:collapse;margin:3mm 0}.details th,.details td{border:1px solid #cbd5e1;padding:1.7mm 2.5mm;text-align:left}.details th{width:38%;background:#f1f5f9}.amount{font-size:17pt;font-weight:bold;color:#174a8b}.summary{display:grid;grid-template-columns:repeat(3,1fr);gap:2mm;margin:3mm 0}.summary div{border:1px solid #cbd5e1;padding:2mm;text-align:center}.summary b{display:block;font-size:12pt;margin-top:1mm}.sign{display:flex;justify-content:space-between;margin-top:9mm;min-height:12mm}.thanks{text-align:center;margin-top:3mm;color:#475569;font-style:italic}.cancel{color:#b42318;font-size:16pt;font-weight:bold;text-align:center;margin:3mm}.no-print{margin:5mm auto;display:block}@media print{.no-print{display:none!important}.receipt{height:282mm;max-height:282mm;break-inside:avoid;page-break-inside:avoid}body{print-color-adjust:exact;-webkit-print-color-adjust:exact}}
</style></head><body><main class="receipt"><header class="head"><h1>GROUPE SCOLAIRE LA RÉFÉRENCE</h1><div>${esc(site?.nom||"")}</div><div>${esc(site?.adresse||"")} · ${esc(site?.telephone||"")}</div><h2>REÇU DE PAIEMENT — FRAIS DE SCOLARITÉ</h2></header>${x.annule?'<div class="cancel">PAIEMENT ANNULÉ</div>':""}<p class="ref">N° ${esc(x.reference_recu)}</p><section class="meta"><div><p><b>Élève :</b> ${esc(st?.name||x.student||"—")}</p><p><b>Matricule :</b> ${esc(st?.matricule||"—")}</p><p><b>Classe :</b> ${esc(st?.class||"—")}</p></div><div><p><b>Date :</b> ${new Date(x.date_encaissement).toLocaleString("fr-FR")}</p><p><b>Mode :</b> ${esc(x.mode_paiement||"—")}</p><p><b>Échéance :</b> ${esc(e?.libelle||"Frais de scolarité")}</p></div></section><table class="details"><tr><th>Rubrique</th><td>Frais de scolarité</td></tr><tr><th>Montant réglé</th><td class="amount">${money(x.montant)} FCFA</td></tr><tr><th>Référence externe</th><td>${esc(x.reference_externe||"—")}</td></tr><tr><th>Caissier</th><td>${esc(x.caissier_nom||"Non renseigné")}</td></tr></table><h3>Situation de scolarité après paiement</h3><section class="summary"><div>Total dû<b>${money(due)} F</b></div><div>Total payé<b>${money(paid)} F</b></div><div>Reste à payer<b>${money(balance)} F</b></div></section>${supportDetail}<p><b>Important :</b> les frais de photocopies et supports sont indépendants des frais de scolarité et ne sont pas inclus dans le montant encaissé sur ce reçu.</p>${x.annule?`<p><b>Motif d’annulation :</b> ${esc(x.motif_annulation||"")}</p>`:""}<div class="sign"><span>Cachet et signature</span><span>La comptabilité</span></div><p class="thanks">Merci pour votre confiance.</p></main><button class="no-print" onclick="window.print()">Imprimer le reçu A4</button><script>window.addEventListener('load',()=>setTimeout(()=>window.print(),250));</script></body></html>`);
 w.document.close();
}

function listPage(title,sub,btn,type,arr,cols){
 let rows=arr.map((x)=>`<tr>${cols.map(c=>`<td>${esc(rowVal(x,c))}</td>`).join("")}<td class="actions"><button class="btn light" onclick="openEdit('${type}',${Number(x.id)})">Modifier</button>${type==='payment'?`<button class="btn light" onclick="printReceipt(${Number(x.id)})">Reçu</button>`:''}<button class="btn danger" onclick="removeItem('${type}',${Number(x.id)})">Supprimer</button></td></tr>`).join("");
 return pageShell(title,sub,btn,`openForm('${type}')`,`<div class="toolbar"><input placeholder="Rechercher..." oninput="filterTable(this)"></div><div class="table-wrap"><table class="table"><thead><tr>${cols.map(c=>`<th>${c}</th>`).join("")}<th>Action</th></tr></thead><tbody id="dataBody">${rows||`<tr><td colspan="${cols.length+1}" class="empty">Aucune donnée.</td></tr>`}</tbody></table></div>`);
}
function rowVal(x,c){return ({Matricule:x.matricule||"",Nom:x.name||x.student||"",Classe:x.name||x.class||"Classe sans nom",Sexe:x.sex||"",Téléphone:x.phone||"",Statut:x.status||"",Matière:x.subject||x.matter||"",Niveau:x.level||"",Groupe:x.group||"—",Capacité:x.capacity||"",Élève:x.student||"",Email:x.email||"",Montant:x.amount!=null?Number(x.amount).toLocaleString("fr-FR")+" FCFA":"",Date:x.date||"",Motif:x.reason||"",Note:x.note??"",Coefficient:x.coeff??"",Période:x.period||"",État:x.state||""})[c]??""}
function filterTable(inp){let q=inp.value.toLowerCase();document.querySelectorAll("#dataBody tr").forEach(r=>r.style.display=r.innerText.toLowerCase().includes(q)?"":"none")}
function closeModal(){document.getElementById("modal").classList.add("hidden")}
function val(id){return document.getElementById(id)?.value||""}
function removeItem(type,id){if(liveMode){alert("La suppression en base de données n’est pas encore activée.");return;}if(!confirm("Supprimer cet élément ?"))return;const map={student:"students",teacher:"teachers",class:"classes",parent:"parents",payment:"payments",grade:"grades",attendance:"attendance"};db[map[type]]=db[map[type]].filter(x=>x.id!==id);save();showPage(document.querySelector(".sidebar nav button.active")?.dataset.page||"dashboard")}
async function saveSettings(){
 if(!liveMode||!activeSiteId)return alert("Connexion requise.");
 const payload={nom:val("setSchool").trim(),directeur:val("setDirector").trim()||null,telephone:val("setPhone").trim()||null,adresse:val("setAddress").trim()||null};
 if(!payload.nom)return alert("Le nom de l'établissement est obligatoire.");
 const {error}=await supabaseClient.from("etablissements").update(payload).eq("id",activeSiteId);
 if(error){notifyError("Enregistrement des paramètres",error);return;}
 await loadLiveData();showPage("settings");alert("Paramètres de l'établissement enregistrés dans Supabase.");
}
function exportData(){const blob=new Blob([JSON.stringify(db,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="la-reference-sauvegarde.json";a.click();URL.revokeObjectURL(a.href)}


function educMasterPage(){
 const cls=db.classes.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join("");
 return pageShell("Synchronisation ÉDUCMASTER","Importer et exporter les notes du primaire et du collège à partir des modèles Excel reçus","Enregistrer les paramètres","saveEducMaster",`
 <div class="card"><div class="form-grid"><label>Adresse EducMaster primaire<input id="emPrimary" value="${esc(currentSite()?.educmaster_primaire_url||db.educmaster.primaryUrl)}" placeholder="Adresse officielle, facultatif"></label><label>Adresse EducMaster secondaire<input id="emSecondary" value="${esc(currentSite()?.educmaster_secondaire_url||db.educmaster.secondaryUrl)}" placeholder="Adresse officielle, facultatif"></label></div><button class="btn light" onclick="saveEducMaster()">Enregistrer les paramètres</button></div>
 <div class="card" style="margin-top:14px;border:2px solid #1d4ed8"><h3>Mettre à jour les dossiers des apprenants depuis EducMaster</h3><p class="muted">Importez ici le fichier Excel général des apprenants (identité, numéro EducMaster, naissance, sexe, contacts, etc.). Les élèves déjà présents seront recherchés et leurs informations remplacées par celles du fichier. Un aperçu sera présenté avant toute modification.</p><label>Fichier général des apprenants (.xlsx)<input id="emIdentityFile" type="file" accept=".xlsx,.xls" onchange="previewEducMasterIdentities()"></label><div id="emIdentityPreview" style="margin-top:12px"></div><div class="button-row" style="margin-top:12px"><button class="btn primary" id="emIdentityApplyBtn" type="button" disabled onclick="applyEducMasterIdentities()">Mettre à jour les dossiers identifiés</button></div><p class="muted">La correspondance prioritaire se fait par numéro EducMaster. Les doublons et correspondances incertaines sont exclus et signalés. Seuls les champs présents dans le fichier et renseignés seront remplacés.</p></div>
 <div class="card" style="margin-top:14px"><h3>Importer un fichier de notes Excel</h3><p class="muted">Choisissez le niveau, la classe, la période et le fichier exporté depuis EducMaster. Le fichier est analysé avant tout enregistrement.</p>
 <div class="form-grid"><label>Niveau<select id="emLevel" onchange="educMasterLevelChanged()"><option value="primaire">Primaire</option><option value="college">Collège</option></select></label><label>Classe concernée<select id="emClass">${cls}</select></label><label>Période<select id="emPeriod"><option>1er trimestre</option><option>2e trimestre</option><option>3e trimestre</option><option>1er semestre</option><option>2e semestre</option></select></label><label>Fichier Excel (.xlsx)<input id="emFile" type="file" accept=".xlsx,.xls" onchange="previewEducMasterImport()"></label></div>
 <div class="notice" id="emFormatHint">Primaire : feuilles Évaluation formative 1 et Évaluation sommative 1 à 3, avec Note obtenue et Note perfectionnement. Collège : une feuille par matière avec Moy. interro, Devoir 1 et Devoir 2.</div><div id="emPreview" style="margin-top:12px"></div><div class="button-row" style="margin-top:12px"><button class="btn primary" id="emExportTemplateBtn" disabled onclick="exportEducMasterTemplate()">Télécharger le fichier EDUCMASTER complété (.xlsx)</button></div><p class="muted">Le classeur importé est conservé. Automatisez chaque matière du collège avant de télécharger le fichier complété.</p>
 </div><div class="card" style="margin-top:14px"><h3>Règles de sécurité</h3><ul><li>Correspondance des élèves par numéro ÉducMaster uniquement.</li><li>Les matières non reconnues et les élèves absents de la classe sont signalés.</li><li>Les notes déjà présentes ne sont pas écrasées : elles sont ignorées et signalées.</li><li>Aucune donnée n’est enregistrée avant la validation de l’aperçu.</li></ul><div class="notice">L’export produit un classeur structuré selon les modèles reçus. La compatibilité finale doit être testée dans EducMaster avant un usage généralisé ; aucune API directe n’est présumée.</div></div>`);
}
let emPendingImport=[];
let emImportStats=null;
function emNorm(v){return String(v??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");}
let emIdentityUpdates=[];
function emIdentityDate(v){
 if(v===null||v===undefined||v==="")return "";
 if(v instanceof Date&&!isNaN(v))return v.toISOString().slice(0,10);
 if(typeof v==="number"&&v>10000&&v<100000){const d=new Date(Date.UTC(1899,11,30)+Math.round(v)*86400000);return d.toISOString().slice(0,10);}
 const s=String(v).trim();if(!s)return "";
 const m=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);if(m)return m[3]+"-"+m[2].padStart(2,"0")+"-"+m[1].padStart(2,"0");
 const d=new Date(s);return !isNaN(d)?d.toISOString().slice(0,10):"";
}
function emIdentityHeaderMap(h){
 const find=aliases=>h.findIndex(x=>aliases.includes(x));
 return {
  mat:find(["numeroeducmaster","matriculeeducmaster","numeroeducmater","educmasternumber","matricule"]),
  nom:find(["nom","nomdefamille","lastname","surname"]),
  pre:find(["prenoms","prenom","firstname","givenname"]),
  birth:find(["datenaissance","datedenaissance","datebirth","birthdate"]),
  place:find(["lieunaissance","lieudedenaissance","birthplace"]),
  sex:find(["sexe","genre","sex","gender"]),
  nationality:find(["nationalite","nationality"]),
  address:find(["adresse","address","domicile"]),
  phone:find(["telephone","telephoneparent","contact","phone","mobile"]),
  email:find(["email","courriel","mail"])
 };
}
async function previewEducMasterIdentities(){
 const file=document.getElementById("emIdentityFile")?.files?.[0],host=document.getElementById("emIdentityPreview"),btn=document.getElementById("emIdentityApplyBtn");
 emIdentityUpdates=[];if(btn)btn.disabled=true;if(!file)return;
 if(!window.XLSX)return alert("Le lecteur Excel n’est pas chargé.");
 if(!liveMode||!activeSiteId)return alert("Connectez-vous à l’établissement.");
 try{
  const wb=XLSX.read(await file.arrayBuffer(),{type:"array",cellDates:true}),all=db.students.filter(x=>String(x.establishment||activeSiteId)===String(activeSiteId)&&!["ancien","exclu","transfere"].includes(String(x.status||"").toLowerCase()));
  const byMat=new Map();for(const st of all){const m=emMat(st.educmasterId);if(m){if(!byMat.has(m))byMat.set(m,[]);byMat.get(m).push(st);}}
  const byName=new Map();for(const st of all){const k=emIdentity(st.lastName||"")+"|"+emIdentity(st.firstName||"");if(!byName.has(k))byName.set(k,[]);byName.get(k).push(st);}
  const bySurname=new Map();for(const st of all){const k=emIdentity(st.lastName||"");if(k){if(!bySurname.has(k))bySurname.set(k,[]);bySurname.get(k).push(st);}}
  const partialNameMatches=(nom,prenoms)=>{const surname=emIdentity(nom),fullGiven=emIdentity(prenoms),tokens=String(fullGiven).match(/[A-Z0-9]+/gi)||[];if(!surname||!tokens.length)return [];return (bySurname.get(surname)||[]).filter(st=>{const known=String(emIdentity(st.firstName||"")).match(/[A-Z0-9]+/g)||[];return known.length>0&&known.every(t=>tokens.includes(t));});};
  const updates=new Map();let rowsSeen=0,unmatched=0,ambiguous=0,missingIdentityCols=false;
  for(const sn of wb.SheetNames){
   const ws=wb.Sheets[sn],data=XLSX.utils.sheet_to_json(ws,{header:1,defval:null,raw:true});if(!data.length)continue;
   let headerRow=-1,map=null;
   for(let i=0;i<Math.min(25,data.length);i++){const h=(data[i]||[]).map(emNorm),candidate=emIdentityHeaderMap(h);if(candidate.mat>=0&&(candidate.nom>=0||candidate.pre>=0)){headerRow=i;map=candidate;break;}}
   if(headerRow<0)continue;
   if(map.mat<0){missingIdentityCols=true;continue;}
   for(let r=headerRow+1;r<data.length;r++){
    const line=data[r]||[],mat=emMat(line[map.mat]);if(!mat)continue;rowsSeen++;
    const ids=byMat.get(mat)||[];let st=null;
    const n=map.nom>=0?String(line[map.nom]??"").trim():"",p=map.pre>=0?String(line[map.pre]??"").trim():"";
    if(ids.length>1){ambiguous++;continue;}
    if(ids.length===1){
     const byNumber=ids[0],sameName=(!n||emIdentity(byNumber.lastName||"")===emIdentity(n))&&(!p||emIdentity(byNumber.firstName||"")===emIdentity(p));
     if(sameName)st=byNumber;
    }
    if(!st){
     let candidates=byName.get(emIdentity(n)+"|"+emIdentity(p))||[];
     if(!candidates.length)candidates=partialNameMatches(n,p);
     if(candidates.length===1)st=candidates[0];
     else if(candidates.length>1){ambiguous++;continue;}
    }
    if(st){
     const already=byMat.get(mat)||[];
     if(already.some(other=>String(other.id)!==String(st.id))){ambiguous++;continue;}
    }
    if(!st){unmatched++;continue;}
    const get=(ix)=>ix>=0?line[ix]:null,patch={id:st.id,numero_educmaster:mat};
    const nom=get(map.nom),pre=get(map.pre),birth=get(map.birth),place=get(map.place),sex=get(map.sex),nat=get(map.nationality),addr=get(map.address),phone=get(map.phone),email=get(map.email);
    if(nom!==null&&String(nom).trim())patch.nom=String(nom).trim();
    if(pre!==null&&String(pre).trim())patch.prenoms=String(pre).trim();
    if(birth!==null&&birth!==""){const d=emIdentityDate(birth);if(d)patch.date_naissance=d;}
    if(place!==null&&String(place).trim())patch.lieu_naissance=String(place).trim();
    if(sex!==null&&String(sex).trim())patch.sexe=String(sex).trim();
    if(nat!==null&&String(nat).trim())patch.nationalite=String(nat).trim();
    if(addr!==null&&String(addr).trim())patch.adresse=String(addr).trim();
    if(phone!==null&&String(phone).trim())patch.telephone=String(phone).trim();
    if(email!==null&&String(email).trim())patch.email=String(email).trim();
    updates.set(String(st.id),patch);
   }
  }
  emIdentityUpdates=[...updates.values()];
  host.innerHTML='<div class="cards">'+stat("Lignes analysées",rowsSeen)+stat("Dossiers identifiés",emIdentityUpdates.length)+stat("Non retrouvés",unmatched)+stat("Ambigus / doublons",ambiguous)+'</div><div class="notice">Les informations seront remplacées uniquement pour les élèves identifiés. Les champs absents ou vides du fichier ne seront pas effacés. Vérifiez les résultats avant de confirmer.</div><div class="table-wrap"><table class="table"><thead><tr><th>Élève trouvé</th><th>N° EducMaster</th><th>Nom importé</th><th>Prénoms importés</th><th>Date naissance</th><th>Lieu naissance</th></tr></thead><tbody>'+emIdentityUpdates.slice(0,100).map(x=>{const st=db.students.find(s=>String(s.id)===String(x.id));return '<tr><td>'+esc(st?.name||"")+'</td><td>'+esc(x.numero_educmaster||"")+'</td><td>'+esc(x.nom||st?.lastName||"")+'</td><td>'+esc(x.prenoms||st?.firstName||"")+'</td><td>'+esc(x.date_naissance||st?.birthDate||"")+'</td><td>'+esc(x.lieu_naissance||st?.birthPlace||"")+'</td></tr>'}).join("")+'</tbody></table></div>'+(emIdentityUpdates.length>100?'<p class="muted">Aperçu limité aux 100 premières lignes.</p>':"")+(missingIdentityCols?'<p class="notice">Certaines feuilles ne comportent pas les colonnes attendues et ont été ignorées.</p>':"");
  if(btn)btn.disabled=!emIdentityUpdates.length;
 }catch(e){emIdentityUpdates=[];if(host)host.innerHTML='<div class="notice">Lecture impossible : '+esc(e.message||e)+'</div>';}
}
async function applyEducMasterIdentities(){
 if(!liveMode||!supabaseClient||!activeSiteId)return alert("Connexion à l’établissement requise.");
 if(!emIdentityUpdates.length)return alert("Aucun dossier identifié à mettre à jour.");
 if(!confirm("Confirmez-vous la mise à jour de "+emIdentityUpdates.length+" dossier(s) ? Les noms, prénoms et autres champs présents dans le fichier remplaceront les valeurs actuelles pour les élèves identifiés."))return;
 let saved=0,failed=0;
 for(const x of emIdentityUpdates){
  const patch={...x};delete patch.id;
  const {error}=await supabaseClient.from("eleves").update(patch).eq("id",x.id).eq("etablissement_id",activeSiteId);
  if(error)failed++;else saved++;
 }
 await loadLiveData();
 const host=document.getElementById("emIdentityPreview");if(host)host.innerHTML='<div class="notice">Mise à jour terminée : '+saved+' dossier(s) actualisé(s), '+failed+' erreur(s). Les informations sont maintenant dans les dossiers des apprenants.</div>';
 const btn=document.getElementById("emIdentityApplyBtn");if(btn)btn.disabled=true;emIdentityUpdates=[];
}

function emIdentity(v){return String(v??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().replace(/[^A-Z0-9]/g,"");}
function emMat(v){return String(v??"").replace(/^'+/,"").replace(/\s/g,"").trim();}
function emNumber(v){if(v===null||v===undefined||v==="")return null;const n=Number(String(v).replace(",",".").trim());return Number.isFinite(n)?n:null;}
function educMasterLevelChanged(){const h=document.getElementById("emFormatHint");if(h)h.textContent=val("emLevel")==="primaire"?"Primaire : 4 feuilles d’évaluation, avec Note obtenue et Note perfectionnement.":"Secondaire : une feuille par matière avec Matricule, Nom, Prénoms, Moy. interro, Devoir 1 et Devoir 2.";emPendingImport=[];const p=document.getElementById("emPreview");if(p)p.innerHTML="";const b=document.getElementById("emApplyBtn");if(b)b.disabled=true;}
function emFindStudent(matricule){const key=emMat(matricule);return db.students.find(s=>emMat(s.educmasterId)===key&&Number(s.classId)===Number(val("emClass")));}
function emFindSubject(name){
 const aliases={
  math:"mathematiques",mathgene:"mathematiques",mathsgene:"mathematiques",mathematique:"mathematiques",mathematiques:"mathematiques",
  pct:"physiquechimietechnologie",physiquechimie:"physiquechimietechnologie",physiquechimietechnologie:"physiquechimietechnologie",
  histgeo:"histoiregeographie",historiogeographie:"histoiregeographie",histoiregeo:"histoiregeographie",histoiregeographie:"histoiregeographie",
  francaiscomecrite:"francaiscommunicationecrite",francaiscommunicationecrite:"francaiscommunicationecrite",
  francaislecture:"francaislecture",francaiscomprehensionecrite:"francaislecture",
  allemand:"allemand",anglais:"anglais",espagnol:"espagnol",eps:"educationphysiqueetsportive",educationphysiqueetsportive:"educationphysiqueetsportive",
  conduite:"conduite",svt:"svt",est:"est"
 };
 const n=emNorm(name),target=aliases[n]||n;
 const exact=liveSubjects.filter(s=>emNorm(s.nom)===target||emNorm(s.code||"")===target);
 if(exact.length===1)return exact[0];
 const candidates=liveSubjects.filter(s=>{
  const sn=emNorm(s.nom),sc=emNorm(s.code||"");
  return sn===n||sc===n||sn===target||sc===target;
 });
 return candidates.length===1?candidates[0]:null;
}
function emFindGradeNote(studentId,subjectId,period,yearId,kind){
 const aliases={inter:["Moyenne d’interrogation","Moyenne interrogation","Moy. interro","Interrogation"],d1:["Premier devoir","Devoir 1","1er devoir"],d2:["Deuxième devoir","Deuxieme devoir","Devoir 2","2e devoir"]};
 const names=aliases[kind]||[kind];
 const found=db.grades.find(g=>String(g.studentId)===String(studentId)&&String(g.matterId)===String(subjectId)&&String(g.period||"")===String(period||"")&&String(g.yearId||"")===String(yearId||"")&&names.some(n=>emNorm(g.type)===emNorm(n)));
 return found?.note;
}
function emWriteCell(ws,row,col,value,isNumber=false){
 if(!ws||!Number.isInteger(col)||col<0)return;
 const address=XLSX.utils.encode_cell({r:row,c:col}),cell=ws[address]||{};
 if(value===null||value===undefined||value===""){cell.t="s";cell.v="";}
 else if(isNumber){cell.t="n";cell.v=Number(value);}
 else{cell.t="s";cell.v=String(value);}
 ws[address]=cell;
}
let emSheetSourceMeta=[];
let emSheetMappings={};
let emProcessedSheets=new Set();
let emCurrentSheet="";
function rebuildEmTemplateRows(){
 emTemplateRows=[];
 for(const sh of emSheetSourceMeta){
  const subjectId=emSheetMappings[sh.name];
  if(!subjectId||!sh.cols||sh.cols.some(v=>v<0))continue;
  for(const learner of sh.learners)if(learner.studentId)emTemplateRows.push({level:"college",sheet:sh.name,row:learner.row,studentId:learner.studentId,subjectId:Number(subjectId),cols:sh.cols,isConduite:!!sh.isConduite,matricule:learner.mat,identityConfirmed:true});
 }
 emSelectedSheets=emSheetSourceMeta.filter(x=>emSheetMappings[x.name]&&emProcessedSheets.has(x.name)).map(x=>x.name);
 const usable=emSheetSourceMeta.filter(x=>!x.missing.length);
 const readySheets=usable.filter(x=>!!emSheetMappings[x.name]&&emProcessedSheets.has(x.name));
 const b=document.getElementById("emExportTemplateBtn");if(b)b.disabled=!emTemplateWorkbook||readySheets.length===0;
 const count=document.getElementById("emMappedCount");if(count)count.textContent=emSelectedSheets.length+" matière(s) automatisée(s) sur "+usable.length+".";
}
function emRenderSelectedSheet(){
 const host=document.getElementById("emPreview");if(!host)return;
 const sh=emSheetSourceMeta.find(x=>x.name===emCurrentSheet);
 if(!sh){host.innerHTML="<div class='notice'>Aucune feuille exploitable trouvée dans le fichier.</div>";return;}
 const options='<option value="">— Choisir la matière correspondante —</option>'+liveSubjects.map(m=>'<option value="'+esc(m.id)+'">'+esc(m.nom)+'</option>').join("");
 const stRows=sh.learners.map(x=>{const st=db.students.find(z=>String(z.id)===String(x.studentId));return '<tr><td>'+esc(x.nom)+'</td><td>'+esc(x.pre)+'</td><td>'+esc(x.mat||"")+'</td><td>'+esc(x.birthDate||"")+'</td><td>'+esc(x.birthPlace||"")+'</td><td>'+esc(st?.name||"Non identifié")+'</td><td>'+ (x.studentId?"Identifié":esc(x.reason||"Non identifié"))+'</td></tr>'}).join("");
 host.innerHTML='<div class="cards">'+stat("Élèves dans cette matière",sh.learners.length)+stat("Élèves identifiés",sh.learners.filter(x=>x.studentId).length)+stat("Non identifiés",sh.learners.filter(x=>!x.studentId).length)+'</div>'+
 '<div class="form-grid"><label>1. Choisir la feuille / matière EducMaster<select id="emCurrentSheet" onchange="emChangeCurrentSheet(this.value)">'+emSheetSourceMeta.filter(x=>!x.missing.length).map(x=>'<option value="'+esc(x.name)+'" '+(x.name===emCurrentSheet?"selected":"")+'>'+esc(x.name)+(emProcessedSheets.has(x.name)?" — automatisée":"")+'</option>').join("")+'</select></label>'+
 '<label>2. Matière dans LA RÉFÉRENCE<select id="emCurrentSubject" onchange="emSetCurrentSubject(this.value)">'+options+'</select></label></div>'+
 '<p class="notice">'+(sh.missing.length?"Colonnes manquantes : "+esc(sh.missing.join(", ")):(emProcessedSheets.has(sh.name)?"Cette matière a déjà été automatisée. Vous pouvez la revoir.":"Vérifiez la matière, puis automatisez les notes de cette feuille."))+'</p>'+
 '<div class="table-wrap"><table class="table"><thead><tr><th>Nom</th><th>Prénoms</th><th>Numéro EducMaster</th><th>Date de naissance</th><th>Lieu de naissance</th><th>Élève LA RÉFÉRENCE</th><th>Identification</th></tr></thead><tbody>'+stRows+'</tbody></table></div>'+
 '<div class="button-row"><button class="btn primary" type="button" onclick="emAutomateCurrentSubject()" '+(sh.missing.length?"disabled":"")+'>'+(emProcessedSheets.has(sh.name)?"Réautomatiser cette matière":"Automatiser les notes de cette matière")+'</button><button class="btn light" type="button" onclick="emAssignIdentifiedNumbers()" '+(emTemplateMatricules.length?"":"disabled")+'>'+(emTemplateMatricules.length?"Enregistrer les identités et numéros EDUCMASTER":"Identités et numéros synchronisés")+'</button></div>'+
 '<div id="emMappedCount" class="notice"></div>';
 const sel=document.getElementById("emCurrentSubject");if(sel)sel.value=emSheetMappings[sh.name]||"";
 rebuildEmTemplateRows();
}
function emChangeCurrentSheet(name){emCurrentSheet=name;emRenderSelectedSheet();}
function emSetCurrentSubject(id){const sh=emSheetSourceMeta.find(x=>x.name===emCurrentSheet);if(!sh)return;if(id)emSheetMappings[sh.name]=id;else delete emSheetMappings[sh.name];rebuildEmTemplateRows();}
function emGoNextSheet(){const usable=emSheetSourceMeta.filter(x=>!x.missing.length),i=usable.findIndex(x=>x.name===emCurrentSheet);if(i<0||i>=usable.length-1)return alert("Vous êtes à la dernière matière exploitable.");emCurrentSheet=usable[i+1].name;emRenderSelectedSheet();}
async function emAutomateCurrentSubject(){
 const sh=emSheetSourceMeta.find(x=>x.name===emCurrentSheet),subjectId=emSheetMappings[emCurrentSheet];
 if(!sh||!subjectId)return alert("Choisissez la matière correspondante.");
 if(!liveMode||!supabaseClient||!activeSiteId)return alert("Connexion à l’établissement requise.");
 const matter=liveSubjects.find(x=>String(x.id)===String(subjectId));if(!matter)return alert("Matière introuvable.");
 const ws=emTemplateWorkbook?.Sheets?.[sh.name],period=emTemplateMeta.period,year=emTemplateMeta.yearId;if(!ws)return alert("Feuille Excel introuvable.");
 const rows=sh.learners.map(learner=>{const st=learner.studentId?db.students.find(x=>String(x.id)===String(learner.studentId)):null;let notes=[];
  if(st&&sh.isConduite){notes=[subjectAverageFor(st.id,matter.id,period,year)];}
  else if(st)notes=[["inter",sh.cols[3]],["d1",sh.cols[4]],["d2",sh.cols[5]]].map(([kind,col])=>({kind,col,note:emFindGradeNote(st.id,matter.id,period,year,kind)}));
  return {learner,st,notes};});
 const filled=rows.reduce((n,x)=>n+(sh.isConduite?(x.notes[0]!==null?1:0):x.notes.filter(v=>v.note!==undefined&&v.note!==null&&v.note!=="").length),0);
 const empty=rows.length*(sh.isConduite?1:3)-filled;
 if(!confirm("Remplacer les anciennes notes de « "+sh.name+" » par les notes de LA RÉFÉRENCE ? "+filled+" note(s) seront insérées, "+empty+" case(s) resteront vides."))return;
 for(const x of rows){if(x.st){emWriteCell(ws,x.learner.row,sh.cols[0],x.st.educmasterId||x.learner.mat||"",false);emWriteCell(ws,x.learner.row,sh.cols[1],x.st.lastName||x.st.name||x.learner.nom||"",false);emWriteCell(ws,x.learner.row,sh.cols[2],x.st.firstName||x.learner.pre||"",false);}
  if(sh.isConduite){emWriteCell(ws,x.learner.row,sh.cols[3],x.notes[0]===null?"":x.notes[0],x.notes[0]!==null);}
  else for(const v of x.notes)emWriteCell(ws,x.learner.row,v.col,v.note??"",v.note!==undefined&&v.note!==null&&v.note!=="");
 }
 emProcessedSheets.add(sh.name);rebuildEmTemplateRows();emRenderSelectedSheet();alert(matter.nom+" : "+filled+" note(s) insérée(s), "+empty+" case(s) vide(s).");
}
async function updateEmSheetSubject(select){emSetCurrentSubject(select.value);}
async function previewEducMasterImport(){
 const file=document.getElementById("emFile")?.files?.[0];if(!file)return;
 if(!window.XLSX)return alert("Le lecteur Excel n’est pas chargé.");
 if(!liveMode||!activeSiteId)return alert("Connectez-vous à l’établissement.");
 const classId=val("emClass"),period=val("emPeriod"),level=val("emLevel");if(!classId)return alert("Choisissez une classe.");
 try{
  const wb=XLSX.read(await file.arrayBuffer(),{type:"array",cellDates:false,cellStyles:true,cellNF:true});
  emTemplateWorkbook=wb;emTemplateFileName=file.name;emTemplateRows=[];emTemplateMatricules=[];emSheetSourceMeta=[];emSheetMappings={};emProcessedSheets=new Set();
  const allSiteStudents=db.students.filter(x=>String(x.establishment||activeSiteId)===String(activeSiteId)&&!["ancien","exclu","transfere"].includes(String(x.status||"").toLowerCase()));
  const students=allSiteStudents.filter(x=>String(x.classId)===String(classId));
  const key=(n,p)=>emIdentity(n)+"|"+emIdentity(p),byName=new Map(),byNameAll=new Map(),byMat=new Map();
  const addName=(map,k,st)=>{if(!map.has(k))map.set(k,[]);map.get(k).push(st);};
  for(const st of allSiteStudents){const k=key(st.lastName||st.name,st.firstName||"");addName(byNameAll,k,st);const m=emMat(st.educmasterId);if(m){if(!byMat.has(m))byMat.set(m,[]);byMat.get(m).push(st);}}
  for(const st of students)addName(byName,key(st.lastName||st.name,st.firstName||""),st);
  const updates=new Map(),learnerRows=[];
  const emDateValue=v=>{if(v===null||v===undefined||v==="")return null;if(v instanceof Date&&!isNaN(v))return v.toISOString().slice(0,10);if(typeof v==="number"&&v>10000&&v<100000){const d=new Date(Date.UTC(1899,11,30)+Math.round(v)*86400000);return d.toISOString().slice(0,10);}const s=String(v).trim();if(!s)return null;const m=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);if(m)return m[3]+"-"+m[2].padStart(2,"0")+"-"+m[1].padStart(2,"0");const d=new Date(s);return !isNaN(d)?d.toISOString().slice(0,10):null;};
  const match=(mat,n,p)=>{const k=key(n,p),names=byName.get(k)||[],globalNames=byNameAll.get(k)||[],ids=mat?(byMat.get(emMat(mat))||[]):[];
   if(ids.length===1){return {student:ids[0]};}
   if(ids.length>1)return {reason:"Matricule présent plusieurs fois dans la gestion"};
   const candidates=names.length?names:globalNames;
   if(candidates.length===1){const st=candidates[0],existing=emMat(st.educmasterId);if(existing&&existing!==emMat(mat))return {reason:"Numéro EducMaster différent de celui déjà enregistré"};return {student:st};}
   if(candidates.length>1)return {reason:"Identité présente plusieurs fois dans la gestion"};
   return {reason:"Élève non retrouvé dans les apprenants de l’établissement"};};
  for(const sn of wb.SheetNames){
   const ws=wb.Sheets[sn],data=XLSX.utils.sheet_to_json(ws,{header:1,defval:null});if(!data.length||level!=="college")continue;
   const headerRow=data.slice(0,20).findIndex(row=>{const h=(row||[]).map(emNorm);return h.some(x=>x==="matricule"||x.includes("numeroeducmaster"))&&h.some(x=>x==="nom"||x.startsWith("nom"))&&h.some(x=>x==="prenom"||x==="prenoms"||x.startsWith("prenom"));});
   const h=(data[headerRow>=0?headerRow:0]||[]).map(emNorm),ix={mat:h.findIndex(x=>x==="matricule"||x.includes("numeroeducmaster")||x==="numero"),nom:h.findIndex(x=>x==="nom"||x.startsWith("nom")),pre:h.findIndex(x=>x==="prenoms"||x==="prenom"||x.startsWith("prenom")),birthDate:h.findIndex(x=>["datenaissance","datedenaissance","naissance"].includes(x)),birthPlace:h.findIndex(x=>["lieunaissance","lieudedenaissance","villedenaissance"].includes(x)),inter:h.findIndex(x=>x.includes("interro")),d1:h.findIndex(x=>x==="devoir1"||x==="premierdevoir"||x==="1erdevoir"),d2:h.findIndex(x=>x==="devoir2"||x==="deuxiemedevoir"||x==="2edevoir")};
   const isConduite=emNorm(sn).includes("conduite"),single=h.findIndex(x=>x==="moy"||x.includes("moyenne")||x==="note"),cols=isConduite?[ix.mat,ix.nom,ix.pre,single]:[ix.mat,ix.nom,ix.pre,ix.inter,ix.d1,ix.d2],missing=(headerRow<0?[["En-tête",-1]]:(isConduite?[["Matricule",ix.mat],["Nom",ix.nom],["Prénoms",ix.pre],["Moy.",single]]:[["Matricule",ix.mat],["Nom",ix.nom],["Prénoms",ix.pre],["Moy. interro",ix.inter],["Devoir 1",ix.d1],["Devoir 2",ix.d2]])).filter(x=>x[1]<0).map(x=>x[0]),learners=[];
   if(!missing.length){
    for(let r=headerRow+1;r<data.length;r++){
     const line=data[r],mat=emMat(line[ix.mat]),nom=String(line[ix.nom]??"").trim(),pre=String(line[ix.pre]??"").trim();if(!mat&&!nom&&!pre)continue;
     const result=match(mat,nom,pre),st=result.student,birthDate=ix.birthDate>=0?emDateValue(line[ix.birthDate]):null,birthPlace=ix.birthPlace>=0?String(line[ix.birthPlace]??"").trim(): "",item={sheet:sn,row:r,mat,nom,pre,birthDate,birthPlace,studentId:st?.id||null,reason:result.reason||""};
     learners.push(item);learnerRows.push(item);
     if(st){const keyId=String(st.id),prior=updates.get(keyId)||{id:st.id,mat:"",nom:"",prenoms:"",date_naissance:"",lieu_naissance:""};if(mat&&!emMat(st.educmasterId)){if(prior.mat&&emMat(prior.mat)!==emMat(mat)){prior.conflict=true;prior.mat="";}else if(!prior.conflict)prior.mat=mat;}if(nom)prior.nom=nom;if(pre)prior.prenoms=pre;if(birthDate)prior.date_naissance=birthDate;if(birthPlace)prior.lieu_naissance=birthPlace;if(prior.mat||prior.nom||prior.prenoms||prior.date_naissance||prior.lieu_naissance)updates.set(keyId,prior);}
    }
    // Le classeur importé est une copie de travail : vider immédiatement les anciennes notes du modèle dans les trois colonnes prévues, sans toucher aux noms, matricules, en-têtes ni styles.
    for(let r=headerRow+1;r<data.length;r++){
     const line=data[r],hasLearner=String(line[ix.mat]??"").trim()||String(line[ix.nom]??"").trim()||String(line[ix.pre]??"").trim();
     if(!hasLearner)continue;
     (isConduite?[single]:[ix.inter,ix.d1,ix.d2]).forEach(col=>emWriteCell(ws,r,col,"",false));
    }
   }
   emSheetSourceMeta.push({name:sn,cols,missing,learners,isConduite,gradeColumns:missing.length?[]:(isConduite?[single]:[ix.inter,ix.d1,ix.d2])});
  }
  emTemplateMatricules=[...updates.values()].filter(x=>!x.conflict&&(x.mat||x.nom||x.prenoms||x.date_naissance||x.lieu_naissance));emTemplateLearners=learnerRows;emTemplateMeta={classId,period,level,yearId:selectedSchoolYearId};
  emCurrentSheet=emSheetSourceMeta.find(x=>!x.missing.length)?.name||"";
  const matched=new Set(learnerRows.filter(x=>x.studentId).map(x=>String(x.studentId))).size;
  document.getElementById("emPreview").innerHTML='<div class="cards">'+stat("Élèves identifiés",matched)+stat("Numéros à attribuer",emTemplateMatricules.length)+stat("Feuilles exploitables",emSheetSourceMeta.filter(x=>!x.missing.length).length)+'</div><div class="card" style="margin:12px 0"><p>Le fichier importé sert de modèle. Les anciennes notes des colonnes Moy. interro, Devoir 1 et Devoir 2 sont effacées dans la copie de travail dès l’importation. Les matricules, noms, prénoms, en-têtes, feuilles et mise en forme sont conservés. Seules les notes enregistrées dans LA RÉFÉRENCE seront ensuite insérées. La feuille Conduite est également traitée : son ancienne note unique est effacée à l’importation, puis remplacée par la moyenne trimestrielle de l’élève calculée à partir de ses trois notes enregistrées dans LA RÉFÉRENCE.</p><p>Les numéros EducMaster identifiés seront enregistrés dans les dossiers des élèves. Les numéros déjà présents et les correspondances ambiguës seront protégés.</p><button class="btn light" type="button" onclick="emAssignIdentifiedNumbers()" '+(emTemplateMatricules.length?"":"disabled")+'>Enregistrer les numéros EducMaster identifiés dans la gestion</button></div>';
  emRenderSelectedSheet();
  if(emTemplateMatricules.length)await emAssignIdentifiedNumbers();
 }catch(e){emTemplateWorkbook=null;emTemplateRows=[];emTemplateMatricules=[];emSheetSourceMeta=[];emSheetMappings={};document.getElementById("emPreview").innerHTML='<div class="notice">Lecture impossible : '+esc(e.message||e)+'</div>';}
}
async function emAssignIdentifiedNumbers(){
 if(!liveMode||!supabaseClient||!activeSiteId)return alert("Connectez-vous à l’établissement avant la synchronisation.");
 const updates=emTemplateMatricules.slice();
 if(!updates.length)return alert("Aucun nouveau numéro fiable à attribuer. Vérifiez les élèves identifiés et les numéros déjà présents.");
 let saved=0,already=0,conflicts=0,failed=0;
 for(const x of updates){
  try{
   const {data:current,error:readError}=await supabaseClient.from("eleves").select("id,nom,prenoms,date_naissance,lieu_naissance,numero_educmaster").eq("id",x.id).eq("etablissement_id",activeSiteId).maybeSingle();
   if(readError||!current){failed++;continue;}
   const existing=emMat(current.numero_educmaster),incoming=emMat(x.mat),patch={};
   if(incoming){if(existing&&existing!==incoming){conflicts++;continue;}if(!existing)patch.numero_educmaster=incoming;}
   if(x.nom)patch.nom=x.nom;
   if(x.prenoms)patch.prenoms=x.prenoms;
   if(x.date_naissance)patch.date_naissance=x.date_naissance;
   if(x.lieu_naissance)patch.lieu_naissance=x.lieu_naissance;
   if(!Object.keys(patch).length){already++;continue;}
   const {error:writeError}=await supabaseClient.from("eleves").update(patch).eq("id",x.id).eq("etablissement_id",activeSiteId);
   if(writeError){failed++;continue;}
   saved++;
  }catch(e){failed++;}
 }
 await loadLiveData();
 emTemplateMatricules=updates.filter(x=>!db.students.some(st=>String(st.id)===String(x.id)&&(!x.mat||emMat(st.educmasterId)===emMat(x.mat))&&(!x.date_naissance||!!st.birthDate)&&(!x.lieu_naissance||!!st.birthPlace)&&(!x.nom||!!st.lastName)&&(!x.prenoms||!!st.firstName)));
 emRenderSelectedSheet();
 alert("Synchronisation terminée : "+saved+" dossier(s) complété(s), "+already+" déjà à jour, "+conflicts+" conflit(s) protégés, "+failed+" erreur(s). Les informations enregistrées apparaissent dans Enfants / Identité.");
}
async function applyEducMasterImport(){
 if(!emPendingImport.length&&!emStudentUpdates.length)return alert("Aucune donnée prête à importer.");
 const count=emPendingImport.length,updates=emStudentUpdates.slice();
 if(!confirm("Attribuer "+updates.length+" numéro(s) EducMaster et importer "+count+" note(s) dans la classe sélectionnée ? Les notes déjà présentes ne seront pas écrasées."))return;
 for(let i=0;i<updates.length;i+=50){const part=updates.slice(i,i+50);for(const x of part){const {error}=await supabaseClient.from("eleves").update({numero_educmaster:x.mat}).eq("id",x.id).eq("etablissement_id",activeSiteId);if(error){notifyError("Attribution des numéros interrompue",error);return;}}}
 const payload=emPendingImport.map(x=>({eleve_id:Number(x.student.id),matiere_id:Number(x.matter.id),note:x.note,type_evaluation:x.type,periode:x.period,etablissement_id:activeSiteId,annee_scolaire_id:selectedSchoolYearId?Number(selectedSchoolYearId):null,coefficient_applique:Number(x.matter.coefficient)||1,observation:"Import EducMaster — "+x.sheet}));
 for(let i=0;i<payload.length;i+=100){const {error}=await supabaseClient.from("notes").insert(payload.slice(i,i+100));if(error){notifyError("Import EducMaster interrompu après "+i+" notes",error);return;}}
 emPendingImport=[];emStudentUpdates=[];await loadLiveData();showPage("edition-em-notes");alert(updates.length+" numéro(s) attribué(s) et "+count+" note(s) importée(s). Le classeur EducMaster d’origine reste disponible pour l’export.");
}
async function updateEmSelectedSheets(){emSelectedSheets=[...document.querySelectorAll(".emSheetChoice:checked")].map(x=>x.value);const b=document.getElementById("emExportTemplateBtn");if(b)b.disabled=!emSelectedSheets.length;}
async function exportEducMasterTemplate(){
 if(!emTemplateWorkbook||!emTemplateMeta)return alert("Chargez d’abord le modèle officiel EducMaster.");
 if(!window.XLSX)return alert("Le module Excel n’est pas chargé.");
 if(emTemplateMatricules.length)return alert("Synchronisez d’abord les numéros EDUCMASTER identifiés dans la gestion.");
 const wb=emTemplateWorkbook,period=emTemplateMeta.period,year=emTemplateMeta.yearId;
 const usable=emSheetSourceMeta.filter(sh=>!sh.missing.length);
 const selected=usable.filter(sh=>!!emSheetMappings[sh.name]&&emProcessedSheets.has(sh.name));
 if(!usable.length)return alert("Aucune feuille EducMaster exploitable.");
 if(!selected.length)return alert("Associez une matière puis automatisez au moins une feuille avant le téléchargement.");
 let filled=0,empty=0,matched=0;
 for(const sh of selected){
  const subjectId=emSheetMappings[sh.name],matter=liveSubjects.find(m=>String(m.id)===String(subjectId));
  if(!matter)continue;
  const ws=wb.Sheets[sh.name];if(!ws)continue;
  for(const learner of sh.learners){
   const st=learner.studentId?db.students.find(y=>String(y.id)===String(learner.studentId)):null;
   if(!st){empty+=sh.isConduite?1:3;continue;}
   matched++;
   emWriteCell(ws,learner.row,sh.cols[0],st.educmasterId||learner.mat||"",false);
   emWriteCell(ws,learner.row,sh.cols[1],st.lastName||st.name||learner.nom||"",false);
   emWriteCell(ws,learner.row,sh.cols[2],st.firstName||learner.pre||"",false);
   if(sh.isConduite){
    const avg=subjectAverageFor(st.id,matter.id,period,year);
    emWriteCell(ws,learner.row,sh.cols[3],avg===null?"":avg,avg!==null);
    if(avg===null)empty++;else filled++;
   }else{
    const values=[["inter",sh.cols[3]],["d1",sh.cols[4]],["d2",sh.cols[5]]];
    for(const [kind,col] of values){
     const note=emFindGradeNote(st.id,matter.id,period,year,kind);
     emWriteCell(ws,learner.row,col,note===undefined||note===null?"":note,note!==undefined&&note!==null&&note!=="");
     if(note===undefined||note===null||note==="")empty++;else filled++;
    }
   }
  }
 }
 const safe=(emTemplateFileName||"Modele_EducMaster.xlsx").replace(/\\.[^.]+$/,"").replace(/[^a-z0-9_-]/gi,"_");
 try{
  XLSX.writeFile(wb,safe+"_REMPLI_AVEC_LA_REFERENCE.xlsx",{bookType:"xlsx",cellStyles:true});
  alert("Fichier Excel EducMaster téléchargé. "+filled+" note(s) insérée(s), "+empty+" case(s) laissée(s) vide(s), "+matched+" élève(s) identifié(s).");
 }catch(e){console.error(e);alert("Le téléchargement Excel a échoué : "+(e?.message||e));}
}
function exportEducMasterWorkbook(){
 if(!window.XLSX)return alert("Le module Excel n’est pas chargé.");const level=val("emLevel"),classId=Number(val("emClass")),period=val("emPeriod"),cls=db.classes.find(c=>Number(c.id)===classId);if(!cls)return alert("Choisissez une classe.");
 const students=db.students.filter(s=>Number(s.classId)===classId).sort((a,b)=>a.name.localeCompare(b.name,"fr"));if(!students.length)return alert("Aucun élève dans cette classe.");const wb=XLSX.utils.book_new();
 if(level==="college"){
  const selectedSubjects=liveSubjects;
  selectedSubjects.forEach(m=>{const data=[["Matricule","Nom","Prénoms","Moy. interro","Devoir 1","Devoir 2"],...students.map(s=>{const find=t=>db.grades.find(g=>Number(g.studentId)===Number(s.id)&&Number(g.matterId)===Number(m.id)&&g.period===period&&String(g.yearId||"")===String(selectedSchoolYearId||"")&&emNorm(g.type)===emNorm(t))?.note;return [s.educmasterId||"",s.lastName||s.name,s.firstName||"",find("Moyenne d’interrogation")??"",find("Premier devoir")??"",find("Deuxième devoir")??""];})];XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(data),m.nom.slice(0,31));});
 }else{
  const evals=["Évaluation formative 1","Évaluation sommative 1","Évaluation sommative 2","Évaluation sommative 3"];
  evals.forEach(ev=>{const headers=["Matricule","Nom","Prénoms"],sub=["","",""];liveSubjects.forEach(m=>{headers.push(m.nom,"");sub.push("Note obtenue","Note perfectionnement")});const data=[headers,sub,...students.map(s=>{const row=[s.educmasterId||"",s.lastName||s.name,s.firstName||""];liveSubjects.forEach(m=>{const find=t=>db.grades.find(g=>Number(g.studentId)===Number(s.id)&&Number(g.matterId)===Number(m.id)&&g.period===period&&String(g.yearId||"")===String(selectedSchoolYearId||"")&&emNorm(g.type)===emNorm(t+" — "+ev))?.note;row.push(find("Note obtenue")??"",find("Perfectionnement")??"")});return row;})];XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(data),ev.slice(0,31));});
 }
 XLSX.writeFile(wb,`LA_REFERENCE_EDUCMASTER_${level}_${cls.name.replace(/[^a-z0-9]/gi,"_")}_${period.replace(/\s/g,"_")}.xlsx`);
}

async function saveEducMaster(){
 if(!liveMode||!activeSiteId)return alert("Connexion requise.");
 const payload={educmaster_primaire_url:val("emPrimary").trim()||null,educmaster_secondaire_url:val("emSecondary").trim()||null};
 const {error}=await supabaseClient.from("etablissements").update(payload).eq("id",activeSiteId);
 if(error){notifyError("Enregistrement des paramètres EducMaster",error);return;}
 db.educmaster.primaryUrl=payload.educmaster_primaire_url||"";db.educmaster.secondaryUrl=payload.educmaster_secondaire_url||"";save();
 await loadLiveData();showPage("educmaster");alert("Paramètres EducMaster enregistrés dans Supabase pour cet établissement.");
}
function exportEducMaster(level){const el=document.getElementById("emLevel");if(el)el.value=level==="primaire"?"primaire":"college";exportEducMasterWorkbook();}

/* --- Couche de fonctionnement réel LA RÉFÉRENCE --- */
let activeSiteId=null;
let liveSites=[];
let liveSubjects=[];
let liveClassSubjects=[];
let liveYears=[];
let selectedSchoolYearId=null;
let liveTeacherAssignments=[];
let liveGroups=[];
let liveTariffs=[];
let liveStudentSchedules=[];
let liveStudentParentLinks=[];
let liveReceipts=[];
let liveVersements=[];
let liveDerogations=[];
let liveHR={personnel:[],contrats:[],vacations:[],paies:[],avances:[],absences:[],candidatures:[],documents:[]};
let liveTimetable=[];
let editingRecord=null;
function currentSite(){return liveSites.find(s=>s.id===activeSiteId)||liveSites[0]||null}
function classesForSchoolYear(yearId){
 const id=Number(yearId||0);
 if(!id)return [];
 // db.classes est déjà limité à l'établissement actif. Afficher toutes les
 // classes, même si aucune matière n'est encore affectée pour cette année.
 return db.classes;
}
function studentName(id){const st=db.students.find(s=>String(s.id)===String(id));return st?.name||"Élève non trouvé"}
function notifyError(label,error){console.error(label,error);alert(label+" : "+(error?.message||"opération impossible"))}

async function createSchoolYear(){if(!liveMode||!supabaseClient||!activeSiteId)return alert('Connectez-vous pour créer une année scolaire.');const label=window.prompt('Nouvelle année scolaire (ex. 2027-2028) :','');if(label===null)return;const value=label.trim();if(!/^\d{4}-\d{4}$/.test(value))return alert('Format attendu : 2027-2028.');if(liveYears.some(y=>String(y.libelle).trim()===value))return alert('Cette année scolaire existe déjà dans cet établissement.');const {data,error}=await supabaseClient.from('annees_scolaires').insert({libelle:value,active:false,etablissement_id:activeSiteId}).select('id,libelle,active,etablissement_id').single();if(error)return notifyError('Création de l’année scolaire',error);selectedSchoolYearId=String(data.id);await loadLiveData();showPage('dashboard');alert('Année scolaire '+value+' créée. Les années précédentes et leurs données sont conservées.');}
async function loadLiveData(){
 const [profileRes,sitesRes]=await Promise.all([
  supabaseClient.from("profiles").select("id,nom,prenom,email,role,actif").maybeSingle(),
  supabaseClient.from("utilisateur_etablissements").select("etablissement_id,role,actif,etablissements(id,code,nom,adresse,telephone,directeur,educmaster_primaire_url,educmaster_secondaire_url)").eq("actif",true)
 ]);
 if(profileRes.error)throw profileRes.error;
 currentProfile=profileRes.data;
 if(!currentProfile||!currentProfile.actif)throw new Error("Profil utilisateur absent ou désactivé.");
 if(sitesRes.error)throw sitesRes.error;
 if(currentProfile.role==="parent"){
  const {data:portal,error:portalError}=await supabaseClient.rpc("portail_parent_donnees");
  if(portalError)throw portalError;
  liveParentPortal=portal||{parent:null,enfants:[]};
  liveSites=[];activeSiteId=null;db.students=[];db.parents=[];db.teachers=[];db.classes=[];
  return;
 }
 liveParentPortal=null;
 // Dédupliquer les établissements : plusieurs affectations (ou rôles) peuvent
 // renvoyer le même site depuis utilisateur_etablissements.
 liveSites=[...new Map((sitesRes.data||[]).map(x=>x.etablissements).filter(Boolean).map(site=>[String(site.id),site])).values()];
 if(!liveSites.length)throw new Error("Aucun établissement n'est associé à ce compte.");
 if(!activeSiteId||!liveSites.some(s=>s.id===activeSiteId))activeSiteId=liveSites[0].id;
 const site=activeSiteId;
 const queries=await Promise.all([
  supabaseClient.from("eleves").select("id,matricule,numero_educmaster,nom,prenoms,sexe,date_naissance,lieu_naissance,nationalite,adresse,telephone,email,photo_url,statut,classe_id,groupe_pedagogique_id,etablissement_id").eq("etablissement_id",site).order("nom"),
  supabaseClient.from("classes").select("id,nom,niveau,serie,annee_scolaire_id,etablissement_id").eq("etablissement_id",site).order("nom"),
  supabaseClient.from("enseignants").select("id,matricule,nom,prenoms,specialite,telephone,statut,etablissement_id").eq("etablissement_id",site).order("nom"),
  supabaseClient.from("paiements").select("id,eleve_id,libelle,montant_du,montant_paye,date_paiement,mode_paiement,reference,observation,etablissement_id").eq("etablissement_id",site).order("date_paiement",{ascending:false}),
  supabaseClient.from("notes").select("id,eleve_id,matiere_id,note,type_evaluation,periode,annee_scolaire_id,coefficient_applique,etablissement_id,created_at").eq("etablissement_id",site).order("created_at",{ascending:false}),
  supabaseClient.from("presences").select("id,eleve_id,date_presence,statut,motif,etablissement_id").eq("etablissement_id",site).order("date_presence",{ascending:false}),
  supabaseClient.from("parents").select("id,nom,prenoms,telephone,email,etablissement_id").eq("etablissement_id",site).order("nom"),
  supabaseClient.from("matieres").select("id,nom,code,coefficient").eq("etablissement_id",site).order("nom"),
  supabaseClient.from("groupes_pedagogiques").select("id,classe_id,nom,annee_scolaire_id,actif,etablissement_id").eq("etablissement_id",site).eq("actif",true).order("nom"),
  supabaseClient.from("grilles_tarifaires").select("id,code_niveau,libelle,frais_inscription_assurance,frais_td,frais_photocopie_td,ecolage_annuel,frais_photocopie_support_tranche,valide,echeances_tarifaires(numero_tranche,date_echeance,montant)").eq("etablissement_id",site).order("libelle"),
  supabaseClient.from("v_sanctions_financieres").select("*").eq("etablissement_id",site).order("numero_tranche"),
  supabaseClient.from("encaissements").select("id,echeance_eleve_id,eleve_id,montant,date_encaissement,mode_paiement,reference_recu,reference_externe,observation,annule,motif_annulation,caissier_nom").eq("etablissement_id",site).order("date_encaissement",{ascending:false}),
  supabaseClient.from("derogations_paiement").select("id,eleve_id,tranche_concernee,type_derogation,motif,date_debut,date_fin,statut,created_at").eq("etablissement_id",site).order("created_at",{ascending:false}),
  supabaseClient.from("personnel").select("id,matricule,nom,prenoms,telephone,email,fonction,date_recrutement,statut,mode_remuneration").eq("etablissement_id",site).order("nom"),
  supabaseClient.from("contrats_personnel").select("id,personnel_id,type_contrat,date_debut,date_fin,salaire_base,devise,actif").eq("etablissement_id",site).order("date_debut",{ascending:false}),
  supabaseClient.from("prestations_vacations").select("id,personnel_id,date_prestation,description,quantite,unite,tarif_unitaire,montant_total,statut").eq("etablissement_id",site).order("date_prestation",{ascending:false}),
  supabaseClient.from("paies_personnel").select("id,personnel_id,periode,salaire_base,total_primes,total_vacations,total_retenues,net_a_payer,montant_paye,date_paiement,statut,reference").eq("etablissement_id",site).order("periode",{ascending:false}),
  supabaseClient.from("avances_prets_personnel").select("id,personnel_id,type_operation,montant_initial,montant_restant,date_accord,mensualite_prevue,motif,statut").eq("etablissement_id",site).order("date_accord",{ascending:false}),
  supabaseClient.from("absences_personnel").select("id,personnel_id,type_absence,date_debut,date_fin,motif,statut,created_at").eq("etablissement_id",site).order("date_debut",{ascending:false}),
  supabaseClient.from("candidatures_personnel").select("id,nom,prenoms,telephone,email,poste_souhaite,statut,experience,created_at").eq("etablissement_id",site).order("created_at",{ascending:false}),
  supabaseClient.from("documents_administratifs").select("id,type_document,personnel_id,objet,date_document,numero_document").eq("etablissement_id",site).order("date_document",{ascending:false}),
  supabaseClient.from("emplois_temps").select("id,classe_id,jour,heure_debut,heure_fin,matiere_id,enseignant_id,salle").eq("etablissement_id",site).order("jour").order("heure_debut"),
  supabaseClient.from("eleves_parents").select("eleve_id,parent_id,lien,parents(id,nom,prenoms,telephone,email)").eq("etablissement_id",site),
  supabaseClient.from("classes_matieres").select("id,classe_id,matiere_id,annee_scolaire_id,coefficient,actif,etablissement_id").eq("etablissement_id",site).eq("actif",true),
  supabaseClient.from("annees_scolaires").select("id,libelle,active,etablissement_id").eq("etablissement_id",site).order("libelle",{ascending:false}),
  supabaseClient.from("affectations").select("id,enseignant_id,matiere_id,classe_id,annee_scolaire_id,etablissement_id").eq("etablissement_id",site),
  supabaseClient.from("versements_eleves").select("id,reference_recu,eleve_id,etablissement_id,montant_recu,credit_utilise,surplus_credite,credit_disponible_apres,mode_paiement,reference_externe,observation,created_at,annule,annule_le,motif_annulation,caissier_nom,versements_affectations(source,encaissements(id,echeance_eleve_id,montant,annule,motif_annulation))").eq("etablissement_id",site).order("created_at",{ascending:false})
 ]);
 const classSubjectsRes=queries[23],yearsRes=queries[24],teacherAssignmentsRes=queries[25],groupedReceiptsRes=queries[26];
 const labels=["Élèves","Classes","Enseignants","Paiements","Notes","Présences","Parents","Matières","Groupes pédagogiques","Grilles tarifaires","Échéanciers élèves","Encaissements","Dérogations de paiement","Personnel","Contrats","Vacations","Paies","Avances et prêts","Absences du personnel","Candidatures","Documents administratifs","Emplois du temps","Liens parents-élèves"];
 const critical=[0,1];
 const failed=queries.map((r,i)=>r.error?{i,label:labels[i],message:r.error.message}:null).filter(Boolean);
 const financeRoles=["administrateur_general","administrateur","direction","directeur","secretariat","secretaire","comptable"];
 const canSeeFinance=financeRoles.includes(currentProfile?.role)||sitesRes.data.some(x=>financeRoles.includes(x.role));
 const financeCritical=[9,10,11,12];
 const blocking=failed.filter(x=>critical.includes(x.i)||(canSeeFinance&&financeCritical.includes(x.i)));
 if(canSeeFinance&&groupedReceiptsRes.error)blocking.push({label:"Historique des reçus groupés",message:groupedReceiptsRes.error.message});
 failed.filter(x=>!blocking.some(b=>b.i===x.i)).forEach(x=>console.warn("Module non accessible pour ce rôle — "+x.label+": "+x.message));
 if(blocking.length)throw new Error("Chargement des données indispensables impossible — "+blocking.map(x=>x.label+": "+x.message).join(" | "));
 const valData=i=>queries[i].error?[]:(queries[i].data||[]);
 db.establishments=liveSites;
 liveSubjects=valData(7);
 liveClassSubjects=classSubjectsRes.error?[]:(classSubjectsRes.data||[]);
 liveYears=yearsRes.error?[]:(yearsRes.data||[]);
  if(!liveYears.some(y=>String(y.id)===String(selectedSchoolYearId)))selectedSchoolYearId=String(liveYears.find(y=>y.active)?.id||liveYears[0]?.id||"")||null;
 liveTeacherAssignments=teacherAssignmentsRes.error?[]:(teacherAssignmentsRes.data||[]);
 db.classes=valData(1).map(x=>({id:x.id,name:x.nom||x.nom_classe||x.libelle||("Classe sans nom #"+x.id),level:x.niveau,series:x.serie,yearId:x.annee_scolaire_id,establishment:x.etablissement_id}));
 const classRank=c=>{const n=String(c.name||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');if(n.includes('matern')||/petite|moyenne|grande section/.test(n))return [0,n];if(/\b(ci|cp|ce1|ce2|cm1|cm2)\b/.test(n))return [1,n];if(/6e|6eme|5e|5eme|4e|4eme|3e|3eme/.test(n))return [2,n];if(/2nde|seconde|1ere|premiere|tle|terminal/.test(n))return [3,n];return [4,n]};
 db.classes.sort((a,b)=>{const x=classRank(a),y=classRank(b);return x[0]-y[0]||x[1].localeCompare(y[1],'fr',{numeric:true})});
 liveGroups=valData(8);
 liveTariffs=valData(9);
 liveStudentSchedules=valData(10);
 liveHR={personnel:valData(13),contrats:valData(14),vacations:valData(15),paies:valData(16),avances:valData(17),absences:valData(18),candidatures:valData(19),documents:valData(20)};
 liveTimetable=valData(21);
 liveStudentParentLinks=valData(22);
 db.students=valData(0).map(x=>({id:x.id,lastName:x.nom,firstName:x.prenoms,name:[x.nom,x.prenoms].filter(Boolean).join(" "),class:(db.classes.find(c=>String(c.id)===String(x.classe_id))?.name||""),classId:x.classe_id,groupId:x.groupe_pedagogique_id,group:(liveGroups.find(g=>String(g.id)===String(x.groupe_pedagogique_id))?.nom||""),birthDate:x.date_naissance,birthPlace:x.lieu_naissance,nationality:x.nationalite,registrationDate:x.date_inscription,sex:x.sexe,phone:x.telephone,email:x.email,address:x.adresse,status:x.statut,educmasterId:x.numero_educmaster,optionEcrit:x.option_ecrit,photo_url:x.photo_url,establishment:x.etablissement_id,matricule:x.matricule}));
 liveReceipts=valData(11).map(x=>({...x,student:studentName(x.eleve_id)}));
 liveVersements=(groupedReceiptsRes.data||[]).map(x=>({...x,student:studentName(x.eleve_id)}));
 liveDerogations=valData(12).map(x=>({...x,student:studentName(x.eleve_id)}));
 db.teachers=valData(2).map(x=>({id:x.id,matricule:x.matricule||"",name:[x.nom,x.prenoms].filter(Boolean).join(" "),subject:x.specialite,phone:x.telephone,establishment:x.etablissement_id}));
 const subjectName=id=>{const m=liveSubjects.find(s=>String(s.id)===String(id));return m?.nom||""};
 db.payments=valData(3).map(x=>({id:x.id,student:studentName(x.eleve_id),studentId:x.eleve_id,amount:x.montant_paye,date:x.date_paiement,reason:x.libelle,paid:x.montant_paye,due:x.montant_du,mode:x.mode_paiement,reference:x.reference,observation:x.observation,establishment:x.etablissement_id}));
 db.grades=valData(4).map(x=>({id:x.id,studentId:x.eleve_id,matterId:x.matiere_id,yearId:x.annee_scolaire_id,student:studentName(x.eleve_id),matter:subjectName(x.matiere_id),note:x.note,type:x.type_evaluation||'',coeff:x.coefficient_applique||1,period:x.periode,observation:x.observation||''}));
 db.attendance=valData(5).map(x=>({id:x.id,studentId:x.eleve_id,student:studentName(x.eleve_id),date:x.date_presence,state:x.statut,reason:x.motif}));
 db.parents=valData(6).map(x=>({id:x.id,name:[x.nom,x.prenoms].filter(Boolean).join(" "),phone:x.telephone,email:x.email,student:liveStudentParentLinks.filter(l=>String(l.parent_id)===String(x.id)).map(l=>{const st=db.students.find(s=>String(s.id)===String(l.eleve_id));return st?.name||""}).filter(Boolean).join(", ")}));
 liveSubjects=valData(7);save();
 const top=document.querySelector(".topbar");
 if(top){let bar=document.getElementById("siteSelector");if(!bar){bar=document.createElement("label");bar.id="siteSelector";bar.style.cssText="margin-left:auto;display:flex;align-items:center;gap:6px;font-size:12px";top.appendChild(bar)}bar.innerHTML='Établissement <select id="activeSite" style="max-width:210px;padding:7px;border:1px solid #ccd5e2;border-radius:8px">'+liveSites.map(s=>`<option value="${esc(s.id)}" ${s.id===activeSiteId?'selected':''}>${esc(s.code+" · "+s.nom.replace("GROUPE SCOLAIRE LA RÉFÉRENCE — ",""))}</option>`).join("")+'</select>';document.getElementById("activeSite").onchange=async e=>{activeSiteId=e.target.value;selectedSchoolYearId=null;try{await loadLiveData();showPage("dashboard")}catch(err){notifyError("Chargement du site",err)}};let yearBar=document.getElementById("schoolYearSelector");if(!yearBar){yearBar=document.createElement("label");yearBar.id="schoolYearSelector";yearBar.style.cssText="display:flex;align-items:center;gap:6px;font-size:12px;margin-left:8px";top.appendChild(yearBar)}yearBar.innerHTML="Année <select id=\"activeSchoolYear\" style=\"max-width:130px;padding:7px;border:1px solid #ccd5e2;border-radius:8px\">"+liveYears.map(y=>"<option value=\""+esc(y.id)+"\" "+(String(y.id)===String(selectedSchoolYearId)?"selected":"")+">"+esc(y.libelle)+(y.active?" · active":"")+"</option>").join("")+"</select><button id=\"addSchoolYear\" type=\"button\" style=\"padding:7px 9px;border:1px solid #ccd5e2;border-radius:8px;background:#fff\">+ Année</button>";document.getElementById("activeSchoolYear").onchange=e=>{selectedSchoolYearId=e.target.value;showPage("dashboard")};document.getElementById("addSchoolYear").onclick=createSchoolYear}
}
function toggleLoginFields(){
 const admin=val("loginRole")==="administrateur_general";
 const parent=val("loginRole")==="parent";
 document.getElementById("adminLoginFields").classList.toggle("hidden",!admin);
 document.getElementById("staffLoginFields").classList.toggle("hidden",admin);
 document.getElementById("loginUser").classList.remove("hidden");
 document.getElementById("loginFirstName").classList.remove("hidden");
 document.getElementById("loginParentPhone")?.classList.add("hidden");
 const nom=document.getElementById("loginUser"),prenom=document.getElementById("loginFirstName"),pass=document.getElementById("loginPass");
 if(nom)nom.placeholder=parent?"Nom de famille de l’enfant":"Nom";
 if(prenom)prenom.placeholder=parent?"Prénom de l’enfant (pas besoin de tous les prénoms)":"Prénom(s)";
 if(pass){pass.placeholder=parent?"Numéro EDUCMASTER de l’enfant":"Votre mot de passe";pass.setAttribute("inputmode",parent?"numeric":"text");}
}
async function submitTemporaryPasswordChange(){
 const p1=val("forcedNewPassword"),p2=val("forcedNewPasswordConfirm"),feedback=document.getElementById("forcedPasswordFeedback");
 if(p1.length<8){feedback.textContent="Le nouveau mot de passe doit contenir au moins 8 caractères.";return;}
 if(p1!==p2){feedback.textContent="Les deux mots de passe ne correspondent pas.";return;}
 feedback.textContent="Enregistrement du nouveau mot de passe…";
 const {data,error}=await supabaseClient.functions.invoke("manage-access",{body:{action:"change_own_password",password:p1}});
 if(error||data?.error){feedback.textContent="Échec : "+(data?.error||error?.message||"erreur inconnue");return;}
 document.getElementById("login").classList.add("hidden");document.getElementById("app").classList.remove("hidden");
 const userLabel=document.querySelector(".topbar .user");if(userLabel)userLabel.textContent="👤 "+[currentProfile?.prenom,currentProfile?.nom].filter(Boolean).join(" ");
 showPage("dashboard");
}
async function login(){
 if(!supabaseClient){alert("Connexion impossible : le service Supabase ne s'est pas chargé.");return}
 const selectedRole=val("loginRole"),isAdmin=selectedRole==="administrateur_general",isParent=selectedRole==="parent";
 const btn=document.querySelector('.login-card button[onclick*="window.login"]');btn.disabled=true;btn.textContent="Connexion...";
 try{
  let mustChangePassword=false;
  if(isAdmin){
   const email=val("loginEmail").trim().toLowerCase(),password=val("adminPass");
   if(!email||!password)throw new Error("Saisissez votre adresse e-mail et votre mot de passe administrateur.");
   const {error}=await supabaseClient.auth.signInWithPassword({email,password});if(error)throw error;
  }else{
   const nom=val("loginUser").trim(),prenom=val("loginFirstName").trim(),password=val("loginPass"),telephone=val("loginParentPhone")?.trim()||"";
   if(!password||!nom||(!isParent&&!prenom))throw new Error(isParent?"Saisissez le nom de l'enfant et son numéro EDUCMASTER. Le prénom est facultatif.":"Saisissez votre nom, votre prénom et votre mot de passe.");
   const {data,error}=await supabaseClient.functions.invoke("login-by-name",{body:isParent?{role:"parent",eleve_nom:nom,eleve_prenom:prenom,numero_educmaster:password,password}:{nom,prenom,password,role:selectedRole}});
   if(error||data?.error){let detail=data?.error||"";try{const response=error?.context;if(response&&typeof response.json==="function"){const body=await response.clone().json();detail=body?.error||body?.message||detail;}}catch{}throw new Error(detail||error?.message||"Connexion impossible.");}
   mustChangePassword=data.must_change_password===true;
   const {error:sessionError}=await supabaseClient.auth.setSession({access_token:data.access_token,refresh_token:data.refresh_token});if(sessionError)throw sessionError;
  }
  liveMode=true;await loadLiveData();
  if(!currentProfile?.actif)throw new Error("Ce compte est désactivé. Contactez l'administration.");
  const roleAliases={administrateur_general:["administrateur_general"],direction:["direction","directeur"],censeur:["censeur"],surveillant:["surveillant"],secretariat_caisse:["secretariat","secretaire","comptable","caissier"],parent:["parent"]};
  if(!(roleAliases[selectedRole]||[]).includes(currentProfile.role)){
   await supabaseClient.auth.signOut();currentProfile=null;liveMode=false;
   throw new Error("Ce compte n'est pas autorisé pour la fonction choisie. Vérifiez votre fonction ou contactez l'administrateur.");
  }
  if(mustChangePassword){
   document.getElementById("login").classList.remove("hidden");document.getElementById("app").classList.add("hidden");
   document.querySelector(".login-card").innerHTML=`<div class="brand-mark">LR</div><h1>LA RÉFÉRENCE</h1><h3>Créer votre nouveau mot de passe</h3><p>Votre ancien mot de passe provisoire ne sera plus valable après cette étape.</p><input id="forcedNewPassword" type="password" autocomplete="new-password" placeholder="Nouveau mot de passe (8 caractères minimum)"><input id="forcedNewPasswordConfirm" type="password" autocomplete="new-password" placeholder="Confirmer le nouveau mot de passe"><button onclick="submitTemporaryPasswordChange()">Enregistrer mon nouveau mot de passe</button><p class="muted" id="forcedPasswordFeedback" aria-live="polite"></p>`;
   return;
  }
  document.getElementById("login").classList.add("hidden");document.getElementById("app").classList.remove("hidden");
  const userLabel=document.querySelector(".topbar .user");if(userLabel)userLabel.textContent="👤 "+[currentProfile.prenom,currentProfile.nom].filter(Boolean).join(" ");
  showPage("dashboard");
 }catch(e){
  console.error("Erreur détaillée de connexion :",e);
  const feedback=document.getElementById("loginFeedback");
  const message=e?.message||"Connexion impossible. Vérifiez les informations saisies ou contactez l'administration.";
  if(feedback){feedback.textContent="Échec de connexion : "+message;feedback.classList.remove("hidden");}
  else alert("Échec de connexion : "+message);
  if(supabaseClient)await supabaseClient.auth.signOut();
  currentProfile=null;liveMode=false;
 }finally{
  btn.disabled=false;btn.textContent="Se connecter";
 }
}

function openForm(type){
 editingRecord={type,id:null};if(type==="student")window.studentPhotoData=null;
 const siteOpts=liveSites.map(s=>`<option value="${esc(s.id)}" ${s.id===activeSiteId?'selected':''}>${esc(s.code+" — "+s.nom)}</option>`).join("");
 const studentOpts=db.students.map(s=>`<option value="${s.id}">${esc(s.name+" · "+s.matricule)}</option>`).join("");
 const classOpts=db.classes.map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join("");
 const subjectOpts=liveSubjects.map(s=>`<option value="${s.id}">${esc(s.nom)}</option>`).join("");
 const fields={
 student:["Inscrire un élève",`<div class="form-grid"><label class="full">Rechercher un élève dans le catalogue EducMaster<select id="f_catalog_educ" onchange="applyEducmasterCatalog(this.value)"><option value="">— Nouvel élève / choisir dans le catalogue —</option>${liveEducmasterCatalog.map(x=>`<option value="${esc(x.numero_educmaster)}">${esc(x.nom+" "+x.prenoms+" · "+x.numero_educmaster)}</option>`).join("")}</select><small>La sélection complète automatiquement le nom, les prénoms, le sexe, la date de naissance et le numéro EducMaster. Vous pouvez aussi saisir un nouvel élève manuellement.</small></label><label>Nom<input id="f_last" required></label><label>Prénoms<input id="f_first" required></label><label>Sexe<select id="f_sex"><option value="M">Masculin</option><option value="F">Féminin</option></select></label><label>Date de naissance<input id="f_birth" type="date"></label><label>Lieu de naissance<input id="f_birthplace"></label><label>Nationalité<input id="f_nationality" value="Béninoise"></label><label>Téléphone<input id="f_phone" inputmode="tel"></label><label>Email<input id="f_email" type="email"></label><label class="full">Adresse<input id="f_address"></label><label>Nom du parent / tuteur<input id="f_parent_last" placeholder="Nom du parent"></label><label>Prénoms du parent / tuteur<input id="f_parent_first" placeholder="Prénoms du parent"></label><label>Téléphone du parent<input id="f_parent_phone" inputmode="tel" placeholder="+229…"></label><label>Email du parent<input id="f_parent_email" type="email" placeholder="parent@exemple.com"></label><label>Lien avec l’apprenant<select id="f_parent_link"><option value="Père">Père</option><option value="Mère">Mère</option><option value="Tuteur">Tuteur</option><option value="Autre">Autre</option></select></label><label>Numéro ÉducMaster<input id="f_educ" placeholder="Automatiquement rempli depuis le catalogue ou saisie manuelle"></label><label>Classe actuelle<select id="f_class" onchange="refreshStudentGroups()"><option value="">Sans classe</option>${classOpts}</select><small>Le changement de classe modifie l'affectation actuelle de l'élève sans supprimer son dossier.</small></label><label>Groupe pédagogique<select id="f_group"><option value="">Choisir après la classe</option></select></label><label>Établissement<select id="f_site">${siteOpts}</select></label><label>Montant payé à l’inscription — scolarité (FCFA)<input id="f_registration_amount" type="number" min="0" step="1" value="0"><small>Facultatif. Ce montant concerne uniquement la contribution scolaire.</small></label><label>Photocopies / supports payés à l’inscription (FCFA)<input id="f_registration_support_amount" type="number" min="0" step="1" value="0" placeholder="Ex. 500, 1 000 ou 3 500"><small>Facultatif et séparé de la contribution. Saisir le montant réellement reçu (500 FCFA ou davantage, dans la limite du solde photocopies).</small></label><label>Mode de paiement à l’inscription<select id="f_registration_mode"><option>Espèces</option><option>Mobile Money</option><option>Virement</option><option>Chèque</option><option>Autre</option></select></label><label class="full">Photo de l’élève<input id="f_photo" type="file" accept="image/*" onchange="readStudentPhoto(this)"><small>Photo compressée pour le dossier, le bulletin et la carte scolaire.</small></label></div>`],
 teacher:["Ajouter un enseignant",`<div class="form-grid"><label>Matricule enseignant<input id="f_teacher_matricule" placeholder="Ex. ENS-2026-001" required></label><label>Nom<input id="f_last" required></label><label>Prénoms<input id="f_first" required></label><label>Spécialité / matière<input id="f_subject"></label><label>Téléphone<input id="f_phone"></label><label>Établissement<select id="f_site">${siteOpts}</select></label></div>`],
 class:["Créer une classe",`<div class="form-grid"><label>Nom de la classe<input id="f_name" placeholder="Ex. 6ème A" required></label><label>Niveau<input id="f_level" placeholder="Collège / Primaire"></label><label>Série<input id="f_series"></label><label>Établissement<select id="f_site">${siteOpts}</select></label></div>`],
 parent:["Ajouter un parent",`<div class="form-grid"><label>Nom<input id="f_last" required></label><label>Prénoms<input id="f_first" required></label><label>Téléphone<input id="f_phone"></label><label>Email<input id="f_email" type="email"></label><label>Établissement<select id="f_site">${siteOpts}</select></label></div>`],
 payment:["Enregistrer un frais ou un paiement",`<div class="form-grid"><label>Élève<select id="f_student" required onchange="applyStudentTariff()">${studentOpts}</select></label><label>Catégorie de frais<select id="f_fee_category"><option value="Scolarité">Frais de scolarité</option><option value="Carte scolaire">Frais de carte scolaire</option><option value="Dossier d’examen">Frais de dossier d’examen</option><option value="Support de cours">Frais de support de cours</option><option value="Autres frais">Autres frais</option></select></label><label>Tranche / échéance<select id="f_tranche" onchange="applyStudentTariff()"><option value="1ère tranche">1ère tranche · à l’inscription</option><option value="2ème tranche">2ème tranche · 30/10/2026</option><option value="3ème tranche">3ème tranche · 30/11/2026</option><option value="4ème tranche">4ème tranche · 31/12/2026</option><option value="5ème tranche">5ème tranche · 31/01/2027</option><option value="6ème tranche">6ème tranche · 28/02/2027</option><option value="7ème tranche">7ème tranche · 30/03/2027</option><option value="Paiement global">Paiement global</option></select></label><label>Montant total dû (FCFA)<input id="f_due" type="number" min="0" value="0" required></label><label>Montant versé maintenant (FCFA)<input id="f_amount" type="number" min="0" value="0" required></label><label>Date<input id="f_date" type="date" value="${new Date().toISOString().slice(0,10)}"></label><label>Mode de paiement<select id="f_mode"><option>Espèces</option><option>Mobile Money</option><option>Virement</option><option>Chèque</option></select></label><label class="full">Observation<textarea id="f_observation" rows="2" placeholder="Précision facultative"></textarea></label></div>`],
 grade:["Saisir une note",`<div class="form-grid"><label>Élève<select id="f_student" required>${studentOpts}</select></label><label>Matière<select id="f_matter" required>${subjectOpts}</select></label><label>Note /20<input id="f_note" type="number" min="0" max="20" step="0.25" required></label><label>Type<input id="f_type" placeholder="Interrogation / Devoir / Composition"></label><label>Période<select id="f_period"><option>1er trimestre</option><option>2e trimestre</option><option>3e trimestre</option></select></label></div>`],
 attendance:["Enregistrer une présence",`<div class="form-grid"><label>Élève<select id="f_student" required>${studentOpts}</select></label><label>Date<input id="f_date" type="date" value="${new Date().toISOString().slice(0,10)}"></label><label>État<select id="f_state"><option value="present">Présent</option><option value="absent">Absent</option><option value="retard">Retard</option><option value="justifie">Absence justifiée</option></select></label><label>Motif<input id="f_reason"></label></div>`]
 };
 const [title,body]=fields[type]||[];if(!title){alert("Formulaire non disponible.");return}document.getElementById("modalTitle").textContent=title;document.getElementById("modalBody").innerHTML=body+`<button class="btn primary" onclick="saveForm('${type}')">Enregistrer</button>`;document.getElementById("modal").classList.remove("hidden");if(type==="payment")applyStudentTariff();if(type==="student"&&liveMode&&!liveEducmasterCatalog.length){supabaseClient.from("referentiel_educmaster").select("numero_educmaster,nom,prenoms,sexe,date_naissance,lieu_naissance,promotions,annees_scolaires").order("nom").limit(1000).then(({data,error})=>{if(!error){liveEducmasterCatalog=data||[];const sel=document.getElementById("f_catalog_educ");if(sel)sel.innerHTML=`<option value="">— Nouvel élève / choisir dans le catalogue —</option>${liveEducmasterCatalog.map(x=>`<option value="${esc(x.numero_educmaster)}">${esc(x.nom+" "+x.prenoms+" · "+x.numero_educmaster)}</option>`).join("")}`;}});}
}
function tariffCodeForStudent(st){
 const cls=db.classes.find(x=>String(x.id)===String(st?.classId));
 const name=String(st?.class||cls?.name||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
 const series=String(st?.series||cls?.series||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
 const level=String(st?.level||cls?.level||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
 if(/matern|petite section|moyenne section|grande section/.test(name)||level.includes("matern"))return "MATERNELLE";
 if(/\bci\b|\bcp\b/.test(name))return "CI-CP";
 if(/\bce1\b|\bce2\b/.test(name))return "CE1-CE2";
 if(/\bcm1\b|\bcm2\b/.test(name))return "CM1-CM2";
 if(/6e|6eme/.test(name))return "6EME";if(/5e|5eme/.test(name))return "5EME";if(/4e|4eme/.test(name))return "4EME";if(/3e|3eme/.test(name))return "3EME";
 if(/2nde|seconde/.test(name))return ["G1","G2","G3"].includes(series)||/^G[123]$/.test(series)?"2NDE-G1-G3":"2NDE-ABCD";
 if(/1ere|premiere/.test(name))return ["C","G1","G2","G3"].includes(series)?"1ERE-C-G1-G3":"1ERE-ABD-G2";
 if(/tle|terminal/.test(name))return ["C","G1","G3"].includes(series)?"TLE-C-G1-G3":"TLE-ABD-G2";
 return null;
}
function applyStudentTariff(){
 const studentId=val("f_student"),trancheLabel=val("f_tranche");const st=db.students.find(x=>String(x.id)===String(studentId));const code=tariffCodeForStudent(st);const tariff=liveTariffs.find(x=>x.code_niveau===code);const due=document.getElementById("f_due");if(!due||!tariff)return;
 const n=parseInt(String(trancheLabel).match(/[1-7]/)?.[0]||"1",10);const e=(tariff.echeances_tarifaires||[]).find(x=>Number(x.numero_tranche)===n);if(e)due.value=Number(e.montant);
}
function openEdit(type,id){
 const map={student:db.students,teacher:db.teachers,class:db.classes,parent:db.parents,payment:db.payments,grade:db.grades,attendance:db.attendance};
 const x=(map[type]||[]).find(v=>String(v.id)===String(id));if(!x){alert("Enregistrement introuvable.");return;}
 editingRecord={type,id:x.id};
 const siteOpts=liveSites.map(s=>`<option value="${esc(s.id)}" ${s.id===(x.establishment||activeSiteId)?'selected':''}>${esc(s.code+" — "+s.nom)}</option>`).join("");
 const studentOpts=db.students.map(s=>`<option value="${s.id}" ${String(s.id)===String(x.studentId)?'selected':''}>${esc(s.name+" · "+(s.matricule||""))}</option>`).join("");
 const classOpts=db.classes.map(c=>`<option value="${c.id}" ${String(c.id)===String(x.classId)?'selected':''}>${esc(c.name||c.level||"Classe sans nom")}</option>`).join("");
 const groupOpts=liveGroups.filter(g=>String(g.classe_id)===String(x.classId)).map(g=>`<option value="${g.id}" ${String(g.id)===String(x.groupId)?'selected':''}>${esc(g.nom)}</option>`).join("");
 let title="Modifier" ,body="";
 const linkedParent=type==="student"?liveStudentParentLinks.find(p=>String(p.eleve_id)===String(x.id))?.parents||{}:{};
 if(type==="student"){title="Modifier le dossier et l'inscription de l'apprenant";body=`<p class="muted">Vous pouvez modifier les informations personnelles, la classe, le groupe pédagogique, l'établissement, le statut et le numéro ÉducMaster. Le matricule et l'historique des paiements sont conservés.</p><div class="form-grid"><label>Nom<input id="f_last" value="${esc(x.lastName||x.name||"")}" required></label><label>Prénoms<input id="f_first" value="${esc(x.firstName||"")}" required></label><label>Sexe<select id="f_sex"><option value="M" ${x.sex==="M"?'selected':''}>Masculin</option><option value="F" ${x.sex==="F"?'selected':''}>Féminin</option></select></label><label>Date de naissance<input id="f_birth" type="date" value="${esc(x.birthDate||"")}"></label><label>Lieu de naissance<input id="f_birthplace" value="${esc(x.birthPlace||"")}"></label><label>Nationalité<input id="f_nationality" value="${esc(x.nationality||"Béninoise")}"></label><label>Adresse<input id="f_address" value="${esc(x.address||"")}"></label><label>Email<input id="f_email" type="email" value="${esc(x.email||"")}"></label><label class="full">Photo de l’élève ${x.photo_url?`<img src="${esc(x.photo_url)}" alt="Photo actuelle" style="width:54px;height:64px;object-fit:cover;border-radius:5px;display:block;margin:6px 0">`:""}<input id="f_photo" type="file" accept="image/*" onchange="readStudentPhoto(this)"><small>Laissez vide pour conserver la photo actuelle.</small></label><label>Numéro ÉducMaster<input id="f_educ" value="${esc(x.educmasterId||"")}"></label><label>Téléphone apprenant<input id="f_phone" value="${esc(x.phone||"")}"></label><label>Nom du parent / tuteur<input id="f_parent_last" value="${esc(linkedParent.nom||"")}" placeholder="Nom du parent"></label><label>Prénoms du parent / tuteur<input id="f_parent_first" value="${esc(linkedParent.prenoms||"")}" placeholder="Prénoms du parent"></label><label>Téléphone du parent<input id="f_parent_phone" inputmode="tel" value="${esc(linkedParent.telephone||"")}" placeholder="+229…"></label><label>Email du parent<input id="f_parent_email" type="email" value="${esc(linkedParent.email||"")}"></label><label>Lien avec l’apprenant<select id="f_parent_link"><option value="Père" ${linkedParent.lien==="Père"?"selected":""}>Père</option><option value="Mère" ${linkedParent.lien==="Mère"?"selected":""}>Mère</option><option value="Tuteur" ${!linkedParent.lien||linkedParent.lien==="Tuteur"?"selected":""}>Tuteur</option><option value="Autre" ${linkedParent.lien==="Autre"?"selected":""}>Autre</option></select></label><label>Classe<select id="f_class" onchange="refreshStudentGroups()"><option value="">Sans classe</option>${classOpts}</select></label><label>Groupe pédagogique<select id="f_group"><option value="">Aucun groupe</option>${groupOpts}</select></label><label>Établissement<select id="f_site">${siteOpts}</select></label><label>Statut<select id="f_status"><option value="actif" ${x.status==="actif"?'selected':''}>Actif</option><option value="inactif" ${x.status==="inactif"?'selected':''}>Inactif</option></select></label></div>`;}
 else if(type==="class"){title="Modifier la classe";body=`<div class="form-grid"><label>Nom de la classe<input id="f_name" value="${esc(x.name||"")}" required></label><label>Niveau<input id="f_level" value="${esc(x.level||"")}"></label><label>Série<input id="f_series" value="${esc(x.series||"")}"></label><label>Établissement<select id="f_site">${siteOpts}</select></label></div>`;}
 else if(type==="payment"){title="Modifier le frais / paiement";const parts=String(x.reason||"").split(" — ");const cat=parts[0]||"Scolarité",tranche=parts[1]||"Paiement unique";body=`<div class="form-grid"><label>Élève<select id="f_student" required>${studentOpts}</select></label><label>Catégorie<select id="f_fee_category">${["Scolarité","Carte scolaire","Dossier d’examen","Support de cours","Autres frais"].map(v=>`<option ${cat===v?'selected':''}>${v}</option>`).join("")}</select></label><label>Tranche / échéance<select id="f_tranche">${["1ère tranche","2ème tranche","3ème tranche","4ème tranche","5ème tranche","6ème tranche","7ème tranche","Paiement global"].map(v=>`<option ${tranche===v?'selected':''}>${v}</option>`).join("")}</select></label><label>Montant total dû (FCFA)<input id="f_due" type="number" min="0" value="${Number(x.due||0)}"></label><label>Montant versé (FCFA)<input id="f_amount" type="number" min="0" value="${Number(x.paid??x.amount??0)}" required></label><label>Date<input id="f_date" type="date" value="${esc(x.date||"")}"></label><label>Mode<select id="f_mode">${["Espèces","Mobile Money","Virement","Chèque"].map(v=>`<option ${x.mode===v?'selected':''}>${v}</option>`).join("")}</select></label><label class="full">Observation<textarea id="f_observation" rows="2">${esc(x.observation||"")}</textarea></label></div>`;}
 else {alert("La modification de cette rubrique sera ajoutée dans une prochaine mise à jour.");return;}
 document.getElementById("modalTitle").textContent=title;document.getElementById("modalBody").innerHTML=body+`<button class="btn primary" onclick="saveForm('${type}')">Enregistrer les modifications</button>`;document.getElementById("modal").classList.remove("hidden");if(type==="student")refreshStudentGroups(x.groupId);
}
function printReceipt(id){
 const p=db.payments.find(v=>String(v.id)===String(id));if(!p){alert("Paiement introuvable.");return;}
 const st=db.students.find(v=>String(v.id)===String(p.studentId));const site=currentSite();
 const ref=p.reference||("LR-REC-"+String(p.id).padStart(6,"0"));
 const amount=Number(p.paid??p.amount??0),due=Number(p.due||0),balance=Math.max(0,due-amount);
 const w=window.open("","_blank");if(!w){alert("Autorisez les fenêtres contextuelles pour imprimer le reçu.");return;}
 w.document.write(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Reçu ${esc(ref)}</title><style>@page{size:A4 portrait;margin:5mm}*{box-sizing:border-box}html,body{margin:0;padding:0;font-family:Arial,sans-serif;color:#182233;font-size:9pt;line-height:1.15}.receipt{width:100%;max-width:190mm;margin:0 auto;border:1.5px solid #1d6b3a;padding:6mm}.head{text-align:center;border-bottom:1.5px solid #1d6b3a;padding-bottom:3mm}.head h1{color:#1d6b3a;margin:0;font-size:16pt}.ref{text-align:right;font-weight:bold;margin:5mm 0}table{width:100%;border-collapse:collapse;margin-top:4mm}td{padding:3mm;border-bottom:1px solid #ddd}.total{font-size:16pt;font-weight:bold}.foot{margin-top:12mm;display:flex;justify-content:space-between}@media print{button{display:none!important}.receipt{page-break-inside:avoid;break-inside:avoid}}</style></head><body><div class="receipt"><div class="head"><h1>GROUPE SCOLAIRE LA RÉFÉRENCE</h1><div>${esc(site?.nom||"")}</div><div>${esc(site?.adresse||"")} · ${esc(site?.telephone||"")}</div><h2>REÇU DE PAIEMENT</h2></div><div class="ref">N° ${esc(ref)}</div><table><tr><td>Élève</td><td><b>${esc(st?.name||p.student||"")}</b></td></tr><tr><td>Matricule</td><td>${esc(st?.matricule||"")}</td></tr><tr><td>Motif</td><td>${esc(p.reason||"")}</td></tr><tr><td>Date</td><td>${esc(p.date||"")}</td></tr><tr><td>Mode de paiement</td><td>${esc(p.mode||"")}</td></tr><tr><td>Montant versé</td><td class="total">${amount.toLocaleString("fr-FR")} FCFA</td></tr><tr><td>Montant dû</td><td>${due.toLocaleString("fr-FR")} FCFA</td></tr><tr><td>Solde restant</td><td>${balance.toLocaleString("fr-FR")} FCFA</td></tr></table><div class="foot"><span>Cachet et signature</span><span>Agent : ${esc([currentProfile?.prenom,currentProfile?.nom].filter(Boolean).join(" ")||"Non renseigné")}<br>La comptabilité</span></div><p style="text-align:center;margin-top:30px">Merci pour votre confiance.</p><button onclick="window.print()">Imprimer le reçu</button></div></body></html>`);w.document.close();setTimeout(()=>{try{const d=w.document,el=d.querySelector('.receipt');if(el){const printableHeight=1045;const contentHeight=Math.max(el.scrollHeight,el.getBoundingClientRect().height);const fit=Math.min(1,printableHeight/contentHeight);el.style.zoom=String(fit);el.style.transformOrigin='top left';}w.focus();w.print();}catch(e){try{w.print()}catch(_){}}},650);
}

async function saveStudentParentContact(studentId,site,noticeRef,contactOverride=null){
 const last=contactOverride?.last??val("f_parent_last").trim(),first=contactOverride?.first??val("f_parent_first").trim(),enteredPhone=contactOverride?.phone??val("f_parent_phone").trim(),email=contactOverride?.email??val("f_parent_email").trim(),relation=contactOverride?.relation??val("f_parent_link")??"Tuteur";
 const current=liveStudentParentLinks.find(x=>String(x.eleve_id)===String(studentId));
 const currentParent=current?.parents||{};
 const phone=enteredPhone||currentParent.telephone||"";
 if(!last&&!first&&!phone&&!email&&!current)return;
 const normalize=v=>String(v||"").replace(/\D/g,"");
 let parentId=current?.parent_id||currentParent.id||null;
 const parentRow={nom:last||currentParent.nom||"Parent / tuteur",prenoms:first||currentParent.prenoms||"",telephone:phone||null,email:email||currentParent.email||null,etablissement_id:site};
 if(parentId){
  const {error}=await supabaseClient.from("parents").update(parentRow).eq("id",parentId).eq("etablissement_id",site);
  if(error)throw new Error("Mise à jour du contact parent impossible : "+error.message);
 }else{
  if(phone){
   const {data:known,error:findError}=await supabaseClient.from("parents").select("id,telephone").eq("etablissement_id",site).not("telephone","is",null);
   if(findError)throw new Error("Recherche du parent impossible : "+findError.message);
   parentId=(known||[]).find(x=>normalize(x.telephone)===normalize(phone))?.id||null;
  }
  if(!parentId){
   const {data:created,error}=await supabaseClient.from("parents").insert(parentRow).select("id");
   if(error)throw new Error("Création de la fiche parent impossible : "+error.message);
   parentId=created?.[0]?.id||null;
  }
 }
 if(!parentId)throw new Error("La fiche parent n'a pas retourné d'identifiant.");
 const {data:existing,error:linkCheckError}=await supabaseClient.from("eleves_parents").select("eleve_id,parent_id").eq("eleve_id",Number(studentId)).eq("etablissement_id",site).limit(20);
 if(linkCheckError)throw new Error("Vérification de la liaison parent-élève impossible : "+linkCheckError.message);
 const matching=(existing||[]).find(x=>String(x.parent_id)===String(parentId));
 if(!matching){
  const {error}=await supabaseClient.from("eleves_parents").insert({eleve_id:Number(studentId),parent_id:Number(parentId),lien:relation,etablissement_id:site});
  if(error)throw new Error("Liaison parent-élève impossible : "+error.message);
 }else{
  const {error}=await supabaseClient.from("eleves_parents").update({lien:relation}).eq("eleve_id",Number(studentId)).eq("parent_id",Number(parentId)).eq("etablissement_id",site);
  if(error)throw new Error("Mise à jour du lien parent-élève impossible : "+error.message);
 }
 noticeRef.value+=(noticeRef.value?" ":"")+"Contact parent enregistré et lié à l'apprenant.";
}

async function saveForm(type){
 if(!liveMode){alert("Connectez-vous pour enregistrer dans la base officielle.");return}
 const isEdit=!!(editingRecord&&editingRecord.type===type&&editingRecord.id!=null);
 const registrationAmount=type==="student"&&!isEdit?Number(val("f_registration_amount")||0):0;
 const registrationSupportAmount=type==="student"&&!isEdit?Number(val("f_registration_support_amount")||0):0;
 if(type==="student"&&!isEdit&&(!Number.isFinite(registrationAmount)||registrationAmount<0||!Number.isFinite(registrationSupportAmount)||registrationSupportAmount<0)){alert("Les montants de scolarité et de photocopies doivent être positifs ou nuls.");return}
 const registrationMode=type==="student"?val("f_registration_mode")||"Espèces":"Espèces";
 const receiptWindow=type==="student"&&!isEdit&&(registrationAmount>0||registrationSupportAmount>0)?window.open("about:blank","_blank"):null;
 const site=val("f_site")||activeSiteId;let row={},table="";
 const required=(id,label)=>{const v=val(id).trim();if(!v)throw new Error("Le champ « "+label+" » est obligatoire.");return v};
 try{
 if(type==="student"){table="eleves";const full=required("f_last","Nom");row={nom:full,prenoms:required("f_first","Prénoms"),sexe:val("f_sex"),date_naissance:val("f_birth")||null,lieu_naissance:val("f_birthplace")||null,nationalite:val("f_nationality")||null,adresse:val("f_address")||null,email:val("f_email")||null,photo_url:window.studentPhotoData||(isEdit?(db.students.find(s=>String(s.id)===String(editingRecord.id))?.photo_url||null):null),numero_educmaster:val("f_educ")||null,telephone:val("f_phone")||null,classe_id:val("f_class")?Number(val("f_class")):null,groupe_pedagogique_id:val("f_group")?Number(val("f_group")):null,etablissement_id:site,statut:val("f_status")||"actif"};if(!isEdit){const year=String(new Date().getFullYear()).slice(-2);const siteTag=String(site||"SITE").replace(/-/g,"").slice(0,4).toUpperCase();const suffix=(typeof crypto!=="undefined"&&crypto.randomUUID?crypto.randomUUID().replace(/-/g,"").slice(0,6):Math.random().toString(36).slice(2,8)).toUpperCase();row.matricule=`LR-${year}-${siteTag}-${suffix}`}}
 if(type==="teacher"){table="enseignants";row={matricule:required("f_teacher_matricule","Matricule enseignant").toUpperCase(),nom:required("f_last","Nom"),prenoms:required("f_first","Prénoms"),specialite:val("f_subject")||null,telephone:val("f_phone")||null,etablissement_id:site,statut:"actif"}}
 if(type==="class"){table="classes";row={nom:required("f_name","Classe"),niveau:val("f_level")||null,serie:val("f_series")||null,etablissement_id:site}}
 if(type==="parent"){table="parents";row={nom:required("f_last","Nom"),prenoms:required("f_first","Prénoms"),telephone:val("f_phone")||null,email:val("f_email")||null,etablissement_id:site}}
 if(type==="payment"){table="paiements";const category=required("f_fee_category","Catégorie de frais"),tranche=required("f_tranche","Tranche / échéance");row={eleve_id:Number(required("f_student","Élève")),libelle:category+" — "+tranche,montant_du:Number(val("f_due")||0),montant_paye:Number(val("f_amount")||0),date_paiement:val("f_date")||null,mode_paiement:val("f_mode"),observation:val("f_observation")||null,etablissement_id:site};if(!isEdit)row.reference=`LR-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`}
 if(type==="grade"){table="notes";row={eleve_id:Number(required("f_student","Élève")),matiere_id:Number(required("f_matter","Matière")),note:Number(required("f_note","Note")),type_evaluation:val("f_type")||"Évaluation",periode:val("f_period"),etablissement_id:activeSiteId}}
 if(type==="attendance"){table="presences";row={eleve_id:Number(required("f_student","Élève")),date_presence:val("f_date"),statut:val("f_state"),motif:val("f_reason")||null,etablissement_id:activeSiteId}}
 if(!table)throw new Error("Type d'enregistrement inconnu.");
 let request;
 if(isEdit) request=supabaseClient.from(table).update(row).eq("id",editingRecord.id).eq("etablissement_id",activeSiteId);
 else request=supabaseClient.from(table).insert(row).select("id");
 const {data:savedRows,error}=await request;if(error)throw error;
 let scheduleNotice="",registrationReceipt=null,registrationSupportCollected=0,registrationSupportRefs=[];
 let registrationScheduleReady=false;
 if(type==="student"&&isEdit){const notice={value:""};await saveStudentParentContact(editingRecord.id,site,notice);scheduleNotice+=notice.value;}
 // Un même parent (même téléphone, même établissement) conserve un seul dossier et un seul accès pour tous ses enfants.
 if(type==="student"&&!isEdit&&savedRows?.[0]?.id&&(val("f_parent_last").trim()||val("f_parent_first").trim()||val("f_parent_phone").trim()||val("f_parent_email").trim())){
  const phone=val("f_parent_phone").trim();
  const normalizePhone=v=>String(v||"").replace(/\D/g,"");
  const parentRow={nom:val("f_parent_last").trim()||"Parent / tuteur",prenoms:val("f_parent_first").trim()||"",telephone:phone||null,email:val("f_parent_email").trim()||null,etablissement_id:site};
  let parentId=null;
  if(phone){
   const {data:knownParents,error:findParentError}=await supabaseClient.from("parents").select("id,telephone").eq("etablissement_id",site).not("telephone","is",null);
   if(findParentError) scheduleNotice+=" Recherche du dossier parent impossible : "+findParentError.message;
   else parentId=(knownParents||[]).find(p=>normalizePhone(p.telephone)===normalizePhone(phone))?.id||null;
  }
  if(!parentId){
   const {data:parentRows,error:parentError}=await supabaseClient.from("parents").insert(parentRow).select("id");
   if(parentError)scheduleNotice+=" La fiche de l’apprenant est créée, mais la fiche parent n’a pas pu être créée : "+parentError.message;
   else parentId=parentRows?.[0]?.id||null;
  }
  if(parentId){
   const {data:existingLink,error:checkLinkError}=await supabaseClient.from("eleves_parents").select("parent_id").eq("eleve_id",Number(savedRows[0].id)).eq("parent_id",Number(parentId)).maybeSingle();
   let linkError=checkLinkError;
   if(!linkError&&!existingLink){const result=await supabaseClient.from("eleves_parents").insert({eleve_id:Number(savedRows[0].id),parent_id:Number(parentId),lien:val("f_parent_link")||"Tuteur",etablissement_id:site});linkError=result.error;}
   if(linkError)scheduleNotice+=" Dossier parent trouvé, mais liaison à vérifier : "+linkError.message;
   else {
    const {data:accountLinks,error:accountError}=await supabaseClient.from("parent_comptes").select("utilisateur_id").eq("parent_id",Number(parentId)).eq("actif",true);
    if(accountError)scheduleNotice+=" Enfant lié au parent, mais vérification du compte impossible : "+accountError.message;
    else if(accountLinks?.length)scheduleNotice+=" Enfant rattaché au compte parent déjà existant. Ce parent pourra consulter ses enfants avec le même accès.";
    else {
     const {data:createdAccount,error:createError}=await supabaseClient.functions.invoke("manage-access",{body:{action:"invite",nom:parentRow.nom,prenom:parentRow.prenoms||"Parent",email:parentRow.email||"",role:"parent",etablissement_ids:[],parent_id:Number(parentId)}});
     if(createError||!createdAccount?.ok)scheduleNotice+=" Dossier parent créé et enfant lié. Création du compte automatique non finalisée : "+(createdAccount?.error||createError?.message||"droits administrateur requis")+". L’administrateur doit activer l’accès dans Gestion des accès.";
     else scheduleNotice+=" COMPTE PARENT CRÉÉ — Identifiant : "+createdAccount.login_code+" ; mot de passe provisoire : "+createdAccount.temporary_password+". À remettre au parent : il devra changer ce mot de passe à sa première connexion.";
    }
   }
  }
 }
 if(type==="student"&&!isEdit&&row.classe_id&&savedRows?.[0]?.id){
  // Toujours relire la classe depuis Supabase : ne pas dépendre d'une liste locale potentiellement périmée.
  const {data:studentClass,error:classError}=await supabaseClient.from("classes").select("id,nom,niveau,serie,etablissement_id").eq("id",row.classe_id).eq("etablissement_id",site).maybeSingle();
  if(classError)throw new Error("Impossible de vérifier le tarif de la classe : "+classError.message);
  if(!studentClass)throw new Error("La classe sélectionnée n'existe pas dans cet établissement.");
  const fakeStudent={class:studentClass.nom,level:studentClass.niveau,series:studentClass.serie,classId:studentClass.id};
  const code=tariffCodeForStudent(fakeStudent);
  if(!code){scheduleNotice=" Aucun tarif automatique ne correspond à la classe « "+studentClass.nom+" ». Aucun paiement d'inscription n'a été encaissé.";}
  else {
   const {data:n,error:scheduleError}=await supabaseClient.rpc("creer_echeancier_eleve",{p_eleve_id:Number(savedRows[0].id),p_code_niveau:code});
   if(scheduleError){scheduleNotice=" Échéancier non créé : "+scheduleError.message+". Aucun paiement d'inscription n'a été encaissé.";}
   else {registrationScheduleReady=Number(n)>0;scheduleNotice=` ${n} échéance(s) tarifaire(s) créée(s) automatiquement.`;if(!registrationScheduleReady)scheduleNotice+=" Vérifiez la grille tarifaire de cette classe avant d'encaisser.";}
  }
 } else if(type==="student"&&!isEdit&&!row.classe_id){
  scheduleNotice=" L'élève est inscrit sans classe : aucun échéancier ni paiement n'a été créé.";
 }
 if(type==="student"&&!isEdit&&registrationAmount>0&&savedRows?.[0]?.id){
  if(!registrationScheduleReady){scheduleNotice+=" Le montant saisi n'a pas été encaissé. Affectez d'abord un tarif et un échéancier à la classe.";if(receiptWindow&&!receiptWindow.closed)receiptWindow.close();}
  else {
   const {data:paymentData,error:paymentError}=await supabaseClient.rpc("enregistrer_versement_eleve",{p_eleve_id:Number(savedRows[0].id),p_montant:registrationAmount,p_mode:registrationMode,p_reference_externe:null,p_observation:"Paiement effectué à l'inscription"});
   if(paymentError){scheduleNotice+=" Paiement non enregistré : "+paymentError.message;if(receiptWindow&&!receiptWindow.closed)receiptWindow.close();}
   else registrationReceipt=Array.isArray(paymentData)?paymentData[0]:paymentData;
  }
 }
 if(type==="student"&&!isEdit&&registrationSupportAmount>0&&savedRows?.[0]?.id){
  if(!registrationScheduleReady){scheduleNotice+=" Les photocopies/supports n'ont pas été encaissés : l'échéancier de la classe n'est pas prêt.";}
  else{
   const q=await supabaseClient.from("v_echeances_support_eleves").select("id,reste_a_payer,numero_tranche").eq("eleve_id",Number(savedRows[0].id)).eq("etablissement_id",site).gt("reste_a_payer",0).order("numero_tranche");
   if(q.error)scheduleNotice+=" Photocopies/supports non encaissés : "+q.error.message;
   else{
    const available=(q.data||[]).reduce((sum,x)=>sum+Number(x.reste_a_payer||0),0);
    if(registrationSupportAmount>available)scheduleNotice+=" Montant photocopies supérieur au solde disponible ("+available.toLocaleString("fr-FR")+" FCFA). Aucun frais de contribution n'a été modifié.";
    else{
     let left=registrationSupportAmount;
     for(const row of q.data||[]){if(left<=0)break;const part=Math.min(left,Number(row.reste_a_payer||0));if(part<=0)continue;
      const r=await supabaseClient.rpc("encaisser_support_eleve",{p_echeance_id:Number(row.id),p_montant:part,p_mode:registrationMode,p_observation:"Paiement facultatif photocopies/support à l'inscription"});
      if(r.error){scheduleNotice+=" Encaissement photocopies interrompu : "+r.error.message;break;}
      const rec=Array.isArray(r.data)?r.data[0]:r.data;registrationSupportCollected+=part;if(rec?.reference_recu)registrationSupportRefs.push(rec.reference_recu);left-=part;
     }
     if(left===0)scheduleNotice+=" Photocopies/supports encaissés séparément : "+registrationSupportCollected.toLocaleString("fr-FR")+" FCFA (réf. "+registrationSupportRefs.join(", ")+").";
    }
   }
  }
 }

 editingRecord=null;closeModal();await loadLiveData();const page={student:"students",teacher:"teachers",class:"classes",parent:"parents",payment:"payments",grade:"grades",attendance:"attendance"}[type];showPage(registrationReceipt?"payments":page);
 if(registrationReceipt){registrationReceipt.support_encaisse_dans_operation=registrationSupportCollected;registrationReceipt.support_references=registrationSupportRefs;alert("Inscription enregistrée et paiement reçu. Référence : "+registrationReceipt.reference_recu+scheduleNotice);printVersementReceipt(registrationReceipt,savedRows[0].id,registrationMode,receiptWindow);}
 else {alert((isEdit?"Modification enregistrée dans Supabase.":"Enregistrement effectué dans Supabase.")+(type==="student"&&!isEdit?" Matricule provisoire : "+row.matricule+".":"")+scheduleNotice);if(registrationSupportCollected>0)printSupportPaymentReceipt(savedRows[0].id,registrationSupportCollected,registrationMode,registrationSupportRefs,receiptWindow);else if(receiptWindow&&!receiptWindow.closed)receiptWindow.close();}
 }catch(e){if(typeof receiptWindow!=="undefined"&&receiptWindow&&!receiptWindow.closed)receiptWindow.close();notifyError("Enregistrement non effectué",e)}
}
async function removeItem(type,id){
 if(!liveMode){alert("Connectez-vous pour gérer les données officielles.");return}
 const map={student:"eleves",teacher:"enseignants",class:"classes",parent:"parents",payment:"paiements",grade:"notes",attendance:"presences"};const table=map[type];if(!table)return;
 if(type==="student"){
  if(!confirm("Retirer cet apprenant de la liste active ? Son dossier, ses notes et ses traces financières seront archivés et conservés."))return;
  const {error}=await supabaseClient.from("eleves").update({statut:"ancien"}).eq("id",id).eq("etablissement_id",activeSiteId);
  if(error){notifyError("Archivage de l'apprenant",error);return}
  await loadLiveData();showPage(document.querySelector(".sidebar nav button.active")?.dataset.page||"dashboard");alert("Apprenant archivé. Son historique est conservé.");return;
 }
 if(["grade","attendance"].includes(type)){
  if(currentProfile?.role!=="administrateur_general"){alert("Seul l’administrateur général peut archiver cet élément.");return;}
  if(!confirm("Archiver cet élément ? Il pourra être restauré depuis la corbeille."))return;
  const {error}=await supabaseClient.rpc("corbeille_archiver",{p_table:type==="grade"?"notes":"presences",p_id:Number(id)});
  if(error){notifyError("Archivage",error);return;}
  await loadLiveData();showPage("recycle-bin");return;
 }
 if(!confirm("Confirmer la suppression ? Cette opération peut être bloquée si des données y sont liées."))return;
 const {error}=await supabaseClient.from(table).delete().eq("id",id).eq("etablissement_id",activeSiteId);
 if(error){notifyError("Suppression refusée",error);return}await loadLiveData();showPage(document.querySelector(".sidebar nav button.active")?.dataset.page||"dashboard");
}

function readStudentPhoto(input){const f=input.files?.[0];if(!f)return;if(!f.type.startsWith("image/")){alert("Choisissez une image.");return;}const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>{const c=document.createElement("canvas"),scale=Math.min(1,600/Math.max(img.width,img.height));c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext("2d").drawImage(img,0,0,c.width,c.height);window.studentPhotoData=c.toDataURL("image/jpeg",0.72);};img.src=reader.result;};reader.readAsDataURL(f);}

window.login=login;
document.addEventListener("DOMContentLoaded",toggleLoginFields);
