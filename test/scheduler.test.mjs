// Run with: node --test
// Loads the scheduler straight out of index.html and checks its rules on made-up data.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const engine = html.match(/<script id="engine">([\s\S]*?)<\/script>/)[1];
vm.runInThisContext(engine + ';globalThis.E={buildWeek,commits,fromCal,effective,liftKey,add,EV,blocks};');
const { buildWeek, commits, fromCal, effective, liftKey, add, EV } = globalThis.E;

const MON = '2030-01-07';
const plan = {
  phases: [{ name: 'Demo', start: MON, t: [{ k: 'squat', pref: 2 }, { k: 'pull', pref: 5 }, { k: 'bike', pref: 6 }, { k: 'easy', pref: 1 }] }],
  sessions: {
    squat: { title: 'Squat', kind: 'lower', knee: 2, cns: 3 },
    pull: { title: 'Pull', kind: 'lower', knee: 2, cns: 3 },
    bike: { title: 'Bike', kind: 'bike', knee: 0, cns: 2 },
    easy: { title: 'Easy', kind: 'easy', knee: 0, cns: 0 }
  }
};
const gym = {
  mon: { title: 'Team gym', type: 'gameface', dow: 0, from: MON, to: '2030-06-30' },
  thu: { title: 'Team gym', type: 'gameface', dow: 3, from: MON, to: '2030-06-30' }
};
const dayOf = (w, k) => w.placed.find(p => p.k === k)?.date;

test('a normal week uses the preferred days', () => {
  const w = buildWeek(plan, gym, {}, MON);
  assert.equal(dayOf(w, 'squat'), add(MON, 2));
  assert.equal(dayOf(w, 'pull'), add(MON, 5));
  assert.equal(w.cut.length, 0);
});

test('no planned lift creates three hard leg days in a row', () => {
  for (let d = 0; d < 7; d++) for (const type of ['practice', 'tryout', 'mini', 'game']) {
    const ev = { ...gym, x: { title: 'x', type, date: add(MON, d) } };
    const w = buildWeek(plan, ev, {}, MON);
    const hard = i => commits(ev, add(MON, i)).some(e => (EV[e.type].knee || 0) >= 2);
    for (const p of w.placed.filter(p => p.knee >= 2)) {
      const lift = i => w.placed.some(q => q.knee >= 2 && q.date === add(MON, i));
      const i = [0, 1, 2, 3, 4, 5, 6].find(i => add(MON, i) === p.date);
      let run = 1;
      for (let j = i - 1; hard(j) || lift(j); j--) run++;
      for (let j = i + 1; hard(j) || lift(j); j++) run++;
      assert.ok(run <= 2, `${type} on day ${d}: ${p.k} makes a run of ${run}`);
    }
  }
});

test('nothing heavy within two days of a tournament', () => {
  const ev = { t: { title: 'T', type: 'tournament', date: add(MON, 5), end: add(MON, 6) } };
  for (const p of buildWeek(plan, ev, {}, MON).placed.filter(p => p.kind === 'lower')) assert.ok(p.date < add(MON, 3));
});

test('skips and moves are respected', () => {
  const w = buildWeek(plan, gym, { [MON + '~squat']: 'skip', [MON + '~bike']: add(MON, 4) }, MON);
  assert.equal(dayOf(w, 'squat'), undefined);
  assert.equal(dayOf(w, 'bike'), add(MON, 4));
});

test('the team calendar replaces the assumed gym days', () => {
  const ev = (id, summary, date) => ({ id, summary, start: { dateTime: date + 'T18:00:00-06:00' }, end: { dateTime: date + 'T19:30:00-06:00' } });
  const cal = fromCal([
    ev('a', 'Team Training GameFace', add(MON, 1)),
    ev('b', 'Open Tryout', add(MON, 5)),
    { id: 'c', summary: 'NO MINI', start: { date: add(MON, 2) }, end: { date: add(MON, 3) } },
    { id: 'd', summary: 'OFF WEEKEND', start: { date: add(MON, 5) }, end: { date: add(MON, 7) } }
  ]);
  assert.deepEqual(Object.values(cal).map(e => e.kind), ['gameface', 'tryout']);
  const all = effective(gym, cal, { gameface: true, tryout: true }, {});
  assert.equal(commits(all, MON).length, 0);
  assert.equal(commits(all, add(MON, 1))[0].type, 'gameface');
  assert.equal(commits(effective(gym, cal, { gameface: true, tryout: true }, { b: true }), add(MON, 5)).length, 0);
});

test('lift names map to the right chart', () => {
  assert.equal(liftKey('TBDL'), 'TBDL');
  assert.equal(liftKey('Trap bar, low handle'), 'TBL');
  assert.equal(liftKey('Trap bar jump'), null);
  assert.equal(liftKey('Front squat'), 'FS');
  assert.equal(liftKey('Back squat, parallel'), 'BSP');
});

test('exercises sharing a group number are kept together', () => {
  const b = globalThis.E.blocks([{ name: 'a', g: 1 }, { name: 'b', g: 1 }, { name: 'solo' }, { name: 'c', g: 2 }, { name: 'd', g: 2 }]);
  assert.deepEqual(b.map(x => [x.n ?? 0, x.ex.map(e => e.name).join('')]), [[1, 'ab'], [0, 'solo'], [2, 'cd']]);
});

test('a group with one exercise keeps its number', () => {
  const b = globalThis.E.blocks([{ name: 'press', g: 1 }, { name: 'bench', g: 2 }, { name: 'row', g: 2 }, { name: 'bike' }]);
  assert.deepEqual(b.map(x => [x.n ?? 0, x.ex.length]), [[1, 1], [2, 2], [0, 1]]);
});

test('evening conditioning follows its lift, and a test goes before it', () => {
  const p = { ...plan, sessions: { ...plan.sessions, pm: { title: 'PM', kind: 'attach', attach: ['gone', 'squat'], slot: 'PM', knee: 0, cns: 2 }, tst: { title: 'Test', kind: 'attach', attach: 'pull', slot: 'AM', first: 1, flip: 1, knee: 0, cns: 2 } },
    phases: [{ ...plan.phases[0], t: [{ k: 'squat', pref: 2, slot: 'AM' }, { k: 'pull', pref: 5, slot: 'AM' }, { k: 'pm', pref: 2 }, { k: 'tst', pref: 5 }] }] };
  const w = buildWeek(p, {}, {}, MON);
  assert.equal(dayOf(w, 'pm'), dayOf(w, 'squat'));
  assert.deepEqual(w.placed.map(x => x.k + (x.slot || '')), ['squatAM', 'pmPM', 'tstAM', 'pullPM']);
});

test('a morning session can share a day with team training', () => {
  const p = { ...plan, sessions: { ...plan.sessions, ub: { title: 'Upper', kind: 'attach', attach: '@gameface', slot: 'AM', knee: 0, cns: 1 } }, phases: [{ ...plan.phases[0], t: [...plan.phases[0].t, { k: 'ub', pref: 1 }] }] };
  const team = { a: { title: 'Team', type: 'gameface', dow: 3, from: MON, to: add(MON, 6) } };
  assert.equal(dayOf(buildWeek(p, team, {}, MON), 'ub'), add(MON, 3));
});

test('a cycling block repeats its loading pattern', () => {
  const p = { ...plan, phases: [{ ...plan.phases[0], cycle: 4 }] };
  assert.equal(buildWeek(p, {}, {}, add(MON, 28)).placed[0].wkn, 1);
  assert.equal(buildWeek(p, {}, {}, add(MON, 21)).placed[0].wkn, 4);
});
