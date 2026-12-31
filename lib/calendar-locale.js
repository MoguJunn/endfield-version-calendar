import { englishEvent, englishVersionName } from './calendar-english.js';
import { translations } from './messages.js';

// Apply display text after the calendar has merged versions and resolved pool IDs.
export async function createCalendarLocale(lang) {
  if (lang === 'zh') return { versionName: v => v.title || '未命名版本', translateEvent: event => event };
  if (lang === 'en') return { versionName: englishVersionName, translateEvent: englishEvent };
  if (!Object.hasOwn(translations, lang)) throw new RangeError('Unsupported calendar language');

  const { default: pack } = await import(`./locales/${lang}.js`);
  const labels = translations[lang];
  const firstBanner = { 引航申领: '罗德岛的血脉', 粲然申领: '金绒花的传唱' };

  function translateEvent(event) {
    const fallback = englishEvent(event);
    // Banner IDs change when previews are promoted. Non-banner events keep their stable ID.
    const banner = ['operator', 'arsenal'].includes(event.category) && event.title.match(/^「([^」]+)」/u)?.[1];
    const key = banner && Object.hasOwn(pack.titles, banner) ? banner : event.id;
    const parent = event.milestone && pack.titles[event.overlayFor];
    const name = parent ? `${parent} · ${labels.Update}` : pack.titles[key];
    if (!name) return fallback;

    let title = name;
    if (event.poolKind === 'reconstruction') {
      const category = event.category === 'operator' ? labels.Operators : labels.Arsenal;
      title += ` · ${pack.reconstruction} ${category}${event.extraSeriesPhase ? ` #${event.extraSeriesPhase}` : ''}`;
    } else if (event.category === 'operator' && banner !== '辉光庆典' && event.title.includes('特许寻访')) {
      title += ` · ${pack.chartered}`;
    }
    const rotation = firstBanner[banner];
    let startLabel = fallback.startLabel;
    if (event.startLabel && event.id === 'roots-update') startLabel = `2026-08-15 (${labels.TBA})`;
    if (event.startLabel && event.id === 'heirloom-next-version-warmup') startLabel = `2026-07-10 · ${pack.afterMaintenance}`;
    return {
      ...fallback, title, shortName: name, startLabel,
      description: parent ? `${labels.Update} · ${parent}` : pack.descriptions[key] || fallback.description,
      endLabel: event.endLabel && rotation ? pack.rotation.replace('{name}', pack.titles[rotation]) : fallback.endLabel,
    };
  }

  return { translateEvent, versionName: version => pack.versions[version.versionKey] || englishVersionName(version) };
}
