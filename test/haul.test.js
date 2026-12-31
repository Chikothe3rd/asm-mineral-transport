import test from 'node:test';
import assert from 'node:assert/strict';
import * as H from '../src/haul.js';
import { BORDER } from '../src/border.js';
import { MARKETS, MINERALS, TOWNS, TRUCKS } from '../src/places.js';

const T = [{ id: 's', name: 'small', carries: 5, start: 100, perKm: 10 }, { id: 'b', name: 'big', carries: 20, start: 500, perKm: 25 }];
const good = { from: TOWNS.Mansa, fromName: 'Mansa', mineral: 'Manganese ore', tonnes: 6, marketId: 'kitwe', miner: 'A', phone: '0977 123 456', date: '2026-05-02' };
const make = (x, id) => H.ask({ ...good, ...x }, id, '2026-05-01');

test('distance matches a known one: Lusaka to Livingstone is about 375 km in a straight line', () => {
  const km = H.straight(TOWNS.Lusaka, TOWNS.Livingstone);
  assert.ok(Math.abs(km - 375) < 8, String(km)); assert.equal(H.straight(TOWNS.Lusaka, TOWNS.Lusaka), 0);
});
test('every town and market is inside the border, and other capitals are not', () => {
  for (const [name, at] of Object.entries(TOWNS)) assert.ok(H.inZambia(at, BORDER), name);
  for (const at of [[-17.83, 31.05], [-13.98, 33.78], [-4.32, 15.31]]) assert.equal(H.inZambia(at, BORDER), false);
});
test('half-full trucks still pay for whole trips, and the cheapest wins', () => {
  assert.deepEqual(H.haulCost(T[0], 5.1, 10), { truck: T[0], trips: 2, cost: 400 });
  assert.equal(H.cheapestTruck(T, 5, 100).truck.id, 's'); assert.equal(H.cheapestTruck(T, 20, 100).truck.id, 'b');
});
test('the nearest market and the best-paying one can be different', () => {
  const m = [{ id: 'near', at: [-15, 28], prices: { X: 100 } }, { id: 'far', at: [-15, 29], prices: { X: 5000 } }, { id: 'no', at: [-15, 28], prices: {} }];
  const r = H.compare({ from: [-15, 28.1], mineral: 'X', tonnes: 5 }, m, T);
  assert.deepEqual(r.map(x => [x.market.id, x.nearest, x.best]), [['near', true, false], ['far', false, true]]);
  for (const t of [0, -1, NaN, 1001]) assert.throws(() => H.compare({ from: [-15, 28], mineral: 'X', tonnes: t }, m, T));
});
test('every mineral has somewhere to go', () => { for (const m of MINERALS) assert.ok(H.compare({ from: TOWNS.Lusaka, mineral: m, tonnes: 1 }, MARKETS, TRUCKS).length, m); });
test('a request needs a name, a phone and a day that hasn’t passed', () => {
  assert.throws(() => make({ miner: ' ' }, 'x'), /name/); assert.throws(() => make({ phone: '12' }, 'x'), /phone/); assert.throws(() => make({ date: '2026-04-30' }, 'x'), /later/);
});
test('a load can’t skip steps or leave without its papers', () => {
  let r = make({}, 'a');
  assert.throws(() => H.next(r), /truck/); r = H.next(r, { truckId: 's' });
  assert.throws(() => H.next(r), /Still needed/); assert.throws(() => H.next({ ...r, papers: ['right', 'trade'] }), /weight note/);
  r = { ...r, papers: H.PAPERS.map(p => p.id) }; r = H.next(H.next(H.next(r)));
  assert.equal(H.STEPS[r.step], 'Paid'); assert.throws(() => H.next(r), /finished/);
});
test('only loads that really fit together are offered to share', () => {
  const a = make({}, 'a'); const ok = make({ from: [-11.45, 28.95], tonnes: 4, date: '2026-05-04' }, 'ok');
  const others = [ok, make({ mineral: 'Copper ore' }, '1'), make({ marketId: 'kabwe' }, '2'), make({ tonnes: 29 }, '3'), make({ from: TOWNS.Lusaka }, '4'), make({ date: '2026-05-09' }, '5'), { ...ok, id: '6', step: 1 }];
  const found = H.shares(a, [a, ...others], TRUCKS, MARKETS);
  assert.deepEqual(found.map(f => f.other.id), ['ok']); assert.ok(found[0].saves > 0);
  const total = H.shares(ok, [a, ok], TRUCKS, MARKETS)[0]; assert.ok(total === undefined || total.saves > 0);
});
