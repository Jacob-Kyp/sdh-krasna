// Adresy /muzi, /kalendar, /aktuality a /onas pro vyhledávače (přesměrování je ve vercel.json).
// Vrátí index.html s vlastním titulkem, popisem a textem stránky přímo v HTML.
// Web si po načtení obsah překreslí sám, takže pro návštěvníky se nic nemění.
const fs = require('fs');
const path = require('path');

const WEB = 'https://sdh-krasna.vercel.app';
const PAGES = {
  muzi: { title: 'SDH Krásná muži – výsledky dospělých hasičů', desc: 'SDH Krásná muži: výsledky družstva dospělých hasičů z Krásné v Beskydech v požárním útoku, nejlepší časy, umístění a nejbližší závody.', h1: 'SDH Krásná – muži' },
  kalendar: { title: 'Kalendář a výsledky závodů – SDH Krásná muži', desc: 'Kalendář soutěží a výsledky požárního útoku hasičů z Krásné v Beskydech (BLHPS, VSP a pohárové soutěže).', h1: 'Kalendář a výsledky závodů' },
  aktuality: { title: 'Aktuality – SDH Krásná muži', desc: 'Novinky ze sboru dobrovolných hasičů Krásná v Beskydech: závody, akce a dění v týmu.', h1: 'Aktuality SDH Krásná' },
  onas: { title: 'O nás a nábor – hasiči Krásná muži', desc: 'Sbor dobrovolných hasičů Krásná v Beskydech: kdo jsme, kde běháme požární útok a jak se k nám přidat.', h1: 'O nás – hasiči z Krásné' }
};

const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const day = d => String(d).split('-').reverse().map(Number).join('. ');
const par = t => String(t || '').split(/\n{2,}/).map(p => '<p>' + esc(p) + '</p>').join('');

function config(root) {
  const cfg = fs.readFileSync(path.join(root, 'config.js'), 'utf8');
  return { url: cfg.match(/url\s*:\s*['"]([^'"]+)['"]/)[1], key: cfg.match(/anonKey\s*:\s*['"]([^'"]+)['"]/)[1] };
}

async function rows({ url, key }, table) {
  const r = await fetch(url + '/rest/v1/' + table + '?select=id,data', { headers: { apikey: key }, signal: AbortSignal.timeout(4000) });
  if (!r.ok) throw new Error(table + ' ' + r.status);
  return (await r.json()).map(x => ({ id: x.id, ...(x.data || {}) }));
}

// Aktuality = ručně psané zprávy + automatické zprávy z výsledků závodů (stejně jako na webu)
async function news(cfg, auto) {
  const own = (await rows(cfg, 'aktuality')).map(n => ({ date: n.date, title: n.title, text: n.text }));
  const num = v => parseFloat(String(v == null ? '' : v).replace(',', '.')) || 0;
  const results = !auto ? [] : (await rows(cfg, 'zavody')).filter(r => r.league !== 'Trénink').map(r => {
    const t = !r.np && num(r.left) > 0 && num(r.right) > 0 ? Math.max(num(r.left), num(r.right)) : 0;
    const rank = num(r.rank);
    if (!(r.np || r.text || rank || t)) return null;
    const head = r.np ? 'neplatný pokus' : rank > 0 ? rank + '. místo' : 'výsledek';
    const text = [t ? 'čas ' + t.toFixed(2).replace('.', ',') + ' s' : '', rank > 0 ? rank + '. místo' : '', r.cat === 'dorost' ? 'dorost' : 'muži'].filter(Boolean).join(', ');
    return { date: r.date, title: r.name + ': ' + head, text: 'Požární útok, ' + text + '.' };
  }).filter(Boolean);
  return own.concat(results).sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 15)
    .map(n => '<h2>' + esc(n.title) + '</h2><p>' + esc(n.date ? day(n.date) : '') + '</p>' + par(n.text)).join('');
}

// Muži: souhrn sezóny, výsledky s časy a nejbližší závody (stejně jako stránka #muzi na webu)
async function muzi(cfg, on) {
  const num = v => parseFloat(String(v == null ? '' : v).replace(',', '.')) || 0;
  const cas = r => !r.np && num(r.left) > 0 && num(r.right) > 0 ? Math.max(num(r.left), num(r.right)) : 0;
  const s2 = t => t.toFixed(2).replace('.', ',') + ' s';
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Prague' });
  const all = (await rows(cfg, 'zavody')).filter(r => r.league !== 'Trénink' && r.cat !== 'dorost' && /^\d{4}-\d{2}-\d{2}$/.test(r.date));
  const done = all.filter(r => r.date <= today && (r.np || num(r.rank) || cas(r))).sort((a, b) => b.date.localeCompare(a.date));
  const next = all.filter(r => r.date >= today && !(r.np || num(r.rank) || cas(r))).sort((a, b) => a.date.localeCompare(b.date));
  const rok = done.length ? done[0].date.slice(0, 4) : today.slice(0, 4), sez = done.filter(r => r.date.startsWith(rok));
  const casy = sez.filter(r => !r.special && r.league !== 'Netradiční liga').map(cas).filter(Boolean), mista = sez.map(r => num(r.rank)).filter(Boolean);
  const liga = r => r.league === 'Jiné' && r.leagueOther ? r.leagueOther : r.league;
  let h = '<p>SDH Krásná muži je soutěžní družstvo dospělých hasičů z obce Krásná v Beskydech. Běháme požární útok v Beskydské lize (BLHPS), Východoslezském poháru (VSP) a na pohárových soutěžích.</p>';
  if (!on('tab_kalendar')) return h;
  if (sez.length) h += '<p>V sezóně ' + rok + ' mají muži Krásné za sebou ' + sez.length + (sez.length === 1 ? ' závod.' : sez.length < 5 ? ' závody.' : ' závodů.') + (casy.length ? ' Nejrychlejší útok trval ' + s2(Math.min(...casy)) + '.' : '') + (mista.length ? ' Nejlepší umístění je ' + Math.min(...mista) + '. místo.' : '') + '</p>';
  if (sez.length) h += '<h2>Výsledky mužů ' + rok + '</h2><ul>' + sez.slice(0, 40).map(r => '<li>' + day(r.date) + ' – ' + esc(r.name) + (r.league ? ' (' + esc(liga(r)) + ')' : '') + ': ' + [num(r.rank) ? num(r.rank) + '. místo' : '', r.np ? 'neplatný pokus' : cas(r) ? 'čas ' + s2(cas(r)) : ''].filter(Boolean).join(', ') + '</li>').join('') + '</ul>';
  if (next.length) h += '<h2>Kde muži poběží</h2><ul>' + next.slice(0, 20).map(r => '<li>' + day(r.date) + ' – ' + esc(r.name) + (r.league ? ' (' + esc(liga(r)) + ')' : '') + '</li>').join('') + '</ul>';
  return h + '<p>Chceš běhat s námi? Hledáme další muže do týmu, zkušenosti nejsou potřeba. Víc najdeš na stránce <a href="/onas">O nás a nábor</a>.</p>';
}

// Text stránky. Skryté části (nastavení „Co uvidí návštěvníci“) se nevypisují.
async function content(p, cfg) {
  const settings = await rows(cfg, 'nastaveni');
  const vis = settings.find(x => x.id === 'zobrazeni') || {};
  const on = k => vis[k] !== false;
  if (p === 'onas') {
    const a = settings.find(x => x.id === 'onas') || {};
    return (on('on_text') ? par(a.text) : '') + (on('on_nabor') ? '<h2>Nábor</h2>' + par(a.nabor) : '');
  }
  if (p === 'muzi') return muzi(cfg, on);
  if (!on('tab_' + p)) return '';
  if (p === 'aktuality') return news(cfg, on('autonews'));
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Prague' });
  const all = (await rows(cfg, 'zavody')).filter(r => r.league !== 'Trénink' && /^\d{4}-\d{2}-\d{2}$/.test(r.date));
  const item = r => '<li>' + day(r.date) + ' – ' + esc(r.name) + (r.league ? ' (' + esc(r.league === 'Jiné' && r.leagueOther ? r.leagueOther : r.league) + ')' : '') + (r.cat === 'dorost' ? ', dorost' : '') + (+r.rank > 0 ? ': ' + esc(r.rank) + '. místo' : '') + '</li>';
  const next = all.filter(r => r.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 20);
  const past = all.filter(r => r.date < today).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30);
  return (next.length ? '<h2>Nadcházející závody</h2><ul>' + next.map(item).join('') + '</ul>' : '') +
    (past.length ? '<h2>Poslední výsledky</h2><ul>' + past.map(item).join('') + '</ul>' : '');
}

function build(html, p, body) {
  const m = PAGES[p], url = WEB + '/' + p;
  const inner = '<section class="card"><h1>' + esc(m.h1) + '</h1>' + body + '<p><a href="/">SDH Krásná muži – úvod</a> · ' +
    Object.keys(PAGES).filter(x => x !== p).map(x => '<a href="/' + x + '">' + esc(x === 'muzi' ? 'SDH Krásná muži: výsledky dospělých' : PAGES[x].h1) + '</a>').join(' · ') + '</p></section>';
  // náhrada přes funkci, aby znaky $ v textech nic nerozbily
  const swap = (s, re, to) => s.replace(re, () => to);
  html = swap(html, /<title>[^<]*<\/title>/, '<title>' + esc(m.title) + '</title>');
  html = swap(html, /<meta name="description" content="[^"]*">/, '<meta name="description" content="' + esc(m.desc) + '">');
  html = swap(html, /<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="' + url + '">');
  html = swap(html, /<meta property="og:url" content="[^"]*">/, '<meta property="og:url" content="' + url + '">');
  return swap(html, /<!--seo-->[\s\S]*?<!--\/seo-->/, inner);
}

module.exports = async (req, res) => {
  const p = new URL(req.url || '/', 'https://x').searchParams.get('p') || (req.query && req.query.p);
  if (!Object.prototype.hasOwnProperty.call(PAGES, p)) { res.statusCode = 404; return res.end('Stránka nenalezena'); }
  const root = process.cwd();
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  let body = '', ok = true;
  try { body = await content(p, config(root)); } catch (e) { ok = false; console.error(e.message); }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', ok ? 'public, max-age=0, s-maxage=600, stale-while-revalidate=3600' : 'no-store');
  res.statusCode = 200;
  res.end(build(html, p, body || '<p>' + esc(PAGES[p].desc) + '</p>'));
};
