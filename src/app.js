import { $, el, load, save, today } from './dom.js';
import { BORDER } from './border.js';
import { MARKETS, MINERALS, TOWNS, TRUCKS } from './places.js';
import * as H from './haul.js';

const KEY = 'asm-transport-v1';
const soon = n => { const d = new Date(); d.setDate(d.getDate() + n); return today(d); };
const examples = () => [
  { id: 'ex-1', from: TOWNS.Mansa, fromName: 'Mansa', mineral: 'Manganese ore', tonnes: 6, marketId: 'kitwe', miner: 'Example miners’ group A', phone: '0970 000 001', date: soon(2), step: 0, papers: [], truckId: null },
  { id: 'ex-2', from: [-11.45, 28.95], fromName: 'South of Mansa', mineral: 'Manganese ore', tonnes: 4, marketId: 'kitwe', miner: 'Example miners’ group B', phone: '0970 000 002', date: soon(3), step: 0, papers: [], truckId: null },
  { id: 'ex-3', from: TOWNS.Kalomo, fromName: 'Kalomo', mineral: 'Amethyst', tonnes: 2, marketId: 'choma', miner: 'Example amethyst site', phone: '0970 000 003', date: soon(1), step: 1, papers: ['right'], truckId: 'canter' },
];
const saved = load(KEY);
let requests = Array.isArray(saved) ? saved : examples();
let trip = { from: TOWNS.Kasempa, fromName: 'Kasempa', mineral: 'Gold ore', tonnes: 8 };
let chosen = null;

function say(text, bad = false) { $('note').textContent = text; $('note').className = bad ? 'note bad' : 'note'; }
function change(list, message = '') { save(KEY, list); requests = list; render(); say(message); }
function attempt(fn) { try { fn(); return true; } catch (e) { say(e.message, true); return false; } }
const field = (label, control) => el('label', { className: 'field' }, label, control);
const market = id => MARKETS.find(m => m.id === id);

// ---- The map. Longitude is squeezed a little, so the country keeps its shape this far south.
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, ...kids) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); n.append(...kids.filter(x => x !== null && x !== undefined && x !== false)); return n; };
const X = lon => (lon - 21.8) * 56; const Y = lat => (-8 - lat) * 58;
function map(list) {
  const s = svg('svg', { viewBox: '0 0 680 600', role: 'img', 'aria-label': `Map of Zambia with ${trip.fromName} and ${list.length} places that buy ${trip.mineral.toLowerCase()}` });
  s.append(svg('path', { class: 'land', d: `M${BORDER.map(([o, a]) => `${X(o).toFixed(1)} ${Y(a).toFixed(1)}`).join('L')}Z` }));
  const [a, o] = trip.from;
  for (const x of [...list].sort((p, q) => p.best - q.best)) s.append(svg('path', { class: x.market.id === chosen ? 'way on' : 'way', d: `M${X(o)} ${Y(a)}L${X(x.market.at[1])} ${Y(x.market.at[0])}` }));
  for (const x of list) {
    const px = X(x.market.at[1]); const py = Y(x.market.at[0]); const town = x.market.name.replace(/^Example buyer, | Mineral Market Centre| gold buying centre/g, ''); // Put the label on the left when it would leave the map or cover the next place.
    const flip = px > 480 || list.some(q => { const gap = X(q.market.at[1]) - px; return gap > 0 && gap < 190 && Math.abs(Y(q.market.at[0]) - py) < 26; });
    s.append(svg('rect', { class: x.market.id === chosen ? 'stop on' : 'stop', x: px - 9, y: py - 9, width: 18, height: 18, rx: 3 }), svg('text', { x: px + (flip ? -16 : 16), y: py + 7, 'text-anchor': flip ? 'end' : 'start' }, `${town}, ${x.km} km`));
  }
  s.append(svg('circle', { class: 'me', cx: X(o), cy: Y(a), r: 11 }), svg('text', { class: 'here', x: X(o), y: Y(a) - 18, 'text-anchor': 'middle' }, trip.fromName));
  return s;
}

const pages = {
  find() {
    let list = []; let problem = '';
    try { list = H.compare(trip, MARKETS, TRUCKS); } catch (e) { problem = e.message; }
    if (!list.some(x => x.market.id === chosen)) chosen = list.find(x => x.best)?.market.id ?? null;
    const pickd = list.find(x => x.market.id === chosen); const nearest = list[0]; const best = list.find(x => x.best);
    return [
      el('form', { className: 'bar ask', onsubmit: e => e.preventDefault() },
        field('Where is the mineral?', el('select', { id: 'from', onchange: e => { if (e.target.value === 'gps') return locate(); trip = { ...trip, fromName: e.target.value, from: TOWNS[e.target.value] }; render(); } }, !TOWNS[trip.fromName] && el('option', { textContent: trip.fromName, selected: true }), el('option', { value: 'gps', textContent: 'Use my location' }), Object.keys(TOWNS).map(t => el('option', { value: t, textContent: `Near ${t}`, selected: t === trip.fromName })))),
        field('Mineral', el('select', { id: 'mineral', onchange: e => { trip = { ...trip, mineral: e.target.value }; render(); } }, MINERALS.map(m => el('option', { textContent: m, selected: m === trip.mineral })))),
        field('Tonnes', el('input', { id: 'tonnes', type: 'number', min: .1, max: 1000, step: 'any', inputMode: 'decimal', value: trip.tonnes, onchange: e => { trip = { ...trip, tonnes: e.target.valueAsNumber }; render(); } }))),
      problem ? el('p', { className: 'note bad', textContent: problem }) : el('div', { className: 'journey' }, el('div', { className: 'map' }, map(list)),
        el('div', {}, el('h2', { textContent: `${nearest.market.name} is closest, ${nearest.km} km away` }),
          el('p', { className: 'lead', textContent: best === nearest ? 'It also leaves you the most after transport.' : `${best.market.name} is further, but leaves you ${H.kwacha(best.left - nearest.left)} more after transport.` }),
          el('ul', { className: 'plain signs' }, list.map(x => el('li', {}, el('button', { type: 'button', id: `mk-${x.market.id}`, 'aria-pressed': String(x.market.id === chosen), onclick: () => { chosen = x.market.id; render(); } },
            el('strong', { textContent: x.market.name }), el('b', { textContent: `${x.km} km` }), el('span', { textContent: x.left > 0 ? `${H.kwacha(x.left)} left after ${H.kwacha(x.cost)} transport` : `Transport costs ${H.kwacha(-x.left)} more than the load is worth` }), el('small', { textContent: [x.nearest && 'Closest', x.best && x.left > 0 && 'Best return', !x.market.real && 'Example only'].filter(Boolean).join(', ') }))))))),
      !problem && pickd && el('section', { className: 'two book' }, el('div', { className: 'stack' }, el('h2', { textContent: `Ask for transport to ${pickd.market.name}` }), pickd.market.note && el('p', { textContent: pickd.market.note }),
        el('p', { className: 'soft', textContent: `The cheapest fit is ${pickd.trips === 1 ? `one trip with a ${pickd.truck.name}` : `${pickd.trips} trips with a ${pickd.truck.name}`}. Distances add 30% to a straight line, because roads bend.` })),
        el('form', { className: 'stack', onsubmit: e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); attempt(() => { const r = H.ask({ ...trip, marketId: pickd.market.id, ...f }, crypto.randomUUID(), today()); location.hash = 'loads'; change([r, ...requests], 'Your request is saved. In this demo, you can also play the driver and accept it.'); }); } },
          field('Your name or group', el('input', { name: 'miner', required: true, maxLength: 80, autocomplete: 'off' })), field('Phone', el('input', { name: 'phone', type: 'tel', required: true, maxLength: 16, placeholder: '0977 123 456', autocomplete: 'off' })), field('Day to collect', el('input', { name: 'date', type: 'date', required: true, min: today(), value: soon(1) })), el('button', { textContent: 'Ask for transport' }))),
    ];
  },
  loads() {
    const open = requests.filter(r => r.step < 4).length;
    return [el('h2', { textContent: open ? `${open} ${open === 1 ? 'load' : 'loads'} on the way` : 'No loads waiting' }), el('p', { className: 'lead', textContent: 'The miner and the driver see the same steps. A load can’t leave until its papers are ticked.' }),
      requests.length ? el('ul', { className: 'plain loads' }, requests.map(r => {
        const m = market(r.marketId); const share = H.shares(r, requests, TRUCKS, MARKETS)[0]; const km = H.road(r.from, m.at); const quotes = TRUCKS.map(t => H.haulCost(t, r.tonnes, km)).sort((a, b) => a.cost - b.cost);
        const update = x => requests.map(q => q.id === r.id ? x : q);
        const step = (extra) => attempt(() => { const x = H.next(r, extra); change(update(x), `${r.miner}: ${H.STEPS[x.step].toLowerCase()}.`); });
        return el('li', {}, el('div', { className: 'what' }, el('h3', { textContent: `${r.tonnes} t of ${r.mineral.toLowerCase()} to ${m.name}` }), el('p', { textContent: `${r.miner}, from ${r.fromName}. Collect on ${new Date(`${r.date}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}.` }), el('a', { href: `tel:${r.phone.replace(/\s/g, '')}`, textContent: r.phone })),
          el('ol', { className: 'plain steps', 'aria-label': 'Progress' }, H.STEPS.map((s, i) => el('li', { className: i <= r.step ? 'done' : '', 'aria-current': i === r.step ? 'step' : null, textContent: s }))),
          share && el('p', { className: 'share', textContent: `Share a truck with ${share.other.miner} (${share.other.tonnes} t) and pay about ${H.kwacha(share.mine)}, saving ${H.kwacha(share.saves)}.` }),
          r.step === 0 && el('form', { className: 'bar', onsubmit: e => { e.preventDefault(); step({ truckId: new FormData(e.target).get('t') }); } }, field('Driver: choose a truck', el('select', { name: 't' }, quotes.map(q => el('option', { value: q.truck.id, textContent: `${q.truck.name}, ${H.kwacha(q.cost)}${q.trips > 1 ? ` for ${q.trips} trips` : ''}` })))), el('button', { textContent: 'Accept load' })),
          r.step === 1 && el('fieldset', {}, el('legend', { textContent: 'Papers to check before loading' }), H.PAPERS.map(p => el('label', { className: 'tick' }, el('input', { type: 'checkbox', id: `${r.id}-${p.id}`, checked: r.papers.includes(p.id), onchange: e => attempt(() => change(update({ ...r, papers: e.target.checked ? [...r.papers, p.id] : r.papers.filter(x => x !== p.id) }))) }), p.label))),
          r.step > 0 && r.step < 4 && el('button', { type: 'button', textContent: { 1: 'Mark as loaded', 2: 'Mark as delivered', 3: 'Mark as paid' }[r.step], onclick: () => step() }),
          (r.step === 0 || r.step === 4) && el('button', { type: 'button', className: 'link', textContent: r.step ? 'Remove from list' : 'Cancel request', 'aria-label': `Remove the request from ${r.miner}`, onclick: () => { if (confirm(`Remove the request from ${r.miner}?`)) attempt(() => change(requests.filter(q => q.id !== r.id), 'Request removed.')); } }));
      })) : el('p', { className: 'empty' }, 'Find a market first, then ask for transport. ', el('a', { href: '#find', textContent: 'Find a market' }))];
  },
};

function locate() {
  if (!navigator.geolocation) { render(); return say('This phone can’t share its location. Choose the nearest town.', true); }
  say('Finding where you are…');
  navigator.geolocation.getCurrentPosition(p => {
    const here = [p.coords.latitude, p.coords.longitude];
    if (!H.inZambia(here, BORDER)) { render(); return say('You seem to be outside Zambia. Choose the nearest town.', true); }
    trip = { ...trip, from: here, fromName: 'Your location' }; render(); say('');
  }, () => { render(); say('Your location isn’t available. Choose the nearest town.', true); }, { timeout: 15000 });
}
function render() {
  const page = pages[location.hash.slice(1)] ? location.hash.slice(1) : 'find'; const focus = document.activeElement?.id;
  document.querySelectorAll('nav a').forEach(a => a.hash === `#${page}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('page').replaceChildren(...pages[page]().filter(Boolean)); if (focus) $(focus)?.focus({ preventScroll: true });
}
addEventListener('hashchange', () => { say(''); render(); });
$('reset').onclick = () => { if (confirm('Remove your requests and bring back the examples? This can’t be undone.')) attempt(() => change(examples(), 'The examples are back.')); };
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
render();
