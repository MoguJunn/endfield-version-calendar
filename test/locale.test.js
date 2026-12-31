import test from 'node:test';
import assert from 'node:assert/strict';
import { message, resolveLanguage } from '../lib/locale.js';
import { languages, translations } from '../lib/messages.js';
import { createCalendarLocale } from '../lib/calendar-locale.js';
import { englishEvent, englishVersionName } from '../lib/calendar-english.js';
import { buildSeamlessEvents, buildEventsForVersion, fallbackVersions, serializePublicEvent } from '../lib/calendar-core.js';

test('explicit language beats storage, then browser language, then Chinese', () => {
  assert.equal(resolveLanguage('zh', 'en', 'en-US'), 'zh');
  assert.equal(resolveLanguage('en-US', 'zh', 'zh-CN'), 'en');
  assert.equal(resolveLanguage('fr', 'en', 'zh-CN'), 'fr');
  assert.equal(resolveLanguage('unknown', 'ja', 'ko-KR'), 'ja');
  assert.equal(resolveLanguage(null, null, 'en-GB'), 'en');
  assert.equal(resolveLanguage(null, null, 'xx'), 'zh');
  assert.equal(resolveLanguage('zh-Hant-HK'), 'zh-TW');
  assert.equal(resolveLanguage('zh_Hans'), 'zh');
  assert.equal(resolveLanguage('zh-TW'), 'zh-TW');
  assert.equal(resolveLanguage(null, null, 'ko-KR'), 'ko');
  assert.equal(resolveLanguage('PT-BR'), 'pt');
  assert.equal(resolveLanguage('es-MX'), 'es');
});

test('the 14 calendar languages preserve CN times and support original text and banner rules', async () => {
  assert.equal(Object.keys(languages).length, 14);
  const events = buildSeamlessEvents(fallbackVersions);
  const original = structuredClone(events);
  assert.equal((await createCalendarLocale('zh')).translateEvent(events[0]), events[0]);
  assert.equal((await createCalendarLocale('en')).translateEvent, englishEvent);
  for (const lang of Object.keys(translations)) {
    assert.equal(resolveLanguage(null, null, lang), lang);
    const { versionName, translateEvent } = await createCalendarLocale(lang);
    const { default: pack } = await import(`../lib/locales/${lang}.js`);
    assert.equal(Object.keys(pack.versions).length, 10);
    assert.deepEqual(Object.keys(pack.titles).sort(), Object.keys(pack.descriptions).sort());
    assert.match(pack.descriptions['launch-headhunt-beginner'], /40/);
    assert.match(pack.descriptions['spring-daily-login-gift'], /30/);
    const joint = translateEvent({ id: 'joint', category: 'operator', title: '「辉光庆典」特许寻访' });
    assert.equal(joint.title, pack.titles['辉光庆典']);
    assert.equal(joint.description, pack.descriptions['辉光庆典']);
    assert.match(joint.description, /6|六星/);
    assert.match(message(lang, 'Starts in {time}', {time: '12:34'}), /12:34/);
    for (const v of fallbackVersions) assert.equal(versionName(v), pack.versions[v.versionKey]);
    for (const e of events) {
      const item = translateEvent(e);
      assert.equal(item.original, e);
      const base = e.title.match(/^「([^」]+)」/u)?.[1];
      assert.ok(pack.titles[e.id] || pack.titles[e.overlayFor] || pack.titles[base], `${lang} ${e.id}`);
      assert.ok(item.title && item.description, `${lang} ${e.id}`);
      assert.doesNotMatch(item.title + item.description, /undefined|<unk>|\{name\}/);
      for (const k of ['id', 'start', 'end', 'poolId', 'category', 'lane', 'displayEnd', 'extraSeriesPhase']) assert.equal(item[k], e[k]);
      if (e.endLabel) assert.ok(item.endLabel.includes(pack.titles[e.id === 'pale-pool-beacon' ? '罗德岛的血脉' : '金绒花的传唱']));
      if (e.id === 'mushroom-next-version-warmup') assert.match(item.description, /500/);
      if (e.id === 'pale-pool-zhuang') assert.match(item.title, /#1/);
    }
  }
  assert.deepEqual(events, original);
  assert.equal((await createCalendarLocale('ja')).versionName(fallbackVersions.at(-1)), '蒼白の終焉');
  assert.equal((await createCalendarLocale('ko')).versionName(fallbackVersions.at(-1)), '창백의 종말');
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
