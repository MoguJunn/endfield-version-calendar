import { languages, translations } from './messages.js';

const storageKey = 'endfield-calendar-language';

export function languageCode(value) {
  if (typeof value !== 'string') return null;
  const [code, ...region] = value.toLowerCase().replaceAll('_', '-').split('-');
  if (code === 'zh' && region.some(tag => ['tw', 'hk', 'mo', 'hant'].includes(tag)) && !region.includes('hans')) return 'zh-TW';
  return Object.hasOwn(languages, code) ? code : null;
}

export function resolveLanguage(requested, saved, browser) {
  return languageCode(requested) || languageCode(saved) || languageCode(browser) || 'zh';
}

const labels = {
  页面导航: 'Navigation', 终末地版本日历首页: 'Endfield calendar home', 终: 'E', 终末地版本日历: 'Endfield Calendar',
  日程与说明: 'Info', 项目链接: 'Project links', 抽卡主站: 'Gacha', 'API 文档': 'API', 正在连接主站数据: 'Connecting…',
  语言: 'Language', 版本: 'Version', 干员寻访: 'Operators', 选择主题: 'Choose theme', 跟随系统: 'System', 亮色: 'Light', 暗色: 'Dark',
  '主题：跟随系统': 'Theme: System', '主题：亮色': 'Theme: Light', '主题：暗色': 'Theme: Dark',
  版本内容实时日历: 'Live calendar', 版本实时概览: 'Live overview', 版本概览: 'Version overview',
  '所有时间按北京时间（UTC+8）展示。活动状态与剩余时间会在页面内自动更新。': 'CN server schedule in Beijing time (UTC+8). Event status and countdowns update automatically.',
  '早期日程整理参考：罗德岛蜜饼工坊，感谢原作者整理与分享 ↗': 'Early schedules by Rhodes Island Waffle Workshop ↗',
  进行中: 'Live', 即将开始: 'Upcoming', 已结束: 'Ended', 版本收束: 'Ends', 当前阶段: 'Phase',
  全版本日程时间轴: 'Version timeline', 活动状态图例: 'Event status', 选择版本: 'Select version',
  '横向拖动可浏览各版本的完整日程，点击活动条或更新标记可查看详情。': 'Drag to browse the timeline. Select an event or update for details.',
  按活动大类筛选: 'Filter by category', 活动条高度: 'Row height', 自动: 'Auto', 滚轮左右浏览: 'Scroll to pan',
  '· Shift + 滚轮上下': '· Shift + wheel to scroll vertically', 时间轴密度: 'Zoom', 或: 'or', '+ 滚轮': '+ wheel',
  完整版本: 'Fit version', 定位现在: 'Today', 活动日历横向时间轴: 'Event timeline', 版本标题轨道: 'Versions',
  版本分割线: 'Version boundaries', 横向拖动: 'Drag to scroll', 向左浏览日历: 'Scroll left', 向右浏览日历: 'Scroll right',
  向前浏览: 'Earlier', 向后浏览: 'Later', 关闭日程与说明: 'Close information', 接下来发生什么: 'Coming up',
  '公开活动 API': 'Public events API', '免密、只读并允许跨域调用，返回日历页面使用的最终合并活动数据。': 'Read-only, cross-origin access to the merged calendar data. No key required.',
  '完整接口说明 →': 'API reference (Chinese) →', '下载 OpenAPI 3.1 ↓': 'Download OpenAPI 3.1 ↓',
  '默认返回全部已整理版本、活动、角色寻访与武库申领。': 'Returns all versions, events, headhunting banners and arsenal issues by default.',
  调用示例: 'Example',
  'API 查询参数': 'Query parameters', 版本号或版本键: 'Version number or key', 一个或多个活动分类: 'One or more categories', 带时区的时间范围: 'Time range with time zone',
  '默认按客户端 IP 每 60 秒最多处理 60 次函数请求；超限返回 HTTP 429。成功响应允许共享缓存 60 秒，错误响应不会缓存。': 'Up to 60 function requests per IP per minute. Excess requests return HTTP 429. Successful responses may be cached for 60 seconds. Errors are never cached.',
  日程说明: 'Schedule notes', '官方版本日历来源 ↗': 'Official calendar (Chinese) ↗',
  '早期整理致谢 · 罗德岛蜜饼工坊 ↗': 'Credits · Rhodes Island Waffle Workshop ↗', 数据更新时间: 'Updated', 网站备案信息: 'Site registration',
  关闭详情: 'Close event', 开始: 'Starts', 结束: 'Ends', 活动: 'Event', 活动名称: 'Event name',
  '公开活动 API 已同步': 'Synced', '公开活动 API · 部分回退': 'Partially synced', '公开活动 API · 本地备份': 'Offline data',
  主站版本数据库已同步: 'Synced with main site', 正在补充历史版本: 'Loading past versions', 历史版本与卡池已同步: 'History synced', 本地备份数据: 'Offline data',
};

export const englishLabel = text => Object.hasOwn(labels, text) ? labels[text] : text;

const shared = {
  'Navigation': 'Endfield Calendar', 'Endfield calendar home': 'Endfield Calendar', 'Choose theme': 'Theme',
  'Live overview': 'Live', 'Version overview': 'Version', 'Live calendar': 'Endfield Calendar',
  'Event status': 'Phase', 'Event timeline': 'Version timeline', 'Versions': 'Version', 'Version boundaries': 'Version',
  'Close information': 'Close', 'Close event': 'Close', 'Scroll left': 'Earlier', 'Scroll right': 'Later',
  'No new events scheduled.': 'No upcoming milestones', 'No events': 'No upcoming milestones',
  'One-time update': 'Update', 'Updates': 'Update',
  'Awaiting updates': 'More events will follow.', 'Banners are listed. More events will follow.': 'More events will follow.',
  'Banners and events will be added when available.': 'More events will follow.', 'Local calendar': 'Offline data',
  'History synced': 'Synced', 'Synced with main site': 'Synced', 'Loading past versions': 'Connecting…',
  'Official calendar (Chinese) ↗': 'Official CN schedule', 'View CN announcement ↗': 'Official CN schedule',
  'OFFICIAL SOURCE': 'Official CN schedule', 'NEXT MILESTONE': 'Next milestone', 'BEIJING TIME': 'Beijing',
  '02 / LIVE AGENDA': 'Coming up', '03 / PUBLIC API': 'Public events API', '01 / SCHEDULE': 'Version timeline',
  'CN server schedule in Beijing time (UTC+8). Event status and countdowns update automatically.': 'Schedule policy',
  'Drag to browse the timeline. Select an event or update for details.': 'Drag to scroll',
};

export function message(lang, key, params = {}) {
  const dict = translations[lang];
  if (dict && (key === 'Early schedules by Rhodes Island Waffle Workshop ↗' || key === 'Credits · Rhodes Island Waffle Workshop ↗')) {
    return `${dict.Credits} · Rhodes Island Waffle Workshop ↗`;
  }
  const text = dict?.[key] ?? dict?.[shared[key]] ?? key;
  return text.replace(/\{(\w+)\}/g, (token, name) => params[name] ?? token);
}

export function setupLanguage() {
  const requested = new URL(location.href).searchParams.get('lang');
  let saved;
  try { saved = localStorage.getItem(storageKey); } catch { /* URL selection still works. */ }
  const lang = resolveLanguage(requested, saved, navigator.language);
  if (languageCode(requested)) {
    try { localStorage.setItem(storageKey, lang); } catch { /* Storage is optional. */ }
  }
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
  document.documentElement.classList.toggle('localized', lang !== 'zh');
  const t = key => message(lang, key);
  const picker = document.querySelector('.language-picker');
  const summary = picker.querySelector('summary');
  summary.textContent = lang === 'zh' ? '语言' : lang === 'zh-TW' ? '繁中' : lang.toUpperCase();
  summary.title = languages[lang];
  summary.setAttribute('aria-label', `${lang === 'zh' ? '语言' : t('Language')} · ${languages[lang]}`);
  const options = picker.querySelector('ul');
  options.replaceChildren();
  for (const [code, name] of Object.entries(languages)) {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.lang = code === 'zh' ? 'zh-CN' : code;
    link.dataset.lang = code;
    link.textContent = name;
    if (lang === code) link.setAttribute('aria-current', 'true');
    item.append(link);
    options.append(item);
  }
  const updateLinks = () => {
    const url = new URL(location.href);
    const selected = document.querySelector('.version-flag.active')?.dataset.versionKey;
    if (selected) url.searchParams.set('version', selected);
    for (const link of picker.querySelectorAll('[data-lang]')) {
      url.searchParams.set('lang', link.dataset.lang);
      link.href = url.href;
    }
  };
  updateLinks();
  picker.addEventListener('toggle', () => {
    updateLinks();
    if (picker.open) picker.querySelector('[aria-current]').scrollIntoView({ block: 'nearest' });
  });
  picker.addEventListener('click', updateLinks);
  document.addEventListener('click', e => { if (!picker.contains(e.target)) picker.open = false; });
  picker.addEventListener('keydown', e => {
    if (e.key === 'Escape') { picker.open = false; picker.querySelector('summary').focus(); }
  });
  if (lang !== 'zh') {
    const example = document.querySelector('#apiExample');
    example.textContent = example.textContent.replace('lang=zh', `lang=${lang}`);
    document.querySelector('#apiExampleLanguage').textContent = languages[lang];
    document.title = `Arknights: Endfield · ${t('Endfield Calendar')} · CN`;
    document.querySelector('meta[name="description"]').content = lang === 'en' ? 'CN server events, headhunting banners and arsenal issues in Beijing time (UTC+8).' : t('Schedule policy');
    document.documentElement.dataset.themeLabel = t('Theme');
    // Translate only the initial HTML shell. Dynamic event records are localized separately.
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const key = node.data.trim();
      if (picker.contains(node)) continue;
      const value = key === '语言 · 14' ? `${t('Language')} · ${Object.keys(languages).length}` : t(englishLabel(key));
      if (value !== key) node.data = node.data.replace(key, value);
    }
    document.querySelectorAll('[aria-label]').forEach(el => el.setAttribute('aria-label', t(englishLabel(el.getAttribute('aria-label')))));
  }
  return lang;
}
