import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { buildEventsForVersion, buildSeamlessEvents, mergeCalendarVersions, serializePublicEvent } from '../lib/calendar-core.js';
import { versionNine, estimatedVersionNineEnd } from '../lib/version-nine.js';

test('2.0 六池保留公告期限、两组重构期次及未知的维护时刻', () => {
  const events = buildEventsForVersion(versionNine);
  assert.equal(events.length, 6);
  for (const event of events) assert.ok(existsSync(new URL(`../${event.image}`, import.meta.url)));
  const reruns = events.filter(e => e.poolKind === 'reconstruction');
  assert.equal(reruns.length, 2);
  for (const e of reruns) {
    assert.equal(e.extraSeriesPhase, 1);
    assert.equal(e.start, '2027-01-22T12:00:00+08:00');
    assert.equal(e.end, '2027-02-12T11:59:00+08:00');
  }
  const second = events.find(e => e.title.includes('金绒花的传唱'));
  assert.equal(second.end, null);
  assert.equal(second.displayEnd, estimatedVersionNineEnd);
  assert.equal(second.startDate - events.find(e => e.title.includes('罗德岛的血脉')).endDate, 60000);
  assert.equal(events.filter(e => !e.end && e.endLabel.includes('第 3 次')).length, 2);
});

test('跨版武库按第三期特许寻访收束，后续修订优先', () => {
  const pools = [
    { poolId: 'weaponbox_1_6_2', name: '月映申领', type: 'arsenal', startsAt: '2026-11-05T04:00:00Z', endsAt: '2027-01-07T04:00:00Z' },
    { poolId: 'weaponbox_1_7_1', name: '恣游申领', type: 'arsenal', startsAt: '2026-11-25T04:00:00Z', endsAt: null },
  ];
  const read = () => buildSeamlessEvents(mergeCalendarVersions([{ ...versionNine, pools }]))
    .filter(event => pools.some(pool => pool.poolId === event.poolId));
  const result = read();
  assert.equal(result.length, 2);
  assert.equal(result.find(e => e.title === '「月映申领」').end, '2027-01-28T11:59:00+08:00');
  assert.equal(result.find(e => e.title === '「恣游申领」').end, estimatedVersionNineEnd);
  pools[0].endsAt = '2027-01-28T04:00:00Z';
  pools[1].endsAt = '2027-02-17T20:00:00Z';
  for (const event of read()) {
    assert.equal(event.end, pools.find(pool => pool.poolId === event.poolId).endsAt);
    assert.doesNotMatch(event.sourceNote, /预计/);
  }
});

test('只替换旧预排，正式日期和正式池编号优先，公开接口往返不重复', () => {
  const snapshot = { ...versionNine, content: { events: [] }, endsAt: '2027-02-12T12:00:00+08:00' };
  assert.equal(mergeCalendarVersions([snapshot]).at(-1).endsAt, estimatedVersionNineEnd);
  snapshot.endsAt = '2027-02-18T04:00:00+08:00';
  snapshot.pools = [{poolId: 'formal-id', name: '金绒花的传唱', type: 'operator', startsAt: '2027-01-28T04:00:00Z', endsAt: snapshot.endsAt}];
  const updated = mergeCalendarVersions([snapshot]).at(-1);
  assert.equal(updated.endsAt, snapshot.endsAt);
  const events = buildEventsForVersion(updated).map(e => serializePublicEvent(e));
  const restored = buildEventsForVersion({ ...updated, pools: [], content: { resolvedPoolTimings: true, events } });
  assert.equal(restored.length, 6);
  const formal = restored.find(e => e.poolId === 'formal-id');
  assert.equal(formal.end, snapshot.endsAt);
  assert.equal(formal.endLabel, null);
  assert.equal(restored.filter(e => !e.end && e.endLabel).length, 2);
});
