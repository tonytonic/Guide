// Heures sup France — générateur des vidéos de la semaine (Instagram, Facebook, YouTube Shorts).
// Usage : node reseaux/generer.mjs [AAAA-MM-JJ] [--jours 7]
// 1 vidéo verticale par jour, publiée sur les 3 réseaux. Contenus tirés des FAQ des pages du guide (déjà vérifiées),
// d'exemples de calcul fictifs aux taux légaux, et des captures de l'appli. Sorties : reseaux/sortie/<lundi>/ + publications.json.
// Règles : simulateurheuressupfrance.fr + « Lien en bio » + dispo Android/iPhone/ordinateur sur chaque vidéo ; ton neutre et indicatif ; pas de musique.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const HERE = path.dirname(fileURLToPath(import.meta.url)), REPO = path.resolve(HERE, '..');
const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const NJ = +(opt('--jours') || 7);
const toMonday = iso => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
const nextMonday = () => { const d = new Date(); d.setUTCDate(d.getUTCDate() + ((8 - d.getUTCDay()) % 7 || 7)); return d.toISOString().slice(0, 10); };
const LUNDI = toMonday(args.find(a => /^\d{4}-\d{2}-\d{2}$/.test(a)) || nextMonday());
const OUT = path.join(HERE, 'sortie', LUNDI); fs.mkdirSync(OUT, { recursive: true });
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const week = Math.floor(Date.parse(LUNDI + 'T00:00:00Z') / (7 * 864e5));
const SITE = 'simulateurheuressupfrance.fr', site = u => 'https://' + SITE + '/' + (u || '');
const pick = (L, i) => L[((i % L.length) + L.length) % L.length];
const clean = s => String(s || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, '’').replace(/&quot;/g, '"').replace(/&#x([0-9a-f]+);/gi, (m, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (m, d) => String.fromCodePoint(+d)).replace(/\s+/g, ' ').trim();
const cut = (t, n) => t.length <= n ? t : t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…';
const firstSentences = (t, max) => { const p = t.split(/(?<=[.!?])\s+/); let o = ''; for(const s of p){ if((o + ' ' + s).trim().length > max) break; o = (o + ' ' + s).trim(); } return o || t.slice(0, max).replace(/\s+\S*$/, '') + '…'; };

// ── FAQ du guide (JSON-LD FAQPage de chaque page) ──
const FAQ = [];
for(const f of fs.readdirSync(REPO).filter(f => f.endsWith('.html')).sort()){
  const s = fs.readFileSync(path.join(REPO, f), 'utf8'), slug = f.slice(0, -5);
  const title = clean((s.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1]).replace(/\s*\b20\d\d\b\s*/g, ' ').replace(/\s+([:,])/g, '$1').trim();
  for(const m of s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)){
    let d; try { d = JSON.parse(m[1]); } catch(e){ continue; }
    for(const o of (Array.isArray(d) ? d : d['@graph'] || [d])) if(o && o['@type'] === 'FAQPage')
      for(const q of o.mainEntity || []){ const Q = clean(q.name), A = clean(q.acceptedAnswer && q.acceptedAnswer.text); if(Q && A) FAQ.push({ slug, title, q: Q, a: A }); }
  }
}
// questions intemporelles, autonomes, sans montants ni années (qui vieillissent), pas de questions « je / mon »
const OKQ = x => x.q.length >= 25 && x.q.length <= 120 && x.q.endsWith('?') && !/ce sujet|ce cas|cette situation|ci-dessus|cette page|\b(je|j’|j'|me|m’|m'|mon|ma|mes|moi)\b/i.test(x.q)
  && !/\d{4}|€|smic|smig|xpf|cfp/i.test(x.q + ' ' + x.a) && !/^(abattoir|.*-(guadeloupe|guyane|martinique|mayotte|reunion|polynesie|caledonie|wallis|miquelon|barthelemy))/.test(x.slug);
const SAVIEZ = FAQ.filter(x => OKQ(x) && !/^(oui|non)\b/i.test(x.a) && x.a.length >= 60 && x.a.length <= 300);   // réponse complète affichée, jamais tronquée
const QUIZ = FAQ.filter(x => OKQ(x) && /^(oui|non)\s*[,.:;!]/i.test(x.a) && x.a.length >= 40 && x.a.length <= 320);
const APP = JSON.parse(fs.readFileSync(path.join(HERE, 'app', 'fonctions.json'), 'utf8'));
console.log(`${FAQ.length} questions du guide → ${SAVIEZ.length} « le saviez-vous », ${QUIZ.length} « vrai ou faux »`);

// ── rendu ──
const br = await chromium.launch(); const page = await br.newPage({ viewport: { width: 1080, height: 1920 } });
const SCENE = 'file://' + path.join(HERE, 'modeles', 'scene.html');
async function png(spec, file){ await page.goto('about:blank'); await page.goto(SCENE + '#' + encodeURIComponent(JSON.stringify(spec)));
  await page.waitForFunction(() => document.title === 'ok', null, { timeout: 20000 }); await page.waitForTimeout(80); await page.screenshot({ path: file }); return file; }
function video(sc, file){   // sc = [[png, durée]] ; léger zoom, enchaînement en glissé, sans son
  const T = 0.35, tmp = file + '.parts'; fs.mkdirSync(tmp, { recursive: true });
  const parts = sc.map(([p, d], i) => { const o = path.join(tmp, i + '.mp4'), fr = Math.round(d * 30);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-loop', '1', '-t', String(d), '-i', p, '-vf', `scale=1188:2112,zoompan=z='1+0.04*on/${fr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps=30,setsar=1,format=yuv420p`, '-t', String(d), '-r', '30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', o]); return o; });
  let fc = [], prev = '[0]', acc = sc[0][1];
  for(let k = 1; k < parts.length; k++){ const out = k < parts.length - 1 ? `[x${k}]` : '[out]'; fc.push(`${prev}[${k}]xfade=transition=slideleft:duration=${T}:offset=${(acc - T).toFixed(3)}${out}`); prev = out; acc += sc[k][1] - T; }
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...parts.flatMap(p => ['-i', p]), '-filter_complex', fc.join(';'), '-map', '[out]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file]);
  fs.rmSync(tmp, { recursive: true, force: true }); sc.forEach(([p]) => fs.rmSync(p)); return file; }
const readTime = t => Math.min(7, Math.max(3.5, 2 + t.length / 45));   // secondes pour lire une réponse

// ── formats ──
const eur = n => n.toFixed(2).replace('.', ',') + ' €', hh = n => String(n).replace('.', ',') + ' h';
async function vSaviez(x, b){ const a = firstSentences(x.a, 300);
  return { f: video([[await png({ kind: 'q', k: 'LE SAVIEZ-VOUS ?', q: x.q, sub: 'La réponse en 3 secondes 👇' }, b + '-1.png'), 3.4],
    [await png({ kind: 'a', k: 'LA RÉPONSE', a, src: 'Tout le détail : ' + x.title }, b + '-2.png'), readTime(a)],
    [await png({ kind: 'outro' }, b + '-3.png'), 3.6]], b + '.mp4'),
    titre: cut('Le saviez-vous ? ' + x.q, 95), hook: x.q, corps: a, lien: site(x.slug) }; }
async function vQuiz(x, b){ const oui = /^oui/i.test(x.a), a0 = firstSentences(x.a.replace(/^(oui|non)\s*[,.:;!]\s*/i, ''), 280), a = a0.charAt(0).toUpperCase() + a0.slice(1);
  return { f: video([[await png({ kind: 'q', k: 'OUI OU NON ?', q: x.q, sub: 'Votre réponse ? On vous dit tout juste après ⏳' }, b + '-1.png'), 3.6],
    [await png({ kind: 'a', k: 'RÉPONSE', big: oui ? 'Oui ✓' : 'Non ✗', cls: oui ? 'ok' : 'no', a, src: 'Tout le détail : ' + x.title }, b + '-2.png'), readTime(a) + 0.5],
    [await png({ kind: 'outro' }, b + '-3.png'), 3.6]], b + '.mp4'),
    titre: cut('Oui ou non ? ' + x.q, 95), hook: x.q, corps: (oui ? 'Réponse : oui. ' : 'Réponse : non. ') + a, lien: site(x.slug) }; }
async function vCalcul(i, b){ const taux = pick([13, 13.5, 14, 15, 16.5, 18, 20], i), h = pick([37, 39, 40, 42, 43, 45, 47], i * 3 + 1);
  const hs = h - 35, h25 = Math.min(hs, 8), h50 = Math.max(hs - 8, 0), m25 = h25 * taux * 1.25, m50 = h50 * taux * 1.5;
  const rows = [{ l: '35 h normales', v: eur(35 * taux) }, { l: `${hh(h25)} à +25 % (${eur(taux * 1.25)}/h)`, v: eur(m25) }];
  if(h50) rows.push({ l: `${hh(h50)} à +50 % (${eur(taux * 1.5)}/h)`, v: eur(m50) });
  rows.push({ l: `Vos ${hs} h sup rapportent`, v: eur(m25 + m50), tot: true });
  const q = `${h} h dans la semaine à ${eur(taux)} brut de l’heure : combien pour vos heures sup ?`;
  return { f: video([[await png({ kind: 'q', k: 'EXEMPLE DE CALCUL', q, sub: 'Exemple fictif, en brut, sans accord collectif particulier.' }, b + '-1.png'), 3.6],
    [await png({ kind: 'calc', k: 'LE CALCUL', h1: `${h} h à <em>${eur(taux)}</em>`, rows, note: 'Taux légaux par défaut : +25 % de la 36ᵉ à la 43ᵉ heure, +50 % au-delà (Code du travail, art. L3121-36). Un accord collectif peut prévoir un autre taux, au moins 10 %.' }, b + '-2.png'), 7],
    [await png({ kind: 'outro' }, b + '-3.png'), 3.6]], b + '.mp4'),
    titre: `Heures sup : ${h} h à ${eur(taux)}/h, combien ? Exemple de calcul`, hook: q,
    corps: `${h25} h à +25 %${h50 ? ` et ${h50} h à +50 %` : ''} : ${eur(m25 + m50)} brut pour les heures sup (exemple fictif, taux légaux par défaut ; un accord collectif peut prévoir un autre taux, au moins 10 %).`, lien: site('heures-supplementaires-guide') }; }
async function vAppli(i, b){ const A = [pick(APP, i), pick(APP, i + 3)];
  const sc = []; for(const [n, a] of A.entries()) sc.push([await png({ kind: 'phone', k: 'L’APPLI GRATUITE', t: a.titre, sub: a.benefice, img: a.img }, `${b}-${n}.png`), 3.8]);
  sc.push([await png({ kind: 'outro' }, b + '-z.png'), 3.8]);
  return { f: video(sc, b + '.mp4'), titre: cut('Suivre ses heures sup gratuitement : ' + A[0].titre.charAt(0).toLowerCase() + A[0].titre.slice(1), 95), hook: A.map(a => a.titre).join(' · '),
    corps: A.map(a => a.benefice).join(' '), lien: site('') }; }

// ── semaine : 1 vidéo par jour, sur Instagram, Facebook et YouTube ──
const CYCLE = ['saviez', 'quiz', 'calcul', 'appli', 'saviez', 'quiz', 'appli'];
const H = { instagram: '12:30', facebook: '12:35', youtube: '17:30' };
const RESEAUX = ['instagram', 'facebook'];   // ajouter 'youtube' ici quand la chaîne sera connectée dans Buffer
const TAGS = '#heuressupplementaires #droitdutravail #codedutravail #salarie #paie';
const POSTS = [];
for(let j = 0; j < NJ; j++){
  const day = addDays(LUNDI, j), g = week * 7 + j, dir = path.join(OUT, day); fs.mkdirSync(dir, { recursive: true });
  const t = CYCLE[j % 7], b = path.join(dir, 'video');
  const r = t === 'saviez' ? await vSaviez(pick(SAVIEZ, g * 7 + 3), b) : t === 'quiz' ? await vQuiz(pick(QUIZ, g * 5 + 1), b) : t === 'calcul' ? await vCalcul(g, b) : await vAppli(g, b);
  const legende = `${r.hook}\n${r.corps}\n\nTout le détail sur ${SITE} (lien en bio). Appli gratuite pour suivre vos heures sup, sur Android, iPhone et ordinateur.\nInformation générale et indicative : votre convention collective peut prévoir autrement.\n\n${TAGS}`;
  const descYT = `${r.hook}\n${r.corps}\n\nTout le détail : ${r.lien}\nAppli gratuite (Android, iPhone, ordinateur) : https://${SITE}\nInformation générale et indicative : votre convention collective peut prévoir autrement.\n\n#shorts ${TAGS}`;
  for(const net of ['instagram', 'facebook', 'youtube'])   // YouTube reste dans textes.txt même s'il n'est pas publié
    POSTS.push({ date: day, heure: H[net], reseau: net, aPublier: RESEAUX.includes(net), type: 'video', format: t, fichiers: [path.relative(OUT, r.f)], lien: r.lien, titre: r.titre.slice(0, 100), legende: net === 'youtube' ? descYT : legende });
  console.log('✓', day, t);
}
await br.close();
fs.writeFileSync(path.join(OUT, 'publications.json'), JSON.stringify({ semaine: LUNDI, fuseau: 'Europe/Paris', publications: POSTS }, null, 1));
let tx = `HEURES SUP FRANCE — vidéos de la semaine du ${LUNDI}\nChaque vidéo part sur Instagram, Facebook et YouTube Shorts.\n`;
for(const day of [...new Set(POSTS.map(p => p.date))]){ const P = POSTS.filter(p => p.date === day);
  tx += `\n\n==================== ${day} — ${P[0].fichiers[0]} (${P[0].format}) ====================\nTitre YouTube : ${P.find(p => p.reseau === 'youtube').titre}\n\nLégende Instagram / Facebook :\n${P[0].legende}\n\nDescription YouTube :\n${P.find(p => p.reseau === 'youtube').legende}\n`; }
fs.writeFileSync(path.join(OUT, 'textes.txt'), tx);
console.log(`${POSTS.length} publications → ${path.relative(REPO, OUT)}/publications.json`);
