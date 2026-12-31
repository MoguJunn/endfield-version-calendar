import {
  MAIN_SITE_STATS_API,
  buildEventsForVersion,
  buildLegacyPoolCatalog,
  buildSeamlessEvents as buildCoreSeamlessEvents,
  categories as baseCategories,
  cleanDatabasePoolName,
  eventTrackType,
  fallbackVersion,
  fallbackVersions,
  latestFallbackVersion,
  mergeCalendarVersions,
  formatDatabasePoolTitle,
  isLegacyWeaponPool,
  legacyPoolSequenceKey,
  normalizeEvents as normalizeCoreEvents,
  normalizePoolLookupKey,
  poolColorPalettes,
  poolColorTheme,
  poolOverlapsVersion,
  poolToEvent,
  rawEvents,
  resolveMainSiteAssetUrl,
  stableStringHash,
  statusOf,
} from "./lib/calendar-core.js";
import { englishLabel, message, setupLanguage } from "./lib/locale.js";
import { createCalendarLocale } from "./lib/calendar-locale.js";

const lang = setupLanguage();
const localized = lang !== 'zh';
const t = (key, params) => message(lang, key, params);
const tt = (zh, english) => localized ? t(english) : zh;
const { versionName, translateEvent } = await createCalendarLocale(lang);
const dateLocale = ({ zh: 'zh-CN', en: 'en-US', es: 'es-MX', pt: 'pt-BR', th: 'th-TH-u-ca-gregory' })[lang] || lang;
const weekdayFormat = new Intl.DateTimeFormat(dateLocale, { weekday: 'narrow', timeZone: 'Asia/Shanghai' });
const unit = Object.fromEntries(['day', 'hour', 'minute'].map(key => [key, new Intl.NumberFormat(dateLocale, { style: 'unit', unit: key, unitDisplay: 'narrow', useGrouping: false })]));
const categoryNames = { operator: 'Operators', arsenal: 'Arsenal', permanent: 'Permanent', limited: 'Limited', update: 'Updates' };
const categories = localized ? baseCategories.map(c => ({ ...c, name: t(categoryNames[c.id]) })) : baseCategories;
const categoryLabel = c => lang === 'en' ? c.en : localized ? c.name : `${c.name} / ${c.en}`;

const DAY = 24 * 60 * 60 * 1000;
const CALENDAR_EVENTS_API = "/api/v1/events";
const CALENDAR_SITE_CONFIG = window.ENDFIELD_CALENDAR_CONFIG || {};
const versionThemes = new Map([
  ["version-1", "launch"],
  ["version-2", "tide"],
  ["version-3", "spring"],
  ["version-4", "heirloom"],
  ["version-5", "homecoming"],
  ["version-6", "snow"],
  ["version-7", "danqing"],
  ["version-8", "mushroom"],
  ["version-9", "pale"],
]);
let timelineStart = new Date("2026-07-16T12:00:00+08:00");
let timelineEnd = new Date("2026-09-02T06:00:00+08:00");
let totalDays = Math.ceil((timelineEnd - timelineStart) / DAY);

let versions = fallbackVersions;
let currentVersion = latestFallbackVersion;
let timelineIntroPlayed = false;

const normalizeEvents = (sourceEvents) => normalizeCoreEvents(sourceEvents, { timelineEnd });

let events = normalizeEvents(rawEvents);

const elements = {
  versionSwitcher: document.querySelector("#versionSwitcher"),
  versionAxis: document.querySelector("#versionAxis"),
  versionMarkers: document.querySelector("#versionMarkers"),
  activityNotice: document.querySelector("#activityNotice"),
  versionNumber: document.querySelector("#versionNumber"),
  versionTitle: document.querySelector("#versionTitle"),
  versionStatusLabel: document.querySelector("#versionStatusLabel"),
  versionLiveLabel: document.querySelector("#versionLiveLabel"),
  versionEndDate: document.querySelector("#versionEndDate"),
  versionEndTime: document.querySelector("#versionEndTime"),
  heroWatermark: document.querySelector("#heroWatermark"),
  sourceCredit: document.querySelector("#sourceCredit"),
  calendarNote: document.querySelector("#calendarNote"),
  timeline: document.querySelector("#timeline"),
  timelineBody: document.querySelector("#timelineBody"),
  timelineScroll: document.querySelector("#timelineScroll"),
  dateAxis: document.querySelector("#dateAxis"),
  filters: document.querySelector("#filters"),
  zoomRange: document.querySelector("#zoomRange"),
  rowHeightRange: document.querySelector("#rowHeightRange"),
  rowHeightValue: document.querySelector("#rowHeightValue"),
  autoRowHeight: document.querySelector("#autoRowHeight"),
  verticalPanHint: document.querySelector("#verticalPanHint"),
  jumpNow: document.querySelector("#jumpNow"),
  nowLine: document.querySelector("#nowLine"),
  nowLineLabel: document.querySelector("#nowLineLabel"),
  scrollHint: document.querySelector("#scrollHint"),
  eventDialog: document.querySelector("#eventDialog"),
  dialogClose: document.querySelector("#dialogClose"),
  footerRecords: document.querySelector("#footerRecords"),
  icpRecord: document.querySelector("#icpRecord"),
  policeRecord: document.querySelector("#policeRecord"),
};

function applyFooterRecords() {
  const records = [
    {
      element: elements.icpRecord,
      number: CALENDAR_SITE_CONFIG.icpNumber,
      url: CALENDAR_SITE_CONFIG.icpUrl || "https://beian.miit.gov.cn/",
    },
    {
      element: elements.policeRecord,
      number: CALENDAR_SITE_CONFIG.policeNumber,
      url: CALENDAR_SITE_CONFIG.policeUrl || "https://www.beian.gov.cn/",
    },
  ];
  const visibleRecords = records.filter(({ number }) => String(number || "").trim());

  records.forEach(({ element, number, url }) => {
    if (!element) return;
    const text = String(number || "").trim();
    element.hidden = !text;
    element.textContent = text;
    element.href = url;
  });

  if (elements.footerRecords) {
    elements.footerRecords.hidden = visibleRecords.length === 0;
    const divider = elements.footerRecords.querySelector(".footer-record-divider");
    if (divider) divider.hidden = visibleRecords.length < 2;
  }
}

applyFooterRecords();

let activeFilter = "all";
const initialCssDayWidth = Number.parseFloat(
  window.getComputedStyle(document.documentElement).getPropertyValue("--day-width"),
);
let currentDayWidth = Number.isFinite(initialCssDayWidth)
  ? initialCssDayWidth
  : Number(elements.zoomRange.value);
elements.zoomRange.value = String(currentDayWidth);
let lastAgendaSignature = "";
let versionFitEnabled = true;
let preferredBarHeight = null;
try {
  const storedHeight = Number(localStorage.getItem("calendar-bar-height"));
  if (Number.isFinite(storedHeight) && storedHeight >= 20 && storedHeight <= 120) preferredBarHeight = storedHeight;
} catch { /* 浏览器禁用本地存储时仍可在本页调节。 */ }
let timelineGroups = [];
let timelineBars = [];
let timelinePins = [];
const eventNodeState = new WeakMap();

const beijingDateFormatter = new Intl.DateTimeFormat(dateLocale, {
  timeZone: "Asia/Shanghai",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const fullDateFormatter = new Intl.DateTimeFormat(dateLocale, {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const clockFormatter = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

const beijingPartsFormatter = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function getBeijingParts(date) {
  return Object.fromEntries(
    beijingPartsFormatter.formatToParts(date).map((part) => [part.type, part.value]),
  );
}

function legacyStatusOf(event, now) {
  if (event.startUnknown) {
    return event.endDate && now >= event.endDate ? "ended" : "upcoming";
  }
  if (event.milestone) return now < event.startDate ? "upcoming" : "ended";
  if (now < event.startDate) return "upcoming";
  if (event.endDate && now >= event.endDate) return "ended";
  return "live";
}

function statusText(event, now) {
  const status = statusOf(event, now);
  if (localized) {
    if (event.startUnknown && status !== 'ended') return t('TBA');
    if (status === 'upcoming') return t('Starts in {time}', { time: formatRelative(event.startDate - now) });
    if (event.milestone) return `${t('Updated')} · ${eventStartText(event)}`;
    if (status === 'ended') return t('Ended');
    if (event.endLabel) return `${t('Live')} · ${t('Banner rotation')}`;
    return event.endDate ? `${t('Live')} · ${t('Ends in {time}', { time: formatRelative(event.endDate - now) })}` : t('Permanent');
  }
  if (event.startUnknown && status !== "ended") return "开始时间待官方公布";
  if (event.milestone) {
    return status === "upcoming"
      ? `内容更新 · ${formatRelative(event.startDate - now)}后`
      : `已于 ${eventStartText(event)} 更新`;
  }
  if (status === "upcoming") return `即将开始 · ${formatRelative(event.startDate - now)}`;
  if (status === "ended") return "已结束";
  if (event.endLabel) return `开放中 · ${event.endLabel}`;
  if (!event.endDate) return "已常驻开放";
  return `进行中 · ${formatRelative(event.endDate - now)}后结束`;
}

function eventStartText(event) {
  if (event.startUnknown || (event.milestone && event.startLabel)) return event.startLabel;
  return fullDateFormatter.format(event.startDate);
}

function eventStartShortText(event) {
  if (event.startUnknown) return tt("待公布", "TBA");
  if (event.milestone && event.startLabel) return event.startLabel;
  return beijingDateFormatter.format(event.startDate);
}

function eventStartBadgeText(event) {
  if (event.startUnknown) return "??.??";
  const { month, day } = getBeijingParts(event.startDate);
  return `${month}.${day}`;
}

function eventEndText(event) {
  if (event.milestone) return tt("单次更新节点", "One-time update");
  if (event.endDate) return fullDateFormatter.format(event.endDate);
  if (event.endLabel) return event.endLabel;
  return tt("常驻开放", "Permanent");
}

function eventEndShortText(event) {
  if (event.milestone) return tt("内容更新节点", "Update");
  if (event.endDate) return beijingDateFormatter.format(event.endDate);
  if (event.endLabel) return event.category === "operator" ? event.endLabel : tt("依后续寻访轮换", "Banner rotation");
  return tt("常驻开放", "Permanent");
}

function eventDurationText(event) {
  if (event.startUnknown || event.milestone || !event.endDate) return "";
  const totalMinutes = Math.max(1, Math.round((event.endDate - event.startDate) / 60_000));
  const totalHours = Math.round(totalMinutes / 60);
  if (localized) return formatRelative(totalMinutes * 60_000);
  if (totalHours >= 24) {
    const days = Math.floor(totalHours / 24);
    const hours = totalHours % 24;
    return `持续 ${days}天${hours ? `${hours}小时` : ""}`;
  }
  if (totalHours >= 1) return `持续 ${totalHours}小时`;
  return `持续 ${totalMinutes}分钟`;
}

function eventRemainingText(event, now = new Date()) {
  if (event.startUnknown || event.milestone || !event.endDate) return "";
  if (now < event.startDate || now >= event.endDate) return "";
  const remaining = formatRelative(event.endDate - now);
  return localized ? t('{time} left', { time: remaining }) : `剩余 ${remaining}`;
}

function applyEventVisual(element, event) {
  element.dataset.visual = event.visual ?? event.category;
  element.classList.toggle("has-image", Boolean(event.image));
  const artwork = event.image?.match(/\/assets\/events\/((?:danqing|winter|pool|mushroom|history|pale)-[^/]+)\.webp$/u)?.[1];
  const tallArtwork = artwork?.startsWith("mushroom-pool-") || artwork?.startsWith("pale-pool-") || artwork === "mushroom-old-dam";
  element.classList.toggle("banner-art", Boolean(artwork));
  element.classList.toggle("tall-announcement-art", tallArtwork);
  element.style.setProperty("--banner-position", tallArtwork
    ? `${event.category === "operator" ? "28%" : "50%"} 40%`
    : "center");
  element.classList.toggle(
    "pool-art",
    Boolean(event.image) && (event.category === "operator" || event.category === "arsenal"),
  );
  if (event.backgroundType) element.dataset.backgroundType = event.backgroundType;
  else delete element.dataset.backgroundType;
  element.style.setProperty("--event-color", event.color);
  element.style.setProperty("--event-image", event.image ? `url("${event.image}")` : "none");
}

function formatRelative(milliseconds) {
  const value = Math.max(0, milliseconds);
  const days = Math.floor(value / DAY);
  const hours = Math.floor((value % DAY) / 3_600_000);
  const minutes = Math.floor((value % 3_600_000) / 60_000);
  if (localized) return days ? `${unit.day.format(days)} ${unit.hour.format(hours)}` : hours ? `${unit.hour.format(hours)} ${unit.minute.format(minutes)}` : unit.minute.format(minutes);
  if (days > 0) return `${days}天${hours}小时`;
  if (hours > 0) return `${hours}小时${minutes}分`;
  return `${minutes}分钟`;
}

function formatCountdown(milliseconds) {
  const value = Math.max(0, milliseconds);
  const days = Math.floor(value / DAY);
  const hours = Math.floor((value % DAY) / 3_600_000);
  const minutes = Math.floor((value % 3_600_000) / 60_000);
  const seconds = Math.floor((value % 60_000) / 1000);
  const dayLabel = localized ? unit.day.format(days) : `${String(days).padStart(2, '0')}天`;
  return `${dayLabel} ${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function updateCountdownDisplay(milliseconds) {
  const countdown = document.querySelector("#countdown");
  const nextText = formatCountdown(milliseconds);
  if (countdown.textContent === nextText) return;
  countdown.textContent = nextText;
  countdown.dataset.urgency = milliseconds <= 6 * 3_600_000
    ? "critical"
    : milliseconds <= DAY
      ? "soon"
      : "normal";
}

function renderDateAxis() {
  elements.dateAxis.innerHTML = "";
  for (let index = 0; index < totalDays; index += 1) {
    const date = new Date(timelineStart.getTime() + index * DAY);
    const beijingDate = new Date(date.getTime() + 8 * 3_600_000);
    const day = beijingDate.getUTCDate();
    const month = beijingDate.getUTCMonth() + 1;
    const weekday = beijingDate.getUTCDay();
    const cell = document.createElement("div");
    cell.className = `date-cell${weekday === 0 || weekday === 6 ? " weekend" : ""}${day === 1 ? " month-start" : ""}${day === 1 || index % 7 === 0 ? " major-date" : ""}`;
    cell.style.setProperty("--date-index", index);
    cell.style.setProperty("--date-delay", `${Math.min(index, 24) * 12}ms`);
    cell.innerHTML = `
      <span class="date-weekday">${localized ? weekdayFormat.format(date) : '日一二三四五六'[weekday]}</span>
      <strong class="date-number"><em>${month}/</em>${day}</strong>
    `;
    cell.title = tt(`${beijingDate.getUTCFullYear()}年${month}月${day}日`, beijingDate.toISOString().slice(0, 10));
    elements.dateAxis.appendChild(cell);
  }
}

function renderFilters() {
  const availableCategories = categories.filter((category) => (
    !category.overlay && events.some((event) => event.category === category.id)
  ));
  const options = [{ id: "all", name: tt("全部日程", "All") }, ...availableCategories];
  elements.filters.innerHTML = "";
  options.forEach((item) => {
    const button = document.createElement("button");
    button.className = `filter-button${item.id === activeFilter ? " active" : ""}`;
    button.type = "button";
    button.textContent = item.name;
    button.addEventListener("click", () => {
      activeFilter = item.id;
      renderFilters();
      renderTimeline();
    });
    elements.filters.appendChild(button);
  });
}

function renderTimeline({ animate = !timelineIntroPlayed } = {}) {
  lastViewportLayoutSignature = "";
  timelineGroups = [];
  timelineBars = [];
  timelinePins = [];
  if (eventViewportFrame) {
    window.cancelAnimationFrame(eventViewportFrame);
    eventViewportFrame = 0;
  }
  const shouldAnimate = animate && !timelineIntroPlayed;
  elements.timeline.classList.toggle("play-timeline-intro", shouldAnimate);
  elements.timelineBody.innerHTML = "";
  const availableCategories = categories.filter((category) => (
    !category.overlay && events.some((event) => event.category === category.id)
  ));
  const visibleCategories = activeFilter === "all"
    ? availableCategories
    : availableCategories.filter((category) => category.id === activeFilter);

  if (visibleCategories.length === 0) {
    elements.timelineBody.innerHTML = `<div class="timeline-empty"><strong>${tt('日程待补充', 'No events')}</strong><span>${tt('当前筛选范围内暂时没有可展示的日程。', 'No events match this filter.')}</span></div>`;
    timelineIntroPlayed = true;
    updateLiveState();
    return;
  }

  visibleCategories.forEach((category, categoryIndex) => {
    const categoryEvents = events.filter((event) => (
      event.category === category.id && !event.overlayFor
    ));
    const laneCount = Math.max(...categoryEvents.map((event) => event.lane), 0) + 1;
    const updateLanes = new Set(categoryEvents
      .filter((event) => events.some((overlay) => overlay.overlayFor === event.id))
      .map((event) => event.lane));
    const laneExtras = Array.from({ length: laneCount }, (_, lane) => (
      [...updateLanes].filter((updateLane) => updateLane < lane).length * 28
    ));
    const groupHeight = category.id === "arsenal"
      ? 128
      : Math.max(128, 20 + laneCount * 52 + updateLanes.size * 28);
    const group = document.createElement("section");
    group.className = `category-group category-${category.id}`;
    group.dataset.category = category.id;
    group.style.minHeight = `${groupHeight}px`;

    const label = document.createElement("div");
    label.className = "category-label";
    label.dataset.index = String(categoryIndex + 1).padStart(2, "0");
    label.innerHTML = `
      <span class="category-icon" aria-hidden="true">${category.icon}</span>
      <strong>${category.name}</strong>
      <small>${category.en}</small>
    `;

    const tracks = document.createElement("div");
    tracks.className = "category-tracks";
    tracks.style.minHeight = `${groupHeight}px`;

    categoryEvents.forEach((event, eventIndex) => {
      const visualStart = Math.max(event.startDate.getTime(), timelineStart.getTime());
      const visualEnd = Math.min(
        event.displayEndDate?.getTime() ?? event.endDate?.getTime() ?? timelineEnd.getTime(),
        timelineEnd.getTime(),
      );
      if (visualEnd <= visualStart) return;
      const startOffset = (visualStart - timelineStart) / DAY;
      const duration = Math.max((visualEnd - visualStart) / DAY, 0.58);
      const button = document.createElement("button");
      button.className = `event-bar ${statusOf(event, new Date())}${event.permanent ? " permanent" : ""}${event.endLabel ? " open-ended" : ""}${event.milestone ? " milestone" : ""}`;
      button.type = "button";
      button.dataset.eventId = event.id;
      button.dataset.lane = String(event.lane);
      button.style.setProperty("--start", startOffset);
      button.style.setProperty("--duration", duration);
      button.style.setProperty("--lane", event.lane);
      button.style.setProperty("--lane-extra", `${laneExtras[event.lane]}px`);
      button.style.setProperty("--event-index", eventIndex + categoryIndex * 4);
      button.style.setProperty("--event-ink", event.eventInk ?? "#fff");
      applyEventVisual(button, event);
      const relatedText = event.related ? `<em>&amp; ${event.related}</em>` : "";
      const durationText = eventDurationText(event);
      const remainingText = eventRemainingText(event);
      button.classList.toggle("has-duration", Boolean(durationText));
      button.classList.toggle("has-remaining", Boolean(remainingText));
      button.innerHTML = `
        ${event.image ? '<span class="event-image" aria-hidden="true"></span>' : ""}
        <span class="event-art" aria-hidden="true"><b>${event.symbol ?? "◇"}</b></span>
        <span class="event-copy">
          <strong><span class="event-date-badge${event.startUnknown ? " unknown" : ""}">${eventStartBadgeText(event)}</span><span class="event-name"></span> ${relatedText}</strong>
          <small>${eventStartShortText(event)}${event.milestone ? ` · ${eventEndShortText(event)}` : ` – ${eventEndShortText(event)}`}</small>
        </span>
        <span class="event-remaining"${remainingText ? "" : " hidden"}>${remainingText}</span>
        ${durationText ? `<span class="event-duration">${durationText}</span>` : ""}
      `;
      const label = button.querySelector('.event-name');
      label.textContent = event.title;
      button.title = `${event.title}｜${statusText(event, new Date())}`;
      if (localized || button.classList.contains('pool-art')) {
        label.dataset.shortName = event.shortName || event.title.match(/^「([^」]+)」/u)?.[1] || event.title;
        button.setAttribute('aria-label', localized ? `${event.title}, ${t('Starts')} ${eventStartText(event)}, ${t('Ends')} ${eventEndText(event)}` : `${event.title}，${eventStartText(event)}开启，${eventEndText(event)}结束`);
      }
      eventNodeState.set(button, {
        event, status: statusOf(event, new Date()),
        titlePrefix: `${event.title}｜${eventStartText(event)} — ${eventEndText(event)}｜`,
        startOffset, duration,
        image: button.querySelector(".event-image"),
        copy: button.querySelector(".event-copy"),
        timeCopy: button.querySelector(".event-copy small"),
        remainingBadge: button.querySelector(".event-remaining"),
        durationBadge: button.querySelector(".event-duration"),
      });
      button.addEventListener("click", () => openEventDialog(event));
      tracks.appendChild(button);

      events
        .filter((overlay) => overlay.overlayFor === event.id)
        .forEach((overlay) => {
          const overlayOffset = (overlay.startDate - timelineStart) / DAY;
          if (overlayOffset < 0 || overlayOffset > totalDays) return;
          const updatePin = document.createElement("button");
          updatePin.className = `event-update-pin ${statusOf(overlay, new Date())}`;
          updatePin.type = "button";
          updatePin.dataset.eventId = overlay.id;
          updatePin.style.setProperty("--start", overlayOffset);
          updatePin.style.setProperty("--lane", event.lane);
          updatePin.style.setProperty("--lane-extra", `${laneExtras[event.lane]}px`);
          updatePin.style.setProperty("--event-color", overlay.color || event.color);
          updatePin.innerHTML = `
            <span class="event-update-pin__flag">${overlay.symbol || "更"}</span>
            <span class="event-update-pin__copy">
              <strong>${tt('内容更新', 'Update')}</strong>
              <small>${eventStartShortText(overlay)}</small>
            </span>
          `;
          updatePin.title = `${overlay.title}｜${statusText(overlay, new Date())}`;
          eventNodeState.set(updatePin, { event: overlay, status: statusOf(overlay, new Date()), titlePrefix: `${overlay.title}｜` });
          updatePin.addEventListener("click", () => openEventDialog(overlay));
          tracks.appendChild(updatePin);
        });
    });

    group.append(label, tracks);
    elements.timelineBody.appendChild(group);
    const bars = [...tracks.querySelectorAll(".event-bar")];
    const pins = [...tracks.querySelectorAll(".event-update-pin")];
    timelineGroups.push({ group, tracks, bars, pins });
    timelineBars.push(...bars);
    timelinePins.push(...pins);
  });
  timelineIntroPlayed = true;
  scheduleVisibleEventContent();
  updateLiveState();
}

function getMilestones(now) {
  const milestones = [];
  const versionStart = Date.parse(currentVersion.startsAt || "");
  const versionEnd = Date.parse(currentVersion.endsAt || "") || timelineEnd.getTime();
  events.forEach((event) => {
    if (!event.startUnknown && event.startDate > now && event.startDate >= versionStart && event.startDate < versionEnd) {
      milestones.push({ event, type: "start", date: event.startDate });
    }
    if (!event.startUnknown && event.endDate && event.endDate > now && event.endDate > versionStart && event.endDate <= versionEnd) {
      milestones.push({ event, type: "end", date: event.endDate });
    }
  });
  return milestones.sort((a, b) => a.date - b.date);
}

function updateLiveState() {
  const now = new Date();
  const versionStart = Date.parse(currentVersion.startsAt || "");
  const versionEnd = Date.parse(currentVersion.endsAt || "") || timelineEnd.getTime();
  const statuses = events.filter((event) => !event.milestone && event.startDate < versionEnd
    && (event.displayEndDate?.getTime() ?? event.endDate?.getTime() ?? Infinity) > versionStart)
    .map((event) => statusOf(event, now));
  document.querySelector("#activeCount").textContent = statuses.filter((status) => status === "live").length;
  document.querySelector("#upcomingCount").textContent = statuses.filter((status) => status === "upcoming").length;
  document.querySelector("#beijingClock").textContent = `${tt('北京时间', 'Beijing')} ${clockFormatter.format(now)}`;

  const milestones = getMilestones(now);
  const next = milestones[0];
  if (next) {
    const nextAction = next.event.milestone ? tt("更新", "Update") : next.type === "start" ? tt("开放", "Starts") : tt("结束", "Ends");
    document.querySelector("#nextEventName").textContent = `${nextAction} · ${next.event.title}`;
    updateCountdownDisplay(next.date - now);
    document.querySelector("#nextEventAt").textContent = beijingDateFormatter.format(next.date);
  } else {
    document.querySelector("#nextEventName").textContent = tt("时间轴内暂无后续节点", "No upcoming milestones");
    updateCountdownDisplay(0);
    document.querySelector("#nextEventAt").textContent = tt("等待后续日程更新", "Awaiting updates");
  }

  updatePhase(now);
  updateNowLine(now);
  updateEventBars(now);
  renderAgenda(now, milestones);
}

function updatePhase(now) {
  const phaseLabel = document.querySelector("#phaseLabel");
  const phaseDescription = document.querySelector("#phaseDescription");
  const versionStart = new Date(currentVersion.startsAt || timelineStart);
  const versionEnd = Date.parse(currentVersion.endsAt || "");
  const midpoint = versionStart.getTime() + (versionEnd - versionStart) / 2;

  if (now < versionStart) {
    phaseLabel.textContent = tt("版本待开放", "Upcoming");
    phaseDescription.textContent = localized ? t('Starts in {time}', { time: formatRelative(versionStart - now) }) : `${formatRelative(versionStart - now)}后版本开启`;
  } else if (!Number.isFinite(versionEnd)) {
    phaseLabel.textContent = tt("版本进行中", "Live");
    phaseDescription.textContent = tt(`${currentVersion.title}正在进行`, `${versionName(currentVersion)} · ${t('Live')}`);
  } else if (now < midpoint) {
    phaseLabel.textContent = tt("版本上半程", "First half");
    phaseDescription.textContent = tt(`${currentVersion.title}正在进行`, `${versionName(currentVersion)} · ${t('Live')}`);
  } else if (now < versionEnd) {
    phaseLabel.textContent = tt("版本下半程", "Second half");
    phaseDescription.textContent = localized ? t('Ends in {time}', { time: formatRelative(versionEnd - now) }) : `距离版本收束还有${formatRelative(versionEnd - now)}`;
  } else {
    phaseLabel.textContent = tt("版本已收束", "Ended");
    phaseDescription.textContent = tt(`${currentVersion.title}历史日程`, versionName(currentVersion));
  }
}

function updateNowLine(now) {
  const rawOffset = (now - timelineStart) / DAY;
  const offset = Math.min(Math.max(rawOffset, 0), totalDays);
  setViewportStyle(elements.nowLine, "--now", String(offset));
  const beijingNow = new Date(now.getTime() + 8 * 3_600_000);
  const dateLabel = `${beijingNow.getUTCMonth() + 1}/${beijingNow.getUTCDate()}`;
  if (rawOffset < 0) {
    elements.nowLineLabel.textContent = tt(`现在 ${dateLabel} · 日程前`, `${t('Now')} ${dateLabel} · ${t('Earlier')}`);
  } else if (rawOffset > totalDays) {
    elements.nowLineLabel.textContent = tt(`现在 ${dateLabel} · 日程后`, `${t('Now')} ${dateLabel} · ${t('Later')}`);
  } else {
    elements.nowLineLabel.textContent = `${tt('现在', 'Now')} · ${dateLabel}`;
  }
}

function updateEventBars(now) {
  let timeLabelsChanged = false;
  timelineBars.forEach((bar) => {
    const state = eventNodeState.get(bar);
    const { event } = state;
    const status = statusOf(event, now);
    if (state.status !== status) {
      bar.classList.replace(state.status, status);
      state.status = status;
    }
    const title = `${state.titlePrefix}${statusText(event, now)}`;
    if (bar.title !== title) bar.title = title;
    const remaining = state.remainingBadge;
    if (remaining) {
      const text = eventRemainingText(event, now);
      if (remaining.textContent !== text) {
        remaining.textContent = text;
        timeLabelsChanged = true;
      }
      remaining.hidden = !text;
      bar.classList.toggle("has-remaining", Boolean(text));
    }
  });
  timelinePins.forEach((pin) => {
    const state = eventNodeState.get(pin);
    const { event } = state;
    const status = statusOf(event, now);
    if (state.status !== status) {
      pin.classList.replace(state.status, status);
      state.status = status;
    }
    const title = `${state.titlePrefix}${statusText(event, now)}`;
    if (pin.title !== title) pin.title = title;
  });
  if (timeLabelsChanged) scheduleVisibleEventContent();
}

function renderAgenda(now, milestones = getMilestones(now)) {
  const agendaGrid = document.querySelector("#agendaGrid");
  const uniqueStarts = milestones
    .filter((milestone) => milestone.type === "start" && !milestone.event.startUnknown)
    .slice(0, 3);
  const signature = `${Math.floor(now.getTime() / 60_000)}:${uniqueStarts.map(({ event }) => event.id).join(",")}`;
  if (signature === lastAgendaSignature) return;
  lastAgendaSignature = signature;
  document.querySelector("#agendaDate").textContent = fullDateFormatter.format(now);
  agendaGrid.innerHTML = "";

  if (uniqueStarts.length === 0) {
    agendaGrid.innerHTML = `<article class="agenda-card empty">${tt('当前时间轴内暂无后续新增日程', 'No new events scheduled.')}</article>`;
    return;
  }

  uniqueStarts.forEach((milestone, index) => {
    const category = categories.find((item) => item.id === milestone.event.category);
    const card = document.createElement("article");
    card.className = "agenda-card";
    card.dataset.index = String(index + 1).padStart(2, "0");
    applyEventVisual(card, milestone.event);
    card.innerHTML = `
      <div class="agenda-visual" aria-hidden="true"><b>${milestone.event.symbol ?? "◇"}</b></div>
      <span class="agenda-category">${categoryLabel(category)}</span>
      <h3></h3>
      <time>${fullDateFormatter.format(milestone.date)}</time>
      <p>${localized ? t('Starts in {time}', { time: formatRelative(milestone.date - now) }) : `${formatRelative(milestone.date - now)}后${milestone.event.milestone ? '更新' : '开放'}`}</p>
    `;
    card.querySelector('h3').textContent = milestone.event.title;
    agendaGrid.appendChild(card);
  });
}

function openEventDialog(event) {
  const category = categories.find((item) => item.id === event.category);
  const now = new Date();
  elements.eventDialog.style.setProperty("--dialog-color", event.color);
  applyEventVisual(elements.eventDialog, event);
  const dialogVisual = document.querySelector("#dialogVisual");
  if (elements.eventDialog.classList.contains("banner-art")) {
    const image = document.createElement("img");
    image.src = event.image;
    image.alt = "";
    dialogVisual.replaceChildren(image);
  } else {
    const symbol = document.createElement("b");
    symbol.textContent = event.symbol ?? "◇";
    dialogVisual.replaceChildren(symbol);
  }
  document.querySelector("#dialogCategory").textContent = categoryLabel(category);
  document.querySelector("#dialogTitle").textContent = event.title;
  const related = document.querySelector("#dialogRelated");
  related.textContent = event.related ?? "";
  related.hidden = !event.related;
  document.querySelector("#dialogStatus").textContent = statusText(event, now);
  document.querySelector("#dialogStart").textContent = eventStartText(event);
  document.querySelector("#dialogEnd").textContent = eventEndText(event);
  document.querySelector("#dialogDescription").textContent = event.description;
  const original = document.querySelector('#originalEvent');
  original.hidden = !event.original;
  original.open = false;
  if (event.original) original.querySelector('p').textContent = [event.original.title, event.original.related, event.original.description, event.original.sourceNote].filter(Boolean).join('\n');
  const sourceNote = document.querySelector("#dialogSourceNote");
  sourceNote.textContent = event.sourceNote ?? (event.follows ? "该日程跟随对应特许寻访同步开放。" : "");
  sourceNote.hidden = !sourceNote.textContent;
  elements.eventDialog.showModal();
}

function getTimelineLabelWidth() {
  return Number.parseFloat(
    getComputedStyle(elements.timeline.querySelector(".timeline-corner")).width,
  ) || 0;
}

function updateTimelineViewportLayout(labelWidth) {
  const visibleStart = versionFitEnabled
    ? Date.parse(currentVersion.startsAt)
    : timelineStart.getTime() + Math.max(elements.timelineScroll.scrollLeft / currentDayWidth, 0) * DAY;
  const visibleTrackWidth = Math.max(elements.timelineScroll.clientWidth - labelWidth, 0);
  const visibleEnd = versionFitEnabled && currentVersion.endsAt
    ? Date.parse(currentVersion.endsAt)
    : visibleStart + visibleTrackWidth / currentDayWidth * DAY;
  const plans = timelineGroups.map(({ group, tracks, bars, pins }) => {
    const visibleBars = bars.filter((bar) => {
      const { event } = eventNodeState.get(bar);
      const end = event.displayEndDate?.getTime() ?? event.endDate?.getTime() ?? timelineEnd.getTime();
      const visible = event.startDate.getTime() < visibleEnd - 1 && end > visibleStart + 1;
      return visible;
    }).sort((left, right) => eventNodeState.get(left).event.startDate - eventNodeState.get(right).event.startDate);
    const ends = [];
    const lanes = new Map();
    visibleBars.forEach((bar) => {
      const { event } = eventNodeState.get(bar);
      const available = ends.findIndex((end) => end <= event.startDate.getTime());
      const lane = available === -1 ? ends.length : available;
      ends[lane] = event.displayEndDate?.getTime() ?? event.endDate?.getTime() ?? timelineEnd.getTime();
      lanes.set(event.id, lane);
    });
    const updateLanes = new Set();
    const visiblePins = new Set();
    pins.forEach((pin) => {
      const overlay = eventNodeState.get(pin).event;
      const lane = lanes.get(overlay.overlayFor);
      const visible = lane !== undefined && overlay.startDate.getTime() >= visibleStart && overlay.startDate.getTime() < visibleEnd;
      if (visible) {
        visiblePins.add(pin);
        updateLanes.add(lane);
      }
    });
    return { group, tracks, bars, pins, lanes, visiblePins, updateLanes, laneCount: Math.max(ends.length, 1) };
  });
  // 活动集合和视口未变化时，横向移动无需重排轨道或改写行高。
  const signature = JSON.stringify([
    elements.timelineScroll.clientWidth, elements.timelineScroll.clientHeight, window.innerWidth,
    labelWidth, currentDayWidth,
    preferredBarHeight,
    plans.map(({ lanes, visiblePins }) => [[...lanes.keys()], [...visiblePins].map((pin) => pin.dataset.eventId)]),
  ]);
  if (signature === lastViewportLayoutSignature) return;
  lastViewportLayoutSignature = signature;
  const laneCount = plans.reduce((sum, plan) => sum + plan.laneCount, 0);
  const updates = plans.reduce((sum, plan) => sum + plan.updateLanes.size, 0);
  const typography = getComputedStyle(elements.timeline);
  const updateHeight = Number.parseFloat(typography.getPropertyValue("--update-height"));
  const axisHeight = elements.dateAxis.offsetHeight + elements.versionAxis.offsetHeight;
  const availableHeight = elements.timelineScroll.clientHeight - axisHeight - 10 - plans.length * 8 - updates * updateHeight;
  const automaticRowHeight = Math.max(20, Math.min(160, Math.floor(availableHeight / Math.max(laneCount, 1) * 10) / 10));
  const titleSize = Number.parseFloat(typography.getPropertyValue("--event-title-size"));
  const timeSize = Number.parseFloat(typography.getPropertyValue("--event-time-size"));
  const twoLineHeight = titleSize * 1.35 + timeSize * 1.3 + 3 + 6;
  const regularGap = window.innerWidth >= 2800 ? 14 : window.innerWidth >= 1600 ? 10 : 6;
  const compactRows = (preferredBarHeight ?? automaticRowHeight - regularGap) < twoLineHeight;
  const rowHeight = preferredBarHeight === null ? automaticRowHeight : preferredBarHeight + (compactRows ? 4 : regularGap);
  setViewportStyle(elements.timeline, "--row-height", `${rowHeight}px`);
  elements.timeline.classList.toggle("compact-rows", compactRows);
  elements.rowHeightRange.value = String(preferredBarHeight ?? Math.max(20, Math.min(120, rowHeight - (compactRows ? 4 : regularGap))));
  elements.rowHeightValue.textContent = preferredBarHeight === null ? tt("自动", "Auto") : `${preferredBarHeight}px`;
  elements.autoRowHeight.setAttribute("aria-pressed", String(preferredBarHeight === null));
  elements.verticalPanHint.hidden = laneCount * rowHeight <= availableHeight;
  elements.timeline.classList.toggle("dense-dates", currentDayWidth < 18);
  plans.forEach(({ group, tracks, bars, pins, lanes, visiblePins, updateLanes, laneCount }) => {
    const extra = (lane) => [...updateLanes].filter((updateLane) => updateLane < lane).length * updateHeight;
    bars.forEach((bar) => {
      setViewportStyle(bar, "visibility", lanes.has(bar.dataset.eventId) ? "visible" : "hidden");
      const lane = lanes.get(bar.dataset.eventId) ?? 0;
      setViewportStyle(bar, "--lane", String(lane));
      setViewportStyle(bar, "--lane-extra", `${extra(lane)}px`);
    });
    pins.forEach((pin) => {
      setViewportStyle(pin, "visibility", visiblePins.has(pin) ? "visible" : "hidden");
      const lane = lanes.get(eventNodeState.get(pin).event.overlayFor) ?? 0;
      setViewportStyle(pin, "--lane", String(lane));
      setViewportStyle(pin, "--lane-extra", `${extra(lane)}px`);
    });
    const height = 8 + laneCount * rowHeight + updateLanes.size * updateHeight;
    setViewportStyle(group, "min-height", `${height}px`);
    setViewportStyle(tracks, "min-height", `${height}px`);
  });
}

function setViewportStyle(element, property, value) {
  if (element.style.getPropertyValue(property) !== value) element.style.setProperty(property, value);
}

let lastViewportLayoutSignature = "";
let eventViewportFrame = 0;
let densityFeedbackTimer = 0;

function updateVisibleEventContent() {
  eventViewportFrame = 0;
  const labelWidth = getTimelineLabelWidth();
  if (!versionFitEnabled) {
    const centerTime = timelineStart.getTime() + (elements.timelineScroll.scrollLeft
      + (elements.timelineScroll.clientWidth - labelWidth) / 2) / currentDayWidth * DAY;
    const viewedVersion = [...versions].reverse().find((version) => Date.parse(version.startsAt) <= centerTime);
    if (viewedVersion && viewedVersion.versionKey !== currentVersion.versionKey) {
      selectVersion(viewedVersion.versionKey, { fit: false });
    }
  }
  updateTimelineViewportLayout(labelWidth);
  // 先集中读取尺寸，再统一写入样式，避免每个活动都触发一次同步布局。
  const flagUpdates = measurePinnedVersionFlags();
  const atStart = elements.timelineScroll.scrollLeft <= 1;
  const atEnd = elements.timelineScroll.scrollLeft
    >= elements.timelineScroll.scrollWidth - elements.timelineScroll.clientWidth - 1;
  const viewStart = elements.timelineScroll.scrollLeft + labelWidth;
  const viewEnd = elements.timelineScroll.scrollLeft + elements.timelineScroll.clientWidth;
  const compactRows = elements.timeline.classList.contains("compact-rows");

  const barUpdates = [];
  timelineBars.forEach((bar) => {
    if (bar.style.visibility === "hidden") return;
    const state = eventNodeState.get(bar);
    const { startOffset: start, duration } = state;
    const barStart = labelWidth + start * currentDayWidth;
    const barWidth = Math.max(duration * currentDayWidth, 20);
    const barEnd = barStart + barWidth;
    const visibleEnd = Math.min(barEnd, viewEnd);
    if (visibleEnd <= Math.max(barStart, viewStart)) return;

    const contentStart = barStart + bar.clientLeft;
    const visibleStart = Math.max(contentStart, viewStart);
    if (visibleEnd <= visibleStart) return;

    const hiddenLeft = visibleStart - contentStart;
    const visibleWidth = visibleEnd - visibleStart;
    const barHeight = bar.clientHeight;
    const characterArt = bar.classList.contains("pool-art") && bar.dataset.backgroundType !== "weapon";
    const bannerArt = bar.classList.contains("banner-art");
    // 为常驻及开放式日程末尾的箭头留出空间，横幅资源在图片区等比裁切。
    const visualEnd = bannerArt && (state.event.permanent || state.event.endLabel)
      ? Math.max(visibleStart, Math.min(visibleEnd, barEnd - 13))
      : visibleEnd;
    const visualRoom = visualEnd - visibleStart;
    const bannerCopySpace = localized ? Math.min(180, Math.max(62, visualRoom * 0.76)) : bar.classList.contains('pool-art')
      ? Math.min(112, Math.max(visibleWidth < 120 ? 0 : 82, visualRoom / 2))
      : Math.min(112, visualRoom / 2);
    const bannerWidthLimit = barHeight * (bar.classList.contains("tall-announcement-art") ? 4 : 5.5);
    const visualWidth = bannerArt
      ? Math.max(0, Math.min(visualRoom - bannerCopySpace, bannerWidthLimit))
      : Math.min(visibleWidth * 0.38, characterArt
        ? Math.min(320, Math.max(160, barHeight * 4.8))
        : barHeight * (bar.classList.contains("pool-art") ? 2.8 : 3.2));
    const visualInset = visualEnd - contentStart - visualWidth;
    // 图片与文字各用独立区域，时长标签不再叠在横幅上。
    const copyWidth = state.image && visualWidth > 0
      ? Math.max(0, visualInset - hiddenLeft - Math.min(6, visibleWidth * 0.08))
      : visibleWidth;
    const labelLimit = Math.max(20, copyWidth * 0.35);
    const labelsCollapsed = copyWidth < (localized ? 230 : bar.classList.contains('pool-art') ? 140 : 100);
    const remainingBadge = state.remainingBadge && !state.remainingBadge.hidden ? state.remainingBadge : null;
    const durationBadge = compactRows && remainingBadge ? remainingBadge : state.durationBadge;
    // 标签刚从窄条收起状态恢复时，尺寸仍可能为零，按最大标签宽度预留空间。
    const durationSpace = durationBadge
      ? Math.min(durationBadge.scrollWidth || labelLimit, labelLimit) + 14
      : 10;
    const remainingSpace = !compactRows && remainingBadge
      ? Math.min(remainingBadge.scrollWidth || labelLimit, labelLimit) + 10
      : 0;

    barUpdates.push({ bar, state, hiddenLeft, badgeRight: Math.max(barEnd - visibleEnd, 0) + visibleWidth - copyWidth,
      copyWidth, visualInset, visualWidth, durationSpace, remainingSpace, labelsCollapsed, labelLimit });
  });
  document.querySelector("#timelinePrev").disabled = atStart;
  document.querySelector("#timelineNext").disabled = atEnd;
  flagUpdates.forEach(({ flag, left }) => setViewportStyle(flag, "left", `${left}px`));
  barUpdates.forEach(({ bar, state, hiddenLeft, badgeRight, copyWidth, visualInset, visualWidth, durationSpace, remainingSpace, labelsCollapsed, labelLimit }) => {
    // 滚动位置只写到实际使用的子元素，避免变量变化使整条活动及图片重新计算样式。
    setViewportStyle(state.copy, "transform", `translateX(${hiddenLeft}px)`);
    setViewportStyle(state.copy, "width", `${copyWidth}px`);
    bar.classList.toggle("labels-collapsed", labelsCollapsed);
    setViewportStyle(state.copy, "padding-left", `${labelsCollapsed ? Math.min(10, copyWidth / 2) : 10}px`);
    setViewportStyle(state.copy, "padding-right", `${labelsCollapsed ? Math.min(6, copyWidth / 2) : durationSpace}px`);
    setViewportStyle(state.timeCopy, "padding-left", `${labelsCollapsed ? 0 : remainingSpace}px`);
    [state.durationBadge, state.remainingBadge].forEach((badge) => {
      if (!badge) return;
      setViewportStyle(badge, "max-width", `${labelLimit}px`);
      setViewportStyle(badge, "right", `${badgeRight + 6}px`);
    });
    if (state.remainingBadge) {
      setViewportStyle(state.remainingBadge, "left", compactRows ? "auto" : `${hiddenLeft + 6}px`);
      if (!compactRows) setViewportStyle(state.remainingBadge, "right", "auto");
    }
    if (state.image) {
      setViewportStyle(state.image, "left", `${visualInset}px`);
      setViewportStyle(state.image, "width", `${visualWidth}px`);
    } else {
      setViewportStyle(bar, "--visual-inset", `${visualInset}px`);
      setViewportStyle(bar, "--visual-width", `${visualWidth}px`);
    }
  });
}

function measurePinnedVersionFlags() {
  const scrollLeft = elements.timelineScroll.scrollLeft;
  const updates = [];
  document.querySelectorAll(".version-flag").forEach((flag) => {
    const startOffset = Number.parseFloat(flag.dataset.startOffset);
    const endOffset = Number.parseFloat(flag.dataset.endOffset);
    if (!Number.isFinite(startOffset) || !Number.isFinite(endOffset)) return;
    const start = startOffset * currentDayWidth;
    const end = endOffset * currentDayWidth;
    const lastLeft = Math.max(start, end - flag.offsetWidth - 14);
    updates.push({ flag, left: Math.min(Math.max(scrollLeft, start), lastLeft) });
  });
  return updates;
}

function updatePinnedVersionFlags() {
  measurePinnedVersionFlags().forEach(({ flag, left }) => setViewportStyle(flag, "left", `${left}px`));
}

function scheduleVisibleEventContent() {
  if (eventViewportFrame) return;
  eventViewportFrame = window.requestAnimationFrame(updateVisibleEventContent);
}

function setTimelineDensity(nextWidth, anchorViewportX = null, { fit = false } = {}) {
  versionFitEnabled = fit;
  const min = Number(elements.zoomRange.min);
  const max = Number(elements.zoomRange.max);
  const step = Number(elements.zoomRange.step) || 1;
  const normalized = Math.min(max, Math.max(min, Number((Math.round(nextWidth / step) * step).toFixed(1))));
  if (normalized === currentDayWidth) return;

  const labelWidth = getTimelineLabelWidth();
  const defaultAnchor = labelWidth
    + Math.max(elements.timelineScroll.clientWidth - labelWidth, 0) / 2;
  const anchor = Math.min(
    elements.timelineScroll.clientWidth,
    Math.max(labelWidth, anchorViewportX ?? defaultAnchor),
  );
  const anchoredDay = (
    elements.timelineScroll.scrollLeft + anchor - labelWidth
  ) / currentDayWidth;

  currentDayWidth = normalized;
  elements.zoomRange.value = String(normalized);
  elements.timeline.style.setProperty("--day-width", `${normalized}px`);
  elements.timelineScroll.scrollLeft = Math.max(
    0,
    labelWidth + anchoredDay * normalized - anchor,
  );
  const frame = elements.timelineScroll.closest(".timeline-frame");
  if (frame) {
    frame.classList.remove("density-adjusting");
    void frame.offsetWidth;
    frame.classList.add("density-adjusting");
    window.clearTimeout(densityFeedbackTimer);
    densityFeedbackTimer = window.setTimeout(() => {
      frame.classList.remove("density-adjusting");
    }, 420);
  }
  scheduleVisibleEventContent();
}

function jumpToNow(behavior = "smooth") {
  versionFitEnabled = false;
  const nowOffset = Math.min(Math.max((Date.now() - timelineStart) / DAY, 0), totalDays);
  const labelWidth = getTimelineLabelWidth();
  const visibleTimelineWidth = Math.max(elements.timelineScroll.clientWidth - labelWidth, 0);
  const target = nowOffset * currentDayWidth - visibleTimelineWidth / 2;
  elements.timelineScroll.scrollTo({ left: Math.max(0, target), behavior });
  elements.scrollHint.classList.add("hidden");
}

function jumpToVersion(version, behavior = "smooth") {
  const startsAt = Date.parse(version?.startsAt || "");
  if (!Number.isFinite(startsAt)) return;
  const offset = Math.min(Math.max((startsAt - timelineStart.getTime()) / DAY, 0), totalDays);
  const target = offset * currentDayWidth;
  elements.timelineScroll.scrollTo({ left: Math.max(0, target), behavior });
  elements.scrollHint.classList.add("hidden");
}

function fitSelectedVersion() {
  const start = Date.parse(currentVersion.startsAt || "");
  if (!Number.isFinite(start)) return;
  const next = versions.find((version) => Date.parse(version.startsAt) > start);
  const end = Date.parse(currentVersion.endsAt || next?.startsAt || timelineEnd.toISOString());
  if (!Number.isFinite(end) || end <= start) return;
  const firstDay = floorBeijingDay(start);
  const lastDay = ceilBeijingDay(end);
  const width = Math.max(elements.timelineScroll.clientWidth - getTimelineLabelWidth() - 4, 1);
  const dayWidth = Math.floor(width / ((lastDay - firstDay) / DAY) * 10) / 10;
  setTimelineDensity(dayWidth, null, { fit: true });
  elements.timelineScroll.scrollTo({ left: (firstDay - timelineStart.getTime()) / DAY * currentDayWidth, top: 0, behavior: "instant" });
  elements.scrollHint.classList.add("hidden");
  scheduleVisibleEventContent();
}

function setupDragScroll() {
  let pointerDown = false;
  let startX = 0;
  let startScrollLeft = 0;
  elements.timelineScroll.addEventListener("pointerdown", (event) => {
    if (!event.target.closest("button")) versionFitEnabled = false;
    if (event.pointerType !== "mouse" || event.button !== 0 || event.target.closest("button")) return;
    pointerDown = true;
    startX = event.clientX;
    startScrollLeft = elements.timelineScroll.scrollLeft;
    elements.timelineScroll.classList.add("dragging");
    elements.timelineScroll.setPointerCapture(event.pointerId);
  });
  elements.timelineScroll.addEventListener("pointermove", (event) => {
    if (!pointerDown) return;
    elements.timelineScroll.scrollLeft = startScrollLeft - (event.clientX - startX);
  });
  const stopDragging = () => {
    pointerDown = false;
    elements.timelineScroll.classList.remove("dragging");
  };
  elements.timelineScroll.addEventListener("pointerup", stopDragging);
  elements.timelineScroll.addEventListener("pointercancel", stopDragging);

  let resizeFrame = 0;
  const refreshTimelineViewport = () => {
    if (resizeFrame) return;
    resizeFrame = window.requestAnimationFrame(() => {
      resizeFrame = 0;
      if (versionFitEnabled) fitSelectedVersion();
      scheduleVisibleEventContent();
    });
  };
  window.addEventListener("resize", refreshTimelineViewport, { passive: true });
}

function setupMotion() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const revealTargets = document.querySelectorAll(".overview, .calendar-section, .agenda-section, .notes");
  revealTargets.forEach((target) => target.classList.add("reveal-ready"));
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("revealed");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  revealTargets.forEach((target) => observer.observe(target));

  document.addEventListener("pointermove", (event) => {
    const x = (event.clientX / window.innerWidth - 0.5) * 10;
    const y = (event.clientY / window.innerHeight - 0.5) * 8;
    document.documentElement.style.setProperty("--pointer-x", `${x}px`);
    document.documentElement.style.setProperty("--pointer-y", `${y}px`);
    document.documentElement.style.setProperty("--pointer-back-x", `${x * -0.45}px`);
    document.documentElement.style.setProperty("--pointer-back-y", `${y * -0.45}px`);
  }, { passive: true });
}

function legacyCleanDatabasePoolName(value) {
  return String(value || "")
    .replace(/\s*（前瞻(?:，[^）]*)?）\s*$/u, "")
    .replace(/^「|」$/gu, "")
    .trim();
}

function legacyFormatDatabasePoolTitle(event, poolName) {
  const name = legacyCleanDatabasePoolName(poolName);
  if (!name) return event.title;
  return event.category === "operator" ? `「${name}」特许寻访` : `「${name}」`;
}

function legacyResolveMainSiteAssetUrl(value) {
  const source = String(value || "").trim();
  if (!source) return null;
  try {
    return new URL(source, MAIN_SITE_STATS_API).href;
  } catch {
    return null;
  }
}

function legacyNormalizePoolLookupKey(value) {
  return String(value || "").trim().toLocaleLowerCase("zh-CN");
}

function legacyLegacyPoolSequenceKey(poolId) {
  return String(poolId || "")
    .replace(/^(?:special|joint|weaponbox|weponbox)_/iu, "")
    .replace(/^manual_(?:limited|weapon)_pool_/iu, "manual_")
    .trim();
}

function legacyIsLegacyWeaponPool(pool) {
  return /(?:weapon|wepon|武器|申领)/iu.test(
    `${pool?.type || ""} ${pool?.id || pool?.poolId || ""} ${pool?.name || ""}`,
  );
}

function legacyBuildLegacyPoolCatalog(poolRows, characterRows) {
  const characterLookup = new Map();
  (Array.isArray(characterRows) ? characterRows : [])
    .forEach((character) => {
      [character.id, character.name, ...(Array.isArray(character.aliases) ? character.aliases : [])]
        .forEach((key) => {
          const normalized = normalizePoolLookupKey(key);
          if (normalized && !characterLookup.has(normalized)) characterLookup.set(normalized, character);
        });
    });

  const normalizedPools = (Array.isArray(poolRows) ? poolRows : [])
    .map((pool) => ({
      poolId: pool.id || pool.poolId,
      name: pool.name,
      type: isLegacyWeaponPool(pool) ? "arsenal" : "operator",
      startsAt: pool.start_time || pool.startsAt,
      endsAt: pool.end_time || pool.endsAt,
      bannerUrl: pool.banner_url || pool.bannerUrl || null,
      upCharacter: pool.up_character || pool.upCharacter || null,
      description: pool.description || null,
      featuredCharacters: Array.isArray(pool.featured_characters)
        ? pool.featured_characters
        : Array.isArray(pool.featuredCharacters)
          ? pool.featuredCharacters
          : [],
    }))
    .filter((pool) => pool.poolId && pool.name && pool.startsAt);

  const operatorPools = normalizedPools.filter((pool) => pool.type === "operator");
  const operatorCharacter = new Map();
  const directArtwork = new Map();
  normalizedPools.forEach((pool) => {
    const item = characterLookup.get(normalizePoolLookupKey(pool.upCharacter))
      || pool.featuredCharacters
        .map((value) => characterLookup.get(normalizePoolLookupKey(value)))
        .find(Boolean)
      || null;
    if (item) directArtwork.set(pool.poolId, item);
  });
  operatorPools.forEach((pool) => {
    const character = directArtwork.get(pool.poolId) || null;
    if (character) operatorCharacter.set(pool.poolId, character);
  });

  const operatorBySequence = new Map();
  operatorPools.forEach((pool) => {
    const character = operatorCharacter.get(pool.poolId);
    const sequence = legacyPoolSequenceKey(pool.poolId);
    if (character && sequence && !operatorBySequence.has(sequence)) {
      operatorBySequence.set(sequence, character);
    }
  });

  const weaponOwnerByName = new Map();
  normalizedPools.filter((pool) => pool.type === "arsenal").forEach((pool) => {
    const character = operatorBySequence.get(legacyPoolSequenceKey(pool.poolId));
    const weaponName = normalizePoolLookupKey(pool.upCharacter);
    if (character && weaponName && !weaponOwnerByName.has(weaponName)) {
      weaponOwnerByName.set(weaponName, character);
    }
  });

  return normalizedPools.map((pool) => {
    let character = directArtwork.get(pool.poolId) || operatorCharacter.get(pool.poolId) || null;
    if (!character && pool.type === "arsenal") {
      character = weaponOwnerByName.get(normalizePoolLookupKey(pool.upCharacter))
        || operatorBySequence.get(legacyPoolSequenceKey(pool.poolId))
        || operatorPools
          .map((candidate) => ({
            candidate,
            distance: Math.abs(Date.parse(candidate.startsAt) - Date.parse(pool.startsAt)),
          }))
          .filter(({ distance }) => Number.isFinite(distance) && distance <= 36 * 60 * 60 * 1000)
          .sort((left, right) => left.distance - right.distance)
          .map(({ candidate }) => operatorCharacter.get(candidate.poolId))
          .find(Boolean)
        || null;
    }
    return {
      ...pool,
      backgroundCharacter: character?.name || null,
      backgroundType: character?.type || null,
      backgroundUrl: character?.avatar_url || character?.avatarUrl || null,
    };
  });
}

function legacyPoolOverlapsVersion(pool, version) {
  const poolStart = Date.parse(pool.startsAt || "");
  const poolEnd = Date.parse(pool.endsAt || "");
  const versionStart = Date.parse(version.startsAt || "");
  const versionEnd = Date.parse(version.endsAt || "");
  return Number.isFinite(poolStart) && Number.isFinite(versionStart)
    && (!Number.isFinite(versionEnd) || poolStart < versionEnd)
    && (!Number.isFinite(poolEnd) || poolEnd > versionStart);
}

function applyLegacyCatalogToVersions(poolRows, characterRows) {
  const catalog = buildLegacyPoolCatalog(poolRows, characterRows);
  const selectedVersionKey = currentVersion.versionKey;
  versions = versions.map((version) => {
    const pools = catalog.filter((pool) => poolOverlapsVersion(pool, version));
    return {
      ...version,
      pools,
      poolNames: Object.fromEntries(pools.map((pool) => [pool.poolId, pool.name])),
    };
  });
  return renderSeamlessCalendar(selectedVersionKey, { scroll: false });
}

const legacyPoolColorPalettes = Object.freeze({
  operator: Object.freeze([
    "#287f91",
    "#4f65ad",
    "#8d4f91",
    "#ad5061",
    "#347866",
    "#8a6234",
    "#6d59a1",
    "#3c7098",
    "#a34f3f",
    "#607a3e",
  ]),
  arsenal: Object.freeze([
    "#7e5a2e",
    "#6e4e88",
    "#356d72",
    "#914b56",
    "#555f8d",
    "#87682f",
    "#76546b",
    "#416b88",
    "#70653b",
    "#754f43",
  ]),
});

function legacyStableStringHash(value) {
  let hash = 2166136261;
  for (const character of String(value || "")) {
    hash ^= character.codePointAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function legacyPoolColorTheme(pool, category) {
  const palette = legacyPoolColorPalettes[category] || legacyPoolColorPalettes.operator;
  const seed = [pool.poolId, pool.name, pool.startsAt].filter(Boolean).join(":");
  const color = palette[stableStringHash(seed) % palette.length];
  const [red, green, blue] = color.slice(1).match(/.{2}/gu).map((part) => Number.parseInt(part, 16));
  const luminance = (red * 0.299 + green * 0.587 + blue * 0.114) / 255;
  return {
    color,
    eventInk: luminance > 0.62 ? "#151915" : "#ffffff",
  };
}

function legacyPoolToEvent(pool) {
  const category = pool.type === "arsenal" ? "arsenal" : "operator";
  const name = cleanDatabasePoolName(pool.name);
  const colorTheme = poolColorTheme(pool, category);
  return {
    id: `pool-${pool.poolId}`,
    poolId: pool.poolId,
    category,
    title: category === "operator" ? `「${name}」特许寻访` : `「${name}」`,
    start: pool.startsAt,
    end: pool.endsAt,
    ...colorTheme,
    symbol: category === "operator" ? "访" : "武",
    visual: category,
    image: resolveMainSiteAssetUrl(pool.backgroundUrl || pool.bannerUrl),
    backgroundCharacter: pool.backgroundCharacter || null,
    description: pool.description || `${name}卡池日程，由主站卡池数据库自动载入。`,
    sourceNote: "开始与结束时间来自主站卡池数据库；跨版本部分会按当前版本边界裁切。",
  };
}

function legacyBuildEventsForVersion(version) {
  const remoteEvents = Array.isArray(version?.content?.events) ? version.content.events : [];
  const localEvents = version.versionKey === fallbackVersion.versionKey ? rawEvents : [];
  const localById = new Map(localEvents.map((event) => [event.id, event]));
  const remoteIds = new Set(remoteEvents.map((event) => event.id));
  const mergedEvents = remoteEvents.map((remoteEvent) => ({
    ...(localById.get(remoteEvent.id) || {}),
    ...remoteEvent,
  }));
  localEvents.forEach((localEvent) => {
    if (!remoteIds.has(localEvent.id)) mergedEvents.push(localEvent);
  });

  const bindings = version.poolBindings && typeof version.poolBindings === "object"
    ? version.poolBindings
    : {};
  const pools = Array.isArray(version.pools) ? version.pools : [];
  const poolsById = new Map(pools.map((pool) => [pool.poolId, pool]));
  const representedPoolIds = new Set();
  const enrichedEvents = mergedEvents.map((event) => {
    const poolId = bindings[event.id] || event.poolId || null;
    const pool = poolId ? poolsById.get(poolId) : null;
    if (poolId) representedPoolIds.add(poolId);
    if (!pool) return { ...event, poolId };
    return {
      ...event,
      poolId,
      title: formatDatabasePoolTitle(event, pool.name),
      image: resolveMainSiteAssetUrl(pool.backgroundUrl || pool.bannerUrl) || event.image || null,
      backgroundCharacter: pool.backgroundCharacter || event.backgroundCharacter || null,
      backgroundType: pool.backgroundType || event.backgroundType || null,
      start: pool.startsAt !== undefined ? pool.startsAt : event.start,
      end: pool.endsAt !== undefined ? pool.endsAt : event.end,
      endLabel: pool.endsAt !== undefined ? null : event.endLabel,
      databasePoolName: pool.name,
    };
  });

  pools.forEach((pool) => {
    if (!representedPoolIds.has(pool.poolId)) enrichedEvents.push(poolToEvent(pool));
  });

  const versionStart = Date.parse(version.startsAt || "");
  const versionEnd = Date.parse(version.endsAt || "");
  return normalizeEvents(enrichedEvents).filter((event) => {
    const eventStart = event.startDate.getTime();
    const eventEnd = event.endDate?.getTime();
    return (!Number.isFinite(versionEnd) || eventStart < versionEnd)
      && (!Number.isFinite(eventEnd) || !Number.isFinite(versionStart) || eventEnd > versionStart);
  });
}

function legacyBuildSeamlessEvents() {
  const mergedByKey = new Map();
  versions.forEach((version) => {
    buildEventsForVersion(version).forEach((event) => {
      const key = event.poolId ? `pool:${event.poolId}` : `event:${version.versionKey}:${event.id}`;
      const candidate = { ...event, versionKey: version.versionKey, lane: undefined };
      const existing = mergedByKey.get(key);
      if (!existing) {
        mergedByKey.set(key, candidate);
        return;
      }

      const candidateIsCurated = !String(candidate.id || "").startsWith("pool-");
      const existingIsCurated = !String(existing.id || "").startsWith("pool-");
      const primary = candidateIsCurated && !existingIsCurated ? candidate : existing;
      const secondary = primary === candidate ? existing : candidate;
      mergedByKey.set(key, {
        ...secondary,
        ...primary,
        image: primary.image || secondary.image || null,
        backgroundCharacter: primary.backgroundCharacter || secondary.backgroundCharacter || null,
        backgroundType: primary.backgroundType || secondary.backgroundType || null,
        lane: undefined,
      });
    });
  });

  return normalizeEvents([...mergedByKey.values()]);
}

const buildSeamlessEvents = () => buildCoreSeamlessEvents(versions, { timelineEnd });

function floorBeijingDay(timestamp) {
  const shifted = new Date(timestamp + 8 * 3_600_000);
  return Date.UTC(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth(),
    shifted.getUTCDate(),
  ) - 8 * 3_600_000;
}

function ceilBeijingDay(timestamp) {
  const floor = floorBeijingDay(timestamp);
  return timestamp === floor ? floor : floor + DAY;
}

function setSeamlessTimelineBounds() {
  const starts = versions.map((version) => Date.parse(version.startsAt || "")).filter(Number.isFinite);
  const latest = versions.at(-1);
  // 仅为尚未填写结束日的版本留出一周可滚动空间。
  const openRange = latest && !latest.endsAt ? Math.max(Date.parse(latest.startsAt), Date.now()) + 7 * DAY : null;
  const ends = [
    ...starts,
    openRange,
    ...versions.map((version) => Date.parse(version.endsAt || "")),
    ...buildCoreSeamlessEvents(versions).map((event) => event.endDate?.getTime()),
  ].filter(Number.isFinite);
  timelineStart = starts.length > 0
    ? new Date(floorBeijingDay(Math.min(...starts)))
    : new Date(fallbackVersion.startsAt);
  timelineEnd = ends.length > 0
    ? new Date(ceilBeijingDay(Math.max(...ends)))
    : new Date(fallbackVersion.endsAt);
  if (timelineEnd <= timelineStart) timelineEnd = new Date(timelineStart.getTime() + 42 * DAY);
  totalDays = Math.max(1, Math.ceil((timelineEnd - timelineStart) / DAY));
}

function renderVersionMarkers() {
  elements.versionAxis.innerHTML = "";
  elements.versionMarkers.innerHTML = "";
  versions.forEach((version, index) => {
    const start = Date.parse(version.startsAt || "");
    if (!Number.isFinite(start)) return;
    const nextStart = Date.parse(versions[index + 1]?.startsAt || "");
    const configuredEnd = Date.parse(version.endsAt || "");
    const end = Number.isFinite(nextStart)
      ? nextStart
      : Number.isFinite(configuredEnd)
        ? configuredEnd
        : timelineEnd.getTime();
    const startOffset = (start - timelineStart.getTime()) / DAY;
    const endOffset = Math.max((end - timelineStart.getTime()) / DAY, startOffset);
    const marker = document.createElement("div");
    marker.className = `version-marker${version.versionKey === currentVersion.versionKey ? " active" : ""}`;
    marker.dataset.versionKey = version.versionKey;
    marker.style.setProperty("--version-offset", startOffset);
    marker.style.setProperty("--version-index", index);
    marker.style.setProperty("--version-delay", `${index * 65}ms`);

    const flag = document.createElement("div");
    flag.className = `version-flag${version.versionKey === currentVersion.versionKey ? " active" : ""}`;
    flag.dataset.versionKey = version.versionKey;
    flag.dataset.startOffset = String(startOffset);
    flag.dataset.endOffset = String(endOffset);
    flag.style.setProperty("--version-offset", startOffset);
    flag.style.setProperty("--version-index", index);
    flag.style.setProperty("--version-delay", `${index * 65}ms`);
    const number = document.createElement("span");
    number.className = "version-flag-number";
    number.textContent = `VER.${String(version.versionNumber || index + 1).padStart(2, "0")}`;
    const title = document.createElement("strong");
    title.textContent = versionName(version);
    const count = document.createElement("span");
    count.className = "version-flag-count";
    count.textContent = `${Array.isArray(version.pools) ? version.pools.length : 0} ${tt('卡池', 'banners')}`;
    const tail = document.createElement("i");
    tail.setAttribute("aria-hidden", "true");
    flag.append(number, title, count, tail);
    elements.versionAxis.appendChild(flag);
    elements.versionMarkers.appendChild(marker);
  });
  window.requestAnimationFrame(updatePinnedVersionFlags);
}

function fitVersionTitles() {
  let titles = [...elements.versionSwitcher.querySelectorAll('.version-tab strong')];
  for (const title of titles) title.style.removeProperty('font-size');
  // Measure after wrapping. Batch layout reads before writes at each size.
  for (let percent = 98; percent >= 50 && titles.length; percent -= 2) {
    titles = titles.filter(title => title.scrollWidth > title.clientWidth || title.scrollHeight > title.clientHeight);
    for (const title of titles) title.style.fontSize = `${percent}%`;
  }
}

function renderVersionSwitcher() {
  elements.versionSwitcher.innerHTML = "";
  versions.forEach((version) => {
    const button = document.createElement("button");
    const selected = version.versionKey === currentVersion.versionKey;
    button.type = "button";
    button.role = "tab";
    button.className = `version-tab${selected ? " active" : ""}`;
    button.setAttribute("aria-selected", String(selected));
    const number = document.createElement("span");
    number.textContent = `${localized ? t('Version') : 'VERSION'} ${version.versionNumber || "?"}`;
    const title = document.createElement("strong");
    title.textContent = versionName(version);
    button.title = title.textContent;
    button.append(number, title);
    button.addEventListener("click", () => selectVersion(version.versionKey));
    elements.versionSwitcher.appendChild(button);
  });
  fitVersionTitles();
  const selected = elements.versionSwitcher.querySelector(".active");
  if (selected) {
    const offset = selected.getBoundingClientRect().left - elements.versionSwitcher.getBoundingClientRect().left;
    elements.versionSwitcher.scrollLeft += offset - (elements.versionSwitcher.clientWidth - selected.offsetWidth) / 2;
  }
}

function updateVersionMetadata() {
  const title = versionName(currentVersion);
  const versionNumber = currentVersion.versionNumber || "?";
  document.documentElement.dataset.versionTheme = versionThemes.get(currentVersion.versionKey) ?? "launch";
  document.dispatchEvent(new Event("versionthemechange"));
  const selectedStart = new Date(currentVersion.startsAt || timelineStart);
  const startParts = getBeijingParts(selectedStart);
  const endParts = currentVersion.endsAt ? getBeijingParts(new Date(currentVersion.endsAt)) : null;
  const startDate = `${startParts.year}.${startParts.month}.${startParts.day}`;
  const activitiesComplete = currentVersion.content?.activitiesComplete !== false;

  elements.versionNumber.textContent = `${localized ? t('Version') : 'VERSION'} ${versionNumber}`;
  elements.versionTitle.textContent = localized ? title : `「${title}」`;
  elements.versionTitle.title = title;
  elements.versionStatusLabel.textContent = activitiesComplete ? tt("版本内容 · 实时日历", "Live calendar") : tt("版本日程 · 活动待补充", "Partial schedule");
  elements.versionLiveLabel.textContent = endParts
    ? `${startDate} — ${endParts.year}.${endParts.month}.${endParts.day}`
    : `${localized ? t('Starts') + ' ' : ''}${startDate} ${startParts.hour}:${startParts.minute}${tt(' 开启', '')}`;
  elements.versionEndDate.textContent = endParts ? `${endParts.month}.${endParts.day}` : "—";
  elements.versionEndTime.textContent = endParts ? `${endParts.year} · ${endParts.hour}:${endParts.minute}` : tt("待公布", "TBA");
  elements.heroWatermark.textContent = String(currentVersion.versionKey || title).replace(/[^a-z0-9]+/giu, " ").trim().toUpperCase();
  elements.activityNotice.hidden = activitiesComplete;
  elements.activityNotice.querySelector("strong").textContent = tt("活动整理中", "Partial schedule");
  elements.activityNotice.querySelector("span").textContent = endParts
    ? tt("寻访与武库日程已载入，其他活动仍在逐步补充。", "Banners are listed. More events will follow.") : tt("新版本卡池和活动日程待补充。", "Banners and events will be added when available.");
  const source = fallbackVersions.find((version) => version.versionKey === currentVersion.versionKey)?.sourceMeta?.source;
  const sourceLabel = tt(`明日方舟：终末地官方 ·「${title}」版本日历`, `${t('Official CN schedule')} · ${title}`);
  elements.sourceCredit.hidden = !source;
  elements.sourceCredit.href = source || "#";
  elements.sourceCredit.querySelector("span").textContent = tt("官方日历 / OFFICIAL SOURCE", "OFFICIAL SOURCE");
  elements.sourceCredit.querySelector("strong").textContent = sourceLabel;
  elements.sourceCredit.querySelector("em").textContent = tt("查看官方公告与原图 ↗", "View CN announcement ↗");
  const infoSource = document.querySelector("#calendarInfoSource");
  infoSource.hidden = elements.sourceCredit.hidden;
  infoSource.href = elements.sourceCredit.href;
  infoSource.textContent = `${sourceLabel} ↗`;
  elements.calendarNote.textContent = localized ? (lang === 'en' ? 'This calendar follows the CN server in Beijing time (UTC+8). English titles include community translations. Permanent events remain available beyond the version boundary. Check in-game notices for changes.' : t('Schedule policy')) : activitiesComplete
    ? `页面依据「${title}」版本数据库与已核对活动资料整理；常驻活动条在下一版本分割线收束，仅表示展示范围，内容仍常驻开放。若时间不一致，请以官方公告和游戏内实际时间为准。`
    : `「${title}」的活动日程将陆续补充。跨版本卡池会在无缝总轴中连续展示。`;
}

function selectVersion(versionKey, { scroll = true, fit = true } = {}) {
  const nextVersion = versions.find((version) => version.versionKey === versionKey);
  if (!nextVersion) return false;
  currentVersion = nextVersion;
  lastAgendaSignature = "";
  updateVersionMetadata();
  renderVersionSwitcher();
  renderVersionMarkers();
  updateLiveState();
  if (fit) window.requestAnimationFrame(fitSelectedVersion);
  return true;
}

function renderSeamlessCalendar(selectedVersionKey, { scroll = false } = {}) {
  setSeamlessTimelineBounds();
  events = buildSeamlessEvents();
  if (localized) events = events.map(translateEvent);
  activeFilter = "all";
  lastAgendaSignature = "";
  elements.timeline.style.setProperty("--days", totalDays);
  elements.timeline.style.setProperty("--day-width", `${currentDayWidth}px`);
  renderDateAxis();
  renderFilters();
  renderTimeline();
  return selectVersion(selectedVersionKey, { scroll });
}

function setSyncState(text, state) {
  const syncState = document.querySelector("#syncState");
  if (!syncState) return;
  syncState.dataset.state = state;
  const label = syncState.querySelector("span");
  if (label) label.textContent = localized ? t(englishLabel(text)) : text;
}

async function fetchMainSiteStats(type) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 8000);
  try {
    const url = new URL(MAIN_SITE_STATS_API);
    url.searchParams.set("type", type);
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`主站数据接口返回 ${response.status}`);
    return response.json();
  } finally {
    window.clearTimeout(timeoutId);
  }
}

async function fetchPublicCalendar() {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(CALENDAR_EVENTS_API, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    const payload = await response.json();
    if (!response.ok || payload?.success !== true) {
      throw new Error(payload?.error?.message || `日历接口返回 ${response.status}`);
    }
    return payload;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

function applyPublicCalendar(payload) {
  const publicVersions = Array.isArray(payload?.data?.versions) ? payload.data.versions : [];
  const publicEvents = Array.isArray(payload?.data?.events) ? payload.data.events : [];
  if (publicVersions.length === 0) return false;

  const eventsByVersion = new Map();
  publicEvents.forEach((event) => {
    if (!event?.versionKey) return;
    const grouped = eventsByVersion.get(event.versionKey) || [];
    grouped.push(event);
    eventsByVersion.set(event.versionKey, grouped);
  });
  const snapshot = {
    activeVersionKey: payload.data.activeVersionKey,
    versions: publicVersions.map((version) => ({
      ...version,
      content: {
        activitiesComplete: version.activitiesComplete !== false,
        // 时间已由服务端合并；恢复时不能再用本地卡池日历覆盖。
        resolvedPoolTimings: true,
        events: eventsByVersion.get(version.versionKey) || [],
      },
      pools: [],
      poolNames: {},
    })),
  };
  return applyVersionSnapshot(snapshot);
}

function applyPoolNames(poolNames) {
  if (!poolNames || typeof poolNames !== "object") return false;
  let changed = false;
  events = events.map((event) => {
    const databaseName = event.poolId ? poolNames[event.poolId] : null;
    if (!databaseName) return event;
    const title = formatDatabasePoolTitle(event, databaseName);
    changed ||= title !== event.title;
    return { ...event, title, databasePoolName: databaseName };
  });
  return changed;
}

function applyPoolCatalog(poolRows) {
  if (!Array.isArray(poolRows)) return false;
  const poolsById = new Map(poolRows.map((pool) => [pool.id || pool.poolId, pool]));
  let changed = false;
  events = events.map((event) => {
    const pool = event.poolId ? poolsById.get(event.poolId) : null;
    if (!pool) return event;
    const title = formatDatabasePoolTitle(event, pool.name);
    const image = resolveMainSiteAssetUrl(
      pool.backgroundUrl || pool.background_url || pool.bannerUrl || pool.banner_url,
    ) || event.image || null;
    changed ||= title !== event.title || image !== event.image;
    return { ...event, title, image, databasePoolName: pool.name };
  });
  return changed;
}

function applyVersionSnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== "object") return false;
  const hasMultiVersionPayload = Array.isArray(snapshot?.versions) && snapshot.versions.length > 1;
  const remoteVersions = hasMultiVersionPayload
    ? snapshot.versions
    : fallbackVersions.map((version) => {
      const matchesSnapshot = snapshot?.versionKey === version.versionKey
        || (snapshot?.versionKey === "xiangyuan-2026" && version.versionKey === "version-5");
      return matchesSnapshot
        ? {
          ...version,
          ...snapshot,
          versionKey: version.versionKey,
          versionNumber: snapshot.versionNumber || version.versionNumber,
          title: snapshot.title || version.title,
          startsAt: snapshot.startsAt || version.startsAt,
          endsAt: snapshot.endsAt || version.endsAt,
        }
        : version;
    });
  versions = mergeCalendarVersions(remoteVersions)
    .filter((version) => version?.versionKey && version?.startsAt)
    .sort((left, right) => Date.parse(left.startsAt) - Date.parse(right.startsAt));
  if (versions.length === 0) return false;

  const requestedVersion = new URLSearchParams(window.location.search).get("version");
  const now = Date.now();
  const timeMatchedVersion = versions.find((version) => {
    const startsAt = Date.parse(version.startsAt || "");
    const endsAt = Date.parse(version.endsAt || "");
    return Number.isFinite(startsAt) && startsAt <= now
      && (!Number.isFinite(endsAt) || now < endsAt);
  });
  const selectedVersion = versions.find((version) => (
    version.versionKey === requestedVersion || version.versionNumber === requestedVersion
  )) || timeMatchedVersion
    || versions.find((version) => version.versionKey === snapshot.activeVersionKey)
    || versions.find((version) => version.versionKey === snapshot.versionKey)
    || versions[versions.length - 1];
  return renderSeamlessCalendar(selectedVersion.versionKey, { scroll: false });
}

async function loadMainSiteData() {
  try {
    const payload = await fetchPublicCalendar();
    if (applyPublicCalendar(payload)) {
      const sourceLabel = payload.source?.mode === "origin"
        ? "公开活动 API 已同步"
        : payload.source?.mode === "partial"
          ? "公开活动 API · 部分回退"
          : "公开活动 API · 本地备份";
      setSyncState(sourceLabel, payload.source?.mode === "origin" ? "synced" : "fallback");
      document.querySelector("#updatedAt").textContent = fullDateFormatter.format(new Date(payload.generatedAt));
      return;
    }
  } catch {
    // 非 Vercel 静态托管或站内接口不可用时，继续使用原有主站公开接口链路。
  }

  let snapshot = null;
  let hasMultiVersionPayload = false;
  try {
    const snapshotResult = await fetchMainSiteStats("version_calendar");
    snapshot = snapshotResult?.data?.versionCalendar;
    hasMultiVersionPayload = Array.isArray(snapshot?.versions) && snapshot.versions.length > 1;
    if (applyVersionSnapshot(snapshot)) {
      setSyncState(hasMultiVersionPayload ? "主站版本数据库已同步" : "正在补充历史版本", "synced");
      document.querySelector("#updatedAt").textContent = snapshot.updatedAt
        ? `${fullDateFormatter.format(new Date(snapshot.updatedAt))} · ${tt('数据库修订', 'Revision')} ${snapshot.revision}`
        : `${tt('数据库修订', 'Revision')} ${snapshot.revision}`;
      if (hasMultiVersionPayload) return;
    }
  } catch {
    // 新接口尚未部署或快照表尚未迁移时，继续使用现有公开卡池目录。
  }

  try {
    const catalogResult = await fetchMainSiteStats("pool_catalog");
    const poolRows = Array.isArray(catalogResult?.data?.pools) ? catalogResult.data.pools : [];
    let characterRows = [];
    try {
      const characterResult = await fetchMainSiteStats("characters");
      characterRows = Array.isArray(characterResult?.data?.characters)
        ? characterResult.data.characters
        : [];
    } catch {
      // 角色图读取失败时仍保留历史卡池时间轴和现有色块。
    }
    const poolNames = Object.fromEntries(
      poolRows
        .filter((pool) => pool?.id && pool?.name)
        .map((pool) => [pool.id, pool.name]),
    );
    applyPoolNames(poolNames);
    applyPoolCatalog(poolRows);
    applyLegacyCatalogToVersions(poolRows, characterRows);
    setSyncState("历史版本与卡池已同步", "synced");
  } catch {
    setSyncState("本地备份数据", "fallback");
  }
}

function init() {
  document.querySelector("#updatedAt").textContent = tt("2026-10-31 · 丹青渡官方日程核对", "Local calendar");
  const requested = new URLSearchParams(window.location.search).get("version");
  const initialVersion = versions.find((version) => version.versionKey === requested || version.versionNumber === requested) || latestFallbackVersion;
  renderSeamlessCalendar(initialVersion.versionKey, { scroll: false });
  new ResizeObserver(fitVersionTitles).observe(elements.versionSwitcher);
  document.fonts.addEventListener('loadingdone', fitVersionTitles);
  setupDragScroll();
  setupMotion();

  elements.zoomRange.addEventListener("input", (event) => {
    setTimelineDensity(Number(event.target.value));
  });
  const setBarHeight = (height) => {
    preferredBarHeight = height;
    try {
      if (height === null) localStorage.removeItem("calendar-bar-height");
      else localStorage.setItem("calendar-bar-height", String(height));
    } catch { /* 不影响当前页面的调节。 */ }
    scheduleVisibleEventContent();
  };
  elements.rowHeightRange.addEventListener("input", (event) => setBarHeight(Number(event.target.value)));
  elements.autoRowHeight.addEventListener("click", () => setBarHeight(null));
  elements.jumpNow.addEventListener("click", () => jumpToNow());
  document.querySelector("#fitVersion").addEventListener("click", fitSelectedVersion);
  const browseTimeline = (direction) => {
    versionFitEnabled = false;
    elements.timelineScroll.scrollBy({ left: direction * (elements.timelineScroll.clientWidth - getTimelineLabelWidth()) * 0.8, behavior: "smooth" });
  };
  document.querySelector("#timelinePrev").addEventListener("click", () => browseTimeline(-1));
  document.querySelector("#timelineNext").addEventListener("click", () => browseTimeline(1));
  elements.zoomRange.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    setTimelineDensity(currentDayWidth + (event.key === "ArrowRight" ? 2 : -2));
  });
  elements.timelineScroll.addEventListener("keydown", (event) => {
    if (event.target !== elements.timelineScroll || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    browseTimeline(event.key === "ArrowRight" ? 1 : -1);
  });
  const languagePicker = document.querySelector(".language-picker");
  document.addEventListener("click", (event) => {
    if (languagePicker.open && !languagePicker.contains(event.target)) languagePicker.open = false;
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && languagePicker.open) languagePicker.open = false;
  });
  const infoDialog = document.querySelector("#calendarInfoDialog");
  document.querySelector("#calendarInfo").addEventListener("click", () => infoDialog.showModal());
  document.querySelector("#calendarInfoClose").addEventListener("click", () => infoDialog.close());
  infoDialog.addEventListener("click", (event) => { if (event.target === infoDialog) infoDialog.close(); });
  elements.dialogClose.addEventListener("click", () => elements.eventDialog.close());
  elements.eventDialog.addEventListener("click", (event) => {
    if (event.target === elements.eventDialog) elements.eventDialog.close();
  });
  elements.timelineScroll.addEventListener("scroll", () => {
    if (elements.timelineScroll.scrollLeft > 30) elements.scrollHint.classList.add("hidden");
    scheduleVisibleEventContent();
  }, { passive: true });
  elements.timelineScroll.addEventListener("wheel", (event) => {
    if (!event.ctrlKey) {
      if (event.shiftKey && elements.timelineScroll.scrollHeight > elements.timelineScroll.clientHeight) {
        event.preventDefault();
        const unit = event.deltaMode === 1 ? 24 : event.deltaMode === 2 ? elements.timelineScroll.clientHeight : 1;
        elements.timelineScroll.scrollTop += (event.deltaY || event.deltaX) * unit;
        return;
      }
      // 原生横向触控板保持原行为；普通鼠标滚轮转换为横向浏览。
      versionFitEnabled = false;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 24 : event.deltaMode === 2 ? elements.timelineScroll.clientWidth : 1;
      elements.timelineScroll.scrollLeft += event.deltaY * unit;
      scheduleVisibleEventContent();
      return;
    }
    event.preventDefault();
    const rect = elements.timelineScroll.getBoundingClientRect();
    const anchor = event.clientX - rect.left;
    const direction = event.deltaY > 0 ? -1 : 1;
    const step = 2;
    setTimelineDensity(currentDayWidth + direction * step, anchor);
  }, { passive: false });
  window.addEventListener("resize", scheduleVisibleEventContent, { passive: true });

  window.setTimeout(fitSelectedVersion, 100);
  window.setInterval(updateLiveState, 1000);
  void loadMainSiteData();
}

init();
