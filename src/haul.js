// Distances, costs and the life of a transport request. No page code in here, so it can be tested on its own.

const rad = d => d * Math.PI / 180;

/** Straight-line distance in km between two [latitude, longitude] points. */
export function straight([a1, o1], [a2, o2]) {
  const h = Math.sin(rad(a2 - a1) / 2) ** 2 + Math.cos(rad(a1)) * Math.cos(rad(a2)) * Math.sin(rad(o2 - o1) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Roads bend, so add 30%. It's an estimate, not a route. */
export const road = (a, b) => Math.round(straight(a, b) * 1.3);

export function inZambia([lat, lon], border) {
  let inside = false;
  for (let i = 0, j = border.length - 1; i < border.length; j = i++) {
    const [x1, y1] = border[i]; const [x2, y2] = border[j];
    if ((y1 > lat) !== (y2 > lat) && lon < (x2 - x1) * (lat - y1) / (y2 - y1) + x1) inside = !inside;
  }
  return inside;
}

export function haulCost(truck, tonnes, km) {
  const trips = Math.ceil(tonnes / truck.carries);
  return { truck, trips, cost: trips * (truck.start + truck.perKm * km) };
}
export const cheapestTruck = (trucks, tonnes, km) => trucks.map(t => haulCost(t, tonnes, km)).sort((a, b) => a.cost - b.cost || a.trips - b.trips)[0];

/**
 * Every market that buys the mineral, with what's left after transport.
 * The nearest isn't always the best: a higher price can pay for a longer trip.
 */
export function compare({ from, mineral, tonnes }, markets, trucks) {
  if (!Number.isFinite(tonnes) || tonnes <= 0 || tonnes > 1000) throw new Error('Enter the weight in tonnes, from 0.1 to 1,000.');
  const list = markets.filter(m => m.prices[mineral]).map(market => {
    const km = road(from, market.at); const haul = cheapestTruck(trucks, tonnes, km); const value = tonnes * market.prices[mineral];
    return { market, km, ...haul, value, left: value - haul.cost };
  }).sort((a, b) => a.km - b.km);
  const best = list.reduce((a, b) => (b.left > (a?.left ?? -Infinity) ? b : a), null);
  return list.map((x, i) => ({ ...x, nearest: i === 0, best: x === best }));
}

// ---- Requests. A load can only move forward one step at a time, and never without its papers.

export const STEPS = ['Asked', 'Accepted', 'Loaded', 'Delivered', 'Paid'];
export const PAPERS = [
  { id: 'right', label: 'A copy of the mining right for this site' },
  { id: 'trade', label: 'Permission to trade or move the mineral' },
  { id: 'weight', label: 'A weight note signed by the miner and driver' },
];

export function ask({ from, fromName, mineral, tonnes, marketId, miner, phone, date }, id, today) {
  miner = String(miner ?? '').trim();
  if (!miner) throw new Error('Enter your name or your group’s name.');
  if (!/^(\+?260|0)\d{9}$/.test(String(phone).replace(/\s/g, ''))) throw new Error('Enter a Zambian phone number, such as 0977 123 456.');
  if (!date || date < today) throw new Error('Choose today or a later date.');
  if (!(tonnes > 0)) throw new Error('Enter the weight in tonnes.');
  return { id, from, fromName, mineral, tonnes, marketId, miner, phone: String(phone).trim(), date, step: 0, papers: [], truckId: null };
}

export function next(request, { truckId } = {}) {
  if (request.step >= STEPS.length - 1) throw new Error('This load is finished.');
  if (request.step === 0) { if (!truckId) throw new Error('Choose a truck.'); return { ...request, step: 1, truckId }; }
  if (request.step === 1) {
    const missing = PAPERS.filter(p => !request.papers.includes(p.id));
    if (missing.length) throw new Error(`Don’t load yet. Still needed: ${missing.map(p => p.label.toLowerCase()).join('; ')}.`);
  }
  return { ...request, step: request.step + 1 };
}

/**
 * Loads that could share one truck: same mineral, same market, both still waiting, within 60 km and 3 days of each other,
 * and small enough to fit together. Sharing splits the cost by weight.
 */
export function shares(request, all, trucks, markets) {
  const most = Math.max(...trucks.map(t => t.carries)); const market = markets.find(m => m.id === request.marketId);
  if (!market || request.step !== 0) return [];
  return all.filter(o => o.id !== request.id && o.step === 0 && o.marketId === request.marketId && o.mineral === request.mineral && o.tonnes + request.tonnes <= most
    && road(o.from, request.from) <= 60 && Math.abs(new Date(o.date) - new Date(request.date)) <= 3 * 864e5)
    .map(other => {
      const alone = cheapestTruck(trucks, request.tonnes, road(request.from, market.at)).cost;
      const far = Math.max(road(request.from, market.at), road(other.from, market.at)); const detour = road(request.from, other.from);
      const total = cheapestTruck(trucks, request.tonnes + other.tonnes, far + detour).cost; const mine = Math.round(total * request.tonnes / (request.tonnes + other.tonnes));
      return { other, mine, saves: alone - mine };
    }).filter(s => s.saves > 0).sort((a, b) => b.saves - a.saves);
}

export const kwacha = n => `${n < 0 ? '-' : ''}K${Math.abs(Math.round(n)).toLocaleString('en-ZM')}`;
