// Odběr kalendáře SDH Krásná pro mobily (iPhone, Google, Outlook).
// Vercel z tohohle souboru sám udělá adresu https://<web>/api/kalendar
// Data bere ze Supabase stejně jako web: adresu a veřejný klíč si přečte z config.js.
// ?typ=zavody  = jen závody (bez tréninků)

const pad = n => String(n).padStart(2, '0');
const esc = v => String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/[;,]/g, m => '\\' + m).replace(/\r?\n/g, '\\n');
// Dlouhé řádky se podle normy lámou po 75 bajtech (nikdy uprostřed znaku)
const fold = line => { const out = []; let cur = '', bytes = 0; for (const ch of line) { const b = Buffer.byteLength(ch); if (bytes + b > 74) { out.push(cur); cur = ' '; bytes = 1; } cur += ch; bytes += b; } out.push(cur); return out.join('\r\n'); };
const ymd = d => d.replace(/-/g, '');
const nextDay = d => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + 1); return t.toISOString().slice(0, 10).replace(/-/g, ''); };
const num = v => { const x = parseFloat(String(v == null ? '' : v).replace(',', '.')); return x > 0 ? x : null; };
const fmt = t => t == null ? '' : t.toFixed(2).replace('.', ',');

async function loadConfig(host) {
  let url = process.env.SUPABASE_URL, key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    const cfg = await (await fetch('https://' + host + '/config.js')).text();
    url = url || (cfg.match(/url\s*:\s*['"]([^'"]+)['"]/) || [])[1];
    key = key || (cfg.match(/anonKey\s*:\s*['"]([^'"]+)['"]/) || [])[1];
  }
  if (!url || !key) throw new Error('V config.js chybí adresa nebo klíč Supabase.');
  return { url: url.replace(/\/$/, ''), key };
}

async function loadRaces({ url, key }) {
  const q = url + '/rest/v1/zavody?select=id,data';
  let r = await fetch(q, { headers: { apikey: key } });
  if (!r.ok) r = await fetch(q, { headers: { apikey: key, Authorization: 'Bearer ' + key } });
  if (!r.ok) throw new Error('Supabase odpověděla ' + r.status);
  return (await r.json()).map(x => ({ id: x.id, ...(x.data || {}) }));
}

function buildIcs(races, host, onlyRaces) {
  const now = new Date(), stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  // Celá letošní i loňská sezóna + všechno plánované
  const from = (now.getUTCFullYear() - 1) + '-01-01';
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SDH Krasna//Kalendar//CS', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:' + (onlyRaces ? 'SDH Krásná – závody' : 'SDH Krásná'), 'X-WR-TIMEZONE:Europe/Prague',
    'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H'];
  for (const r of races) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(r.date || '')) || r.date < from) continue;
    const isTr = r.league === 'Trénink';
    if (onlyRaces && isTr) continue;
    const league = r.league === 'Jiné' && r.leagueOther ? r.leagueOther : (r.league || 'Pohárová soutěž');
    const t = Math.max(num(r.left) || 0, num(r.right) || 0) || null;
    const ran = r.np || t != null || num(r.rank);
    const res = r.np ? 'neplatný pokus' : [t != null ? fmt(t) + ' s' : '', num(r.rank) ? num(r.rank) + '. místo' : ''].filter(Boolean).join(', ');
    const summary = (isTr ? '🏋️ Trénink' : '🚒 ' + (r.name || 'Závod')) + (isTr && r.name && r.name !== 'Trénink' ? ': ' + r.name : '') + (ran && !isTr && res ? ' (' + res + ')' : '');
    const desc = [isTr ? 'Trénink SDH Krásná' : league + ((r.cat || 'muzi') === 'dorost' ? ' · dorost' : ' · muži'), r.start ? 'Začátek: ' + r.start : '', ran && res ? 'Výsledek: ' + res : '', 'Detail: https://' + host + '/#zavod-' + r.id].filter(Boolean).join('\n');
    const tm = String(r.start || '').match(/(\d{1,2})[:.](\d{2})/);
    lines.push('BEGIN:VEVENT', 'UID:' + r.id + '@sdh-krasna', 'DTSTAMP:' + stamp);
    if (tm && +tm[1] < 24) {
      const h = +tm[1], m = +tm[2], end = h + (isTr ? 2 : 4);
      lines.push('DTSTART:' + ymd(r.date) + 'T' + pad(h) + pad(m) + '00', 'DTEND:' + (end < 24 ? ymd(r.date) + 'T' + pad(end) + pad(m) + '00' : ymd(r.date) + 'T235900'));
      lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(summary), 'TRIGGER:-PT2H', 'END:VALARM');
    } else {
      lines.push('DTSTART;VALUE=DATE:' + ymd(r.date), 'DTEND;VALUE=DATE:' + nextDay(r.date));
      lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(summary), 'TRIGGER:-PT6H', 'END:VALARM');
    }
    lines.push('SUMMARY:' + esc(summary), 'LOCATION:' + esc(isTr ? (r.name || 'Krásná') : (r.name || '')), 'DESCRIPTION:' + esc(desc), 'URL:https://' + host + '/#zavod-' + r.id, 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

module.exports = async (req, res) => {
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'sdh-krasna.vercel.app';
  const onlyRaces = new URL(req.url || '/', 'https://x').searchParams.get('typ') === 'zavody';
  try {
    const races = await loadRaces(await loadConfig(host));
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', 'inline; filename="sdh-krasna.ics"');
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=600, stale-while-revalidate=3600');
    res.statusCode = 200;
    res.end(buildIcs(races, host, onlyRaces));
  } catch (e) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Kalendář se teď nepodařilo načíst: ' + e.message);
  }
};
module.exports.buildIcs = buildIcs;
