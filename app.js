'use strict';

/* =========================================================================
   Mon Poste — déroulé heure par heure + planning des postes.
   Tout reste sur le téléphone (localStorage) : rien n'est envoyé sur internet.
   Astuce de test : ajouter ?demo=2026-12-31T17:45 à l'adresse pour simuler
   une date et une heure.
   ========================================================================= */

const APP_VERSION = '1.0.0';
const STORAGE_KEY = 'mon-poste/v1';

const COULEURS = [
  { id: 'noir', nom: 'Noir' },
  { id: 'rouge', nom: 'Rouge' },
  { id: 'nuit', nom: 'Bleu nuit' },
  { id: 'vert', nom: 'Vert' },
  { id: 'bleu', nom: 'Bleu' },
  { id: 'orange', nom: 'Orange' },
  { id: 'rose', nom: 'Rose' },
  { id: 'gris', nom: 'Gris' },
];
const SEMAINE = [1, 2, 3, 4, 5, 6, 0]; // lundi → dimanche (valeurs de Date#getDay)
const J_INITIALE = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];
const J_COURT = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const J_LONG = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

const F_LONG = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const F_MOIS = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });
const F_MOIS_COURT = new Intl.DateTimeFormat('fr-FR', { month: 'short' });

/* ---------- Fiches de départ, recopiées des feuilles papier ---------- */

function postesDeDepart() {
  const t = (id, texte, jours = []) => ({ id, texte, jours });
  return [
    {
      id: 'coupe-noire', nom: 'Coupe noire', code: 'CN', couleur: 'noir',
      plages: [{ debut: '07:30', fin: '12:00' }, { debut: '16:40', fin: '20:00' }],
      blocs: [
        { id: 'cn-soir', heure: '16:40', fin: null, titre: '1er étage · petite SAM', taches: [
          t('cn-soir-1', 'Mise en pyjama + change des résidents qui mangent en petite SAM (certains après le repas : voir la fiche)'),
        ] },
        { id: 'cn-rdc', heure: null, fin: null, titre: 'Après le repas', taches: [
          t('cn-rdc-1', 'Aller chercher et coucher les résidents qui mangent au RDC'),
        ] },
      ],
    },
    {
      id: 'coupe-rouge', nom: 'Coupe rouge', code: 'CR', couleur: 'rouge',
      plages: [{ debut: '07:30', fin: '11:20' }, { debut: '16:00', fin: '20:00' }],
      blocs: [
        { id: 'cr-soir', heure: '16:00', fin: null, titre: '2e étage · avec le poste 21h', taches: [
          t('cr-soir-1', 'Mises en pyjama + changes (fiche 2e étage : bâtiments F, C, D, B)'),
        ] },
        { id: 'cr-suite', heure: null, fin: null, titre: 'Ensuite', taches: [
          t('cr-suite-1', '2e tour (voir la fiche)'),
          t('cr-suite-2', 'Retirer les bas (voir la fiche)'),
        ] },
      ],
    },
    {
      id: 'poste-21h', nom: 'Poste 21h', code: '21h', couleur: 'nuit',
      plages: [{ debut: '13:10', fin: '21:00' }],
      blocs: [
        { id: 'p21-arrivee', heure: '13:10', fin: null, titre: 'Arrivée', taches: [
          t('p21-tel', 'Prendre un téléphone noir « AS NUIT » en salle de soin (1er étage)'),
          t('p21-rdc', 'Raccompagner les résidents qui déjeunent au RDC dans leurs chambres + passage aux WC si besoin'),
          t('p21-netsoins', 'Regarder les transmissions sur NETSOINS et avec les collègues'),
        ] },
        { id: 'p21-sonnettes', heure: '13:30', fin: '14:00', titre: 'Pause déjeuner des collègues', taches: [
          t('p21-sonnettes-1', 'Répondre aux sonnettes'),
        ] },
        { id: 'p21-reassort', heure: '14:00', fin: null, titre: '', taches: [
          t('p21-reassort-1', 'Réassort des chariots de soin des 2 étages : protections, serviettes de toilette, gants, draps…'),
          t('p21-linge', 'Distribution du linge des résidents : aller chercher les armoires de linge en buanderie (RDC)', [2, 5]),
        ] },
        { id: 'p21-pyjamas', heure: '16:00', fin: null, titre: '', taches: [
          t('p21-pyjamas-1', 'Commencer les mises en pyjama + les changes avec l’aide de la coupe rouge (fiche 2e étage)'),
        ] },
        { id: 'p21-sam', heure: '17:40', fin: null, titre: '', taches: [
          t('p21-sam-1', 'Accompagner les résidents qui mangent en SAM du 2e étage'),
        ] },
        { id: 'p21-repas', heure: '18:00', fin: null, titre: '', taches: [
          t('p21-repas-1', 'Distribution des plateaux + aide au repas en SAM'),
        ] },
        { id: 'p21-coucher', heure: null, fin: null, titre: 'Après le repas', taches: [
          t('p21-coucher-1', 'Aide au coucher des résidents de la SAM du 2e'),
          t('p21-coucher-2', 'Puis raccompagner les résidents du RDC : toilettes, mise en pyjama, change + coucher'),
        ] },
        { id: 'p21-transmissions', heure: '20:10', fin: null, titre: '', taches: [
          t('p21-transmissions-1', 'Transmissions avec l’IDE et l’AS de nuit'),
        ] },
        { id: 'p21-tour', heure: null, fin: null, titre: 'Jusqu’à 21h00', taches: [
          t('p21-tour-1', 'Tour des chambres : vérifier que les résidents sont bien couchés'),
          t('p21-tour-2', 'Répondre aux sonnettes'),
        ] },
      ],
    },
    { id: 'repos', nom: 'Repos', code: 'R', couleur: 'vert', plages: [], blocs: [] },
  ];
}

function donneesDeDepart() {
  return {
    version: 1,
    postes: postesDeDepart(),
    planning: {
      '2026-12-22': 'coupe-noire',
      '2026-12-31': 'poste-21h',
      '2027-01-01': 'coupe-rouge',
      '2027-01-02': 'coupe-noire',
    },
    faits: {},
    prefs: {},
  };
}

/* ---------- Petits outils ---------- */

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = (o) => JSON.parse(JSON.stringify(o));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
const maj = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const pad = (n) => String(n).padStart(2, '0');
const estHeure = (v) => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const estIso = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const enMin = (v) => (estHeure(v) ? Number(v.slice(0, 2)) * 60 + Number(v.slice(3, 5)) : null);
const hm = (m) => `${Math.floor(m / 60)}h${pad(m % 60)}`;
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const deIso = (s) => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j); };
const minutesDe = (d) => d.getHours() * 60 + d.getMinutes();
const mouvementReduit = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function dureeTxt(m) {
  // Espaces insécables : « 7 h 50 » ne se coupe jamais en fin de ligne.
  if (m < 60) return `${m}\u00a0min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h}\u00a0h\u00a0${pad(r)}` : `${h}\u00a0h`;
}

const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${d}</svg>`;
const I = {
  check: svg('<path d="M4.5 12.8l4.6 4.7L20 5.5"/>'),
  ciseaux: svg('<circle cx="6" cy="6.5" r="2.6"/><circle cx="6" cy="17.5" r="2.6"/><path d="M8.2 8l12.3 9.5M8.2 16l12.3-9.5"/>'),
  poubelle: svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12.2A2 2 0 0 0 9 21h6a2 2 0 0 0 2-1.8L18 7M9 7V4.5h6V7"/>'),
  haut: svg('<path d="M12 19V5M6 11l6-6 6 6"/>'),
  bas: svg('<path d="M12 5v14M6 13l6 6 6-6"/>'),
  retour: svg('<path d="M15 5l-7 7 7 7"/>'),
  suite: svg('<path d="M9 5l7 7-7 7"/>'),
  partager: svg('<path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M7 10.5H5.5a1 1 0 0 0-1 1V20a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-8.5a1 1 0 0 0-1-1H17"/>'),
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
};

/* ---------- Heure courante (avec mode démo) ---------- */

const DEMO = (() => {
  const v = new URLSearchParams(window.location.search).get('demo');
  const m = v && v.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{1,2}):(\d{2}))?$/);
  return m ? new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 9), +(m[5] || 0)) : null;
})();
const T0 = Date.now();
const maintenant = () => (DEMO ? new Date(DEMO.getTime() + Date.now() - T0) : new Date());

function relatif(jour) {
  const n = Math.round((deIso(jour) - deIso(iso(maintenant()))) / 86400000);
  if (n === 0) return 'aujourd’hui';
  if (n === 1) return 'demain';
  if (n === -1) return 'hier';
  return n > 1 ? `dans ${n} jours` : `il y a ${-n} jours`;
}

/* ---------- Stockage sur le téléphone ---------- */

let stockageOK = true;
let premiereVisite = false;

/** Identifiant sûr et unique : sinon on en fabrique un neuf. */
const ID_INTERDITS = new Set(['__proto__', 'constructor', 'prototype']);
function idSur(v, vus) {
  let id = typeof v === 'string' || typeof v === 'number' ? String(v) : '';
  if (!/^[\w-]{1,64}$/.test(id) || ID_INTERDITS.has(id) || vus.has(id)) id = uid();
  vus.add(id);
  return id;
}

function normaliser(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.postes)) throw new Error('Format inconnu');
  const sortie = { version: 1, postes: [], planning: {}, faits: {}, prefs: {} };
  const vus = new Set();
  for (const p of d.postes) {
    if (!p || typeof p !== 'object') continue;
    sortie.postes.push({
      id: idSur(p.id, vus),
      nom: String(p.nom || 'Sans nom'),
      code: String(p.code || '').slice(0, 3),
      couleur: COULEURS.some((c) => c.id === p.couleur) ? p.couleur : 'gris',
      plages: (Array.isArray(p.plages) ? p.plages : [])
        .filter((x) => x && estHeure(x.debut) && estHeure(x.fin))
        .map((x) => ({ debut: x.debut, fin: x.fin })),
      blocs: (Array.isArray(p.blocs) ? p.blocs : []).filter((b) => b && typeof b === 'object').map((b) => ({
        id: idSur(b.id, vus),
        heure: estHeure(b.heure) ? b.heure : null,
        fin: estHeure(b.fin) ? b.fin : null,
        titre: String(b.titre || ''),
        taches: (Array.isArray(b.taches) ? b.taches : []).filter((t) => t && typeof t === 'object').map((t) => ({
          id: idSur(t.id, vus),
          texte: String(t.texte || ''),
          jours: (Array.isArray(t.jours) ? t.jours : []).map(Number).filter((j) => Number.isInteger(j) && j >= 0 && j <= 6),
        })),
      })),
    });
  }
  const ids = new Set(sortie.postes.map((p) => p.id));
  if (d.planning && typeof d.planning === 'object') {
    for (const [jour, id] of Object.entries(d.planning)) if (estIso(jour) && ids.has(id)) sortie.planning[jour] = id;
  }
  if (d.faits && typeof d.faits === 'object') {
    for (const [jour, f] of Object.entries(d.faits)) {
      if (estIso(jour) && f && typeof f === 'object') sortie.faits[jour] = Object.fromEntries(Object.keys(f).filter((k) => f[k]).map((k) => [k, true]));
    }
  }
  if (d.prefs && typeof d.prefs === 'object') sortie.prefs = { installMasque: !!d.prefs.installMasque };
  return sortie;
}

function charger() {
  let brut = null;
  try {
    brut = window.localStorage.getItem(STORAGE_KEY);
  } catch (e) {
    stockageOK = false;
    return donneesDeDepart();
  }
  if (!brut) {
    premiereVisite = true;
    return donneesDeDepart();
  }
  try {
    return normaliser(JSON.parse(brut));
  } catch (e) {
    console.warn('Données illisibles, retour aux fiches de départ', e);
    return donneesDeDepart();
  }
}

function enregistrer() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(etat));
    stockageOK = true;
  } catch (e) {
    stockageOK = false;
    toast('Impossible d’enregistrer sur ce téléphone.');
  }
}

function nettoyerFaits() {
  const limite = iso(new Date(maintenant().getTime() - 30 * 86400000));
  let change = false;
  for (const jour of Object.keys(etat.faits)) {
    if (jour < limite) { delete etat.faits[jour]; change = true; }
  }
  if (change) enregistrer();
}

/* ---------- Postes : horaires et déroulé ---------- */

const poste = (id) => etat.postes.find((p) => p.id === id) || null;
const plages = (p) => p.plages
  .filter((x) => estHeure(x.debut) && estHeure(x.fin) && enMin(x.fin) > enMin(x.debut))
  .slice()
  .sort((a, b) => enMin(a.debut) - enMin(b.debut));
const travaille = (p) => !!p && plages(p).length > 0;
const duree = (p) => plages(p).reduce((s, x) => s + enMin(x.fin) - enMin(x.debut), 0);
const codeDe = (p) => (p.code || '').trim() || p.nom.split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 3) || '?';

function horaires(p, sep = ' · ') {
  const pl = plages(p);
  return pl.length ? pl.map((x) => `${hm(enMin(x.debut))} – ${hm(enMin(x.fin))}`).join(sep) : 'Jour sans travail';
}

/** Construit la page du cahier : marques (début, coupure, fin) + étapes, dans l'ordre. */
function deroule(p, date) {
  const pl = plages(p);
  const items = [];
  let derniere = pl.length ? enMin(pl[0].debut) : 0;
  p.blocs.forEach((b, i) => {
    const t = enMin(b.heure);
    if (t != null) derniere = t;
    const taches = b.taches.filter((x) => !date || !x.jours.length || x.jours.includes(date.getDay()));
    if (b.taches.length && !taches.length) return; // étape qui n'a lieu que certains jours
    items.push({ kind: 'bloc', bloc: b, time: t, fin: t != null ? enMin(b.fin) : null, sort: derniere, ord: 1, i, taches });
  });
  pl.forEach((x, i) => {
    const d = enMin(x.debut);
    const f = enMin(x.fin);
    const etapeAuDebut = items.some((it) => it.kind === 'bloc' && it.time === d);
    if (i === 0 && !etapeAuDebut) items.push({ kind: 'debut', time: d, sort: d, ord: 0, i: -1 });
    if (!items.some((it) => it.kind === 'bloc' && it.sort >= d && it.sort < f)) items.push({ kind: 'vide', time: null, sort: d, ord: 0.5, i: -1 });
    if (i < pl.length - 1) items.push({ kind: 'coupure', time: f, jusqua: enMin(pl[i + 1].debut), sort: f, ord: 2, i: -1 });
    else items.push({ kind: 'fin', time: f, sort: f, ord: 2, i: 1e9 });
  });
  return items.sort((a, b) => a.sort - b.sort || a.ord - b.ord || a.i - b.i);
}

/** Où en est le poste à la minute m ? */
function situation(p, m) {
  const pl = plages(p);
  const debut = enMin(pl[0].debut);
  const fin = enMin(pl[pl.length - 1].fin);
  if (m < debut) return { etat: 'avant', debut, dans: debut - m };
  if (m >= fin) return { etat: 'fini', fin };
  for (let i = 0; i < pl.length; i++) {
    const d = enMin(pl[i].debut);
    const f = enMin(pl[i].fin);
    if (m >= d && m < f) return { etat: 'en-cours', debutPlage: d, finPlage: f, derniere: i === pl.length - 1 };
  }
  const reprise = enMin(pl.find((x) => enMin(x.debut) > m).debut);
  return { etat: 'coupure', reprise };
}

const blocFait = (it, faits) => it.taches.length > 0 && it.taches.every((t) => faits[t.id]);

/** L'étape en cours : la dernière étape à heure fixe commencée ; si elle est
    entièrement cochée, on passe aux étapes « sans heure » qui la suivent. */
function blocCourant(items, sit, m, faits) {
  if (sit.etat !== 'en-cours') return null;
  const blocs = items.filter((it) => it.kind === 'bloc');
  let k = -1;
  blocs.forEach((it, j) => { if (it.time != null && it.time <= m && it.sort >= sit.debutPlage) k = j; });
  if (k < 0) return null;
  while (k + 1 < blocs.length && blocs[k + 1].time == null && blocFait(blocs[k], faits)) k++;
  return blocs[k];
}

function etapeSuivante(items, courant, m) {
  const estEtape = (it) => it.kind === 'bloc' || it.kind === 'coupure' || it.kind === 'fin';
  if (courant) return items.slice(items.indexOf(courant) + 1).find(estEtape) || null;
  return items.find((it) => estEtape(it) && it.sort > m) || null;
}

function resumeBloc(it, faits = {}) {
  const t = it.taches.find((x) => !faits[x.id]) || it.taches[0];
  if (!t) return it.bloc.titre || 'Étape';
  const autres = it.taches.length - 1;
  return t.texte + (autres > 0 ? ` (+${autres})` : '');
}

/* ---------- Vue « Aujourd'hui » (et aperçu d'un autre jour) ---------- */

function vueJour(dateIso) {
  const n = maintenant();
  const aujourdhui = iso(n);
  const jour = estIso(dateIso) ? dateIso : aujourdhui;
  const enDirect = jour === aujourdhui;
  const d = enDirect ? n : deIso(jour);
  const p = poste(etat.planning[jour]);

  let html = '';
  if (!enDirect) html += `<a class="retour" href="#/planning">${I.retour}<span>Planning</span></a>`;
  html += `<header class="entete rise" style="--i:0">
    <p class="surtitre">${enDirect ? 'Aujourd’hui' : esc(maj(relatif(jour)))}</p>
    <h1 class="titre">${esc(maj(F_LONG.format(d)))}</h1>
  </header>`;
  if (!stockageOK) html += '<p class="alerte">Stockage indisponible : les changements ne seront pas gardés (navigation privée ?).</p>';
  if (enDirect) html += bandeauInstallation();

  if (!travaille(p)) return html + carteSansPoste(p, enDirect, jour);

  const items = deroule(p, d);
  if (!enDirect) {
    return html + carteApercu(p, jour)
      + '<h2 class="section rise" style="--i:3">Déroulé</h2>'
      + feuille(items, { posteId: p.id });
  }
  const m = minutesDe(n);
  const faits = etat.faits[jour] || {};
  const sit = situation(p, m);
  const courant = blocCourant(items, sit, m, faits);
  return html + carteDuJour(p, sit, items, courant, m, faits)
    + '<h2 class="section rise" style="--i:3">Déroulé</h2>'
    + feuille(items, { posteId: p.id, direct: { m, sit, courant, faits } })
    + prochains(2, 'Ensuite au planning');
}

function carteDuJour(p, sit, items, courant, m, faits) {
  let statut;
  let detail;
  if (sit.etat === 'avant') {
    statut = `Commence à ${hm(sit.debut)}`;
    detail = `dans ${dureeTxt(sit.dans)}`;
  } else if (sit.etat === 'en-cours') {
    statut = 'En cours';
    detail = `${sit.derniere ? 'Fin' : 'Coupure'} à ${hm(sit.finPlage)} · dans ${dureeTxt(sit.finPlage - m)}`;
  } else if (sit.etat === 'coupure') {
    statut = 'Coupure';
    detail = `Reprise à ${hm(sit.reprise)} · dans ${dureeTxt(sit.reprise - m)}`;
  } else {
    statut = 'Poste terminé';
    detail = m >= 17 * 60 ? 'Bonne soirée !' : 'Bonne fin de journée !';
  }
  const suivant = sit.etat === 'en-cours' || sit.etat === 'coupure' ? etapeSuivante(items, courant, m) : null;
  const lignes = [];
  if (courant) lignes.push(ligneEtape('Maintenant', courant, null, faits, true));
  if (suivant) lignes.push(ligneEtape('Ensuite', suivant, m, faits, false));

  return `<section class="fiche pc-${p.couleur} rise" style="--i:1" aria-label="Poste du jour">
    <div class="fiche-carte">
      <div class="fiche-onglet"><span class="tampon">${esc(p.nom)}</span><span class="fiche-heures">${horaires(p, '<br>')}</span></div>
      <p class="statut">${statut}</p>
      <p class="statut-detail">${detail}</p>
      ${regle(p, m)}
      ${lignes.length ? `<div class="etapes">${lignes.join('')}</div>` : ''}
      ${courant ? '<button type="button" class="lien-encre" data-action="voir-maintenant">Voir l’étape en cours ↓</button>' : ''}
    </div>
  </section>`;
}

function ligneEtape(label, it, m, faits, enCours) {
  let heure = '';
  let texte = '';
  if (it.kind === 'bloc') {
    heure = it.time != null ? hm(it.time) : '';
    texte = (it.time == null && it.bloc.titre ? `${it.bloc.titre} : ` : '') + resumeBloc(it, faits);
  } else if (it.kind === 'coupure') {
    heure = hm(it.time);
    texte = `Coupure jusqu’à ${hm(it.jusqua)}`;
  } else {
    heure = hm(it.time);
    texte = 'Fin du poste';
  }
  const compte = m != null && it.time != null && it.time > m ? `dans ${dureeTxt(it.time - m)}` : '';
  return `<div class="etape${enCours ? ' maintenant' : ''}">
    <span class="etape-label">${label}${compte ? ` <em class="manuscrit">${compte}</em>` : ''}</span>
    <span class="etape-heure">${heure}</span>
    <span class="etape-texte"><span class="surligne">${esc(texte)}</span></span>
  </div>`;
}

function regle(p, m) {
  const segments = plages(p).map((x, i) => {
    const d = enMin(x.debut);
    const f = enMin(x.fin);
    const pct = Math.max(0, Math.min(100, ((m - d) / (f - d)) * 100));
    return `${i ? `<span class="regle-coupe">${I.ciseaux}</span>` : ''}
      <div class="regle-seg" style="flex:${f - d}">
        <div class="regle-barre"><i style="width:${pct.toFixed(1)}%"></i></div>
        <div class="regle-txt"><span>${hm(d)}</span><span>${hm(f)}</span></div>
      </div>`;
  }).join('');
  return `<div class="regle" role="img" aria-label="Avancement du poste">${segments}</div>`;
}

function carteApercu(p, jour) {
  return `<section class="fiche pc-${p.couleur} rise" style="--i:1">
    <div class="fiche-carte">
      <div class="fiche-onglet"><span class="tampon">${esc(p.nom)}</span><span class="fiche-heures">${horaires(p, '<br>')}</span></div>
      <p class="statut">${dureeTxt(duree(p))} de travail</p>
      <p class="statut-detail">Prévu ${esc(relatif(jour))}</p>
      <button type="button" class="bouton contour" data-action="choisir-jour" data-date="${jour}">Changer le poste</button>
    </div>
  </section>`;
}

function carteSansPoste(p, enDirect, jour) {
  const repos = !!p;
  let html = `<section class="fiche fiche-vide ${repos ? `pc-${p.couleur}` : ''} rise" style="--i:1">
    <div class="fiche-carte">
      <p class="manuscrit grand">${repos ? 'Repos !' : 'Pas de poste'}</p>
      <p class="statut-detail">${repos
        ? (enDirect ? 'Profite bien de ta journée.' : 'Jour de repos.')
        : (enDirect ? 'Rien de prévu aujourd’hui.' : 'Rien de prévu ce jour-là.')}</p>
      ${enDirect ? '' : `<button type="button" class="bouton contour" data-action="choisir-jour" data-date="${jour}">Choisir un poste</button>`}
    </div>
  </section>`;
  if (enDirect) html += prochains(3, 'À venir');
  return html;
}

function aVenir(inclureAujourdhui) {
  const auj = iso(maintenant());
  return Object.entries(etat.planning)
    .filter(([jour, id]) => (inclureAujourdhui ? jour >= auj : jour > auj) && travaille(poste(id)))
    .sort(([a], [b]) => a.localeCompare(b));
}

function prochains(nombre, titre) {
  const liste = aVenir(false).slice(0, nombre);
  if (!liste.length) {
    return '<p class="vide-note rise" style="--i:2">Aucun poste à venir dans le planning. <a href="#/planning">Ajouter des postes</a></p>';
  }
  return `<h2 class="section rise" style="--i:2">${titre}</h2>
    <div class="liste rise" style="--i:3">${liste.map(([jour, id]) => lignePlanning(jour, poste(id))).join('')}</div>`;
}

function lignePlanning(jour, p) {
  const d = deIso(jour);
  return `<a class="ligne pc-${p.couleur}" href="#/jour/${jour}">
    <span class="ligne-date"><small>${J_COURT[d.getDay()]}</small><b>${d.getDate()}</b><small>${esc(F_MOIS_COURT.format(d))}</small></span>
    <span class="ligne-corps">
      <span class="ligne-titre"><span class="pastille"></span>${esc(p.nom)}</span>
      <span class="ligne-sous">${horaires(p)}</span>
    </span>
    <span class="ligne-quand">${esc(relatif(jour))}</span>
  </a>`;
}

/** La page du cahier : heures dans la marge, étapes sur les lignes. */
function feuille(items, { posteId, direct } = {}) {
  const idxCourant = direct && direct.courant ? items.indexOf(direct.courant) : -1;
  const lien = posteId ? `#/poste/${encodeURIComponent(posteId)}/modifier` : '';
  const lignes = items.map((it, j) => {
    let classe = '';
    if (direct) {
      if (direct.sit.etat === 'fini') classe = 'passe';
      else if (idxCourant >= 0) classe = j < idxCourant ? 'passe' : j === idxCourant ? 'courant' : '';
      else if (direct.sit.etat !== 'avant' && it.kind !== 'vide' && it.sort < direct.m) classe = 'passe';
    }
    const rise = `rise" style="--i:${Math.min(j, 12) + 4}`;
    if (it.kind === 'debut' || it.kind === 'fin') {
      return `<li class="ligne-marque ${it.kind} ${classe} ${rise}">
        <span class="marge-heure">${hm(it.time)}</span>
        <span class="marque-txt">${it.kind === 'debut' ? 'Début du poste' : 'Fin du poste'}</span>
      </li>`;
    }
    if (it.kind === 'coupure') {
      return `<li class="ligne-marque coupure ${classe} ${rise}">
        <span class="marge-heure">${hm(it.time)}</span>
        <span class="marque-txt">${I.ciseaux}<span>Coupure · reprise à ${hm(it.jusqua)}</span></span>
      </li>`;
    }
    if (it.kind === 'vide') {
      return `<li class="ligne-bloc vide ${rise}">
        <span class="marge-heure"></span>
        <div class="bloc-corps">
          <p class="manuscrit">Rien de noté pour ce créneau.</p>
          ${lien ? `<a class="lien-encre" href="${lien}">Ajouter des tâches</a>` : ''}
        </div>
      </li>`;
    }
    const b = it.bloc;
    const heure = it.time != null
      ? `<span class="marge-heure">${hm(it.time)}${it.fin != null ? `<small>→ ${hm(it.fin)}</small>` : ''}</span>`
      : '<span class="marge-heure sans"></span>';
    const taches = it.taches.map((t) => (direct ? caseTache(t, direct.faits) : puceTache(t))).join('');
    const estCourant = classe === 'courant';
    return `<li class="ligne-bloc ${classe} ${rise}"${estCourant ? ' id="maintenant"' : ''}>
      ${heure}
      <div class="bloc-corps">
        ${estCourant ? '<span class="annotation" aria-hidden="true">← maintenant</span>' : ''}
        ${b.titre ? `<p class="bloc-titre">${esc(b.titre)}</p>` : ''}
        <div class="taches">${taches || '<p class="petit">—</p>'}</div>
      </div>
    </li>`;
  });
  return `<ol class="page">${lignes.join('')}</ol>`;
}

function caseTache(t, faits) {
  const fait = !!faits[t.id];
  return `<button type="button" class="tache" role="checkbox" aria-checked="${fait}" data-action="cocher" data-id="${esc(t.id)}">
    <span class="tache-case" aria-hidden="true">${I.check}</span>
    <span class="tache-texte"><span class="surligne">${esc(t.texte)}</span>${tagJours(t)}</span>
  </button>`;
}

function puceTache(t) {
  return `<div class="tache statique">
    <span class="tache-puce" aria-hidden="true"></span>
    <span class="tache-texte"><span class="surligne">${esc(t.texte)}</span>${tagJours(t)}</span>
  </div>`;
}

function listeJours(jours) {
  const noms = SEMAINE.filter((j) => jours.includes(j)).map((j) => J_COURT[j]);
  return noms.length > 1 ? `${noms.slice(0, -1).join(', ')} et ${noms[noms.length - 1]}` : noms[0] || '';
}
const tagJours = (t) => (t.jours.length ? ` <span class="tag-jours">${listeJours(t.jours)}</span>` : '');
const resumeJours = (jours) => (jours.length ? `Seulement : ${listeJours(jours)}` : 'Tous les jours');

function bandeauInstallation() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installee = window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  if (!ios || installee || etat.prefs.installMasque) return '';
  return `<aside class="post-it rise" style="--i:1">
    <p><b>Installe l’app :</b> dans Safari, touche Partager ${I.partager} (dans le menu ••• sur les iPhone récents) puis « Sur l’écran d’accueil ».</p>
    <button type="button" class="lien-encre" data-action="masquer-install">OK, compris</button>
  </aside>`;
}

/* ---------- Vue « Planning » ---------- */

let moisVu = null;

function vuePlanning() {
  const n = maintenant();
  const auj = iso(n);
  if (!moisVu) moisVu = { a: n.getFullYear(), m: n.getMonth() };
  const premier = new Date(moisVu.a, moisVu.m, 1);
  const nbJours = new Date(moisVu.a, moisVu.m + 1, 0).getDate();
  const decalage = (premier.getDay() + 6) % 7;

  let cases = '<span class="case vide" aria-hidden="true"></span>'.repeat(decalage);
  let total = 0;
  let compte = 0;
  for (let j = 1; j <= nbJours; j++) {
    const date = new Date(moisVu.a, moisVu.m, j);
    const k = iso(date);
    const p = poste(etat.planning[k]);
    if (travaille(p)) { total += duree(p); compte++; }
    const classes = ['case', k === auj ? 'auj' : '', k < auj ? 'passe' : '', p ? `pc-${p.couleur}` : ''].filter(Boolean).join(' ');
    const etiquette = `${maj(F_LONG.format(date))} : ${p ? p.nom : 'aucun poste'}`;
    cases += `<button type="button" class="${classes}" data-action="choisir-jour" data-date="${k}" aria-label="${esc(etiquette)}">
      <span class="case-num">${j}</span>${p ? `<span class="case-code">${esc(codeDe(p))}</span>` : ''}
    </button>`;
  }
  const resume = compte ? `<b>${compte}</b> poste${compte > 1 ? 's' : ''} · <b>${dureeTxt(total)}</b>` : 'Aucun poste ce mois-ci';
  const moisCourant = moisVu.a === n.getFullYear() && moisVu.m === n.getMonth();

  const avenir = aVenir(true).slice(0, 8);
  const listeAvenir = avenir.length
    ? `<h2 class="section rise" style="--i:3">À venir</h2><div class="liste rise" style="--i:4">${avenir.map(([jour, id]) => lignePlanning(jour, poste(id))).join('')}</div>`
    : '';
  const legende = `<div class="legende rise" style="--i:5">${etat.postes.map((p) => `<span class="pc-${p.couleur}"><i>${esc(codeDe(p))}</i>${esc(p.nom)}</span>`).join('')}</div>`;

  return `<header class="entete rise" style="--i:0"><p class="surtitre">Mes postes</p><h1 class="titre">Planning</h1></header>
    <section class="agenda rise" style="--i:1">
      <div class="agenda-tete">
        <button type="button" class="rond" data-action="mois" data-delta="-1" aria-label="Mois précédent">${I.retour}</button>
        <h2 class="agenda-mois">${esc(maj(F_MOIS.format(premier)))}</h2>
        <button type="button" class="rond" data-action="mois" data-delta="1" aria-label="Mois suivant">${I.suite}</button>
      </div>
      <div class="grille" role="group" aria-label="Jours du mois">
        ${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((x) => `<span class="jsem" aria-hidden="true">${x}</span>`).join('')}
        ${cases}
      </div>
      <div class="agenda-pied"><span>${resume}</span>${moisCourant ? '' : '<button type="button" class="lien-encre" data-action="mois" data-delta="0">Revenir à aujourd’hui</button>'}</div>
    </section>
    <p class="astuce rise" style="--i:2">Touche un jour pour choisir son poste.</p>
    ${listeAvenir}
    ${legende}`;
}

function ouvrirChoixJour(jour) {
  if (!estIso(jour)) return;
  const actuel = etat.planning[jour] || '';
  const p = poste(actuel);
  const options = etat.postes.map((x) => optionPoste(jour, x, actuel === x.id)).join('') + optionPoste(jour, null, !actuel);
  ouvrirFeuille(`<p class="surtitre">${esc(maj(relatif(jour)))}</p>
    <h2 class="feuille-titre">${esc(maj(F_LONG.format(deIso(jour))))}</h2>
    <div class="options" role="radiogroup" aria-label="Poste">${options}</div>
    ${travaille(p) ? `<a class="bouton plein" href="#/jour/${jour}" data-action="fermer-feuille">Voir le déroulé</a>` : ''}`);
}

function optionPoste(jour, p, coche) {
  const sous = p ? (travaille(p) ? `${horaires(p)} · ${dureeTxt(duree(p))}` : 'Jour sans travail') : 'Vider ce jour';
  return `<button type="button" class="option${p ? ` pc-${p.couleur}` : ''}" role="radio" aria-checked="${coche}" data-action="poser" data-date="${jour}" data-poste="${p ? esc(p.id) : ''}">
    <span class="option-code">${p ? esc(codeDe(p)) : '—'}</span>
    <span class="option-corps"><b>${p ? esc(p.nom) : 'Aucun poste'}</b><small>${esc(sous)}</small></span>
    <span class="option-coche">${coche ? I.check : ''}</span>
  </button>`;
}

function poserPoste(jour, id) {
  if (!estIso(jour)) return;
  if (id && poste(id)) etat.planning[jour] = id;
  else delete etat.planning[jour];
  enregistrer();
  fermerFeuille();
  afficher();
  const code = document.querySelector(`.case[data-date="${jour}"] .case-code`);
  if (code) code.classList.add('frappe');
}

function changerMois(delta) {
  const n = maintenant();
  if (!moisVu || delta === 0) moisVu = { a: n.getFullYear(), m: n.getMonth() };
  if (delta) {
    const d = new Date(moisVu.a, moisVu.m + delta, 1);
    moisVu = { a: d.getFullYear(), m: d.getMonth() };
  }
  afficher();
}

/* ---------- Vue « Postes » ---------- */

function vuePostes() {
  const entrees = etat.postes.map((p) => {
    const etapes = p.blocs.length ? ` · ${p.blocs.length} étape${p.blocs.length > 1 ? 's' : ''}` : '';
    return `<a class="entree pc-${p.couleur}" href="#/poste/${encodeURIComponent(p.id)}">
      <span class="entree-code">${esc(codeDe(p))}</span>
      <span class="entree-corps">
        <span class="entree-ligne"><b>${esc(p.nom)}</b><i class="pointilles" aria-hidden="true"></i><span class="entree-duree">${travaille(p) ? dureeTxt(duree(p)) : '—'}</span></span>
        <small>${horaires(p)}${etapes}</small>
      </span>
    </a>`;
  }).join('');

  return `<header class="entete rise" style="--i:0"><p class="surtitre">Mes fiches</p><h1 class="titre">Postes</h1></header>
    <nav class="sommaire rise" style="--i:1" aria-label="Postes">${entrees}</nav>
    <a class="bouton contour bloc rise" style="--i:2" href="#/nouveau">${I.plus}<span>Nouveau poste</span></a>

    <h2 class="section rise" style="--i:3">Sauvegarde</h2>
    <section class="carte rise" style="--i:3">
      <p>Tout est gardé <b>sur ce téléphone uniquement</b>. Exporte une copie de temps en temps (iCloud Drive, e-mail…).</p>
      <div class="rang">
        <button type="button" class="bouton contour" data-action="exporter">Exporter</button>
        <button type="button" class="bouton contour" data-action="importer">Importer</button>
      </div>
      <button type="button" class="bouton danger" data-action="reinitialiser">Remettre les fiches d’origine</button>
    </section>

    <h2 class="section rise" style="--i:4">Installer sur l’iPhone</h2>
    <section class="carte rise" style="--i:4">
      <ol class="etapes-install">
        <li>Ouvrir cette page dans <b>Safari</b>.</li>
        <li>Toucher <b>Partager</b> ${I.partager} (dans le menu <b>•••</b> sur les iPhone récents).</li>
        <li>Choisir <b>Sur l’écran d’accueil</b>, puis <b>Ajouter</b>.</li>
      </ol>
      <p class="petit">Ensuite, ouvrir l’app depuis son icône : elle marche même sans réseau.</p>
    </section>
    <p class="colophon">Mon Poste · v${APP_VERSION}</p>`;
}

const introuvable = () => `<a class="retour" href="#/postes">${I.retour}<span>Postes</span></a>
  <p class="vide-note">Cette fiche n’existe plus.</p>`;

function vuePoste(id) {
  const p = poste(id);
  if (!p) return introuvable();
  const lienModif = `#/poste/${encodeURIComponent(p.id)}/modifier`;
  const contenu = p.blocs.length || travaille(p)
    ? `<h2 class="section rise" style="--i:2">Déroulé</h2>${feuille(deroule(p, null), { posteId: p.id })}`
    : '';
  return `<a class="retour" href="#/postes">${I.retour}<span>Postes</span></a>
    <header class="entete rise" style="--i:0"><p class="surtitre">Fiche de poste</p><h1 class="titre">${esc(p.nom)}</h1></header>
    <section class="fiche pc-${p.couleur} rise" style="--i:1">
      <div class="fiche-carte">
        <div class="fiche-onglet"><span class="tampon">${esc(codeDe(p))}</span><span class="fiche-heures">${horaires(p, '<br>')}</span></div>
        <p class="statut">${travaille(p) ? `${dureeTxt(duree(p))} de travail` : 'Jour sans travail'}</p>
        <a class="bouton contour" href="${lienModif}">Modifier la fiche</a>
      </div>
    </section>
    ${contenu}`;
}

/* ---------- Édition d'une fiche ---------- */

let brouillon = null;
let brouillonPour = null;
let brouillonInitial = '';
let aFocaliser = null;

const nouveauPoste = () => ({ id: `p-${uid()}`, nom: '', code: '', couleur: 'bleu', plages: [{ debut: '07:00', fin: '14:00' }], blocs: [] });

function vueEdition(id) {
  const cle = id || 'nouveau';
  if (!brouillon || brouillonPour !== cle) {
    const p = id ? poste(id) : null;
    if (id && !p) return introuvable();
    brouillon = p ? clone(p) : nouveauPoste();
    brouillonPour = cle;
    brouillonInitial = JSON.stringify(brouillon);
  }
  const b = brouillon;
  const plagesHtml = b.plages.map((pl, i) => `<div class="plage">
      <label><span class="mini">Début</span><input type="time" data-bind="plages.${i}.debut" value="${esc(pl.debut)}"></label>
      <span class="fleche">→</span>
      <label><span class="mini">Fin</span><input type="time" data-bind="plages.${i}.fin" value="${esc(pl.fin)}"></label>
      <button type="button" class="icone" data-action="suppr-plage" data-i="${i}" aria-label="Supprimer cette plage horaire">${I.poubelle}</button>
    </div>`).join('') || '<p class="petit">Aucune plage : jour sans travail (repos, congé…).</p>';

  return `<div class="barre-edition">
      <button type="button" class="lien-encre" data-action="annuler-edition">Annuler</button>
      <span class="barre-titre">${id ? 'Modifier' : 'Nouveau poste'}</span>
      <button type="button" class="lien-encre fort" data-action="enregistrer-edition">Enregistrer</button>
    </div>
    <section class="carte">
      <label class="champ"><span>Nom du poste</span>
        <input type="text" data-bind="nom" value="${esc(b.nom)}" maxlength="40" placeholder="ex. Matin 1er étage" autocomplete="off"></label>
      <label class="champ"><span>Code du calendrier <small>(3 caractères max)</small></span>
        <input type="text" data-bind="code" value="${esc(b.code)}" maxlength="3" placeholder="ex. M1" autocomplete="off"></label>
      <div class="champ"><span>Couleur du tampon</span>
        <div class="nuancier" role="radiogroup" aria-label="Couleur">${COULEURS.map((c) => `<button type="button" class="nuance pc-${c.id}" role="radio" aria-checked="${b.couleur === c.id}" aria-label="${c.nom}" data-action="couleur" data-c="${c.id}">${b.couleur === c.id ? I.check : ''}</button>`).join('')}</div>
      </div>
    </section>

    <h2 class="section">Horaires</h2>
    <section class="carte">
      ${plagesHtml}
      <button type="button" class="lien-encre" data-action="ajout-plage">+ Ajouter une plage horaire</button>
      <p class="petit">Pour une coupe : une plage le matin et une le soir.</p>
    </section>

    <h2 class="section">Déroulé</h2>
    ${b.blocs.map((bl, bi) => editeurBloc(bl, bi, b.blocs.length)).join('')}
    <button type="button" class="bouton contour bloc" data-action="ajout-bloc">${I.plus}<span>Ajouter une étape</span></button>
    ${id ? '<button type="button" class="bouton danger bloc" data-action="suppr-poste">Supprimer ce poste</button>' : ''}`;
}

function editeurBloc(bl, bi, nombre) {
  const aHeure = bl.heure != null;
  const heures = aHeure
    ? `<div class="plage deux">
        <label><span class="mini">Début</span><input type="time" data-bind="blocs.${bi}.heure" value="${esc(bl.heure || '')}"></label>
        <span class="fleche">→</span>
        <label><span class="mini">Fin (facultatif)</span><input type="time" data-bind="blocs.${bi}.fin" value="${esc(bl.fin || '')}"></label>
      </div>`
    : '<p class="petit">Sans heure : l’étape suit la précédente (ex. « Après le repas »).</p>';
  const taches = bl.taches.map((t, ti) => `<div class="tache-edit">
      <textarea rows="1" data-bind="blocs.${bi}.taches.${ti}.texte" placeholder="Décrire la tâche…" aria-label="Tâche">${esc(t.texte)}</textarea>
      <div class="tache-edit-pied">
        <details${t.jours.length ? ' open' : ''}>
          <summary data-resume="${bi}-${ti}">${resumeJours(t.jours)}</summary>
          <div class="jours" role="group" aria-label="Jours où la tâche a lieu">${SEMAINE.map((j) => `<button type="button" class="jour" aria-pressed="${t.jours.includes(j)}" aria-label="${J_LONG[j]}" data-action="jour" data-b="${bi}" data-t="${ti}" data-j="${j}">${J_INITIALE[j]}</button>`).join('')}</div>
        </details>
        <button type="button" class="icone" data-action="tache-suppr" data-b="${bi}" data-t="${ti}" aria-label="Supprimer la tâche">${I.poubelle}</button>
      </div>
    </div>`).join('');

  return `<section class="carte bloc-edit">
    <div class="bloc-edit-tete">
      <label class="interrupteur"><input type="checkbox" data-action="bloc-heure" data-b="${bi}"${aHeure ? ' checked' : ''}><span>À heure fixe</span></label>
      <div class="outils">
        <button type="button" class="icone" data-action="bloc-monter" data-b="${bi}" aria-label="Monter l’étape"${bi === 0 ? ' disabled' : ''}>${I.haut}</button>
        <button type="button" class="icone" data-action="bloc-descendre" data-b="${bi}" aria-label="Descendre l’étape"${bi === nombre - 1 ? ' disabled' : ''}>${I.bas}</button>
        <button type="button" class="icone" data-action="bloc-suppr" data-b="${bi}" aria-label="Supprimer l’étape">${I.poubelle}</button>
      </div>
    </div>
    ${heures}
    <label class="champ"><span>Titre <small>(facultatif)</small></span>
      <input type="text" data-bind="blocs.${bi}.titre" value="${esc(bl.titre)}" maxlength="60" placeholder="ex. Après le repas" autocomplete="off"></label>
    <div class="champ"><span>Tâches</span>
      ${taches}
      <button type="button" class="lien-encre" data-action="tache-ajout" data-b="${bi}">+ Ajouter une tâche</button>
    </div>
  </section>`;
}

function heureSuggeree(p, index) {
  for (let i = Math.min(index, p.blocs.length) - 1; i >= 0; i--) {
    const m = enMin(p.blocs[i].heure);
    if (m != null) {
      const n = Math.min(m + 30, 23 * 60 + 30);
      return `${pad(Math.floor(n / 60))}:${pad(n % 60)}`;
    }
  }
  const pl = p.plages.find((x) => estHeure(x.debut));
  return pl ? pl.debut : '08:00';
}

/** Les étapes à heure fixe sont rangées par heure ; une étape sans heure reste collée à celle qui la précède. */
function trierBlocs(blocs) {
  const groupes = [];
  let g = null;
  for (const b of blocs) {
    if (b.heure || !g) { g = { t: b.heure ? enMin(b.heure) : -1, items: [] }; groupes.push(g); }
    g.items.push(b);
  }
  return groupes.sort((a, b) => a.t - b.t).flatMap((x) => x.items);
}

function enregistrerEdition() {
  const b = clone(brouillon);
  b.nom = b.nom.trim();
  if (!b.nom) {
    toast('Donne un nom au poste.');
    const champ = document.querySelector('[data-bind="nom"]');
    if (champ) champ.focus();
    return;
  }
  b.code = b.code.trim().slice(0, 3);
  b.plages = b.plages.filter((x) => estHeure(x.debut) && estHeure(x.fin));
  if (b.plages.some((x) => enMin(x.fin) <= enMin(x.debut))) return toast('Une plage horaire finit avant de commencer.');
  b.plages.sort((x, y) => enMin(x.debut) - enMin(y.debut));
  for (let i = 1; i < b.plages.length; i++) {
    if (enMin(b.plages[i].debut) < enMin(b.plages[i - 1].fin)) return toast('Deux plages horaires se chevauchent.');
  }
  b.blocs = trierBlocs(b.blocs
    .map((bl) => {
      const heure = estHeure(bl.heure) ? bl.heure : null;
      const fin = heure && estHeure(bl.fin) && enMin(bl.fin) > enMin(heure) ? bl.fin : null;
      const taches = bl.taches.map((t) => ({ ...t, texte: t.texte.trim() })).filter((t) => t.texte);
      return { ...bl, heure, fin, titre: bl.titre.trim(), taches };
    })
    .filter((bl) => bl.taches.length || bl.titre));

  const i = etat.postes.findIndex((p) => p.id === b.id);
  if (i >= 0) etat.postes[i] = b;
  else etat.postes.push(b);
  enregistrer();
  brouillon = null;
  brouillonPour = null;
  window.location.hash = `#/poste/${encodeURIComponent(b.id)}`;
  toast('Fiche enregistrée');
}

function annulerEdition() {
  const id = brouillonPour && brouillonPour !== 'nouveau' ? brouillonPour : null;
  if (brouillon && JSON.stringify(brouillon) !== brouillonInitial && !window.confirm('Abandonner les modifications ?')) return;
  brouillon = null;
  brouillonPour = null;
  window.location.hash = id ? `#/poste/${encodeURIComponent(id)}` : '#/postes';
}

function supprimerPoste() {
  const p = poste(brouillonPour);
  if (!p) return;
  const nb = Object.values(etat.planning).filter((v) => v === p.id).length;
  const suite = nb ? `\n${nb} jour${nb > 1 ? 's' : ''} du planning ser${nb > 1 ? 'ont' : 'a'} vidé${nb > 1 ? 's' : ''}.` : '';
  if (!window.confirm(`Supprimer « ${p.nom} » ?${suite}`)) return;
  etat.postes = etat.postes.filter((x) => x.id !== p.id);
  for (const [jour, id] of Object.entries(etat.planning)) if (id === p.id) delete etat.planning[jour];
  enregistrer();
  brouillon = null;
  brouillonPour = null;
  window.location.hash = '#/postes';
  toast('Poste supprimé');
}

function basculerJour(t, j, bouton, cle) {
  const i = t.jours.indexOf(j);
  if (i >= 0) t.jours.splice(i, 1);
  else t.jours.push(j);
  bouton.setAttribute('aria-pressed', String(i < 0));
  const resume = document.querySelector(`[data-resume="${cle}"]`);
  if (resume) resume.textContent = resumeJours(t.jours);
}

/* ---------- Sauvegarde : export / import / remise à zéro ---------- */

async function exporter() {
  const contenu = JSON.stringify({ app: 'mon-poste', exporteLe: new Date().toISOString(), ...etat }, null, 2);
  const nom = `mon-poste-${iso(maintenant())}.json`;
  let fichier = null;
  try { fichier = new File([contenu], nom, { type: 'application/json' }); } catch (e) { fichier = null; }
  if (fichier && navigator.canShare && navigator.canShare({ files: [fichier] })) {
    try {
      await navigator.share({ files: [fichier], title: 'Sauvegarde Mon Poste' });
      return;
    } catch (e) {
      if (e && e.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(new Blob([contenu], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nom;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast('Sauvegarde téléchargée');
}

function importer() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.style.display = 'none';
  document.body.appendChild(input);
  input.addEventListener('change', async () => {
    const f = input.files && input.files[0];
    input.remove();
    if (!f) return;
    try {
      const donnees = normaliser(JSON.parse(await f.text()));
      if (!donnees.postes.length) throw new Error('Aucun poste');
      if (!window.confirm(`Remplacer tes fiches et ton planning par ceux du fichier « ${f.name} » ?`)) return;
      etat = donnees;
      enregistrer();
      afficher();
      toast('Sauvegarde importée');
    } catch (e) {
      console.warn(e);
      toast('Ce fichier n’est pas une sauvegarde Mon Poste.');
    }
  }, { once: true });
  input.click();
}

function reinitialiser() {
  if (!window.confirm('Remettre les fiches d’origine (Coupe noire, Coupe rouge, Poste 21h, Repos) ?\nTes modifications de fiches seront perdues. Le planning est gardé.')) return;
  etat.postes = postesDeDepart();
  const ids = new Set(etat.postes.map((p) => p.id));
  for (const [jour, id] of Object.entries(etat.planning)) if (!ids.has(id)) delete etat.planning[jour];
  enregistrer();
  afficher();
  toast('Fiches d’origine remises');
}

/* ---------- Feuille du bas, message éphémère ---------- */

function ouvrirFeuille(html) {
  const racine = document.getElementById('sheet-root');
  racine.innerHTML = `<div class="voile" data-action="fond-feuille">
    <div class="feuille-modale" role="dialog" aria-modal="true" tabindex="-1">
      <div class="feuille-contenu">
        <div class="poignee" aria-hidden="true"></div>
        ${html}
        <button type="button" class="bouton contour bloc" data-action="fermer-feuille">Fermer</button>
      </div>
    </div>
  </div>`;
  document.body.classList.add('feuille-ouverte');
  racine.querySelector('.feuille-modale').focus();
}

function fermerFeuille() {
  const racine = document.getElementById('sheet-root');
  if (racine.firstChild) racine.innerHTML = '';
  document.body.classList.remove('feuille-ouverte');
}

const feuilleOuverte = () => !!document.querySelector('#sheet-root .voile');

let minuterieToast = null;
function toast(message, action, surAction) {
  const el = document.getElementById('toast');
  el.innerHTML = `<span>${esc(message)}</span>${action ? `<button type="button">${esc(action)}</button>` : ''}`;
  if (action) el.querySelector('button').addEventListener('click', () => { el.classList.remove('visible'); surAction(); });
  el.classList.add('visible');
  clearTimeout(minuterieToast);
  minuterieToast = setTimeout(() => el.classList.remove('visible'), action ? 9000 : 2600);
}

/* ---------- Navigation et affichage ---------- */

function route() {
  const [a, b, c] = (window.location.hash.replace(/^#\/?/, '') || 'jour').split('/').map((x) => {
    try { return decodeURIComponent(x); } catch (e) { return x; }
  });
  if (a === 'planning') return { nom: 'planning', onglet: 'planning' };
  if (a === 'postes') return { nom: 'postes', onglet: 'postes' };
  if (a === 'nouveau') return { nom: 'edition', onglet: 'postes', id: null };
  if (a === 'poste' && b && c === 'modifier') return { nom: 'edition', onglet: 'postes', id: b };
  if (a === 'poste' && b) return { nom: 'poste', onglet: 'postes', id: b };
  if (a === 'jour' && estIso(b)) return { nom: 'apercu', onglet: b === iso(maintenant()) ? 'jour' : 'planning', date: b };
  return { nom: 'jour', onglet: 'jour' };
}

let derniereRoute = null;

function afficher() {
  const r = route();
  const cle = window.location.hash || '#/jour';
  const nouvellePage = cle !== derniereRoute;
  derniereRoute = cle;
  if (r.nom !== 'edition') { brouillon = null; brouillonPour = null; }

  let html;
  try {
    if (r.nom === 'planning') html = vuePlanning();
    else if (r.nom === 'postes') html = vuePostes();
    else if (r.nom === 'poste') html = vuePoste(r.id);
    else if (r.nom === 'edition') html = vueEdition(r.id);
    else if (r.nom === 'apercu') html = vueJour(r.date);
    else html = vueJour();
  } catch (err) {
    console.error(err);
    html = '<p class="alerte">Oups, un souci d’affichage. <a href="#/jour">Revenir à l’accueil</a></p>';
  }

  const vue = document.getElementById('view');
  const y = window.scrollY;
  vue.classList.toggle('anim', nouvellePage);
  vue.innerHTML = html;
  document.body.classList.toggle('edition', r.nom === 'edition');
  document.querySelectorAll('.tab').forEach((t) => {
    if (t.dataset.tab === r.onglet) t.setAttribute('aria-current', 'page');
    else t.removeAttribute('aria-current');
  });
  window.scrollTo(0, nouvellePage ? 0 : y);
  vue.querySelectorAll('textarea').forEach(ajusterHauteur);
  if (aFocaliser) {
    const champ = vue.querySelector(`[data-bind="${aFocaliser}"]`);
    aFocaliser = null;
    if (champ) {
      champ.focus();
      champ.scrollIntoView({ block: 'center' });
    }
  }
}

function ajusterHauteur(t) {
  t.style.height = 'auto';
  t.style.height = `${t.scrollHeight}px`;
}

/* ---------- Événements ---------- */

function cocher(id) {
  const jour = iso(maintenant());
  const f = etat.faits[jour] || (etat.faits[jour] = {});
  if (f[id]) delete f[id];
  else f[id] = true;
  enregistrer();
  afficher();
  const bouton = document.querySelector(`.tache[data-id="${CSS.escape(id)}"]`);
  if (bouton) bouton.classList.add('vient');
}

function surClic(e) {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  const b = brouillon;
  const bi = Number(el.dataset.b);
  const ti = Number(el.dataset.t);
  const bloc = b && Number.isInteger(bi) ? b.blocs[bi] : null;

  switch (action) {
    case 'cocher': cocher(el.dataset.id); break;
    case 'voir-maintenant': {
      const cible = document.getElementById('maintenant');
      if (cible) cible.scrollIntoView({ behavior: mouvementReduit() ? 'auto' : 'smooth', block: 'center' });
      break;
    }
    case 'choisir-jour': ouvrirChoixJour(el.dataset.date); break;
    case 'poser': poserPoste(el.dataset.date, el.dataset.poste); break;
    case 'mois': changerMois(Number(el.dataset.delta)); break;
    case 'fermer-feuille': fermerFeuille(); break;
    case 'fond-feuille': if (e.target === el) fermerFeuille(); break;
    case 'masquer-install': etat.prefs.installMasque = true; enregistrer(); afficher(); break;
    case 'exporter': exporter(); break;
    case 'importer': importer(); break;
    case 'reinitialiser': reinitialiser(); break;

    // Édition d'une fiche
    case 'couleur': if (b) { b.couleur = el.dataset.c; afficher(); } break;
    case 'ajout-plage':
      if (b) { b.plages.push(b.plages.length ? { debut: '16:00', fin: '20:00' } : { debut: '07:00', fin: '14:00' }); afficher(); }
      break;
    case 'suppr-plage': if (b) { b.plages.splice(Number(el.dataset.i), 1); afficher(); } break;
    case 'ajout-bloc':
      if (b) {
        b.blocs.push({ id: uid(), heure: heureSuggeree(b, b.blocs.length), fin: null, titre: '', taches: [{ id: uid(), texte: '', jours: [] }] });
        aFocaliser = `blocs.${b.blocs.length - 1}.taches.0.texte`;
        afficher();
      }
      break;
    case 'bloc-heure':
      if (bloc) {
        if (el.checked) bloc.heure = heureSuggeree(b, bi);
        else { bloc.heure = null; bloc.fin = null; }
        afficher();
      }
      break;
    case 'bloc-monter':
      if (bloc && bi > 0) { [b.blocs[bi - 1], b.blocs[bi]] = [b.blocs[bi], b.blocs[bi - 1]]; afficher(); }
      break;
    case 'bloc-descendre':
      if (bloc && bi < b.blocs.length - 1) { [b.blocs[bi + 1], b.blocs[bi]] = [b.blocs[bi], b.blocs[bi + 1]]; afficher(); }
      break;
    case 'bloc-suppr':
      if (bloc) {
        const rempli = bloc.titre.trim() || bloc.taches.some((t) => t.texte.trim());
        if (!rempli || window.confirm('Supprimer cette étape et ses tâches ?')) { b.blocs.splice(bi, 1); afficher(); }
      }
      break;
    case 'tache-ajout':
      if (bloc) {
        bloc.taches.push({ id: uid(), texte: '', jours: [] });
        aFocaliser = `blocs.${bi}.taches.${bloc.taches.length - 1}.texte`;
        afficher();
      }
      break;
    case 'tache-suppr': if (bloc) { bloc.taches.splice(ti, 1); afficher(); } break;
    case 'jour': if (bloc && bloc.taches[ti]) basculerJour(bloc.taches[ti], Number(el.dataset.j), el, `${bi}-${ti}`); break;
    case 'enregistrer-edition': enregistrerEdition(); break;
    case 'annuler-edition': annulerEdition(); break;
    case 'suppr-poste': supprimerPoste(); break;
    default: break;
  }
}

function surSaisie(e) {
  const el = e.target;
  if (!brouillon || !el.dataset || !el.dataset.bind) return;
  const cles = el.dataset.bind.split('.');
  let o = brouillon;
  for (let i = 0; i < cles.length - 1; i++) {
    o = o[cles[i]];
    if (o == null) return;
  }
  o[cles[cles.length - 1]] = el.value;
  if (el.tagName === 'TEXTAREA') ajusterHauteur(el);
}

function enregistrerServiceWorker() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  const avaitControleur = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Service worker :', err));
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (avaitControleur) toast('Nouvelle version de l’app prête.', 'Recharger', () => window.location.reload());
  });
}

/* ---------- Démarrage ---------- */

let etat = charger();
if (premiereVisite) enregistrer();
nettoyerFaits();

window.addEventListener('hashchange', () => { fermerFeuille(); afficher(); });
window.addEventListener('pageshow', (e) => { if (e.persisted) afficher(); });
document.addEventListener('click', surClic);
document.addEventListener('input', surSaisie);
document.addEventListener('change', surSaisie);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && feuilleOuverte()) fermerFeuille(); });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !feuilleOuverte() && route().nom !== 'edition') afficher();
});
// L'heure avance : on rafraîchit l'écran du jour toutes les 20 secondes.
setInterval(() => {
  if (document.hidden || feuilleOuverte()) return;
  const r = route().nom;
  if (r === 'jour' || r === 'apercu' || r === 'planning') afficher();
}, 20000);

afficher();
enregistrerServiceWorker();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
