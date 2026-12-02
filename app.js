import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./supabase-config.js";

/* =====================================================================
   LES DIVISIONS — modifie librement les textes ici
   (logo : mets l'image dans le dossier logos/ avec le nom indiqué)
   ===================================================================== */
const DIV = [
  { id: "alpha1", code: "Α-1", nom: "Alpha-1", nick: "", logo: "logos/alpha1.png",
    court: "Défense des intérêts du Conseil O5",
    mission: "La Force d'Intervention Mobile Alpha-1 a pour mission de défendre les intérêts du Conseil O5. Elle n'est déployée que sur demande directe du Conseil, pour les opérations les plus sensibles.",
    faits: [["Rôle", "Opérations sensibles pour le Conseil O5"], ["Déploiement", "Uniquement sur ordre du Conseil"], ["Rattachement", "Haut Commandement FIM"]] },
  { id: "epsilon11", code: "Ε-11", nom: "Epsilon-11", nick: "", logo: "logos/epsilon11.png",
    court: "Sécurisation et reconfinement",
    mission: "La Force d'Intervention Mobile Epsilon-11 a pour mission de sécuriser le Site-08 lors des brèches de confinement et de reconfiner les entités évadées, au plus vite et avec le moins de pertes possible.",
    faits: [["Rôle", "Brèches de confinement, reconfinement"], ["Terrain", "Intérieur du site"], ["Rattachement", "Haut Commandement FIM"]] },
  { id: "nu7", code: "Ν-7", nom: "Nu-7", nick: "« Coup de Marteau »", logo: "logos/nu7.png",
    court: "Protection face aux menaces armées",
    mission: "La Force d'Intervention Mobile Nu-7 a pour mission de protéger le Site-08 face aux menaces extérieures d'envergure : assauts armés, groupes d'intérêt hostiles, situations où la force est la seule réponse.",
    faits: [["Rôle", "Défense lourde du site"], ["Terrain", "Périmètre et extérieur"], ["Rattachement", "Haut Commandement FIM"]] },
  { id: "omega1", code: "Ω-1", nom: "Oméga-1", nick: "Bras armé du Comité d'Éthique", logo: "logos/omega1.jpg",
    court: "Application du Code d'éthique",
    mission: "La Force d'Intervention Mobile Oméga-1 agit sous mandat du Comité d'Éthique : elle intervient lorsque le Code d'éthique est violé, interpelle les responsables et protège les victimes. Ses agents sont formés par l'Académie Oméga-1.",
    faits: [["Rôle", "Interventions sous mandat du Comité d'Éthique"], ["Formation", "Académie Oméga-1"], ["Rattachement", "Haut Commandement FIM"]] }
];
/* =====================================================================
   HIÉRARCHIE DE L'ÉQUIPE (ordre d'affichage, du plus haut au plus bas)
   rangs : liste imposée [abréviation, nom] du plus haut au plus bas ; unite : il faut choisir une unité
   ===================================================================== */
const UNITES = [["alpha1","Alpha-1"],["nu7","Nu-7"],["epsilon11","Epsilon-11"],["omega1","Oméga-1"]];
const GROUPES = [
  { k: "dg",        label: "Directeur général",          seul: "Directeur général" },
  { k: "dga",       label: "Directeur général adjoint",  seul: "Directeur général adjoint" },
  { k: "sg",        label: "Secrétaire général",         seul: "Secrétaire général" },
  { k: "webadmin",  label: "Plateformes web",            seul: "Administrateur des plateformes web", sous: "Sites et bots" },
  { k: "colonel",   label: "Colonels", seul: "Colonel", unite: true },
  { k: "membre",    label: "Membres d'unité", unite: true, rangs: [
    ["LTN-C","Lieutenant-Colonel","Officiers supérieurs"],["CMD","Commandant","Officiers supérieurs"],
    ["CPT","Capitaine","Officiers subalternes"],["LTN","Lieutenant","Officiers subalternes"],["S-LTN","Sous-Lieutenant","Officiers subalternes"],
    ["MJR","Major","Sous-officiers"],["ADJ-C","Adjudant-Chef","Sous-officiers"],["ADJ","Adjudant","Sous-officiers"],["SGT-C","Sergent-Chef","Sous-officiers"],["SGT","Sergent","Sous-officiers"],
    ["CPL-C","Caporal-Chef","Hommes du rang"],["CPL","Caporal","Hommes du rang"],["1CL","Soldat de 1re classe","Hommes du rang"],["2CL","Soldat de 2e classe","Hommes du rang"]] }
];
const POSTES = GROUPES.map(g => [g.k, g.label]);
const grp = k => GROUPES.find(g => g.k === k);
const posteLabel = k => grp(k)?.label || k;
const uniteNom = u => (UNITES.find(x => x[0] === u) || ["", ""])[1];
const rangIdx = m => { const g = grp(m.poste); if (!g?.rangs) return 0; const i = g.rangs.findIndex(r => r[1] === m.rang); return i < 0 ? g.rangs.length : i; };
const rangAbbr = m => { const r = grp(m.poste)?.rangs?.find(r => r[1] === m.rang); return r ? r[0] : ""; };
// Titre affiché sous le nom
const titre = m => { const g = grp(m.poste); if (!g) return m.rang;
  const base = g.seul || m.rang || g.libre || "";
  return [base, g.unite && m.unite ? uniteNom(m.unite) : ""].filter(Boolean).join(" · "); };
// Champs du formulaire selon le poste
function champsPoste(k, m = {}, id = "") {
  const g = grp(k), a = id ? ` data-id="${esc(id)}"` : "";
  let h = "";
  if (g?.rangs) h += `<select class="fx-rang"${a} aria-label="Grade">${(m.rang && !g.rangs.some(r => r[1] === m.rang) ? [["", m.rang], ...g.rangs] : g.rangs).filter(([, n]) => rangOk(k, n) || m.rang === n).map(([ab, n]) => `<option value="${esc(n)}" ${m.rang === n ? "selected" : ""}>${ab ? esc(ab) + " · " : ""}${esc(n)}</option>`).join("")}</select>`;
  else if (g?.libre) h += `<input type="text" class="fx-rang"${a} maxlength="40" value="${esc(m.rang ?? g.libre)}" placeholder="${esc(g.libre)}" aria-label="Grade">`;
  if (g?.unite) h += `<select class="fx-unite"${a} aria-label="Unité">${UNITES.filter(([u]) => uniteOk(u) || m.unite === u).map(([u, n]) => `<option value="${u}" ${m.unite === u ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>`;
  return h;
}
const divOf = id => DIV.find(d => d.id === id);
const PRIV = ["formulaires", "historique", "gequipe", "grecru"];
const PUB = ["accueil","annonces","divisions","recrutement","conditions","equipe"];
const DEF_COND = ["Avoir un compte Roblox de plus de 100 jours", "Être sérieux, respectueux et disponible", "Connaître les bases du RP Fondation SCP", "Respecter le règlement du serveur et la hiérarchie"];

/* ---------- Outils ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const ts = t => t ? Date.parse(t) : 0;
const fmt = t => t ? new Date(t).toLocaleString("fr-BE", { day:"2-digit", month:"2-digit", year:"numeric", hour:"2-digit", minute:"2-digit" }) : "";
const banner = t => { $("banner").hidden = !t; $("bannerTxt").textContent = t || ""; };
const initial = s => (String(s || "?").trim()[0] || "?").toUpperCase();
const norm = s => String(s || "").trim().toLowerCase();
const okAvatar = u => typeof u === "string" && /^https:\/\/cdn\.discordapp\.com\/[A-Za-z0-9_./-]+$/.test(u);
const avatarHTML = (url, nom, cls = "av") => okAvatar(url) ? `<img class="${cls}" src="${esc(url)}" alt="" loading="lazy" data-ini="${esc(initial(nom))}">` : `<span class="${cls}">${esc(initial(nom))}</span>`;
// Logo de division : image si présente, sinon monogramme
const logoHTML = (d, cls = "") => `<img class="dlogo ${cls}" src="${esc(d.logo)}" alt="Logo ${esc(d.nom)}" data-ini="${esc(d.code)}">`;
document.addEventListener("error", e => { const im = e.target;
  if (im.tagName === "IMG" && im.dataset.ini != null) { const sp = document.createElement("span"); sp.className = im.className; sp.textContent = im.dataset.ini; im.replaceWith(sp); }
}, true);

/* ---------- Supabase ---------- */
const configured = !String(SUPABASE_URL).includes("COLLE_ICI");
const sb = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { flowType: "pkce", detectSessionInUrl: true, persistSession: true } }) : null;
if (!sb) banner("Le site n'est pas encore relié à Supabase : remplis le fichier supabase-config.js (voir GUIDE).");

/* ---------- État ---------- */
let me = null, myId = "", prof = null, mine = [], mySave = 0, lastUid;
let M = [], E = [], A = [], J = [], TX = [], R = null, Fm = [], Rp = [], fmLoaded = false, curForm = null, fSel = null, fEdit = null, fFilt = "attente";
// une personne peut avoir plusieurs postes (une ligne par poste) : ses droits = la somme de ses postes
const aPoste = L => mine.some(r => L.includes(r.poste));
const colUnites = () => mine.filter(r => r.poste === "colonel" && r.unite).map(r => r.unite);
// Propriétaire du site : accès total même sans poste dans l'équipe (vérifié aussi côté base de données)
const PROPRIO = "1473969413886709770";
const isOwner = () => !!myId && myId === PROPRIO;
const myName = () => prof?.nom || me?.user_metadata?.custom_claims?.global_name || me?.user_metadata?.full_name || "Administrateur";
const isF = () => isOwner() || mine.some(r => r.admin) || aPoste(["webadmin","dg","dga","sg","colonel"]);
const isSA = () => isOwner() || mine.some(r => r.admin);
const isA = () => isSA() || aPoste(["webadmin","dg","dga","sg"]);
// Chefs d'équipe : un colonel gère les membres de son unité
const isCol = () => colUnites().length > 0;
const isGest = () => isA() || isCol();
const rangSous = () => true;
// ce que je peux attribuer : poste, grade, unité
const posteOk = k => (isA() && (k !== "webadmin" || isSA())) || (isCol() && k === "membre");
const rangOk = (k, nom) => isA() || rangSous(k, nom);
const uniteOk = u => isA() || !isCol() || colUnites().includes(u);
const canTouch = m => isSA() || (!m.admin && m.discord_id !== myId && (isA()
  || (isCol() && m.poste === "membre" && colUnites().includes(m.unite))));
// formulaires : direction et admin web tout ; colonel ceux de son unité
const divsForm = () => isA() ? ["", ...DIV.map(d => d.id)] : colUnites();
const canForm = f => divsForm().includes(f?.division ?? "");

/* ---------- Navigation ---------- */
let ready = false;
function route() {
  let r = location.hash.slice(1) || "accueil";
  // Connexion Discord obligatoire pour tout le site
  document.body.classList.toggle("guest", !me);
  if (!ready) return;
  if (!me) { if (r !== "connexion" && r !== "attente") sessionStorage.setItem("fimNext", r); show("connexion"); return; }
  const next = sessionStorage.getItem("fimNext");
  if (next) { sessionStorage.removeItem("fimNext"); if (next !== r) { location.hash = next; return; } }
  if (r.startsWith("form-")) { const id = r.slice(5); if (id !== curForm) pfSig = ""; curForm = id; show("form"); renderPublicForm(); return; }
  if (r.startsWith("div-") && $(r)) { show("divisions", r); return; }
  if (![...PUB,"connexion","attente",...PRIV].includes(r)) r = "accueil";
  if (PRIV.includes(r) && !isF()) r = me ? "attente" : "connexion";
  if ((r === "gequipe" && !isGest()) || (r === "grecru" && !isA())) r = "formulaires";
  if (r === "connexion" && me) r = isF() ? "formulaires" : "accueil";
  if (r === "attente" && !me) r = "connexion";
  show(r);
}
function show(r, sub) {
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("on", v.id === "v-" + r));
  const cur = sub || r;
  document.querySelectorAll("nav a").forEach(a => { if (a.dataset.r === cur) a.setAttribute("aria-current","page"); else a.removeAttribute("aria-current"); });
  if (r === "divisions") { document.querySelectorAll(".dsec").forEach(d => d.hidden = d.id !== sub); $("divIndex").hidden = !!sub; $("divBack").hidden = !sub;
    document.querySelector("#v-divisions .pagehead").hidden = !!sub; }
  if ($("txFab")) $("txFab").hidden = !isA() || !PUB.includes(r);
  if ($("cmdMenu")) { $("cmdMenu").open = false; $("cmdMenu").classList.toggle("cur", ["formulaires","gequipe","grecru","historique"].includes(r)); }
  window.scrollTo(0, 0);
}
addEventListener("hashchange", route);
document.addEventListener("click", e => { const m = $("cmdMenu"); if (m?.open && !m.contains(e.target)) m.open = false; });

/* ---------- Pages statiques construites depuis DIV ---------- */
function renderStatic() {
  $("heroGrid").innerHTML = DIV.map(d => `<a href="#div-${d.id}">${logoHTML(d)}<span>${esc(d.nom)}</span></a>`).join("");
  $("orgRow").innerHTML = DIV.map(d => `<a href="#div-${d.id}">${logoHTML(d, "md")}<b>${esc(d.nom)}</b><span>${esc(d.court)}</span></a>`).join("");
  $("divIdx").innerHTML = DIV.map(d => `<a class="dcard" href="#div-${d.id}">${logoHTML(d)}<span class="dc-t"><b>${esc(d.nom)}</b><span>${esc(d.court)}</span></span><span class="dc-s" id="hs-${d.id}"></span></a>`).join("");
  $("divJump").innerHTML = DIV.map(d => `<a class="btn sm light" href="#div-${d.id}">${esc(d.nom)}</a>`).join("");
  $("divList").innerHTML = DIV.map(d => `<section class="dsec" id="div-${d.id}"><div class="wrap dsec-in">
    <div>${logoHTML(d, "xl")}</div>
    <div><h2>${esc(d.nom)}</h2>${d.nick ? `<p class="nick">${esc(d.nick)}</p>` : ""}
      <p class="lead">${esc(d.mission)}</p>
      <dl class="facts">${d.faits.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}<div><dt>Recrutement</dt><dd id="st-${d.id}">…</dd></div></dl>
      <div class="row mt" id="cta-${d.id}"></div>
    </div></div></section>`).join("");
  $("aDiv").innerHTML = `<option value="">Haut Commandement</option>` + DIV.map(d => `<option value="${d.id}">${esc(d.nom)}</option>`).join("");
  $("tPoste").innerHTML = POSTES.map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join("");
  $("tChamps").innerHTML = champsPoste($("tPoste").value);
  $("rRows").innerHTML = DIV.map(d => `<div class="rrow"><b>${esc(d.nom)}</b><label class="chk"><input type="checkbox" data-ro="${d.id}"> Ouvert</label>
    <input type="url" data-rl="${d.id}" placeholder="Lien Postuler (https://…)" aria-label="Lien de candidature ${esc(d.nom)}"><input type="text" data-rm="${d.id}" maxlength="140" placeholder="Message (facultatif)" aria-label="Message ${esc(d.nom)}"></div>`).join("");
}

/* ---------- Connexion Discord ---------- */
$("okPriv").onchange = () => { $("discordBtn").disabled = !$("okPriv").checked; };
$("discordBtn").onclick = async () => {
  if (!sb) { $("authMsg").textContent = "Le site n'est pas encore configuré."; return; }
  const { error } = await sb.auth.signInWithOAuth({ provider: "discord", options: { redirectTo: location.origin + location.pathname } });
  if (error) $("authMsg").textContent = "Connexion impossible : " + error.message;
};
const logout = async () => { await sb?.auth.signOut(); location.hash = "accueil"; };
$("logout2").onclick = logout;
$("copyId").onclick = async () => { try { await navigator.clipboard.writeText(myId); $("copyId").textContent = "Copié"; } catch { $("copyId").textContent = "Sélectionne-le"; } };
function discordIdOf(u) { const i = (u?.identities || []).find(x => x.provider === "discord"); return i?.identity_data?.provider_id || i?.id || u?.user_metadata?.provider_id || ""; }
async function setUser(u) {
  me = u || null; myId = me ? discordIdOf(me) : ""; prof = null; mine = [];
  if (me) {
    const { data } = await sb.from("fim_membres").select("nom,poste,rang,unite,admin").eq("discord_id", myId);
    if (data?.length) {
      const ord = p => GROUPES.findIndex(g => g.k === p);
      mine = data.slice().sort((a, b) => ord(a.poste) - ord(b.poste) || rangIdx(a) - rangIdx(b)); prof = mine[0];
      const url = me.user_metadata?.avatar_url || "";
      if (okAvatar(url)) sb.rpc("fim_sync_avatar", { p_url: url }).then(() => loaders.equipe());
    }
  }
  $("myId").textContent = myId || "introuvable";
  renderWho(); renderRecru(); renderAnn();
  if (isF()) await Promise.all([loaders.membres(), loaders.journal(), loaders.formulaires(), loaders.reponses(), loaders.bot()]);
  else { M = []; J = []; Rp = []; BA = []; fSel = null; fEdit = null; if (sb) loaders.formulaires(); }
  if (me) { loaders.site(); loaders.annonces(); loaders.equipe(); loaders.textes(); }
  renderTeam(); ready = true; route();
}
function renderWho() {
  document.body.classList.toggle("auth", isF()); if (!isA()) editTx = false; renderBlocs();
  $("rAdmin").hidden = !isA(); $("annNewRow").hidden = !isA(); if (!isA()) $("annForm").hidden = true;
  $("navGEq").hidden = !isGest(); $("navGRe").hidden = !isA(); $("teamAdmin").hidden = !isGest(); $("fNew").hidden = !divsForm().length;
  const pk = POSTES.filter(([k]) => posteOk(k)); $("tPoste").innerHTML = pk.map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join("");
  if (pk.length) $("tChamps").innerHTML = champsPoste(pk[0][0], defauts(pk[0][0]));
  if (!me) { $("who").innerHTML = `<a class="btn sm light" href="#connexion">Espace FIM</a>`; return; }
  const name = prof?.nom || me.user_metadata?.full_name || "Connecté";
  $("who").innerHTML = `${avatarHTML(me.user_metadata?.avatar_url, name, "who-av")}<span>${esc(name)}${prof ? " · " + esc(mine.map(titre).join(" / ")) : isOwner() ? " · Administrateur du site" : ""}</span><button class="btn sm light" type="button" id="logout">Déconnexion</button>`;
  $("logout").onclick = logout;
}

/* ---------- Chargement ---------- */
const loaders = {
  membres:  async () => { if (isF()) { const { data, error } = await sb.from("fim_membres").select("*"); if (!error) M = data; } await loaders.equipe(); },
  equipe:   async () => { const { data, error } = await sb.from("fim_equipe_publique").select("*"); if (!error) E = data; renderTeam(); },
  site:     async () => { const { data } = await sb.from("fim_site").select("*").eq("id", "recrutement").maybeSingle(); R = data?.data || {}; renderRecru(); },
  annonces: async () => { const { data, error } = await sb.from("fim_annonces").select("*").order("at", { ascending:false }).limit(20); if (!error) A = data; renderAnn(); },
  journal:  async () => { if (!isF()) return; const { data, error } = await sb.from("fim_journal").select("*").order("at", { ascending:false }).limit(300); if (!error) J = data; renderLog(); },
  formulaires: async () => { const { data, error } = await sb.from("fim_formulaires").select("*").order("at", { ascending:false }); if (!error) { Fm = data; fmLoaded = true; } renderPubForms(); renderForms(); if (curForm && location.hash.startsWith("#form-")) renderPublicForm(); },
  reponses: async () => { if (!isF()) return; const { data, error } = await sb.from("fim_reponses").select("*").order("at", { ascending:false }); if (!error) Rp = data; renderForms(); },
  bot:      async () => { if (!isF()) return; const { data, error } = await sb.from("fim_bot_actions").select("*").order("at", { ascending:false }).limit(500); if (!error) { BA = data; if (!fEdit && fSel) renderForms(); } },
  textes:   async () => { const { data } = await sb.from("fim_site").select("*").eq("id", "textes").maybeSingle(); TX = data?.data?.blocs || []; renderBlocs(); }
};
const TABLE = { fim_membres: "membres", fim_annonces: "annonces", fim_journal: "journal", fim_formulaires: "formulaires", fim_reponses: "reponses", fim_bot_actions: "bot" };
const pending = {};
function refetch(t, k2) { const k = k2 || TABLE[t]; if (!k) return; clearTimeout(pending[k]); pending[k] = setTimeout(() => loaders[k](), 150); }
// Prévenir le formateur de chaque changement fait par quelqu'un d'autre
function onChange(p) {
  const t = p.table, n = p.new || {};
  if (t === "fim_site") return refetch(t, n.id === "textes" || p.old?.id === "textes" ? "textes" : "site");
  refetch(t);
  if (!isF()) return;
  const f = Fm.find(x => x.id === (n.form || n.id));
  if (t === "fim_reponses" && p.eventType === "INSERT") toast(`Nouvelle réponse à « ${f?.titre || "un formulaire"} »`);
  if (t === "fim_reponses" && p.eventType === "UPDATE" && n.traite_par && n.traite_par !== myId && n.statut !== "attente" && Date.now() - ts(n.traite_at) < 15000)
    toast(`${n.traite_nom || "Quelqu'un"} a ${{ accepte: "accepté", refuse: "refusé", traite: "traité" }[n.statut]} ${f ? nomRep(f, n) : "une réponse"}`);
  if (t === "fim_formulaires" && p.eventType === "UPDATE" && fEdit && fEdit.id === n.id && Date.now() - mySave > 4000) { fRemote = true; renderBuilder(); toast("Ce formulaire vient d'être modifié par quelqu'un d'autre."); }
  if (t === "fim_bot_actions" && p.eventType === "UPDATE" && n.statut === "erreur" && n.par === myId) toast("Le bot n'a pas pu tout faire : " + (n.resultat || "erreur"), true);
}
function toast(txt, bad) { const el = document.createElement("div"); el.className = "toast" + (bad ? " bad" : ""); el.textContent = txt; $("toasts").append(el); setTimeout(() => el.classList.add("out"), 5200); setTimeout(() => el.remove(), 5600); }
async function log(texte) { try { await sb.from("fim_journal").insert({ texte, par: myId, par_nom: myName() }); } catch {} }

/* ---------- Recrutement par division ---------- */
const recOf = id => (R?.divisions || {})[id] || {};
const isOpen = id => !!recOf(id).ouvert;
const linkOk = l => typeof l === "string" && /^https:\/\//.test(l);
function postuler(d, cls = "btn sm p") {
  const r = recOf(d.id); if (!r.ouvert || !linkOk(r.lien)) return "";
  return `<a class="${cls}" href="${esc(r.lien)}"${r.lien.startsWith(location.origin) ? "" : ' target="_blank" rel="noopener"'}>Postuler à ${esc(d.nom)}</a>`;
}
function renderRecru() {
  if (R == null) return; renderHome();
  const open = DIV.filter(d => isOpen(d.id));
  $("recStrip").innerHTML = `<b>Recrutements</b>` + DIV.map(d => `<a class="pill ${isOpen(d.id) ? "open" : ""}" href="#div-${d.id}"><i></i>${esc(d.nom)} · ${isOpen(d.id) ? "ouvert" : "fermé"}</a>`).join("")
    + (open.length ? `<a class="btn sm p" href="#recrutement" style="margin-left:auto">Postuler</a>` : "");
  $("recGrid").innerHTML = DIV.map(d => { const r = recOf(d.id);
    return `<div class="reccard">${logoHTML(d, "md")}<div><h3>${esc(d.nom)}</h3>
      <p><span class="pill ${r.ouvert ? "open" : ""}"><i></i>${r.ouvert ? "Recrutement ouvert" : "Recrutement fermé"}</span></p>
      <p>${esc(r.message || (r.ouvert ? "Les candidatures sont ouvertes." : "Les prochaines dates seront annoncées sur le Discord."))}</p>
      ${postuler(d) ? `<div class="row">${postuler(d)}</div>` : ""}</div></div>`; }).join("");
  DIV.forEach(d => { const hs = $("hs-" + d.id); if (hs) hs.innerHTML = `<span class="pill ${isOpen(d.id) ? "open" : ""}"><i></i>${isOpen(d.id) ? "Recrute" : "Fermé"}</span>`; });
  DIV.forEach(d => { const st = $("st-" + d.id), cta = $("cta-" + d.id);
    if (st) st.innerHTML = isOpen(d.id) ? `<span class="pill open"><i></i>Ouvert</span>` : `<span class="pill"><i></i>Fermé</span>`;
    if (cta) cta.innerHTML = postuler(d, "btn p"); });
  const cond = R?.conditions ? R.conditions.split("\n").map(s => s.trim()).filter(Boolean) : DEF_COND;
  $("rCond").innerHTML = `<ul>${cond.map(c => `<li>${esc(c)}</li>`).join("")}</ul>`;
  if (isA() && !document.activeElement?.closest("#rForm")) {
    DIV.forEach(d => { const r = recOf(d.id);
      document.querySelector(`[data-ro="${d.id}"]`).checked = !!r.ouvert;
      document.querySelector(`[data-rl="${d.id}"]`).value = r.lien || "";
      document.querySelector(`[data-rm="${d.id}"]`).value = r.message || ""; });
    $("rCondIn").value = R.conditions ?? DEF_COND.join("\n");
  }
}
$("rForm").onsubmit = async e => { e.preventDefault(); if (!isA()) return;
  const divisions = {};
  for (const d of DIV) {
    const lien = document.querySelector(`[data-rl="${d.id}"]`).value.trim();
    if (lien && !linkOk(lien)) { $("rSaved").textContent = `Le lien de ${d.nom} doit commencer par https://`; return; }
    divisions[d.id] = { ouvert: document.querySelector(`[data-ro="${d.id}"]`).checked, lien, message: document.querySelector(`[data-rm="${d.id}"]`).value.trim() };
  }
  const before = R?.divisions || {};
  const data = { divisions, conditions: $("rCondIn").value.trim(), majPar: myName() };
  const { error } = await sb.from("fim_site").upsert({ id: "recrutement", data, updated_at: new Date().toISOString() });
  if (error) { $("rSaved").textContent = "Échec de l'enregistrement."; return; }
  $("rSaved").textContent = "Enregistré."; R = data; renderRecru();
  const changes = DIV.filter(d => !!before[d.id]?.ouvert !== divisions[d.id].ouvert).map(d => `${divisions[d.id].ouvert ? "ouvert" : "fermé"} ${d.nom}`);
  log(changes.length ? "a " + changes.join(", ") : "a modifié les infos de recrutement");
};

/* ---------- Annonces ---------- */
function renderAnn() { renderHome();
  if (!sb) { $("annonces").innerHTML = `<div class="empty">Aucune annonce.</div>`; return; }
  $("annonces").innerHTML = A.length ? A.map(a => `<article class="ann"><h3>${esc(a.titre)}</h3><time><span class="divtag">${esc(a.division ? divOf(a.division)?.nom || "" : "Haut Commandement")}</span>${esc(fmt(a.at))}${a.par_nom ? " · " + esc(a.par_nom) : ""}</time><p>${esc(a.texte)}</p>${isA() ? `<div class="row"><button class="btn ghost sm" type="button" data-ann="${esc(a.id)}">Supprimer</button></div>` : ""}</article>`).join("") : `<div class="empty">Aucune annonce pour le moment.</div>`;
}
$("annForm").onsubmit = async e => { e.preventDefault(); if (!isA()) return;
  const titre = $("aTitre").value.trim(), texte = $("aTxt").value.trim(), division = $("aDiv").value; if (!titre || !texte) return;
  const { error } = await sb.from("fim_annonces").insert({ titre, texte, division, par_nom: myName() });
  if (error) { banner("Publication impossible."); return; }
  $("aTitre").value = ""; $("aTxt").value = ""; $("annForm").hidden = true; loaders.annonces(); log(`a publié l'annonce « ${titre} »`);
};
$("annNew").onclick = () => { $("annForm").hidden = !$("annForm").hidden; if (!$("annForm").hidden) $("aTitre").focus(); };
// Accueil : juste l'essentiel
function renderHome() {
  const open = DIV.filter(d => isOpen(d.id)), forms = Fm.filter(f => f.ouvert), last = A[0];
  $("homeInfo").innerHTML = [
    `<li><span>Recrutement</span><a href="#recrutement">${open.length ? esc(open.map(d => d.nom).join(", ")) + (open.length > 1 ? " recrutent" : " recrute") : "Aucune division ne recrute pour le moment"}</a></li>`,
    forms.length ? `<li><span>Formulaire${forms.length > 1 ? "s" : ""}</span><a href="#form-${esc(forms[0].id)}">${esc(forms[0].titre)}${forms.length > 1 ? ` et ${forms.length - 1} autre${forms.length > 2 ? "s" : ""}` : ""}</a></li>` : "",
    last ? `<li><span>Dernière annonce</span><a href="#annonces">${esc(last.titre)}</a></li>` : ""
  ].join("");
}
$("annonces").onclick = e => { const b = e.target.closest("[data-ann]"); if (!b || !isA()) return;
  ask("Supprimer cette annonce ?", "Elle ne sera plus visible sur le site.", async () => { await sb.from("fim_annonces").delete().eq("id", b.dataset.ann); loaders.annonces(); }, "", "Supprimer"); };

/* ---------- Équipe ---------- */
function renderTeam() {
  if (!sb) { $("team").innerHTML = `<div class="empty">L'équipe s'affichera une fois Supabase configuré.</div>`; return; }
  const top = ["dg","dga","sg"];
  const card = (m, g) => { const d = g.unite && m.unite ? divOf(m.unite) : null, ab = rangAbbr(m);
    return `<div class="member ${top.includes(g.k) ? "top" : ""}">${avatarHTML(m.avatar, m.nom)}<div><b>${esc(m.nom)}</b><span>${ab ? `<em class="ab">${esc(ab)}</em> ` : ""}${esc(titre(m))}</span>${m.roblox ? `<span>Roblox : ${esc(m.roblox)}</span>` : ""}</div>${d ? logoHTML(d, "sm") : ""}</div>`; };
  const dir = top.flatMap(k => E.filter(m => m.poste === k).map(m => card(m, grp(k))));
  $("team").innerHTML = `<div class="tgroup"><h3>Direction de la FIM</h3><div class="tgrid">${dir.join("") || `<div class="empty">Aucun membre pour l'instant.</div>`}</div></div>` + GROUPES.filter(g => !top.includes(g.k)).map(g => {
    const L = E.filter(m => m.poste === g.k).sort((a, b) => rangIdx(a) - rangIdx(b) || (a.unite || "").localeCompare(b.unite || "") || ts(a.created_at) - ts(b.created_at));
    let cat = "";
    const cards = L.length ? L.map(m => { const c = g.rangs?.[rangIdx(m)]?.[2] || (g.rangs ? "Autres" : "");
        const h = c && c !== cat && g.k === "membre" ? `<div class="tcat">${esc(c)}</div>` : ""; cat = c; return h + card(m, g); }).join("")
      : `<div class="empty">Aucun membre pour l'instant.</div>`;
    return `<div class="tgroup"><h3>${esc(g.label)}${g.sous ? ` <small>${esc(g.sous)}</small>` : ""} <small>${L.length}</small></h3><div class="tgrid">${cards}</div></div>`;
  }).join("");
  if (!isGest()) return;
  const order = p => GROUPES.findIndex(x => x.k === p);
  const L = M.filter(m => isA() || m.discord_id === myId || canTouch(m)).sort((a, b) => order(a.poste) - order(b.poste) || rangIdx(a) - rangIdx(b) || a.nom.localeCompare(b.nom));
  $("mTable").innerHTML = `<thead><tr><th>Nom</th><th>ID Discord</th><th>Poste</th><th>Grade / unité</th><th>Admin du site</th><th></th></tr></thead><tbody>${L.map(m => { const t = canTouch(m); return `<tr>
    <td><span class="mrow">${avatarHTML(m.avatar, m.nom, "av sm")}${t ? `<input type="text" class="fx-nom" data-id="${esc(m.id)}" value="${esc(m.nom)}" maxlength="40" aria-label="Matricule de ${esc(m.nom)}">` : `<b>${esc(m.nom)}</b>`}${m.discord_id === myId ? " <small>(toi)</small>" : ""}</span></td><td><code>${esc(m.discord_id)}</code></td>
    <td>${t ? `<select data-poste="${esc(m.id)}" aria-label="Poste de ${esc(m.nom)}">${POSTES.filter(([k]) => posteOk(k) || m.poste === k).map(([k, l]) => `<option value="${k}" ${m.poste === k ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>` : esc(posteLabel(m.poste))}</td>
    <td><div class="fx">${t ? champsPoste(m.poste, m, m.id) : esc(titre(m))}</div></td>
    <td>${isSA() && m.discord_id !== myId ? `<label class="chk"><input type="checkbox" data-adm="${esc(m.discord_id)}" ${m.admin ? "checked" : ""}> Admin</label>` : (m.admin ? "Oui" : "")}</td>
    <td>${t ? `<button class="btn ghost sm" type="button" data-rm="${esc(m.id)}">Retirer</button>` : ""}</td></tr>`; }).join("")}</tbody>`;
}
// valeurs par défaut quand on change de poste
const defauts = k => { const g = grp(k); return { rang: g?.rangs ? g.rangs[g.rangs.length - 1][1] : (g?.libre || ""), unite: g?.unite ? (isCol() && !isA() ? colUnites()[0] : UNITES[0][0]) : "" }; };
$("tId").addEventListener("input", () => { const n = M.filter(x => x.discord_id === $("tId").value.trim());
  $("teamMsg").textContent = n.length ? `Cette personne a déjà ${n.length > 1 ? "des postes" : "un poste"} (${n.map(x => x.nom + " : " + titre(x)).join(", ")}). Donne-lui un matricule propre à ce nouveau poste.` : ""; });
$("tPoste").onchange = () => { $("tChamps").innerHTML = champsPoste($("tPoste").value, defauts($("tPoste").value)); };
$("teamForm").onsubmit = async e => { e.preventDefault(); if (!isGest()) return;
  const poste = $("tPoste").value, g = grp(poste), box = $("tChamps");
  const m = { discord_id: $("tId").value.trim(), nom: $("tNom").value.trim(), poste,
    rang: (box.querySelector(".fx-rang")?.value || "").trim(), unite: box.querySelector(".fx-unite")?.value || "" };
  if (!g.rangs && !g.libre) m.rang = "";
  if (!posteOk(poste) || !rangOk(poste, m.rang) || !uniteOk(m.unite)) { $("teamMsg").textContent = "Tu ne peux pas ajouter quelqu'un à ce poste ou ce grade."; return; }
  if (!/^[0-9]{15,21}$/.test(m.discord_id)) { $("teamMsg").textContent = "L'ID Discord doit contenir uniquement des chiffres (15 à 21)."; return; }
  const { error } = await sb.from("fim_membres").insert(m);
  if (error) { $("teamMsg").textContent = error.code === "23505" ? "Cette personne a déjà ce poste dans cette unité. Pour lui donner un autre poste, choisis un poste différent." : "Ajout impossible (droits insuffisants ?)."; return; }
  $("teamMsg").textContent = ""; ["tId","tNom"].forEach(i => $(i).value = "");
  loaders.membres(); log(`a ajouté ${m.nom} (${titre(m)})`);
};
$("mTable").addEventListener("change", async e => {
  const a = e.target.closest("[data-adm]"), s = e.target.closest("[data-poste]"), f = e.target.closest(".fx-rang, .fx-unite, .fx-nom");
  const id = a?.dataset.adm || s?.dataset.poste || f?.dataset.id; if (!id) return; const m = a ? M.find(x => x.discord_id === id) : M.find(x => x.id === id);
  let upd, msg;
  if (a && isSA()) { upd = { admin: a.checked }; msg = a.checked ? `a nommé ${m?.nom} admin du site` : `a retiré les droits d'admin à ${m?.nom}`; }
  else if (s && canTouch(m) && posteOk(s.value)) { upd = { poste: s.value, ...defauts(s.value) }; msg = `a passé ${m?.nom} en ${posteLabel(s.value)}`; }
  else if (f && canTouch(m) && f.classList.contains("fx-nom")) { const v = f.value.trim().slice(0, 40); if (!v) { f.value = m.nom; return; } upd = { nom: v }; msg = `a renommé ${m?.nom} en ${v}`; }
  else if (f && canTouch(m)) { upd = f.classList.contains("fx-rang") ? { rang: f.value.trim().slice(0, 40) } : { unite: f.value }; msg = `a modifié ${m?.nom} : ${f.value}`; }
  else return;
  const { error } = await sb.from("fim_membres").update(upd).eq(a ? "discord_id" : "id", id);
  if (error) banner("Modification impossible."); else log(msg);
  loaders.membres();
});
$("mTable").addEventListener("click", e => { const b = e.target.closest("[data-rm]"); if (!b) return;
  const m = M.find(x => x.id === b.dataset.rm); if (!m || !canTouch(m)) return;
  const autres = M.filter(x => x.discord_id === m.discord_id && x.id !== m.id).length;
  ask(`Retirer ${m?.nom || "ce membre"} de ce poste ?`, autres ? `Il perd le poste « ${titre(m)} » mais garde ses ${autres} autre(s) poste(s).` : "Il perdra immédiatement l'accès à l'espace FIM.", async () => {
    const { error } = await sb.from("fim_membres").delete().eq("id", m.id); if (error) throw error;
    log(`a retiré ${m?.nom || "un membre"} du poste ${titre(m)}`); loaders.membres(); }, "", "Retirer"); });

/* ---------- Formulaires ---------- */
const QTYPES = [["court","Réponse courte"],["long","Paragraphe"],["nombre","Nombre"],["choix","Choix unique"],["cases","Cases à cocher"],["roblox","Pseudo Roblox"],["discord","Pseudo Discord"]];
const isQ = q => q.type !== "texte" && q.type !== "page";
const isChoix = q => q.type === "choix" || q.type === "cases";
const qid = () => "q" + Math.random().toString(36).slice(2, 8);
const formUrl = id => location.origin + location.pathname + "#form-" + id;
const TPL = () => [
  { id: qid(), type: "texte", label: "Avant de commencer", aide: "Réponds sérieusement et avec tes propres mots. Toute réponse copiée ou bâclée sera refusée." },
  { id: qid(), label: "Pseudo Roblox", type: "roblox", requis: true, options: [] },
  { id: qid(), label: "Pseudo Discord", type: "discord", requis: true, options: [] },
  { id: qid(), label: "Quelles sont tes disponibilités ?", type: "long", requis: true, options: [] },
  { id: qid(), type: "page", label: "Motivation" },
  { id: qid(), label: "As-tu déjà de l'expérience en RP Fondation SCP ? Laquelle ?", type: "long", requis: false, options: [] },
  { id: qid(), label: "Pourquoi cette division ?", type: "long", requis: true, options: [], points: 10 },
  { id: qid(), label: "Règlement", type: "cases", requis: true, options: ["J'ai lu et j'accepte le règlement"] }
];
const MSG_DEF = {
  accepte: "Bonjour {pseudo},\n\nTa candidature « {formulaire} » a été **acceptée**. Bienvenue dans le processus de formation {division} !\n\nLa suite se passe sur le serveur de l'académie.",
  refuse: "Bonjour {pseudo},\n\nTa candidature « {formulaire} » n'a pas été retenue.{motif}\n\nTu pourras retenter ta chance lors d'une prochaine session de recrutement.",
  traite: "Bonjour {pseudo},\n\nTa réponse au formulaire « {formulaire} » a bien été traitée."
};
const ST = { attente: ["À traiter", "run"], accepte: ["Acceptée", "ok"], refuse: ["Refusée", "bad"], traite: ["Traitée", "lock"] };
const answerOf = (f, r, type) => { const q = (f?.questions || []).find(q => q.type === type); return q ? String(r.data?.[q.id] ?? "").trim() : ""; };
const formDiv = f => f.division ? divOf(f.division)?.nom || "" : "";
const nomRep = (f, r) => answerOf(f, r, "roblox") || r.auteur_nom || answerOf(f, r, "discord") || "Réponse";
// texte riche très simple : **gras**, *italique*, [lien](https://…), listes "- ", retours à la ligne
function rich(s) {
  const lines = esc(s).split("\n"); let out = "", ul = false;
  for (const l of lines) {
    const li = /^\s*-\s+/.test(l);
    if (li && !ul) { out += "<ul>"; ul = true; } else if (!li && ul) { out += "</ul>"; ul = false; }
    let t = (li ? l.replace(/^\s*-\s+/, "") : l)
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, "$1<i>$2</i>")
      .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    out += li ? `<li>${t}</li>` : (t.trim() ? `<p>${t}</p>` : "");
  }
  return out + (ul ? "</ul>" : "");
}
// découpe en pages : chaque élément "page" ouvre une nouvelle page
function pagesOf(f) {
  const P = [{ titre: "", items: [] }];
  for (const q of f.questions || []) { if (q.type === "page") P.push({ titre: q.label || "", aide: q.aide || "", items: [] }); else P[P.length - 1].items.push(q); }
  return P.filter((p, i) => i === 0 ? p.items.length || P.length === 1 : true);
}
// points : choix avec bonne(s) réponse(s) = automatique, le reste = noté par le formateur
const bonne = (q, v) => { const a = (Array.isArray(v) ? v : v ? [v] : []).slice().sort(), b = (q.bonnes || []).slice().sort(); return a.length === b.length && a.every((x, i) => x === b[i]); };
const auto = q => isChoix(q) && (q.bonnes || []).length > 0;
function scoreOf(f, r) {
  let tot = 0, max = 0, manque = 0;
  for (const q of f.questions || []) { const p = +q.points || 0; if (!isQ(q) || p <= 0) continue; max += p;
    if (auto(q)) { if (bonne(q, r.data?.[q.id])) tot += p; }
    else { const n = r.notes?.[q.id]; if (n == null || n === "") manque++; else tot += Math.min(p, Math.max(0, +n || 0)); } }
  if (!max) return null;
  const pct = Math.round(tot / max * 100), seuil = +f.reglages?.seuil || 0;
  return { tot, max, pct, manque, seuil, ok: seuil ? pct >= seuil : null };
}
const scoreHTML = s => !s ? "" : `<span class="score ${s.manque ? "" : s.ok === true ? "ok" : s.ok === false ? "bad" : ""}" title="${s.manque ? s.manque + " question(s) à noter" : ""}">${+s.tot.toFixed(1)}/${s.max} · ${s.pct} %${s.manque ? " · à noter" : s.ok === true ? " · réussi" : s.ok === false ? " · échoué" : ""}</span>`;

/* ----- Formulaire public (avec pages et brouillon) ----- */
let pfPage = 0, pfSig = "";
const draftKey = id => "fim_brouillon_rep_" + id;
function readDraft(id) { try { return JSON.parse(localStorage.getItem(draftKey(id)) || "{}"); } catch { return {}; } }
function saveDraft() { const form = $("pf"); if (!form) return; const fd = new FormData(form), d = { _page: pfPage };
  for (const k of new Set(fd.keys())) if (k !== "site_web") { const v = fd.getAll(k); d[k] = v.length > 1 || form.querySelector(`input[type=checkbox][name="${CSS.escape(k)}"]`) ? v : v[0]; }
  try { localStorage.setItem(draftKey(curForm), JSON.stringify(d)); } catch {} }
function renderPubForms() { renderHome();
  const open = Fm.filter(f => f.ouvert);
  $("homeForms").hidden = !open.length; $("pubFormsSec").hidden = !open.length;
  $("homeForms").innerHTML = open.length ? `<div class="wrap"><span>Formulaire${open.length > 1 ? "s" : ""} ouvert${open.length > 1 ? "s" : ""} :</span>${open.map(f => `<a class="btn sm light" href="#form-${esc(f.id)}">${esc(f.titre)}</a>`).join("")}</div>` : "";
  $("pubForms").innerHTML = open.map(f => `<a class="flink" href="#form-${esc(f.id)}"><div><b>${esc(f.titre)}</b><span>${esc([formDiv(f), (f.description || "").split("\n")[0].replace(/\*+|\[|\]\([^)]*\)/g, "").slice(0, 120)].filter(Boolean).join(" · "))}</span></div><span class="btn sm light">Remplir</span></a>`).join("");
}
function renderPublicForm(force) {
  const f = Fm.find(x => x.id === curForm);
  const sig = f ? JSON.stringify([f.id, f.ouvert, f.questions, f.titre, f.description]) : String(fmLoaded);
  if (!force && sig === pfSig && $("pf")) return;          // rien n'a changé : on ne touche pas à ce qui est en cours de saisie
  if ($("pf")) saveDraft();
  pfSig = sig;
  if (!fmLoaded) { $("pfBody").innerHTML = `<div class="empty">Chargement…</div>`; return; }
  if (!f) { $("pfTitre").textContent = "Formulaire introuvable"; $("pfDesc").innerHTML = ""; $("pfBody").innerHTML = `<p class="lead">Ce formulaire est fermé ou n'existe plus.</p><div class="row mt"><a class="btn light" href="#accueil">Retour à l'accueil</a></div>`; return; }
  $("pfTitre").textContent = f.titre; $("pfDesc").innerHTML = (formDiv(f) ? `<span class="divtag">${esc(formDiv(f))}</span>` : "") + rich(f.description || "");
  if (!f.ouvert && !isF()) { $("pfBody").innerHTML = `<p class="lead">Ce formulaire est actuellement fermé.</p>`; return; }
  let sent = false; try { sent = localStorage.getItem("fim_sent_" + f.id) === "1"; } catch {}
  if (sent) { $("pfBody").innerHTML = `<div class="panel thanks"><h2>Merci !</h2><p class="lead" style="margin:0 auto">Ta réponse a bien été envoyée. Tu recevras la décision en message privé sur Discord.</p><div class="row mt" style="justify-content:center"><button class="btn ghost" type="button" id="pfAgain">Envoyer une autre réponse</button></div></div>`; return; }
  const P = pagesOf(f), draft = readDraft(f.id);
  pfPage = Math.min(Math.max(0, draft._page || 0), P.length - 1);
  const field = q => {
    const req = q.requis ? ` <span class="req">*</span>` : "", n = esc(q.id), aide = q.aide ? `<span class="hint">${esc(q.aide)}</span>` : "";
    if (q.type === "texte") return `<div class="tblock">${q.label ? `<h3>${esc(q.label)}</h3>` : ""}${rich(q.aide || "")}</div>`;
    if (q.type === "long") return `<div class="q"><label for="${n}">${esc(q.label)}${req}${aide}</label><textarea id="${n}" name="${n}" maxlength="1500"></textarea></div>`;
    if (isChoix(q)) return `<fieldset class="q"><legend class="ql">${esc(q.label)}${req}${aide}</legend><div class="opts">${(q.options || []).map(o => `<label class="chk"><input type="${q.type === "choix" ? "radio" : "checkbox"}" name="${n}" value="${esc(o)}"> ${esc(o)}</label>`).join("")}</div></fieldset>`;
    const hint = aide || (q.type === "roblox" ? `<span class="hint">Ton nom d'utilisateur Roblox exact.</span>` : q.type === "discord" ? `<span class="hint">Pour qu'on puisse te contacter.</span>` : "");
    return `<div class="q"><label for="${n}">${esc(q.label)}${req}${hint}</label><input type="${q.type === "nombre" ? "number" : "text"}" id="${n}" name="${n}" maxlength="${q.type === "roblox" ? 20 : 200}" autocomplete="off"></div>`;
  };
  const multi = P.length > 1;
  $("pfBody").innerHTML = `<form class="pform" id="pf" novalidate>${!f.ouvert ? `<p class="note">Aperçu : ce formulaire est fermé au public.</p>` : ""}
    ${multi ? `<div class="pfsteps"><div class="stepbar"><i style="width:${(pfPage + 1) / P.length * 100}%"></i></div><span id="pfStep">Page ${pfPage + 1} sur ${P.length}</span></div>` : ""}
    ${P.map((p, i) => `<div class="fpage" data-p="${i}" ${i === pfPage ? "" : "hidden"}>${p.titre || p.aide ? `<div class="phead">${p.titre ? `<h2>${esc(p.titre)}</h2>` : ""}${rich(p.aide || "")}</div>` : ""}${p.items.map(field).join("")}</div>`).join("")}
    <div class="hp" aria-hidden="true"><label>Ne pas remplir<input type="text" name="site_web" tabindex="-1" autocomplete="off"></label></div>
    <p class="msg" id="pfMsg"></p>
    <div class="row mt pnav"><button class="btn ghost" type="button" id="pfPrev" ${pfPage ? "" : "hidden"}>Précédent</button><button class="btn p" type="button" id="pfNext" ${pfPage < P.length - 1 ? "" : "hidden"}>Suivant</button><button class="btn p" type="submit" id="pfBtn" ${pfPage === P.length - 1 ? "" : "hidden"} ${f.ouvert ? "" : "disabled"}>Envoyer</button></div>
    <p class="note">Tes réponses sont gardées sur cet appareil tant que tu n'as pas envoyé. Elles ne sont visibles que par le commandement.</p></form>`;
  // restaure le brouillon
  const form = $("pf");
  for (const [k, v] of Object.entries(draft)) { if (k === "_page") continue;
    form.querySelectorAll(`[name="${CSS.escape(k)}"]`).forEach(el => { if (el.type === "radio" || el.type === "checkbox") el.checked = (Array.isArray(v) ? v : [v]).includes(el.value); else el.value = Array.isArray(v) ? v[0] : v; }); }
}
function checkPage(f, i) {
  const fd = new FormData($("pf"));
  for (const q of pagesOf(f)[i].items.filter(isQ)) {
    const v = q.type === "cases" ? fd.getAll(q.id) : String(fd.get(q.id) ?? "").trim();
    if (q.requis && (!v || (Array.isArray(v) && !v.length))) return `Réponds à : « ${q.label} »`;
    if (q.type === "roblox" && v && !/^[A-Za-z0-9_]{3,20}$/.test(v)) return "Le pseudo Roblox doit faire 3 à 20 caractères (lettres, chiffres et _).";
    if (q.type === "nombre" && v && isNaN(Number(v))) return `« ${q.label} » doit être un nombre.`;
  }
  return "";
}
function goPage(i) {
  const f = Fm.find(x => x.id === curForm), n = pagesOf(f).length; pfPage = i;
  document.querySelectorAll("#pf .fpage").forEach(p => p.hidden = +p.dataset.p !== i);
  $("pfPrev").hidden = !i; $("pfNext").hidden = i >= n - 1; $("pfBtn").hidden = i < n - 1;
  if ($("pfStep")) { $("pfStep").textContent = `Page ${i + 1} sur ${n}`; document.querySelector(".stepbar i").style.width = (i + 1) / n * 100 + "%"; }
  $("pfMsg").textContent = ""; saveDraft(); $("pfBody").scrollIntoView({ behavior: "smooth", block: "start" });
}
$("pfBody").addEventListener("input", saveDraft);
$("pfBody").addEventListener("click", e => {
  if (e.target.id === "pfAgain") { try { localStorage.removeItem("fim_sent_" + curForm); localStorage.removeItem(draftKey(curForm)); } catch {} renderPublicForm(true); }
  const f = Fm.find(x => x.id === curForm); if (!f) return;
  if (e.target.id === "pfNext") { const err = checkPage(f, pfPage); if (err) { $("pfMsg").textContent = err; return; } goPage(pfPage + 1); }
  if (e.target.id === "pfPrev") goPage(pfPage - 1);
});
$("pfBody").addEventListener("submit", async e => {
  if (e.target.id !== "pf") return; e.preventDefault();
  const f = Fm.find(x => x.id === curForm); if (!f || !f.ouvert) return;
  const fd = new FormData(e.target); if (fd.get("site_web")) return;
  for (let i = 0; i < pagesOf(f).length; i++) { const err = checkPage(f, i); if (err) { if (i !== pfPage) goPage(i); $("pfMsg").textContent = err; return; } }
  const data = {};
  for (const q of (f.questions || []).filter(isQ)) { const v = q.type === "cases" ? fd.getAll(q.id) : String(fd.get(q.id) ?? "").trim(); if (v && (!Array.isArray(v) || v.length)) data[q.id] = v; }
  $("pfBtn").disabled = true; $("pfMsg").textContent = "";
  const { error } = await sb.from("fim_reponses").insert({ form: f.id, data });
  if (error) { $("pfMsg").textContent = "Envoi impossible : le formulaire est peut-être fermé."; $("pfBtn").disabled = false; return; }
  try { localStorage.setItem("fim_sent_" + f.id, "1"); localStorage.removeItem(draftKey(f.id)); } catch {}
  renderPublicForm(true); window.scrollTo(0, 0);
});

/* ----- Espace commandement : liste et réponses ----- */
const opened = new Set();          // réponses dépliées
let showAll = false;               // "tout déplier" dans les onglets traités
let BA = [];                       // actions du bot
const botOf = r => BA.filter(a => a.reponse === r.id).sort((a, b) => ts(b.at) - ts(a.at));
function botHTML(r) {
  const L = botOf(r); if (!L.length) return "";
  return L.map(a => { const what = [a.roles ? "rôles académie" : "", a.mp ? "MP" : ""].filter(Boolean).join(" + ");
    const cls = a.statut === "fait" ? "ok" : a.statut === "erreur" ? "bad" : "run";
    const txt = a.statut === "attente" ? `${what} : en attente du bot…` : a.statut === "fait" ? (a.resultat || `${what} : fait`) : `${what} : ${a.resultat || "échec"}`;
    return `<span class="botst ${cls}">${esc(txt)}</span>`; }).join("");
}
let renderLater = false;
const typing = () => { const a = document.activeElement; return a && $("fMain").contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !a.closest(".chips"); };
$("fMain").addEventListener("focusout", () => setTimeout(() => { if (renderLater && !typing() && !fEdit) { renderLater = false; renderFormMain(); } }, 0));
function renderForms() {
  const pend = Rp.filter(r => r.statut === "attente").length;
  $("repBadge").hidden = !pend; $("repBadge").textContent = pend;
  if (!isF()) return;
  $("fList").innerHTML = Fm.length ? Fm.map(f => { const n = Rp.filter(r => r.form === f.id && r.statut === "attente").length;
    return `<button class="item" type="button" data-form="${esc(f.id)}" aria-current="${(fEdit ? fEdit.id === f.id : fSel === f.id)}"><b>${esc(f.titre)}</b><span class="tag ${f.ouvert ? "ok" : "lock"}">${f.ouvert ? "Ouvert" : "Fermé"}</span><span class="meta" style="grid-column:1/-1;margin:0">${esc(formDiv(f) || "Général")}${n ? ` · <b class="todo">${n} à traiter</b>` : ""}</span></button>`; }).join("")
    : `<div class="empty">Aucun formulaire.${divsForm().length ? " Crée le premier avec le bouton au-dessus." : ""}</div>`;
  if (fEdit) return;
  if (typing()) { renderLater = true; return; }   // on ne casse pas une note en cours de saisie
  renderFormMain();
}
function repCard(f, r) {
  const st = ST[r.statut] || ST.attente, s = scoreOf(f, r), known = new Set((f.questions || []).map(q => q.id));
  const open = r.statut === "attente" ? !opened.has("x" + r.id) : (showAll || opened.has(r.id));
  const rows = (f.questions || []).filter(isQ).map(q => {
    const v = r.data?.[q.id], has = v != null && !(Array.isArray(v) && !v.length), p = +q.points || 0;
    let note = "";
    if (p > 0 && auto(q)) note = `<span class="pts ${bonne(q, v) ? "ok" : "bad"}">${bonne(q, v) ? p : 0}/${p}</span>`;
    else if (p > 0) note = `<label class="pts in">Note <input type="number" min="0" max="${p}" step="0.5" data-note="${esc(r.id)}" data-q="${esc(q.id)}" value="${esc(r.notes?.[q.id] ?? "")}" aria-label="Note pour ${esc(q.label)}"> / ${p}</label>`;
    if (!has && !note) return "";
    return `<dt>${esc(q.label)}${note}</dt><dd>${has ? esc(Array.isArray(v) ? v.join(", ") : v) : `<span class="note" style="margin:0">Pas de réponse</span>`}</dd>`; }).join("")
    + Object.keys(r.data || {}).filter(k => !known.has(k)).map(k => `<dt>(question supprimée)</dt><dd>${esc(r.data[k])}</dd>`).join("");
  const acts = r.statut === "attente"
    ? `<button class="btn ok sm" type="button" data-acc="${esc(r.id)}">Accepter</button><button class="btn no sm" type="button" data-ref="${esc(r.id)}">Refuser</button><button class="btn light sm" type="button" data-trt="${esc(r.id)}">Marquer comme traitée</button>`
    : `<span class="note" style="margin:0">${esc(st[0])} par ${esc(r.traite_nom || "")} le ${esc(fmt(r.traite_at))}${r.motif ? " · Motif : " + esc(r.motif) : ""}</span>${r.auteur_id ? `<button class="btn light sm" type="button" data-mp="${esc(r.id)}">Envoyer un MP</button>` : ""}`;
  return `<div class="rep ${open ? "" : "closed"}"><button class="rep-h" type="button" data-tog="${esc(r.id)}" aria-expanded="${open}">
      <span class="rep-n">${avatarHTML("", nomRep(f, r), "av sm")}<span><b>${esc(nomRep(f, r))}</b><span class="meta">${r.auteur_nom && r.auteur_nom !== nomRep(f, r) ? "Discord : " + esc(r.auteur_nom) + " · " : ""}Reçue le ${esc(fmt(r.at))}</span></span></span>
      <span class="rep-t">${scoreHTML(s)}<span class="tag ${st[1]}">${st[0]}</span><span class="chev" aria-hidden="true"></span></span></button>
    <div class="rep-b" ${open ? "" : "hidden"}><dl>${rows || "<dt>—</dt><dd>Réponse vide</dd>"}</dl>
      ${botHTML(r) ? `<div class="botrow">${botHTML(r)}</div>` : ""}
      <div class="row mt">${acts}${canForm(f) ? `<button class="btn ghost sm" type="button" data-delrep="${esc(r.id)}">Supprimer</button>` : ""}</div></div></div>`;
}
function renderFormMain() {
  const f = Fm.find(x => x.id === fSel);
  if (!f) { $("fMain").innerHTML = `<div class="empty">Choisis un formulaire pour voir ses réponses.</div>`; return; }
  const all = Rp.filter(r => r.form === f.id), L = all.filter(r => fFilt === "tous" || r.statut === fFilt);
  const cnt = k => all.filter(r => k === "tous" || r.statut === k).length;
  const sc = all.map(r => scoreOf(f, r)).filter(s => s && !s.manque);
  $("fMain").innerHTML = `<div class="dh"><div><h2>${esc(f.titre)}</h2><div class="meta">${esc(formDiv(f) || "Général")} · ${pagesOf(f).length} page${pagesOf(f).length > 1 ? "s" : ""} · ${(f.questions || []).filter(isQ).length} questions${f.reglages?.seuil ? ` · réussite à ${+f.reglages.seuil} %` : ""}${sc.length ? ` · moyenne ${Math.round(sc.reduce((a, s) => a + s.pct, 0) / sc.length)} %` : ""}</div>
      <div class="linkbox"><code>${esc(formUrl(f.id))}</code><button class="btn sm light" type="button" id="fCopy">Copier le lien</button><a class="btn sm ghost" href="#form-${esc(f.id)}">Voir</a></div></div>
    <div class="row"><span class="tag ${f.ouvert ? "ok" : "lock"}">${f.ouvert ? "Ouvert" : "Fermé"}</span>${canForm(f) ? `<button class="btn sm ${f.ouvert ? "light" : "ok"}" type="button" id="fToggle">${f.ouvert ? "Fermer" : "Ouvrir"}</button><button class="btn sm light" type="button" id="fEditBtn">Modifier</button><button class="btn sm ghost" type="button" id="fDel">Supprimer</button>` : ""}</div></div>
    <div class="chips">${[["attente","À traiter"],["accepte","Acceptées"],["refuse","Refusées"],["traite","Traitées"],["tous","Toutes"]].map(([k, l]) => `<button class="chip" type="button" data-ff="${k}" aria-pressed="${fFilt === k}">${l} (${cnt(k)})</button>`).join("")}
      ${fFilt !== "attente" && L.length ? `<label class="chk sm" style="margin-left:auto"><input type="checkbox" id="fShowAll" ${showAll ? "checked" : ""}> Afficher les réponses</label>` : ""}</div>
    ${L.length ? L.map(r => repCard(f, r)).join("") : `<div class="empty">Aucune réponse ici.</div>`}`;
}

/* ----- Éditeur de formulaire ----- */
let fOrig = "", fRemote = false;
const builderKey = id => "fim_brouillon_form_" + (id || "nouveau");
const dirty = () => !!fEdit && JSON.stringify(fEdit) !== fOrig;
function openBuilder(e) {
  fOrig = JSON.stringify(e); fRemote = false;
  let restored = false;
  try { const d = JSON.parse(localStorage.getItem(builderKey(e.id)) || "null"); if (d && JSON.stringify(d) !== fOrig) { e = d; restored = true; } } catch {}
  fEdit = e; fEdit._restored = restored; renderForms(); renderBuilder();
}
function keepDraft() { if (!fEdit) return; try { if (dirty()) localStorage.setItem(builderKey(fEdit.id), JSON.stringify({ ...fEdit, _restored: undefined })); else localStorage.removeItem(builderKey(fEdit.id)); } catch {} updDirty(); }
function updDirty() { const b = $("fbState"); if (b) { b.textContent = dirty() ? "Modifications non enregistrées" : "Tout est enregistré"; b.className = "dirty " + (dirty() ? "on" : ""); } }
function leaveBuilder(then) {
  if (!dirty()) { if (fEdit) try { localStorage.removeItem(builderKey(fEdit.id)); } catch {} fEdit = null; then(); return; }
  ask("Quitter sans enregistrer ?", "Tes modifications sur ce formulaire ne sont pas enregistrées. Elles seront perdues.", async () => { try { localStorage.removeItem(builderKey(fEdit.id)); } catch {} fEdit = null; then(); }, "", "Quitter sans enregistrer");
}
addEventListener("beforeunload", e => { if (dirty()) { e.preventDefault(); e.returnValue = ""; } });
const elTitre = { page: "Nouvelle page", texte: "Bloc de texte" };
function renderBuilder() {
  const e = fEdit, g = e.reglages || (e.reglages = {});
  const qn = (() => { let n = 0; return q => isQ(q) ? ++n : 0; })();
  const totPts = e.questions.filter(isQ).reduce((a, q) => a + (+q.points || 0), 0);
  const card = (q, i) => {
    const bar = `<div class="qbar"><span class="qkind">${q.type === "page" ? "Page" : q.type === "texte" ? "Texte" : "Question " + qn(q)}</span>
      ${isQ(q) ? `<label class="chk"><input type="checkbox" data-k="requis" ${q.requis ? "checked" : ""}> Obligatoire</label><label class="ptsin">Points <input type="number" min="0" max="100" step="0.5" data-k="points" value="${esc(q.points || "")}" placeholder="0" aria-label="Points"></label>` : ""}
      <button class="btn ghost" type="button" data-act="up" ${i ? "" : "disabled"} aria-label="Monter">↑</button><button class="btn ghost" type="button" data-act="down" ${i < e.questions.length - 1 ? "" : "disabled"} aria-label="Descendre">↓</button><button class="btn ghost" type="button" data-act="dup" aria-label="Dupliquer">Dupliquer</button><button class="btn ghost" type="button" data-act="del">Supprimer</button></div>`;
    if (q.type === "page") return `<div class="qed page" data-i="${i}"><div class="pagesep"><span>Nouvelle page</span></div>
      <input type="text" data-k="label" maxlength="120" value="${esc(q.label)}" placeholder="Titre de la page (facultatif)" aria-label="Titre de la page">
      <textarea data-k="aide" class="sm" maxlength="1500" placeholder="Texte en haut de la page (facultatif)" aria-label="Texte de la page">${esc(q.aide || "")}</textarea>${bar}</div>`;
    if (q.type === "texte") return `<div class="qed texte" data-i="${i}">
      <input type="text" data-k="label" maxlength="120" value="${esc(q.label)}" placeholder="Titre (facultatif)" aria-label="Titre du bloc">
      <textarea data-k="aide" maxlength="3000" placeholder="Ton texte. **gras**, *italique*, - liste, [lien](https://…)" aria-label="Texte">${esc(q.aide || "")}</textarea>${bar}</div>`;
    return `<div class="qed" data-i="${i}">
      <div class="qrow"><input type="text" data-k="label" maxlength="200" value="${esc(q.label)}" placeholder="Intitulé de la question" aria-label="Intitulé de la question">
      <select data-k="type" aria-label="Type de réponse">${QTYPES.map(([k, l]) => `<option value="${k}" ${q.type === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
      <input type="text" class="aide" data-k="aide" maxlength="300" value="${esc(q.aide || "")}" placeholder="Précision sous la question (facultatif)" aria-label="Précision">
      ${isChoix(q) ? `<textarea data-k="options" class="sm" placeholder="Une option par ligne" aria-label="Options">${esc((q.options || []).join("\n"))}</textarea>
        ${+q.points > 0 && (q.options || []).length ? `<div class="good"><span>Bonne${q.type === "cases" ? "s" : ""} réponse${q.type === "cases" ? "s" : ""} (correction automatique) :</span>${q.options.map(o => `<label class="chk"><input type="${q.type === "choix" ? "radio" : "checkbox"}" name="g${esc(q.id)}" data-k="bonnes" value="${esc(o)}" ${(q.bonnes || []).includes(o) ? "checked" : ""}> ${esc(o)}</label>`).join("")}<small>Sans bonne réponse cochée, c'est le formateur qui note.</small></div>` : ""}` : ""}
      ${bar}</div>`;
  };
  $("fMain").innerHTML = `<div class="bhead"><h2 class="h-md" style="margin:0">${e.id ? "Modifier le formulaire" : "Nouveau formulaire"}</h2><span class="dirty" id="fbState"></span></div>
    ${e._restored ? `<div class="notice">Brouillon non enregistré restauré. <button class="btn sm ghost" type="button" id="fbReset">Revenir à la version enregistrée</button></div>` : ""}
    ${fRemote ? `<div class="notice warn">Quelqu'un vient de modifier ce formulaire. Si tu enregistres, ses changements seront remplacés par les tiens.</div>` : ""}
    <div class="qed head"><label class="f" for="fbT">Titre</label><input type="text" id="fbT" maxlength="100" value="${esc(e.titre)}" placeholder="Ex : Candidature Epsilon-11">
    <label class="f" for="fbDiv">Division concernée</label><select id="fbDiv">${divsForm().map(id => `<option value="${id}" ${e.division === id ? "selected" : ""}>${esc(id ? divOf(id)?.nom : "Général (toute la FIM)")}</option>`).join("")}</select>
    <label class="f" for="fbD">Description (facultatif)</label><textarea id="fbD" maxlength="1500" placeholder="**gras**, *italique*, - liste, [lien](https://…)">${esc(e.description)}</textarea></div>
    ${!e.questions.length ? `<div class="row mt"><button class="btn sm light" type="button" id="fbTpl">Partir du modèle « Candidature »</button></div>` : ""}
    <div id="fbQs">${e.questions.map(card).join("")}</div>
    <div class="addbar"><button class="btn light" type="button" data-add="court">+ Question</button><button class="btn light" type="button" data-add="texte">+ Texte</button><button class="btn light" type="button" data-add="page">+ Nouvelle page</button></div>
    <details class="qed reg" ${g.open ? "open" : ""}><summary>Notation et messages privés</summary>
      <p class="note">Total des points : <b>${totPts}</b>. Mets des points sur une question pour la noter (les choix peuvent être corrigés automatiquement).</p>
      <label class="f" for="fbSeuil">Pourcentage pour réussir (facultatif)</label><input type="number" id="fbSeuil" min="0" max="100" value="${esc(g.seuil || "")}" placeholder="Ex : 60">
      <p class="note">Messages proposés au formateur quand il traite une réponse (il peut les modifier avant l'envoi). Variables : {pseudo}, {formulaire}, {division}, {motif}, {score}.</p>
      ${[["accepte","Message si acceptée"],["refuse","Message si refusée"],["traite","Message si traitée"]].map(([k, l]) => `<label class="f" for="fbM${k}">${l}</label><textarea id="fbM${k}" data-msg="${k}" class="sm" maxlength="1500">${esc(g["msg_" + k] ?? MSG_DEF[k])}</textarea>`).join("")}
    </details>
    <p class="msg" id="fbMsg"></p>
    <div class="row mt sticky-save"><button class="btn p" type="button" id="fbSave">Enregistrer</button><button class="btn ghost" type="button" id="fbCancel">Annuler</button></div>`;
  updDirty();
}
$("fNew").onclick = () => { if (!divsForm().length) return; leaveBuilder(() => { fSel = null; openBuilder({ id: null, titre: "", description: "", division: divsForm()[0], questions: [], reglages: {} }); }); };
$("fList").onclick = e => { const b = e.target.closest("[data-form]"); if (!b) return; if (fEdit && fEdit.id === b.dataset.form) return;
  leaveBuilder(() => { fSel = b.dataset.form; fFilt = "attente"; renderForms(); }); };
$("fMain").addEventListener("input", e => { if (!fEdit) return; const t = e.target;
  if (t.id === "fbT") fEdit.titre = t.value; else if (t.id === "fbD") fEdit.description = t.value; else if (t.id === "fbDiv") fEdit.division = t.value;
  else if (t.id === "fbSeuil") fEdit.reglages.seuil = t.value === "" ? "" : Math.min(100, Math.max(0, +t.value));
  else if (t.dataset.msg) fEdit.reglages["msg_" + t.dataset.msg] = t.value;
  else { const box = t.closest("[data-i]"), k = t.dataset.k; if (box && k) { const q = fEdit.questions[+box.dataset.i];
    if (k === "requis") q.requis = t.checked;
    else if (k === "options") { q.options = t.value.split("\n").map(x => x.trim()).filter(Boolean); q.bonnes = (q.bonnes || []).filter(o => q.options.includes(o)); }
    else if (k === "bonnes") q.bonnes = [...box.querySelectorAll('[data-k="bonnes"]:checked')].map(x => x.value);
    else if (k === "points") { const had = +q.points > 0; q.points = t.value === "" ? 0 : Math.max(0, +t.value); if (isChoix(q) && had !== +q.points > 0) { keepDraft(); renderBuilder(); box.ownerDocument.querySelector(`[data-i="${box.dataset.i}"] [data-k="points"]`)?.focus(); return; } }
    else if (k === "type") { q.type = t.value; if (q.type === "roblox" || q.type === "discord") q.requis = true; if (!isChoix(q)) { q.options = []; q.bonnes = []; } keepDraft(); renderBuilder(); return; }
    else q[k] = t.value; } }
  keepDraft();
});
$("fMain").addEventListener("toggle", e => { if (fEdit && e.target.classList?.contains("reg")) fEdit.reglages.open = e.target.open; }, true);
$("fMain").addEventListener("click", async e => {
  const t = e.target;
  if (fEdit) {
    const box = t.closest("[data-i]"), act = t.dataset.act;
    if (box && act) { const i = +box.dataset.i, Q = fEdit.questions;
      if (act === "del") Q.splice(i, 1); if (act === "dup") Q.splice(i + 1, 0, { ...JSON.parse(JSON.stringify(Q[i])), id: qid() });
      if (act === "up" && i) [Q[i - 1], Q[i]] = [Q[i], Q[i - 1]]; if (act === "down" && i < Q.length - 1) [Q[i + 1], Q[i]] = [Q[i], Q[i + 1]];
      keepDraft(); renderBuilder(); return; }
    if (t.dataset.add) { const ty = t.dataset.add; fEdit.questions.push(ty === "court" ? { id: qid(), label: "", type: "court", requis: false, options: [] } : { id: qid(), type: ty, label: "", aide: "" });
      keepDraft(); renderBuilder(); $("fbQs").lastElementChild?.querySelector("input")?.focus(); return; }
    if (t.id === "fbTpl") { fEdit.questions = TPL(); if (!fEdit.titre) fEdit.titre = "Candidature FIM"; keepDraft(); renderBuilder(); return; }
    if (t.id === "fbReset") { const orig = JSON.parse(fOrig); try { localStorage.removeItem(builderKey(fEdit.id)); } catch {} fEdit = orig; renderBuilder(); return; }
    if (t.id === "fbCancel") { leaveBuilder(() => renderForms()); return; }
    if (t.id === "fbSave") {
      const e2 = fEdit, msg = m => $("fbMsg").textContent = m, Q = e2.questions;
      if (!divsForm().includes(e2.division || "")) return msg("Tu ne peux pas créer de formulaire pour cette division.");
      if (!e2.titre.trim()) return msg("Donne un titre au formulaire.");
      if (!Q.some(isQ)) return msg("Ajoute au moins une question.");
      if (Q.some(q => isQ(q) && !q.label.trim())) return msg("Chaque question doit avoir un intitulé.");
      if (Q.some(q => q.type === "texte" && !q.label.trim() && !(q.aide || "").trim())) return msg("Un bloc de texte est vide : remplis-le ou supprime-le.");
      if (Q.some(q => isChoix(q) && !(q.options || []).length)) return msg("Les questions à choix ont besoin d'au moins une option.");
      const clean = q => q.type === "page" || q.type === "texte" ? { id: q.id, type: q.type, label: (q.label || "").trim(), aide: (q.aide || "").trim() }
        : { id: q.id, label: q.label.trim(), type: q.type, requis: !!q.requis, aide: (q.aide || "").trim(), options: isChoix(q) ? q.options : [], points: +q.points || 0, bonnes: isChoix(q) && +q.points > 0 ? (q.bonnes || []) : [] };
      const g = e2.reglages || {}, reglages = { seuil: g.seuil === "" || g.seuil == null ? null : +g.seuil };
      for (const k of Object.keys(MSG_DEF)) if (g["msg_" + k] != null && g["msg_" + k] !== MSG_DEF[k]) reglages["msg_" + k] = g["msg_" + k].slice(0, 1500);
      const row = { titre: e2.titre.trim(), description: e2.description.trim(), division: e2.division || "", questions: Q.map(clean), reglages };
      mySave = Date.now();
      const res = e2.id ? await sb.from("fim_formulaires").update(row).eq("id", e2.id).select().single()
                        : await sb.from("fim_formulaires").insert({ ...row, ouvert: false, cree_par: myId, cree_nom: myName() }).select().single();
      if (res.error) return msg(res.error.message?.includes("reglages") ? "Lance d'abord maj-formulaires.sql dans Supabase." : "Enregistrement impossible (droits requis).");
      try { localStorage.removeItem(builderKey(e2.id)); } catch {}
      log(e2.id ? `a modifié le formulaire « ${row.titre} »` : `a créé le formulaire « ${row.titre} »`);
      toast("Formulaire enregistré.");
      fSel = res.data.id; fEdit = null; await loaders.formulaires(); return;
    }
    return;
  }
  const f = Fm.find(x => x.id === fSel); if (!f) return;
  const ff = t.closest("[data-ff]"); if (ff) { fFilt = ff.dataset.ff; renderFormMain(); return; }
  if (t.id === "fShowAll") { showAll = t.checked; opened.clear(); renderFormMain(); return; }
  const tog = t.closest("[data-tog]"); if (tog) { const r = Rp.find(x => x.id === tog.dataset.tog); const k = r?.statut === "attente" ? "x" + r.id : tog.dataset.tog;
    opened.has(k) ? opened.delete(k) : opened.add(k); const card = tog.parentElement, b = card.querySelector(".rep-b"); b.hidden = !b.hidden; card.classList.toggle("closed", b.hidden); tog.setAttribute("aria-expanded", !b.hidden); return; }
  if (t.id === "fCopy") { try { await navigator.clipboard.writeText(formUrl(f.id)); t.textContent = "Copié !"; } catch { t.textContent = "Sélectionne le lien"; } return; }
  if (t.id === "fToggle" && canForm(f)) { const { error } = await sb.from("fim_formulaires").update({ ouvert: !f.ouvert }).eq("id", f.id); if (error) return banner("Changement impossible.");
    log(`${f.ouvert ? "a fermé" : "a ouvert"} le formulaire « ${f.titre} »`); loaders.formulaires(); return; }
  if (t.id === "fEditBtn" && canForm(f)) { openBuilder({ id: f.id, titre: f.titre, description: f.description || "", division: f.division || "", questions: JSON.parse(JSON.stringify(f.questions || [])), reglages: { ...(f.reglages || {}) } }); return; }
  if (t.id === "fDel" && canForm(f)) { ask(`Supprimer « ${f.titre} » ?`, "Le formulaire et toutes ses réponses seront supprimés définitivement.", async () => {
      const { error } = await sb.from("fim_formulaires").delete().eq("id", f.id); if (error) throw error;
      log(`a supprimé le formulaire « ${f.titre} »`); fSel = null; await Promise.all([loaders.formulaires(), loaders.reponses()]); }, "", "Supprimer"); return; }
  const id = t.dataset.acc || t.dataset.ref || t.dataset.trt || t.dataset.delrep || t.dataset.mp; if (!id) return;
  const r = Rp.find(x => x.id === id); if (!r) return;
  if (t.dataset.delrep && canForm(f)) return ask("Supprimer cette réponse ?", "Elle sera supprimée définitivement.", async () => { const { error } = await sb.from("fim_reponses").delete().eq("id", r.id); if (error) throw error; loaders.reponses(); }, "", "Supprimer");
  traiter(f, r, t.dataset.acc ? "accepte" : t.dataset.ref ? "refuse" : t.dataset.trt ? "traite" : "mp");
});
// note manuelle d'une question
$("fMain").addEventListener("change", async e => { const n = e.target.closest("[data-note]"); if (!n || fEdit) return;
  const r = Rp.find(x => x.id === n.dataset.note); if (!r) return;
  const notes = { ...(r.notes || {}) }; if (n.value === "") delete notes[n.dataset.q]; else notes[n.dataset.q] = Math.min(+n.max, Math.max(0, +n.value));
  r.notes = notes;
  const { error } = await sb.from("fim_reponses").update({ notes }).eq("id", r.id);
  if (error) return banner(error.message?.includes("notes") ? "Lance d'abord maj-formulaires.sql dans Supabase." : "Note non enregistrée.");
  const f = Fm.find(x => x.id === r.form), card = n.closest(".rep"), s = scoreOf(f, r);
  const old = card.querySelector(".score"); if (old) old.outerHTML = scoreHTML(s); else card.querySelector(".rep-t").insertAdjacentHTML("afterbegin", scoreHTML(s));
});

/* ----- Traitement d'une réponse : statut + MP + rôles de l'académie ----- */
const fill = (tpl, v) => tpl.replace(/\{(pseudo|formulaire|division|motif|score)\}/g, (_, k) => v[k] ?? "");
function traiter(f, r, statut) {
  const who = nomRep(f, r), s = scoreOf(f, r), canMP = !!r.auteur_id, div = f.division, mpOnly = statut === "mp";
  const base = mpOnly ? r.statut : statut;
  const vars = { pseudo: who, formulaire: f.titre, division: formDiv(f) || "FIM", score: s ? `${+s.tot.toFixed(1)}/${s.max} (${s.pct} %)` : "", motif: "{motif}" };
  const tpl = f.reglages?.["msg_" + (ST[base] && base !== "attente" ? base : "traite")] ?? MSG_DEF[base !== "attente" ? base : "traite"];
  const head = { accepte: `Accepter ${who} ?`, refuse: `Refuser ${who} ?`, traite: `Marquer ${who} comme traitée ?`, mp: `Envoyer un MP à ${who}` }[statut];
  const txt = mpOnly ? "Le bot enverra ce message en privé au compte Discord qui a rempli le formulaire."
    : canMP ? "Choisis ce que le bot doit faire en plus." : "Cette réponse a été envoyée avant la mise à jour : le compte Discord n'est pas connu, pas de MP possible.";
  const extra = `${statut === "refuse" ? `<label class="f" for="refM">Motif (facultatif)</label><input type="text" id="refM" maxlength="300">` : ""}
    ${statut === "accepte" && div && canMP ? `<label class="chk opt"><input type="checkbox" id="tRoles" checked> <span><b>Donner les rôles de l'académie ${esc(formDiv(f))}</b><small>S'il n'est pas encore sur le serveur de l'académie, il reçoit une invitation en MP et ses rôles à son arrivée.</small></span></label>` : ""}
    ${canMP ? `${mpOnly ? "" : `<label class="chk opt"><input type="checkbox" id="tMp" checked> <span><b>Envoyer un MP au candidat</b><small>Au compte Discord connecté au site quand il a répondu${r.auteur_nom ? " (" + esc(r.auteur_nom) + ")" : ""}.</small></span></label>`}
      <div id="tMsgBox"><label class="f" for="tMsg">Message</label><textarea id="tMsg" maxlength="1500" style="min-height:150px">${esc(fill(tpl, { ...vars }))}</textarea></div>` : ""}`;
  ask(head, txt, async () => {
    const motif = ($("refM")?.value || "").trim().slice(0, 300);
    const mp = canMP && (mpOnly || $("tMp")?.checked), roles = !!$("tRoles")?.checked, fil = $("tFil")?.value || "";
    let message = ($("tMsg")?.value || "").replace("{motif}", motif ? `\nMotif : ${motif}` : "").trim();
    if (mp && !message) throw new Error("Le message est vide.");
    if (!mpOnly) {
      const { error } = await sb.from("fim_reponses").update({ statut, traite_par: myId, traite_nom: myName(), traite_at: new Date().toISOString(), ...(statut === "refuse" ? { motif } : {}) }).eq("id", r.id);
      if (error) throw error;
      log(`${{ accepte: "a accepté", refuse: "a refusé", traite: "a traité" }[statut]} ${who} (« ${f.titre} »)`);
    }
    if (mp || roles) {
      const { error } = await sb.from("fim_bot_actions").insert({ reponse: r.id, cible: r.auteur_id, mp, message: mp ? message.slice(0, 1800) : "", roles, division: roles ? div : "", filiere: roles ? fil : "", par: myId, par_nom: myName() });
      if (error) { banner("Statut enregistré, mais la demande au bot a échoué" + (error.message?.includes("fim_bot_actions") ? " : lance maj-formulaires.sql dans Supabase." : ".")); }
      else { log(`a demandé au bot : ${[roles ? "rôles académie" : "", mp ? "MP" : ""].filter(Boolean).join(" + ")} pour ${who}`); loaders.bot(); }
    }
    loaders.reponses();
  }, extra, { accepte: "Accepter", refuse: "Refuser", traite: "Marquer comme traitée", mp: "Envoyer" }[statut]);
  const sync = () => { const box = $("tMsgBox"), c = $("tMp"); if (box && c) box.hidden = !c.checked; };
  $("mX").onchange = sync; sync();
}

/* ---------- Textes libres sur les pages (direction / admins) ---------- */
const PAGES_TX = ["accueil", "annonces", "divisions", "recrutement", "conditions", "equipe"];
const TX_STYLES = [["normal","Normal"],["encadre","Encadré"],["important","Important"]];
let editTx = false, txEdit = null;
function initSlots() {
  for (const p of PAGES_TX) { const v = $("v-" + p); if (!v) continue; const kids = [...v.children];
    kids.forEach((c, i) => { if (i) c.insertAdjacentHTML("beforebegin", `<div class="slot" data-page="${p}" data-slot="${i}"></div>`); });
    v.insertAdjacentHTML("beforeend", `<div class="slot" data-page="${p}" data-slot="${kids.length}"></div>`); }
}
function txEditor(b) {
  return `<div class="wrap"><div class="txed panel"><label class="f" for="txT">Titre (facultatif)</label><input type="text" id="txT" maxlength="120" value="${esc(b.titre || "")}">
    <label class="f" for="txB">Texte</label><textarea id="txB" maxlength="4000" style="min-height:160px" placeholder="**gras**, *italique*, - liste, [lien](https://…)">${esc(b.texte || "")}</textarea>
    <label class="f" for="txS">Style</label><select id="txS">${TX_STYLES.map(([k, l]) => `<option value="${k}" ${b.style === k ? "selected" : ""}>${l}</option>`).join("")}</select>
    <p class="msg" id="txMsg"></p><div class="row mt"><button class="btn p sm" type="button" data-tx="save">Enregistrer</button><button class="btn ghost sm" type="button" data-tx="cancel">Annuler</button>${b.id ? `<button class="btn ghost sm" type="button" data-tx="del" style="margin-left:auto">Supprimer ce texte</button>` : ""}</div></div></div>`;
}
function renderBlocs() {
  document.body.classList.toggle("txmode", editTx);
  const vue = document.querySelector(".view.on")?.id?.slice(2); $("txFab").hidden = !isA() || !PAGES_TX.includes(vue); $("txFab").textContent = editTx ? "Terminer l'édition" : "Éditer les textes";
  document.querySelectorAll(".slot").forEach(sl => { const p = sl.dataset.page, n = +sl.dataset.slot;
    const L = TX.filter(b => b.page === p && +b.slot === n);
    let h = L.map((b, i) => txEdit && txEdit.id === b.id ? txEditor(txEdit) : `<div class="txb ${esc(b.style || "normal")}"><div class="wrap"><div class="txb-in">${b.titre ? `<h2>${esc(b.titre)}</h2>` : ""}<div class="prose">${rich(b.texte || "")}</div>
      ${editTx ? `<div class="row txtools"><button class="btn sm light" type="button" data-tx="edit" data-id="${esc(b.id)}">Modifier</button><button class="btn sm ghost" type="button" data-tx="up" data-id="${esc(b.id)}" ${i ? "" : "disabled"}>↑</button><button class="btn sm ghost" type="button" data-tx="down" data-id="${esc(b.id)}" ${i < L.length - 1 ? "" : "disabled"}>↓</button></div>` : ""}</div></div></div>`).join("");
    if (txEdit && !txEdit.id && txEdit.page === p && +txEdit.slot === n) h += txEditor(txEdit);
    else if (editTx) h += `<div class="wrap"><button class="slot-add" type="button" data-tx="new">+ Ajouter un texte ici</button></div>`;
    sl.innerHTML = h; });
}
async function saveTx(blocs, quoi) {
  const { error } = await sb.from("fim_site").upsert({ id: "textes", data: { blocs }, updated_at: new Date().toISOString() });
  if (error) { banner("Enregistrement du texte impossible (droits de la direction requis)."); return false; }
  TX = blocs; log(quoi); return true;
}
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-tx]"); if (!b || !isA()) return; const a = b.dataset.tx, sl = b.closest(".slot");
  if (a === "new") { txEdit = { id: null, page: sl.dataset.page, slot: +sl.dataset.slot, titre: "", texte: "", style: "normal" }; renderBlocs(); $("txT")?.focus(); return; }
  if (a === "edit") { txEdit = { ...TX.find(x => x.id === b.dataset.id) }; renderBlocs(); $("txB")?.focus(); return; }
  if (a === "cancel") { txEdit = null; renderBlocs(); return; }
  if (a === "up" || a === "down") { const x = TX.find(y => y.id === b.dataset.id), L = TX.filter(y => y.page === x.page && +y.slot === +x.slot), i = L.indexOf(x), j = a === "up" ? i - 1 : i + 1; if (!L[j]) return;
    const A2 = TX.slice(), ia = A2.indexOf(L[i]), ib = A2.indexOf(L[j]); [A2[ia], A2[ib]] = [A2[ib], A2[ia]]; if (await saveTx(A2, "a déplacé un texte")) renderBlocs(); return; }
  if (a === "del") { ask("Supprimer ce texte ?", "Il disparaîtra de la page.", async () => { if (await saveTx(TX.filter(x => x.id !== txEdit.id), "a supprimé un texte du site")) { txEdit = null; renderBlocs(); } }, "", "Supprimer"); return; }
  if (a === "save") { const titre = $("txT").value.trim(), texte = $("txB").value.trim(), style = $("txS").value;
    if (!titre && !texte) { $("txMsg").textContent = "Écris au moins un titre ou un texte."; return; }
    const nb = { ...txEdit, titre, texte, style, id: txEdit.id || "t" + Math.random().toString(36).slice(2, 9) };
    const A2 = txEdit.id ? TX.map(x => x.id === nb.id ? nb : x) : [...TX, nb];
    if (await saveTx(A2, `a ${txEdit.id ? "modifié" : "ajouté"} un texte sur la page ${nb.page}`)) { txEdit = null; renderBlocs(); } }
});
$("txFab").onclick = () => { editTx = !editTx; txEdit = null; renderBlocs(); };

/* ---------- Historique ---------- */
function renderLog() {
  const q = norm($("hq").value);
  const L = J.filter(j => !q || norm((j.par_nom || "") + " " + j.texte).includes(q));
  $("log").innerHTML = L.length ? L.map(j => `<li><time>${esc(fmt(j.at))}</time><span><b>${esc(j.par_nom)}</b> ${esc(j.texte)}</span></li>`).join("") : `<li class="empty">${J.length ? "Rien ne correspond." : "Aucune action pour l'instant."}</li>`;
}
$("hq").oninput = renderLog;

/* ---------- Fenêtre de confirmation ---------- */
let mCb = null;
function ask(t, p, cb, extra, label) { $("mT").textContent = t; $("mP").textContent = p; $("mX").innerHTML = extra || ""; $("mYes").textContent = label || "Confirmer"; $("mYes").className = "btn " + (/^(Accepter|Envoyer|Marquer|Confirmer)/.test(label || "Confirmer") ? "ok" : "no"); mCb = cb; $("ov").classList.add("on"); $("mNo").focus(); }
function closeM() { $("ov").classList.remove("on"); mCb = null; $("mX").onchange = null; }
$("mNo").onclick = closeM;
$("ov").onclick = e => { if (e.target.id === "ov") closeM(); };
addEventListener("keydown", e => { if (e.key === "Escape") closeM(); });
$("mYes").onclick = async () => { const cb = mCb; $("mYes").disabled = true;
  try { if (cb) await cb(); } catch (err) { banner(err?.message && !/JWT|violates|permission|row-level/i.test(err.message) ? err.message : "L'action a échoué. Vérifie tes droits et ta connexion."); }
  $("mYes").disabled = false; closeM(); };

/* ---------- Démarrage ---------- */
renderStatic(); initSlots(); renderWho(); renderTeam(); renderAnn(); route();
if (sb) {
  loaders.site(); loaders.annonces(); loaders.equipe(); loaders.formulaires(); loaders.textes();
  sb.channel("fim08").on("postgres_changes", { event: "*", schema: "public" }, onChange).subscribe();
  // Supabase renvoie « SIGNED_IN » à chaque retour sur l'onglet : on ne recharge que si le compte a vraiment changé
  sb.auth.onAuthStateChange((ev, session) => { const uid = session?.user?.id || null;
    if (uid === lastUid && ev !== "USER_UPDATED") return; lastUid = uid; setTimeout(() => setUser(session?.user), 0); });
} else { R = {}; renderRecru(); ready = true; route(); }
