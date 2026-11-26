import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./supabase-config.js";

/* =====================================================================
   LES DIVISIONS — modifie librement les textes ici
   (logo : mets l'image dans le dossier logos/ avec le nom indiqué)
   ===================================================================== */
const DIV = [
  { id: "igfim", code: "IG", nom: "IGFIM", nick: "Inspection Générale de la F.I.M", logo: "logos/igfim.png",
    court: "Contrôle interne de la FIM",
    mission: "L'IGFIM veille à ce que la FIM reste irréprochable. Elle contrôle le respect du Code d'éthique et des procédures, enquête sur les manquements et peut superviser n'importe quelle intervention.",
    faits: [["Rôle", "Contrôle interne, enquêtes, supervision"], ["Cellules", "Cerbère (agents) · Sphinx (enquêteurs)"], ["Rattachement", "Haut Commandement FIM"]] },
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
  { k: "igfim_dir", label: "Direction IGFIM", rangs: [["CG","Commissaire général"],["DJ","Directeur judiciaire"],["CSE","Chef de section"]] },
  { k: "colonel",   label: "Colonels", seul: "Colonel", unite: true },
  { k: "cerbere",   label: "Cellule Cerbère", sous: "Agents IGFIM", rangs: [["CMDT","Capitaine-Commandant"],["ADJ","Adjudant"],["1SGT","Premier Sergent"],["CCH","Caporal-Chef"],["1SDT","Premier Soldat"]] },
  { k: "sphinx",    label: "Cellule Sphinx", sous: "Enquêteurs IGFIM", rangs: [["CDV","Commissaire divisionnaire"],["ASP","Agent spécial"],["INP","Inspecteur"]] },
  { k: "membre",    label: "Membres d'unité", unite: true, libre: "Opérateur" }
];
const POSTES = GROUPES.map(g => [g.k, g.label]);
const grp = k => GROUPES.find(g => g.k === k);
const posteLabel = k => grp(k)?.label || k;
const uniteNom = u => (UNITES.find(x => x[0] === u) || ["", ""])[1];
const rangIdx = m => { const g = grp(m.poste); return g?.rangs ? Math.max(0, g.rangs.findIndex(r => r[1] === m.rang)) : 0; };
const rangAbbr = m => { const r = grp(m.poste)?.rangs?.find(r => r[1] === m.rang); return r ? r[0] : ""; };
// Titre affiché sous le nom
const titre = m => { const g = grp(m.poste); if (!g) return m.rang;
  const base = g.seul || m.rang || g.libre || "";
  return [base, g.unite && m.unite ? uniteNom(m.unite) : ""].filter(Boolean).join(" · "); };
// Champs du formulaire selon le poste
function champsPoste(k, m = {}, id = "") {
  const g = grp(k), a = id ? ` data-id="${esc(id)}"` : "";
  let h = "";
  if (g?.rangs) h += `<select class="fx-rang"${a} aria-label="Grade">${g.rangs.filter(([, n]) => rangOk(k, n) || m.rang === n).map(([ab, n]) => `<option value="${esc(n)}" ${m.rang === n ? "selected" : ""}>${esc(ab)} · ${esc(n)}</option>`).join("")}</select>`;
  else if (g?.libre) h += `<input type="text" class="fx-rang"${a} maxlength="40" value="${esc(m.rang ?? g.libre)}" placeholder="${esc(g.libre)}" aria-label="Grade">`;
  if (g?.unite) h += `<select class="fx-unite"${a} aria-label="Unité">${UNITES.filter(([u]) => uniteOk(u) || m.unite === u).map(([u, n]) => `<option value="${u}" ${m.unite === u ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>`;
  return h;
}
const divOf = id => DIV.find(d => d.id === id);
const PRIV = ["formulaires", "historique"];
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
let me = null, myId = "", prof = null;
let M = [], E = [], A = [], J = [], R = null, Fm = [], Rp = [], fmLoaded = false, curForm = null, fSel = null, fEdit = null, fFilt = "attente";
const isF = () => !!prof && prof.poste !== "membre";
const isSA = () => !!prof?.admin;
const isA = () => isSA() || ["dg","dga","sg"].includes(prof?.poste);
// Chefs d'équipe : un colonel gère les membres de son unité, la Direction IGFIM gère l'IGFIM (grades en dessous du sien)
const isCol = () => prof?.poste === "colonel" && !!prof.unite;
const isDirIG = () => prof?.poste === "igfim_dir";
const isGest = () => isA() || isCol() || isDirIG();
const rangSous = (k, nom) => k !== "igfim_dir" || grp(k).rangs.findIndex(r => r[1] === nom) > rangIdx(prof);
// ce que je peux attribuer : poste, grade, unité
const posteOk = k => isA() || (isCol() && k === "membre") || (isDirIG() && ["cerbere","sphinx"].includes(k)) || (isDirIG() && k === "igfim_dir" && rangIdx(prof) < 2);
const rangOk = (k, nom) => isA() || rangSous(k, nom);
const uniteOk = u => isA() || !isCol() || u === prof.unite;
const canTouch = m => isSA() || (!m.admin && m.discord_id !== myId && (isA()
  || (isCol() && m.poste === "membre" && m.unite === prof.unite)
  || (isDirIG() && (["cerbere","sphinx"].includes(m.poste) || (m.poste === "igfim_dir" && rangIdx(m) > rangIdx(prof))))));
// formulaires : DG/DGA/SG tout ; colonel ceux de son unité ; Direction IGFIM ceux de l'IGFIM
const divsForm = () => isA() ? ["", ...DIV.map(d => d.id)] : isCol() ? [prof.unite] : isDirIG() ? ["igfim"] : [];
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
  if (r.startsWith("form-")) { curForm = r.slice(5); show("form"); renderPublicForm(); return; }
  if (r.startsWith("div-")) { show("divisions"); const el = $(r); if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth" }), 30); return; }
  if (!["accueil","divisions","recrutement","equipe","connexion","attente",...PRIV].includes(r)) r = "accueil";
  if (PRIV.includes(r) && !isF()) r = me ? "attente" : "connexion";
  if (r === "connexion" && me) r = isF() ? "formulaires" : "accueil";
  if (r === "attente" && !me) r = "connexion";
  show(r);
}
function show(r) {
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("on", v.id === "v-" + r));
  document.querySelectorAll("nav a").forEach(a => { if (a.dataset.r === r) a.setAttribute("aria-current","page"); else a.removeAttribute("aria-current"); });
  window.scrollTo(0, 0);
}
addEventListener("hashchange", route);

/* ---------- Pages statiques construites depuis DIV ---------- */
function renderStatic() {
  $("heroGrid").innerHTML = DIV.map(d => `<a href="#div-${d.id}">${logoHTML(d)}<span>${esc(d.nom)}</span></a>`).join("");
  $("orgRow").innerHTML = DIV.map(d => `<a href="#div-${d.id}">${logoHTML(d, "md")}<b>${esc(d.nom)}</b><span>${esc(d.court)}</span></a>`).join("");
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
  me = u || null; myId = me ? discordIdOf(me) : ""; prof = null;
  if (me) {
    const { data } = await sb.from("fim_membres").select("nom,poste,rang,unite,admin").eq("discord_id", myId).maybeSingle();
    if (data) {
      prof = data;
      const url = me.user_metadata?.avatar_url || "";
      if (okAvatar(url)) sb.rpc("fim_sync_avatar", { p_url: url }).then(() => loaders.equipe());
    }
  }
  $("myId").textContent = myId || "introuvable";
  renderWho(); renderRecru(); renderAnn();
  if (isF()) await Promise.all([loaders.membres(), loaders.journal(), loaders.formulaires(), loaders.reponses()]);
  else { M = []; J = []; Rp = []; fSel = null; fEdit = null; if (sb) loaders.formulaires(); }
  if (me) { loaders.site(); loaders.annonces(); loaders.equipe(); }
  renderTeam(); ready = true; route();
}
function renderWho() {
  document.body.classList.toggle("auth", isF());
  $("rAdmin").hidden = !isA(); $("annForm").hidden = !isA(); $("teamAdmin").hidden = !isGest(); $("fNew").hidden = !divsForm().length;
  const pk = POSTES.filter(([k]) => posteOk(k)); $("tPoste").innerHTML = pk.map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join("");
  if (pk.length) $("tChamps").innerHTML = champsPoste(pk[0][0], defauts(pk[0][0]));
  if (!me) { $("who").innerHTML = `<a class="btn sm light" href="#connexion">Espace FIM</a>`; return; }
  const name = prof?.nom || me.user_metadata?.full_name || "Connecté";
  $("who").innerHTML = `${avatarHTML(me.user_metadata?.avatar_url, name, "who-av")}<span>${esc(name)}${prof ? " · " + esc(titre(prof)) : ""}</span><button class="btn sm light" type="button" id="logout">Déconnexion</button>`;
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
  reponses: async () => { if (!isF()) return; const { data, error } = await sb.from("fim_reponses").select("*").order("at", { ascending:false }); if (!error) Rp = data; renderForms(); }
};
const TABLE = { fim_membres: "membres", fim_site: "site", fim_annonces: "annonces", fim_journal: "journal", fim_formulaires: "formulaires", fim_reponses: "reponses" };
const pending = {};
function refetch(t) { const k = TABLE[t]; if (!k) return; clearTimeout(pending[k]); pending[k] = setTimeout(() => loaders[k](), 150); }
async function log(texte) { try { await sb.from("fim_journal").insert({ texte, par: myId, par_nom: prof?.nom || "" }); } catch {} }

/* ---------- Recrutement par division ---------- */
const recOf = id => (R?.divisions || {})[id] || {};
const isOpen = id => !!recOf(id).ouvert;
const linkOk = l => typeof l === "string" && /^https:\/\//.test(l);
function postuler(d, cls = "btn sm p") {
  const r = recOf(d.id); if (!r.ouvert || !linkOk(r.lien)) return "";
  return `<a class="${cls}" href="${esc(r.lien)}"${r.lien.startsWith(location.origin) ? "" : ' target="_blank" rel="noopener"'}>Postuler à ${esc(d.nom)}</a>`;
}
function renderRecru() {
  if (R == null) return;
  const open = DIV.filter(d => isOpen(d.id));
  $("recStrip").innerHTML = `<b>Recrutements</b>` + DIV.map(d => `<a class="pill ${isOpen(d.id) ? "open" : ""}" href="#div-${d.id}"><i></i>${esc(d.nom)} · ${isOpen(d.id) ? "ouvert" : "fermé"}</a>`).join("")
    + (open.length ? `<a class="btn sm p" href="#recrutement" style="margin-left:auto">Postuler</a>` : "");
  $("recGrid").innerHTML = DIV.map(d => { const r = recOf(d.id);
    return `<div class="reccard">${logoHTML(d, "md")}<div><h3>${esc(d.nom)}</h3>
      <p><span class="pill ${r.ouvert ? "open" : ""}"><i></i>${r.ouvert ? "Recrutement ouvert" : "Recrutement fermé"}</span></p>
      <p>${esc(r.message || (r.ouvert ? "Les candidatures sont ouvertes." : "Les prochaines dates seront annoncées sur le Discord."))}</p>
      ${postuler(d) ? `<div class="row">${postuler(d)}</div>` : ""}</div></div>`; }).join("");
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
  const data = { divisions, conditions: $("rCondIn").value.trim(), majPar: prof.nom };
  const { error } = await sb.from("fim_site").upsert({ id: "recrutement", data, updated_at: new Date().toISOString() });
  if (error) { $("rSaved").textContent = "Échec de l'enregistrement."; return; }
  $("rSaved").textContent = "Enregistré."; R = data; renderRecru();
  const changes = DIV.filter(d => !!before[d.id]?.ouvert !== divisions[d.id].ouvert).map(d => `${divisions[d.id].ouvert ? "ouvert" : "fermé"} ${d.nom}`);
  log(changes.length ? "a " + changes.join(", ") : "a modifié les infos de recrutement");
};

/* ---------- Annonces ---------- */
function renderAnn() {
  if (!sb) { $("annonces").innerHTML = `<div class="empty">Aucune annonce.</div>`; return; }
  $("annonces").innerHTML = A.length ? A.map(a => `<article class="ann"><h3>${esc(a.titre)}</h3><time><span class="divtag">${esc(a.division ? divOf(a.division)?.nom || "" : "Haut Commandement")}</span>${esc(fmt(a.at))}${a.par_nom ? " · " + esc(a.par_nom) : ""}</time><p>${esc(a.texte)}</p>${isA() ? `<div class="row"><button class="btn ghost sm" type="button" data-ann="${esc(a.id)}">Supprimer</button></div>` : ""}</article>`).join("") : `<div class="empty">Aucune annonce pour le moment.</div>`;
}
$("annForm").onsubmit = async e => { e.preventDefault(); if (!isA()) return;
  const titre = $("aTitre").value.trim(), texte = $("aTxt").value.trim(), division = $("aDiv").value; if (!titre || !texte) return;
  const { error } = await sb.from("fim_annonces").insert({ titre, texte, division, par_nom: prof.nom });
  if (error) { banner("Publication impossible."); return; }
  $("aTitre").value = ""; $("aTxt").value = ""; loaders.annonces(); log(`a publié l'annonce « ${titre} »`);
};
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
    const cards = L.length ? L.map(m => card(m, g)).join("")
      : `<div class="empty">Aucun membre pour l'instant.</div>`;
    return `<div class="tgroup"><h3>${esc(g.label)}${g.sous ? ` <small>${esc(g.sous)}</small>` : ""} <small>${L.length}</small></h3><div class="tgrid">${cards}</div></div>`;
  }).join("");
  if (!isGest()) return;
  const order = p => GROUPES.findIndex(x => x.k === p);
  const L = M.filter(m => isA() || m.discord_id === myId || canTouch(m)).sort((a, b) => order(a.poste) - order(b.poste) || rangIdx(a) - rangIdx(b) || a.nom.localeCompare(b.nom));
  $("mTable").innerHTML = `<thead><tr><th>Nom</th><th>ID Discord</th><th>Poste</th><th>Grade / unité</th><th>Admin du site</th><th></th></tr></thead><tbody>${L.map(m => { const t = canTouch(m); return `<tr>
    <td><span class="mrow">${avatarHTML(m.avatar, m.nom, "av sm")}<b>${esc(m.nom)}</b>${m.discord_id === myId ? " <small>(toi)</small>" : ""}</span></td><td><code>${esc(m.discord_id)}</code></td>
    <td>${t ? `<select data-poste="${esc(m.discord_id)}" aria-label="Poste de ${esc(m.nom)}">${POSTES.filter(([k]) => posteOk(k) || m.poste === k).map(([k, l]) => `<option value="${k}" ${m.poste === k ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>` : esc(posteLabel(m.poste))}</td>
    <td><div class="fx">${t ? champsPoste(m.poste, m, m.discord_id) : esc(titre(m))}</div></td>
    <td>${isSA() && m.discord_id !== myId ? `<label class="chk"><input type="checkbox" data-adm="${esc(m.discord_id)}" ${m.admin ? "checked" : ""}> Admin</label>` : (m.admin ? "Oui" : "")}</td>
    <td>${t ? `<button class="btn ghost sm" type="button" data-rm="${esc(m.discord_id)}">Retirer</button>` : ""}</td></tr>`; }).join("")}</tbody>`;
}
// valeurs par défaut quand on change de poste
const defauts = k => { const g = grp(k); return { rang: g?.rangs ? g.rangs[g.rangs.length - 1][1] : (g?.libre || ""), unite: g?.unite ? (isCol() && !isA() ? prof.unite : UNITES[0][0]) : "" }; };
$("tPoste").onchange = () => { $("tChamps").innerHTML = champsPoste($("tPoste").value, defauts($("tPoste").value)); };
$("teamForm").onsubmit = async e => { e.preventDefault(); if (!isGest()) return;
  const poste = $("tPoste").value, g = grp(poste), box = $("tChamps");
  const m = { discord_id: $("tId").value.trim(), nom: $("tNom").value.trim(), poste,
    rang: (box.querySelector(".fx-rang")?.value || "").trim(), unite: box.querySelector(".fx-unite")?.value || "" };
  if (!g.rangs && !g.libre) m.rang = "";
  if (!posteOk(poste) || !rangOk(poste, m.rang) || !uniteOk(m.unite)) { $("teamMsg").textContent = "Tu ne peux pas ajouter quelqu'un à ce poste ou ce grade."; return; }
  if (!/^[0-9]{15,21}$/.test(m.discord_id)) { $("teamMsg").textContent = "L'ID Discord doit contenir uniquement des chiffres (15 à 21)."; return; }
  const { error } = await sb.from("fim_membres").insert(m);
  if (error) { $("teamMsg").textContent = error.code === "23505" ? "Cet ID Discord est déjà dans l'équipe." : "Ajout impossible (droits insuffisants ?)."; return; }
  $("teamMsg").textContent = ""; ["tId","tNom"].forEach(i => $(i).value = "");
  loaders.membres(); log(`a ajouté ${m.nom} (${titre(m)})`);
};
$("mTable").addEventListener("change", async e => {
  const a = e.target.closest("[data-adm]"), s = e.target.closest("[data-poste]"), f = e.target.closest(".fx-rang, .fx-unite");
  const id = a?.dataset.adm || s?.dataset.poste || f?.dataset.id; if (!id) return; const m = M.find(x => x.discord_id === id);
  let upd, msg;
  if (a && isSA()) { upd = { admin: a.checked }; msg = a.checked ? `a nommé ${m?.nom} admin du site` : `a retiré les droits d'admin à ${m?.nom}`; }
  else if (s && canTouch(m) && posteOk(s.value)) { upd = { poste: s.value, ...defauts(s.value) }; msg = `a passé ${m?.nom} en ${posteLabel(s.value)}`; }
  else if (f && canTouch(m)) { upd = f.classList.contains("fx-rang") ? { rang: f.value.trim().slice(0, 40) } : { unite: f.value }; msg = `a modifié ${m?.nom} : ${f.value}`; }
  else return;
  const { error } = await sb.from("fim_membres").update(upd).eq("discord_id", id);
  if (error) banner("Modification impossible."); else log(msg);
  loaders.membres();
});
$("mTable").addEventListener("click", e => { const b = e.target.closest("[data-rm]"); if (!b) return;
  const m = M.find(x => x.discord_id === b.dataset.rm); if (!m || !canTouch(m)) return;
  ask(`Retirer ${m?.nom || "ce membre"} ?`, "Il perdra immédiatement l'accès à l'espace FIM.", async () => {
    const { error } = await sb.from("fim_membres").delete().eq("discord_id", b.dataset.rm); if (error) throw error;
    log(`a retiré ${m?.nom || "un membre"} de l'équipe`); loaders.membres(); }, "", "Retirer"); });

/* ---------- Formulaires ---------- */
const QTYPES = [["court","Réponse courte"],["long","Paragraphe"],["nombre","Nombre"],["choix","Choix unique"],["cases","Cases à cocher"],["roblox","Pseudo Roblox"],["discord","Pseudo Discord"]];
const qid = () => "q" + Math.random().toString(36).slice(2, 8);
const formUrl = id => location.origin + location.pathname + "#form-" + id;
const TPL = () => [
  { id: qid(), label: "Pseudo Roblox", type: "roblox", requis: true, options: [] },
  { id: qid(), label: "Pseudo Discord", type: "discord", requis: true, options: [] },
  { id: qid(), label: "Quelles sont tes disponibilités ?", type: "long", requis: true, options: [] },
  { id: qid(), label: "As-tu déjà de l'expérience en RP Fondation SCP ? Laquelle ?", type: "long", requis: false, options: [] },
  { id: qid(), label: "Pourquoi cette division ?", type: "long", requis: true, options: [] },
  { id: qid(), label: "Règlement", type: "cases", requis: true, options: ["J'ai lu et j'accepte le règlement"] }
];
const answerOf = (f, r, type) => { const q = (f?.questions || []).find(q => q.type === type); return q ? String(r.data?.[q.id] ?? "").trim() : ""; };
const formDiv = f => f.division ? divOf(f.division)?.nom || "" : "";
function renderPubForms() {
  const open = Fm.filter(f => f.ouvert);
  $("homeForms").hidden = !open.length; $("pubFormsSec").hidden = !open.length;
  $("homeForms").innerHTML = open.length ? `<div class="wrap"><span>Formulaire${open.length > 1 ? "s" : ""} ouvert${open.length > 1 ? "s" : ""} :</span>${open.map(f => `<a class="btn sm light" href="#form-${esc(f.id)}">${esc(f.titre)}</a>`).join("")}</div>` : "";
  $("pubForms").innerHTML = open.map(f => `<a class="flink" href="#form-${esc(f.id)}"><div><b>${esc(f.titre)}</b><span>${esc([formDiv(f), (f.description || "").split("\n")[0].slice(0, 120)].filter(Boolean).join(" · "))}</span></div><span class="btn sm light">Remplir</span></a>`).join("");
}
function renderPublicForm() {
  const f = Fm.find(x => x.id === curForm);
  if (!fmLoaded) { $("pfBody").innerHTML = `<div class="empty">Chargement…</div>`; return; }
  if (!f) { $("pfTitre").textContent = "Formulaire introuvable"; $("pfDesc").textContent = ""; $("pfBody").innerHTML = `<p class="lead">Ce formulaire est fermé ou n'existe plus.</p><div class="row mt"><a class="btn light" href="#accueil">Retour à l'accueil</a></div>`; return; }
  $("pfTitre").textContent = f.titre; $("pfDesc").textContent = [formDiv(f), f.description].filter(Boolean).join(" — ");
  if (!f.ouvert && !isF()) { $("pfBody").innerHTML = `<p class="lead">Ce formulaire est actuellement fermé.</p>`; return; }
  let sent = false; try { sent = localStorage.getItem("fim_sent_" + f.id) === "1"; } catch {}
  if (sent) { $("pfBody").innerHTML = `<div class="panel thanks"><h2>Merci !</h2><p class="lead" style="margin:0 auto">Ta réponse a bien été envoyée.</p><div class="row mt" style="justify-content:center"><button class="btn ghost" type="button" id="pfAgain">Envoyer une autre réponse</button></div></div>`; return; }
  const field = q => {
    const req = q.requis ? ` <span class="req">*</span>` : "", n = esc(q.id);
    if (q.type === "long") return `<div class="q"><label for="${n}">${esc(q.label)}${req}</label><textarea id="${n}" name="${n}" maxlength="1500"></textarea></div>`;
    if (q.type === "choix" || q.type === "cases") return `<fieldset class="q" style="border:0;padding:0;margin:0 0 22px"><legend class="ql">${esc(q.label)}${req}</legend><div class="opts">${(q.options || []).map(o => `<label class="chk"><input type="${q.type === "choix" ? "radio" : "checkbox"}" name="${n}" value="${esc(o)}"> ${esc(o)}</label>`).join("")}</div></fieldset>`;
    const hint = q.type === "roblox" ? `<span class="hint">Ton nom d'utilisateur Roblox exact.</span>` : q.type === "discord" ? `<span class="hint">Pour qu'on puisse te contacter.</span>` : "";
    return `<div class="q"><label for="${n}">${esc(q.label)}${req}${hint}</label><input type="${q.type === "nombre" ? "number" : "text"}" id="${n}" name="${n}" maxlength="${q.type === "roblox" ? 20 : 200}" autocomplete="off"></div>`;
  };
  $("pfBody").innerHTML = `<form class="pform" id="pf" novalidate>${!f.ouvert ? `<p class="note">Aperçu : ce formulaire est fermé au public.</p>` : ""}
    ${(f.questions || []).map(field).join("")}
    <div class="hp" aria-hidden="true"><label>Ne pas remplir<input type="text" name="site_web" tabindex="-1" autocomplete="off"></label></div>
    <p class="msg" id="pfMsg"></p><div class="row mt"><button class="btn p" type="submit" id="pfBtn" ${f.ouvert ? "" : "disabled"}>Envoyer</button></div>
    <p class="note">Les réponses ne sont visibles que par le commandement.</p></form>`;
}
$("pfBody").addEventListener("click", e => { if (e.target.id === "pfAgain") { try { localStorage.removeItem("fim_sent_" + curForm); } catch {} renderPublicForm(); } });
$("pfBody").addEventListener("submit", async e => {
  if (e.target.id !== "pf") return; e.preventDefault();
  const f = Fm.find(x => x.id === curForm); if (!f || !f.ouvert) return;
  const fd = new FormData(e.target); if (fd.get("site_web")) return;
  const data = {}; let err = "";
  for (const q of f.questions || []) {
    const v = q.type === "cases" ? fd.getAll(q.id) : String(fd.get(q.id) ?? "").trim();
    if (q.requis && (!v || (Array.isArray(v) && !v.length))) { err = `Réponds à : « ${q.label} »`; break; }
    if (q.type === "roblox" && v && !/^[A-Za-z0-9_]{3,20}$/.test(v)) { err = "Le pseudo Roblox doit faire 3 à 20 caractères (lettres, chiffres et _)."; break; }
    if (q.type === "nombre" && v && isNaN(Number(v))) { err = `« ${q.label} » doit être un nombre.`; break; }
    if (v && (!Array.isArray(v) || v.length)) data[q.id] = v;
  }
  if (err) { $("pfMsg").textContent = err; return; }
  $("pfBtn").disabled = true; $("pfMsg").textContent = "";
  const { error } = await sb.from("fim_reponses").insert({ form: f.id, data });
  if (error) { $("pfMsg").textContent = "Envoi impossible : le formulaire est peut-être fermé."; $("pfBtn").disabled = false; return; }
  try { localStorage.setItem("fim_sent_" + f.id, "1"); } catch {}
  renderPublicForm(); window.scrollTo(0, 0);
});
function renderForms() {
  const pend = Rp.filter(r => r.statut === "attente").length;
  $("repBadge").hidden = !pend; $("repBadge").textContent = pend;
  if (!isF()) return;
  $("fList").innerHTML = Fm.length ? Fm.map(f => { const n = Rp.filter(r => r.form === f.id && r.statut === "attente").length;
    return `<button class="item" type="button" data-form="${esc(f.id)}" aria-current="${fSel === f.id && !fEdit}"><b>${esc(f.titre)}</b><span class="tag ${f.ouvert ? "ok" : "lock"}">${f.ouvert ? "Ouvert" : "Fermé"}</span><span class="meta" style="grid-column:1/-1;margin:0">${esc(formDiv(f) || "Général")}${n ? ` · ${n} à traiter` : ""}</span></button>`; }).join("")
    : `<div class="empty">Aucun formulaire.${divsForm().length ? " Crée le premier avec le bouton au-dessus." : ""}</div>`;
  if (fEdit) return;
  renderFormMain();
}
function renderFormMain() {
  const f = Fm.find(x => x.id === fSel);
  if (!f) { $("fMain").innerHTML = `<div class="empty">Choisis un formulaire pour voir ses réponses.</div>`; return; }
  const all = Rp.filter(r => r.form === f.id), L = all.filter(r => fFilt === "tous" || r.statut === fFilt);
  const ST = { attente: ["À traiter", "run"], accepte: ["Acceptée", "ok"], refuse: ["Refusée", "bad"], traite: ["Traitée", "lock"] };
  const card = r => {
    const rbx = answerOf(f, r, "roblox"), dsc = answerOf(f, r, "discord"), known = new Set((f.questions || []).map(q => q.id));
    const rows = (f.questions || []).filter(q => r.data?.[q.id] != null).map(q => `<dt>${esc(q.label)}</dt><dd>${esc(Array.isArray(r.data[q.id]) ? r.data[q.id].join(", ") : r.data[q.id])}</dd>`).join("")
      + Object.keys(r.data || {}).filter(k => !known.has(k)).map(k => `<dt>(question supprimée)</dt><dd>${esc(r.data[k])}</dd>`).join("");
    const st = ST[r.statut] || ST.attente;
    const acts = r.statut === "attente"
      ? `<button class="btn ok sm" type="button" data-acc="${esc(r.id)}">Accepter</button><button class="btn no sm" type="button" data-ref="${esc(r.id)}">Refuser</button><button class="btn light sm" type="button" data-trt="${esc(r.id)}">Marquer comme traitée</button>`
      : `<span class="note" style="margin:0">${esc(st[0])} par ${esc(r.traite_nom || "")} le ${esc(fmt(r.traite_at))}${r.motif ? " · Motif : " + esc(r.motif) : ""}</span>`;
    return `<div class="rep"><div class="rep-h"><div><b>${esc(rbx || dsc || "Réponse")}</b><div class="meta" style="margin-top:2px">Reçue le ${esc(fmt(r.at))}</div></div><span class="tag ${st[1]}">${st[0]}</span></div>
      <dl>${rows || "<dt>—</dt><dd>Réponse vide</dd>"}</dl><div class="row mt">${acts}${canForm(f) ? `<button class="btn ghost sm" type="button" data-delrep="${esc(r.id)}">Supprimer</button>` : ""}</div></div>`;
  };
  const cnt = k => all.filter(r => k === "tous" || r.statut === k).length;
  $("fMain").innerHTML = `<div class="dh"><div><h2>${esc(f.titre)}</h2><div class="meta">${esc([formDiv(f) || "Général", f.description].filter(Boolean).join(" · "))}</div>
      <div class="linkbox"><code>${esc(formUrl(f.id))}</code><button class="btn sm light" type="button" id="fCopy">Copier le lien</button><a class="btn sm ghost" href="#form-${esc(f.id)}">Voir</a></div></div>
    <div class="row"><span class="tag ${f.ouvert ? "ok" : "lock"}">${f.ouvert ? "Ouvert" : "Fermé"}</span>${canForm(f) ? `<button class="btn sm ${f.ouvert ? "light" : "ok"}" type="button" id="fToggle">${f.ouvert ? "Fermer" : "Ouvrir"}</button><button class="btn sm light" type="button" id="fEditBtn">Modifier</button><button class="btn sm ghost" type="button" id="fDel">Supprimer</button>` : ""}</div></div>
    <div class="chips">${[["attente","À traiter"],["accepte","Acceptées"],["refuse","Refusées"],["traite","Traitées"],["tous","Toutes"]].map(([k, l]) => `<button class="chip" type="button" data-ff="${k}" aria-pressed="${fFilt === k}">${l} (${cnt(k)})</button>`).join("")}</div>
    ${L.length ? L.map(card).join("") : `<div class="empty">Aucune réponse ici.</div>`}`;
}
function renderBuilder() {
  const e = fEdit;
  $("fMain").innerHTML = `<h2 class="h-md">${e.id ? "Modifier le formulaire" : "Nouveau formulaire"}</h2>
    <label class="f" for="fbT">Titre</label><input type="text" id="fbT" maxlength="100" value="${esc(e.titre)}" placeholder="Ex : Candidature Epsilon-11">
    <label class="f" for="fbDiv">Division concernée</label><select id="fbDiv">${divsForm().map(id => `<option value="${id}" ${e.division === id ? "selected" : ""}>${esc(id ? divOf(id)?.nom : "Général (toute la FIM)")}</option>`).join("")}</select>
    <label class="f" for="fbD">Description (facultatif)</label><textarea id="fbD" maxlength="1500">${esc(e.description)}</textarea>
    <div class="row mt"><h3 class="h-sm" style="margin:0 auto 0 0">Questions</h3>${!e.questions.length ? `<button class="btn sm light" type="button" id="fbTpl">Utiliser le modèle « Candidature »</button>` : ""}</div>
    <div id="fbQs">${e.questions.map((q, i) => `<div class="qed" data-i="${i}">
      <div class="qrow"><input type="text" data-k="label" maxlength="200" value="${esc(q.label)}" placeholder="Question ${i + 1}" aria-label="Intitulé de la question ${i + 1}">
      <select data-k="type" aria-label="Type de réponse">${QTYPES.map(([k, l]) => `<option value="${k}" ${q.type === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
      ${q.type === "choix" || q.type === "cases" ? `<textarea data-k="options" style="margin-top:8px;min-height:70px" placeholder="Une option par ligne" aria-label="Options">${esc((q.options || []).join("\n"))}</textarea>` : ""}
      <div class="qbar"><label class="chk"><input type="checkbox" data-k="requis" ${q.requis ? "checked" : ""}> Obligatoire</label>
      <button class="btn ghost" type="button" data-act="up" ${i ? "" : "disabled"} aria-label="Monter">↑</button><button class="btn ghost" type="button" data-act="down" ${i < e.questions.length - 1 ? "" : "disabled"} aria-label="Descendre">↓</button><button class="btn ghost" type="button" data-act="del">Supprimer</button></div></div>`).join("")}</div>
    <div class="row mt"><button class="btn light" type="button" id="fbAdd">+ Ajouter une question</button></div>
    <p class="msg" id="fbMsg"></p>
    <div class="row mt"><button class="btn p" type="button" id="fbSave">Enregistrer</button><button class="btn ghost" type="button" id="fbCancel">Annuler</button></div>`;
}
$("fNew").onclick = () => { if (!divsForm().length) return; fEdit = { id: null, titre: "", description: "", division: divsForm()[0], questions: [] }; fSel = null; renderForms(); renderBuilder(); };
$("fList").onclick = e => { const b = e.target.closest("[data-form]"); if (!b) return; fSel = b.dataset.form; fEdit = null; fFilt = "attente"; renderForms(); };
$("fMain").addEventListener("input", e => { if (!fEdit) return;
  if (e.target.id === "fbT") fEdit.titre = e.target.value; else if (e.target.id === "fbD") fEdit.description = e.target.value; else if (e.target.id === "fbDiv") fEdit.division = e.target.value;
  const box = e.target.closest("[data-i]"), k = e.target.dataset.k; if (!box || !k) return;
  const q = fEdit.questions[+box.dataset.i];
  if (k === "requis") q.requis = e.target.checked;
  else if (k === "options") q.options = e.target.value.split("\n").map(x => x.trim()).filter(Boolean);
  else if (k === "type") { q.type = e.target.value; if (q.type === "roblox" || q.type === "discord") q.requis = true; renderBuilder(); }
  else q[k] = e.target.value;
});
$("fMain").addEventListener("click", async e => {
  const t = e.target;
  if (fEdit) {
    const box = t.closest("[data-i]"), act = t.dataset.act;
    if (box && act) { const i = +box.dataset.i, Q = fEdit.questions;
      if (act === "del") Q.splice(i, 1); if (act === "up" && i) [Q[i - 1], Q[i]] = [Q[i], Q[i - 1]]; if (act === "down" && i < Q.length - 1) [Q[i + 1], Q[i]] = [Q[i], Q[i + 1]];
      renderBuilder(); return; }
    if (t.id === "fbAdd") { fEdit.questions.push({ id: qid(), label: "", type: "court", requis: false, options: [] }); renderBuilder(); $("fbQs").lastElementChild?.querySelector("input")?.focus(); return; }
    if (t.id === "fbTpl") { fEdit.questions = TPL(); if (!fEdit.titre) fEdit.titre = "Candidature FIM"; renderBuilder(); return; }
    if (t.id === "fbCancel") { fEdit = null; renderForms(); return; }
    if (t.id === "fbSave") {
      const e2 = fEdit, msg = m => $("fbMsg").textContent = m;
      if (!divsForm().includes(e2.division || "")) return msg("Tu ne peux pas créer de formulaire pour cette division.");
      if (!e2.titre.trim()) return msg("Donne un titre au formulaire.");
      if (!e2.questions.length) return msg("Ajoute au moins une question.");
      if (e2.questions.some(q => !q.label.trim())) return msg("Chaque question doit avoir un intitulé.");
      if (e2.questions.some(q => (q.type === "choix" || q.type === "cases") && !(q.options || []).length)) return msg("Les questions à choix ont besoin d'au moins une option.");
      const row = { titre: e2.titre.trim(), description: e2.description.trim(), division: e2.division || "", questions: e2.questions.map(q => ({ id: q.id, label: q.label.trim(), type: q.type, requis: !!q.requis, options: q.type === "choix" || q.type === "cases" ? q.options : [] })) };
      const res = e2.id ? await sb.from("fim_formulaires").update(row).eq("id", e2.id).select().single()
                        : await sb.from("fim_formulaires").insert({ ...row, ouvert: false, cree_par: myId, cree_nom: prof.nom }).select().single();
      if (res.error) return msg("Enregistrement impossible (droits requis).");
      log(e2.id ? `a modifié le formulaire « ${row.titre} »` : `a créé le formulaire « ${row.titre} »`);
      fSel = res.data.id; fEdit = null; await loaders.formulaires(); return;
    }
    return;
  }
  const f = Fm.find(x => x.id === fSel); if (!f) return;
  const ff = t.closest("[data-ff]"); if (ff) { fFilt = ff.dataset.ff; renderFormMain(); return; }
  if (t.id === "fCopy") { try { await navigator.clipboard.writeText(formUrl(f.id)); t.textContent = "Copié !"; } catch { t.textContent = "Sélectionne le lien"; } return; }
  if (t.id === "fToggle" && canForm(f)) { const { error } = await sb.from("fim_formulaires").update({ ouvert: !f.ouvert }).eq("id", f.id); if (error) return banner("Changement impossible.");
    log(`${f.ouvert ? "a fermé" : "a ouvert"} le formulaire « ${f.titre} »`); loaders.formulaires(); return; }
  if (t.id === "fEditBtn" && canForm(f)) { fEdit = { id: f.id, titre: f.titre, description: f.description || "", division: f.division || "", questions: JSON.parse(JSON.stringify(f.questions || [])) }; renderForms(); renderBuilder(); return; }
  if (t.id === "fDel" && canForm(f)) { ask(`Supprimer « ${f.titre} » ?`, "Le formulaire et toutes ses réponses seront supprimés définitivement.", async () => {
      const { error } = await sb.from("fim_formulaires").delete().eq("id", f.id); if (error) throw error;
      log(`a supprimé le formulaire « ${f.titre} »`); fSel = null; await Promise.all([loaders.formulaires(), loaders.reponses()]); }, "", "Supprimer"); return; }
  const id = t.dataset.acc || t.dataset.ref || t.dataset.trt || t.dataset.delrep; if (!id) return;
  const r = Rp.find(x => x.id === id); if (!r) return;
  const who = answerOf(f, r, "roblox") || answerOf(f, r, "discord") || "cette réponse";
  const done = (statut, extra = {}) => sb.from("fim_reponses").update({ statut, traite_par: myId, traite_nom: prof.nom, traite_at: new Date().toISOString(), ...extra }).eq("id", r.id);
  if (t.dataset.acc) { const { error } = await done("accepte"); if (error) return banner("Action impossible."); log(`a accepté ${who} (« ${f.titre} »)`); loaders.reponses(); }
  else if (t.dataset.ref) {
    ask(`Refuser ${who} ?`, "Tu peux préciser un motif (visible uniquement par le commandement).", async () => {
      const { error } = await done("refuse", { motif: ($("refM")?.value || "").trim().slice(0, 300) }); if (error) throw error;
      log(`a refusé ${who} (« ${f.titre} »)`); loaders.reponses(); }, `<label class="f" for="refM">Motif (facultatif)</label><input type="text" id="refM" maxlength="300">`, "Refuser");
  } else if (t.dataset.trt) { const { error } = await done("traite"); if (error) return banner("Action impossible."); loaders.reponses(); }
  else if (t.dataset.delrep && canForm(f)) ask("Supprimer cette réponse ?", "Elle sera supprimée définitivement.", async () => { const { error } = await sb.from("fim_reponses").delete().eq("id", r.id); if (error) throw error; loaders.reponses(); }, "", "Supprimer");
});

/* ---------- Historique ---------- */
function renderLog() {
  const q = norm($("hq").value);
  const L = J.filter(j => !q || norm((j.par_nom || "") + " " + j.texte).includes(q));
  $("log").innerHTML = L.length ? L.map(j => `<li><time>${esc(fmt(j.at))}</time><span><b>${esc(j.par_nom)}</b> ${esc(j.texte)}</span></li>`).join("") : `<li class="empty">${J.length ? "Rien ne correspond." : "Aucune action pour l'instant."}</li>`;
}
$("hq").oninput = renderLog;

/* ---------- Fenêtre de confirmation ---------- */
let mCb = null;
function ask(t, p, cb, extra, label) { $("mT").textContent = t; $("mP").textContent = p; $("mX").innerHTML = extra || ""; $("mYes").textContent = label || "Confirmer"; mCb = cb; $("ov").classList.add("on"); $("mNo").focus(); }
function closeM() { $("ov").classList.remove("on"); mCb = null; }
$("mNo").onclick = closeM;
$("ov").onclick = e => { if (e.target.id === "ov") closeM(); };
addEventListener("keydown", e => { if (e.key === "Escape") closeM(); });
$("mYes").onclick = async () => { const cb = mCb; $("mYes").disabled = true;
  try { if (cb) await cb(); } catch { banner("L'action a échoué. Vérifie tes droits et ta connexion."); }
  $("mYes").disabled = false; closeM(); };

/* ---------- Démarrage ---------- */
renderStatic(); renderWho(); renderTeam(); renderAnn(); route();
if (sb) {
  loaders.site(); loaders.annonces(); loaders.equipe(); loaders.formulaires();
  sb.channel("fim08").on("postgres_changes", { event: "*", schema: "public" }, p => refetch(p.table)).subscribe();
  let first = true;
  sb.auth.onAuthStateChange((ev, session) => { if (!first && ev === "TOKEN_REFRESHED") return; first = false; setTimeout(() => setUser(session?.user), 0); });
} else { R = {}; renderRecru(); ready = true; route(); }
