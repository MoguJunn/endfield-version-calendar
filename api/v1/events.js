import {
  buildEventsForVersion,
  buildSeamlessEvents,
  categories,
  filterEvents,
  serializePublicEvent,
  serializePublicVersion,
} from "../../lib/calendar-core.js";
import { createCalendarLocale } from "../../lib/calendar-locale.js";
import { languageCode, message } from "../../lib/locale.js";
import { languages } from "../../lib/messages.js";
import { loadCalendar } from "../_lib/calendar-service.js";
import { createMemoryRateLimiter, getRequesterKey } from "../_lib/rate-limit.js";

const ALLOWED_CATEGORIES = new Set(categories.map((category) => category.id));
const ALLOWED_STATUSES = new Set(["upcoming", "live", "ended"]);
const ALLOWED_PARAMETERS = new Set(["version", "category", "status", "from", "to", "lang", "poolKind", "extraSeriesPhase"]);
const LANGUAGE_TAG = /^[a-z]{2}(?:[-_][a-z]{4})?(?:[-_](?:[a-z]{2}|\d{3}))?$/iu;
const RFC3339_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2})$/u;

function setCommonHeaders(response) {
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Accept, Content-Type");
}

function setNoStoreHeaders(response) {
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("CDN-Cache-Control", "no-store");
  response.setHeader("Vercel-CDN-Cache-Control", "no-store");
}

function sendJson(response, statusCode, body, { cacheable = false } = {}) {
  response.statusCode = statusCode;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  if (!cacheable) setNoStoreHeaders(response);
  response.end(JSON.stringify(body));
}

function errorBody(code, message, details = null) {
  return { success: false, apiVersion: "1", error: { code, message, details } };
}

function parseQuery(request) {
  const url = new URL(request.url || "/api/v1/events", "http://localhost");
  const filters = {
    version: "all",
    categories: [],
    status: "all",
    from: null,
    to: null,
  };
  const details = [];
  for (const key of url.searchParams.keys()) {
    if (!ALLOWED_PARAMETERS.has(key)) {
      details.push({ parameter: key, code: "UNKNOWN_PARAMETER", message: `不支持参数 ${key}` });
    }
  }
  for (const key of ALLOWED_PARAMETERS) {
    const values = url.searchParams.getAll(key);
    if (values.length > 1) {
      details.push({ parameter: key, code: "DUPLICATE_PARAMETER", message: `${key} 只能提供一次` });
    }
    if (values.length > 0 && values[0].trim() === "") {
      details.push({ parameter: key, code: "EMPTY_PARAMETER", message: `${key} 不能为空` });
    }
    if (values.length > 0 && key !== "category") filters[key] = values[0].trim();
  }
  const categoryValue = url.searchParams.get("category")?.trim() || "all";
  filters.categories = categoryValue === "all"
    ? []
    : [...new Set(categoryValue.split(",").map((value) => value.trim()).filter(Boolean))];
  const invalidCategories = filters.categories.filter((category) => !ALLOWED_CATEGORIES.has(category));
  if (invalidCategories.length > 0 || (categoryValue !== "all" && filters.categories.length === 0)) {
    details.push({
      parameter: "category",
      code: "INVALID_CATEGORY",
      message: `category 必须是 all 或由 ${[...ALLOWED_CATEGORIES].join("、")} 组成的逗号分隔列表`,
      value: categoryValue,
    });
  }
  if (filters.status !== "all" && !ALLOWED_STATUSES.has(filters.status)) {
    details.push({ parameter: "status", code: "INVALID_STATUS", message: "status 必须是 all、upcoming、live、ended 之一", value: filters.status });
  }
  if (filters.lang) {
    const lang = LANGUAGE_TAG.test(filters.lang) && languageCode(filters.lang);
    if (lang) filters.lang = lang;
    else details.push({ parameter: "lang", code: "INVALID_LANGUAGE", message: `支持的语言为 ${Object.keys(languages).join("、")}`, value: filters.lang });
  }
  if (filters.poolKind && !["all", "standard", "reconstruction"].includes(filters.poolKind)) {
    details.push({ parameter: "poolKind", code: "INVALID_POOL_KIND", message: "poolKind 必须是 all、standard 或 reconstruction", value: filters.poolKind });
  }
  if (filters.extraSeriesPhase) {
    const phase = Number(filters.extraSeriesPhase);
    if (/^[1-9]\d*$/u.test(filters.extraSeriesPhase) && Number.isSafeInteger(phase)) filters.extraSeriesPhase = phase;
    else details.push({ parameter: "extraSeriesPhase", code: "INVALID_SERIES_PHASE", message: "extraSeriesPhase 必须是正整数", value: filters.extraSeriesPhase });
  }
  for (const key of ["from", "to"]) {
    if (filters[key] && (!RFC3339_PATTERN.test(filters[key]) || !Number.isFinite(Date.parse(filters[key])))) {
      details.push({ parameter: key, code: "INVALID_DATETIME", message: `${key} 必须是带时区的 RFC 3339 时间`, value: filters[key] });
    }
  }
  if (filters.from && filters.to && Number.isFinite(Date.parse(filters.from)) && Number.isFinite(Date.parse(filters.to))
    && Date.parse(filters.from) >= Date.parse(filters.to)) {
    details.push({ parameter: "from", code: "INVALID_RANGE", message: "from 必须早于 to", value: filters.from });
  }
  return { filters, details };
}

function resolveVersionFilter(value, versions) {
  if (!value || value === "all") return null;
  return versions.find((version) => version.versionKey === value || String(version.versionNumber) === value) || null;
}

// Localize only serialized display fields. Never expose the UI translator's full original record.
async function localizeResponse(lang, versions, events) {
  const { versionName, translateEvent } = await createCalendarLocale(lang);
  const categoryKeys = { operator: "Operators", arsenal: "Arsenal", permanent: "Permanent", limited: "Limited", update: "Updates" };
  const categoryLabels = Object.fromEntries(categories.map(({ id, name }) => [id, lang === "zh" ? name : message(lang, categoryKeys[id])]));
  const statusLabels = lang === "zh" ? { live: "进行中", upcoming: "即将开始", ended: "已结束" }
    : { live: message(lang, "Live"), upcoming: message(lang, "Upcoming"), ended: message(lang, "Ended") };
  for (const version of versions) {
    if (lang !== "zh") version.original = { title: version.title };
    version.title = versionName(version);
  }
  for (const event of events) {
    const translated = translateEvent(event);
    if (lang !== "zh") {
      const { title, description, startLabel, endLabel } = event;
      event.original = { title, description, startLabel, endLabel };
      event.title = translated.title;
      event.description = translated.description || description;
      event.startLabel = translated.startLabel;
      event.endLabel = translated.endLabel;
    }
    event.shortName = translated.shortName || event.title.match(/^「([^」]+)」/u)?.[1] || event.title;
    event.categoryLabel = categoryLabels[event.category];
    event.statusLabel = statusLabels[event.status];
  }
}

function requestOrigin(request) {
  const headers = request.headers || {};
  const host = headers["x-forwarded-host"] || headers.host || "ef-cal.mogujun.icu";
  const forwardedProtocol = String(headers["x-forwarded-proto"] || "")
    .split(",")[0]
    .trim()
    .toLowerCase();
  if (forwardedProtocol === "http" || forwardedProtocol === "https") {
    return `${forwardedProtocol}://${host}`;
  }
  if (request.socket?.encrypted) return `https://${host}`;

  try {
    const hostname = new URL(`http://${host}`).hostname;
    if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]") {
      return `http://${host}`;
    }
  } catch {
    // Invalid forwarded hosts fall through to the production-safe default.
  }
  return `https://${host}`;
}

export function createEventsHandler({
  loadCalendarImpl = loadCalendar,
  now = () => new Date(),
  rateLimiter = createMemoryRateLimiter(),
  requesterKey = getRequesterKey,
} = {}) {
  return async function eventsHandler(request, response) {
    setCommonHeaders(response);
    const method = String(request.method || "GET").toUpperCase();
    if (method === "OPTIONS") {
      response.statusCode = 204;
      response.end();
      return;
    }
    if (method !== "GET") {
      response.setHeader("Allow", "GET, OPTIONS");
      sendJson(response, 405, errorBody("METHOD_NOT_ALLOWED", "仅支持 GET 和 OPTIONS 请求"));
      return;
    }

    const rateLimit = rateLimiter.check(requesterKey(request));
    if (!rateLimit.allowed) {
      response.setHeader("RateLimit-Limit", String(rateLimit.limit));
      response.setHeader("RateLimit-Remaining", String(rateLimit.remaining));
      response.setHeader("Retry-After", String(rateLimit.retryAfter));
      sendJson(response, 429, errorBody(
        "RATE_LIMITED",
        `请求过于频繁，请在 ${rateLimit.retryAfter} 秒后重试`,
      ));
      return;
    }

    const { filters, details } = parseQuery(request);
    if (details.length > 0) {
      sendJson(response, 400, errorBody("INVALID_QUERY", "查询参数无效", details));
      return;
    }

    try {
      const calendar = await loadCalendarImpl();
      const selectedVersion = resolveVersionFilter(filters.version, calendar.versions);
      if (filters.version !== "all" && !selectedVersion) {
        sendJson(response, 400, errorBody("INVALID_QUERY", "查询参数无效", [{
          parameter: "version", code: "UNKNOWN_VERSION", message: "version 不存在", value: filters.version,
        }]));
        return;
      }

      const generatedAt = now();
      const requestUrl = new URL(
        request.url || "/api/v1/events",
        requestOrigin(request),
      );
      const publicBaseUrl = new URL("/", requestUrl);
      const eventFilters = {
        version: selectedVersion?.versionKey || null,
        categories: filters.categories,
        status: filters.status === "all" ? null : filters.status,
        from: filters.from,
        to: filters.to,
      };
      const sourceEvents = selectedVersion
        ? buildEventsForVersion(selectedVersion).map((event) => ({ ...event, versionKey: selectedVersion.versionKey }))
        : buildSeamlessEvents(calendar.versions);
      const events = filterEvents(sourceEvents, eventFilters, { now: generatedAt })
        .map((event) => serializePublicEvent(event, { now: generatedAt, baseUrl: publicBaseUrl }))
        .filter((event) => (!filters.poolKind || filters.poolKind === "all" || event.poolKind === filters.poolKind)
          && (!filters.extraSeriesPhase || (event.poolKind === "reconstruction" && event.extraSeriesPhase === filters.extraSeriesPhase)));
      const publicVersions = (selectedVersion ? [selectedVersion] : calendar.versions).map(serializePublicVersion);
      if (filters.lang) await localizeResponse(filters.lang, publicVersions, events);
      const normalizedFilters = {
        ...filters,
        version: selectedVersion?.versionKey || "all",
        categories: filters.categories.length > 0 ? filters.categories : ["all"],
      };
      response.setHeader("Content-Language", !filters.lang || filters.lang === "zh" ? "zh-CN" : filters.lang);
      const cacheControl = "public, max-age=0, s-maxage=60, stale-while-revalidate=300";
      response.setHeader("Cache-Control", cacheControl);
      response.setHeader("CDN-Cache-Control", cacheControl);
      response.setHeader("Vercel-CDN-Cache-Control", cacheControl);
      sendJson(response, 200, {
        success: true,
        apiVersion: "1",
        generatedAt: generatedAt.toISOString(),
        timeZone: "Asia/Shanghai",
        source: calendar.source,
        data: {
          activeVersionKey: calendar.activeVersionKey,
          versions: publicVersions,
          events,
        },
        meta: {
          total: events.length,
          filters: normalizedFilters,
          warnings: calendar.warnings || [],
        },
      }, { cacheable: true });
    } catch {
      sendJson(response, 500, errorBody("INTERNAL_ERROR", "活动日历暂时不可用"));
    }
  };
}

export default createEventsHandler();
