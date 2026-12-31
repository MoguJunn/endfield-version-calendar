const storageKey = 'endfield-calendar-language';

export function resolveLanguage(requested, saved, browser) {
  for (const value of [requested, saved, browser]) {
    const code = value?.toLowerCase().split('-')[0];
    if (code === 'zh' || code === 'en') return code;
  }
  return 'zh';
}

const labels = {
  页面导航: 'Navigation', 终末地版本日历首页: 'Endfield calendar home', 终: 'E', 终末地版本日历: 'Endfield Calendar',
  日程与说明: 'Info', 项目链接: 'Project links', 抽卡主站: 'Gacha', 'API 文档': 'API', 正在连接主站数据: 'Connecting…',
  语言: 'EN', 选择主题: 'Choose theme', 跟随系统: 'System', 亮色: 'Light', 暗色: 'Dark',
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
  调用示例: 'Example', '按 Version 5 和“进行中”状态筛选活动。': 'Filter for live events in Version 5.',
  'API 查询参数': 'Query parameters', 版本号或版本键: 'Version number or key', 一个或多个活动分类: 'One or more categories', 带时区的时间范围: 'Time range with time zone',
  '默认按客户端 IP 每 60 秒最多处理 60 次函数请求；超限返回 HTTP 429。成功响应允许共享缓存 60 秒，错误响应不会缓存。': 'Up to 60 function requests per IP per minute. Excess requests return HTTP 429. Successful responses may be cached for 60 seconds. Errors are never cached.',
  日程说明: 'Schedule notes', '官方版本日历来源 ↗': 'Official calendar (Chinese) ↗',
  '早期整理致谢 · 罗德岛蜜饼工坊 ↗': 'Credits · Rhodes Island Waffle Workshop ↗', 数据更新时间: 'Updated', 网站备案信息: 'Site registration',
  关闭详情: 'Close event', 开始: 'Starts', 结束: 'Ends', 活动: 'Event', 活动名称: 'Event name',
  '公开活动 API 已同步': 'Synced', '公开活动 API · 部分回退': 'Partially synced', '公开活动 API · 本地备份': 'Offline data',
  主站版本数据库已同步: 'Synced with main site', 正在补充历史版本: 'Loading past versions', 历史版本与卡池已同步: 'History synced', 本地备份数据: 'Offline data',
};

export const englishLabel = text => Object.hasOwn(labels, text) ? labels[text] : text;

export function setupLanguage() {
  const requested = new URL(location.href).searchParams.get('lang');
  let saved;
  try { saved = localStorage.getItem(storageKey); } catch { /* URL selection still works. */ }
  const lang = resolveLanguage(requested, saved, navigator.language);
  if (requested && /^(en|zh)(-|$)/i.test(requested)) {
    try { localStorage.setItem(storageKey, lang); } catch { /* Storage is optional. */ }
  }
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  const picker = document.querySelector('.language-picker');
  picker.querySelector(`[data-lang="${lang}"]`).setAttribute('aria-current', 'true');
  const updateLinks = () => {
    const url = new URL(location.href);
    const selected = document.querySelector('.version-flag.active')?.dataset.versionKey;
    if (selected) url.searchParams.set('version', selected);
    for (const link of picker.querySelectorAll('[data-lang]')) {
      url.searchParams.set('lang', link.dataset.lang);
      link.href = url.href;
    }
  };
  picker.addEventListener('toggle', updateLinks);
  picker.addEventListener('click', updateLinks);
  document.addEventListener('click', e => { if (!picker.contains(e.target)) picker.open = false; });
  picker.addEventListener('keydown', e => {
    if (e.key === 'Escape') { picker.open = false; picker.querySelector('summary').focus(); }
  });
  if (lang === 'en') {
    document.title = 'Arknights: Endfield Calendar · CN Server';
    document.querySelector('meta[name="description"]').content = 'CN server events, headhunting banners and arsenal issues in Beijing time (UTC+8).';
    // Translate only the initial HTML shell. Dynamic event records are localized separately.
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const key = node.data.trim();
      if (Object.hasOwn(labels, key)) node.data = node.data.replace(key, labels[key]);
    }
    document.querySelectorAll('[aria-label]').forEach(el => el.setAttribute('aria-label', englishLabel(el.getAttribute('aria-label'))));
  }
  return lang === 'en';
}
