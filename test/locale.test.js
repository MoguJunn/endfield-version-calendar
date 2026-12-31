import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveLanguage } from '../lib/locale.js';
import { englishEvent, englishVersionName } from '../lib/calendar-english.js';
import { buildSeamlessEvents, buildEventsForVersion, fallbackVersions, serializePublicEvent } from '../lib/calendar-core.js';

test('explicit language beats storage, then browser language, then Chinese', () => {
  assert.equal(resolveLanguage('zh', 'en', 'en-US'), 'zh');
  assert.equal(resolveLanguage('en-US', 'zh', 'zh-CN'), 'en');
  assert.equal(resolveLanguage('fr', 'en', 'zh-CN'), 'en');
  assert.equal(resolveLanguage(null, null, 'en-GB'), 'en');
  assert.equal(resolveLanguage(null, null, 'fr'), 'zh');
});

test('all bundled events have English titles and summaries without changing dates, IDs or Chinese data', () => {
  const events = buildSeamlessEvents(fallbackVersions);
  for (const version of fallbackVersions) assert.doesNotMatch(englishVersionName(version), /\p{Script=Han}/u);
  for (const event of events) {
    const original = structuredClone(event);
    const translated = englishEvent(event);
    assert.ok(translated.title && translated.description, event.id);
    assert.doesNotMatch([translated.title, translated.description, translated.startLabel, translated.endLabel].join(' '), /\p{Script=Han}/u, event.id);
    for (const k of ['id', 'start', 'end', 'poolId', 'lane', 'displayEnd']) assert.equal(translated[k], original[k]);
    assert.deepEqual(event, original);
  }
  const banner = englishEvent(events.find(e => e.id === 'pale-pool-beacon'));
  assert.equal(banner.end, null);
  assert.match(banner.endLabel, /third Chartered Headhunting.*Blood of Rhodes Island/);
  assert.match(englishEvent(events.find(e => e.id === 'pale-pool-zhuang')).title, /RE-Factor Headhunting #1/);
});

test('server translations survive public API serialization and override local titles', () => {
  const v = fallbackVersions.at(-1);
  assert.equal(englishVersionName({ ...v, sourceMeta: { nameEn: 'Updated' } }), 'Updated');
  const preview = v.content.events[0];
  const pool = { poolId: preview.poolId, name: '罗德岛的血脉', nameEn: 'Updated title', type: 'operator', startsAt: preview.start, endsAt: preview.end };
  const rows = buildEventsForVersion({ ...v, pools: [pool] }).map(e => serializePublicEvent(e));
  const restored = buildEventsForVersion({ ...v, pools: [], content: { resolvedPoolTimings: true, events: rows } });
  assert.equal(englishEvent(restored.find(e => e.poolId === preview.poolId)).title, 'Updated title · Chartered Headhunting');
});
