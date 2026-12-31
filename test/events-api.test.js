import test from "node:test";
import assert from "node:assert/strict";

import { createEventsHandler } from "../api/v1/events.js";
import { createMemoryRateLimiter } from "../api/_lib/rate-limit.js";
import { fallbackVersions } from "../lib/calendar-core.js";
import { languages } from "../lib/messages.js";

const fixtureCalendar = {
  source: { mode: "origin", partial: false, updatedAt: null },
  activeVersionKey: "version-1",
  warnings: [],
  versions: [{
    versionKey: "version-1", versionNumber: "1", title: "测试版本",
    startsAt: "2026-01-01T00:00:00Z", endsAt: "2026-01-21T00:00:00Z",
    content: { activitiesComplete: true, events: [
      { id: "live", category: "limited", title: "进行中", start: "2026-01-10T00:00:00Z", end: "2026-01-20T00:00:00Z", image: "./assets/live.png", user_id: "private-user", description: "" },
      { id: "future", category: "operator", title: "将来", start: "2026-01-18T00:00:00Z", end: "2026-01-20T00:00:00Z", description: "" },
    ] },
    pools: [], poolNames: {},
  }],
};

function createResponse() {
  const headers = new Map();
  return {
    statusCode: 200,
    body: "",
    setHeader(name, value) { headers.set(name.toLowerCase(), value); },
    getHeader(name) { return headers.get(name.toLowerCase()); },
    end(value = "") { this.body = value; },
  };
}

function makeHandler(overrides = {}) {
  return createEventsHandler({
    loadCalendarImpl: async () => fixtureCalendar,
    now: () => new Date("2026-01-15T00:00:00Z"),
    ...overrides,
  });
}

test("OPTIONS 返回 CORS 预检响应且不读取数据", async () => {
  let called = false;
  const handler = makeHandler({ loadCalendarImpl: async () => { called = true; return fixtureCalendar; } });
  const response = createResponse();
  await handler({ method: "OPTIONS", url: "/api/v1/events" }, response);
  assert.equal(response.statusCode, 204);
  assert.equal(response.getHeader("access-control-allow-origin"), "*");
  assert.equal(called, false);
});

test("非 GET 方法返回结构化 405", async () => {
  const response = createResponse();
  await makeHandler()({ method: "POST", url: "/api/v1/events" }, response);
  assert.equal(response.statusCode, 405);
  assert.equal(response.getHeader("allow"), "GET, OPTIONS");
  assert.equal(JSON.parse(response.body).error.code, "METHOD_NOT_ALLOWED");
});

test("无效查询返回含字段详情的 400", async () => {
  const response = createResponse();
  await makeHandler()({ method: "GET", url: "/api/v1/events?category=bad&from=2026-01-01" }, response);
  const body = JSON.parse(response.body);
  assert.equal(response.statusCode, 400);
  assert.equal(body.error.code, "INVALID_QUERY");
  assert.deepEqual(body.error.details.map((detail) => detail.parameter), ["category", "from"]);
});

test("GET 支持版本、分类、状态和时间范围筛选", async () => {
  const response = createResponse();
  await makeHandler()({ method: "GET", url: "/api/v1/events?version=1&category=limited&status=live&from=2026-01-12T00%3A00%3A00Z&to=2026-01-16T00%3A00%3A00Z" }, response);
  const body = JSON.parse(response.body);
  assert.equal(response.statusCode, 200);
  assert.equal(response.getHeader("cache-control"), "public, max-age=0, s-maxage=60, stale-while-revalidate=300");
  assert.equal(body.success, true);
  assert.equal(body.apiVersion, "1");
  assert.equal(body.timeZone, "Asia/Shanghai");
  assert.equal(body.meta.filters.version, "version-1");
  assert.equal(body.meta.total, 1);
  assert.equal(body.data.events[0].id, "live");
  assert.equal(body.data.events[0].status, "live");
  assert.equal(body.data.events[0].versionKey, "version-1");
  assert.equal(body.data.events[0].image, "https://ef-cal.mogujun.icu/assets/live.png");
  assert.equal(JSON.stringify(body).includes("private-user"), false);
});

test("本地开发接口使用 HTTP 生成同源活动图片地址", async () => {
  const response = createResponse();
  await makeHandler()({
    method: "GET",
    url: "/api/v1/events?version=1&category=limited",
    headers: { host: "127.0.0.1:4178" },
  }, response);
  const body = JSON.parse(response.body);
  assert.equal(response.statusCode, 200);
  assert.equal(body.data.events[0].image, "http://127.0.0.1:4178/assets/live.png");
});

test("默认 all 与逗号分类返回稳定 v1 数据结构", async () => {
  const response = createResponse();
  await makeHandler()({ method: "GET", url: "/api/v1/events?category=limited,operator", headers: {} }, response);
  const body = JSON.parse(response.body);
  assert.equal(response.statusCode, 200);
  assert.equal(body.data.activeVersionKey, "version-1");
  assert.equal(body.data.events.length, 2);
  assert.deepEqual(body.meta.filters.categories, ["limited", "operator"]);
  assert.equal(body.source.mode, "origin");
});

const bundledHandler = () => makeHandler({
  loadCalendarImpl: async () => ({ ...fixtureCalendar, versions: fallbackVersions }),
  now: () => new Date("2027-01-10T00:00:00+08:00"),
});

async function query(handler, params, status = 200) {
  const response = createResponse();
  await handler({ method: "GET", url: `/api/v1/events?${params}`, headers: { "accept-language": "ko-KR" } }, response);
  assert.equal(response.statusCode, status, params);
  return { ...JSON.parse(response.body), response };
}

test("不指定语言保留中文 v1 响应，14 种语言仅改变展示字段", async () => {
  const handler = bundledHandler();
  const baseline = await query(handler, "");
  assert.equal(baseline.response.getHeader("content-language"), "zh-CN");
  assert.equal(baseline.data.versions.at(-1).title, "苍白的终结者");
  assert.deepEqual(baseline.meta.filters, { version: "all", categories: ["all"], status: "all", from: null, to: null });
  assert.ok(!("shortName" in baseline.data.events[0]));
  for (const lang of Object.keys(languages)) {
    const { data, meta, response } = await query(handler, `lang=${lang}`);
    assert.equal(response.getHeader("content-language"), lang === "zh" ? "zh-CN" : lang);
    assert.equal(meta.filters.lang, lang);
    assert.equal(meta.total, baseline.meta.total);
    for (const [i, event] of data.events.entries()) {
      const source = baseline.data.events[i];
      const { title, description, startLabel, endLabel } = source;
      assert.ok(event.title && event.shortName && event.categoryLabel && event.statusLabel, `${lang} ${event.id}`);
      assert.deepEqual(event.original, lang === "zh" ? undefined : { title, description, startLabel, endLabel });
      for (const key of Object.keys(source)) {
        if (!["title", "description", "startLabel", "endLabel"].includes(key)) assert.deepEqual(event[key], source[key], key);
      }
    }
    assert.deepEqual(data.versions.at(-1).original, lang === "zh" ? undefined : { title: "苍白的终结者" });
  }
  assert.deepEqual((await query(handler, "")).data, baseline.data);
});

test("地区码与版本、分类、状态、卡池期次和时间范围组合查询", async () => {
  const handler = bundledHandler();
  const ja = await query(handler, "version=9&lang=ja-JP&category=operator&poolKind=reconstruction&extraSeriesPhase=1&status=upcoming&from=2027-02-01T00:00:00Z&to=2027-02-02T00:00:00Z");
  assert.equal(ja.meta.filters.lang, "ja");
  assert.equal(ja.meta.filters.extraSeriesPhase, 1);
  assert.equal(ja.meta.filters.poolKind, "reconstruction");
  assert.equal(ja.data.versions[0].title, "蒼白の終焉");
  assert.deepEqual(ja.data.events.map(e => e.id), ["pale-pool-zhuang"]);
  assert.match(ja.data.events[0].title, /#1/);
  assert.equal(ja.data.events[0].statusLabel, "開催予定");
  const ko = await query(handler, "version=version-9&lang=ko_KR&poolKind=standard&category=arsenal");
  assert.equal(ko.data.versions[0].title, "창백의 종말");
  assert.equal(ko.meta.total, 2);
  for (const event of ko.data.events) {
    assert.equal(event.end, null);
    assert.match(event.endLabel, /3번째/);
    assert.match(event.original.endLabel, /第 3 次特许寻访/);
  }
  assert.equal((await query(handler, "lang=zh-Hant-HK&version=9")).data.versions[0].title, "蒼白的終結者");
  assert.equal((await query(handler, "version=9&extraSeriesPhase=2")).meta.total, 0);
  assert.equal((await query(handler, "version=9&lang=en-US")).data.versions[0].title, "The Pallid's End");
});

test("单查后续版本时保留跨版武库轮换说明，正式日期优先", async () => {
  const pool = { poolId: "weaponbox_1_8_1", name: "引航申领", type: "arsenal", startsAt: "2027-01-07T04:00:00Z", endsAt: null };
  const version = { versionKey: "version-10", versionNumber: "10", title: "M3与Maze（白日梦）", startsAt: "2027-02-18T12:00:00+08:00", endsAt: null, pools: [pool] };
  const handler = makeHandler({ loadCalendarImpl: async () => ({ ...fixtureCalendar, versions: [version] }) });
  for (const [lang, text] of [["zh", /第 3 次/], ["en", /third Chartered/], ["ko", /3번째/]]) {
    const { data } = await query(handler, `version=10&lang=${lang}`);
    assert.equal(data.versions[0].endsAt, null);
    assert.equal(data.events[0].end, null);
    assert.equal(data.events[0].permanent, false);
    assert.match(data.events[0].endLabel, text);
  }
  pool.endsAt = "2027-03-10T04:00:00Z";
  const { data } = await query(handler, "version=10&lang=en");
  assert.equal(data.events[0].end, pool.endsAt);
  assert.equal(data.events[0].endLabel, null);
});

test("译文缺失时保留原文，中文对照不含内部属性", async () => {
  const handler = makeHandler({ loadCalendarImpl: async () => ({ ...fixtureCalendar, versions: [{
    ...fixtureCalendar.versions[0], versionKey: "version-99", versionNumber: "99",
    content: { events: [{ ...fixtureCalendar.versions[0].content.events[0], description: "待翻译" }] },
  }] }) });
  const { data } = await query(handler, "lang=fr");
  assert.equal(data.versions[0].title, "测试版本");
  assert.equal(data.events[0].title, "进行中");
  assert.equal(data.events[0].description, "待翻译");
  assert.doesNotMatch(JSON.stringify(data), /private-user|startDate|lane/);
});

test("非法语言、卡池类型和期次在访问上游前返回不可缓存的 400", async () => {
  let reads = 0;
  const handler = makeHandler({ loadCalendarImpl: async () => { reads++; return fixtureCalendar; } });
  for (const [params, code] of [
    ["lang=xx", "INVALID_LANGUAGE"], ["lang=ja-", "INVALID_LANGUAGE"], ["lang=zh,ko", "INVALID_LANGUAGE"],
    ["lang=", "EMPTY_PARAMETER"], ["lang=en&lang=ja", "DUPLICATE_PARAMETER"], ["poolKind=limited", "INVALID_POOL_KIND"],
    ["extraSeriesPhase=0", "INVALID_SERIES_PHASE"], ["extraSeriesPhase=1.5", "INVALID_SERIES_PHASE"],
    ["extraSeriesPhase=9007199254740992", "INVALID_SERIES_PHASE"],
  ]) {
    const { error, response } = await query(handler, params, 400);
    assert.equal(error.details[0].code, code);
    assert.equal(response.getHeader("cache-control"), "no-store");
  }
  assert.equal(reads, 0);
});

test("不存在的版本返回结构化 400", async () => {
  const response = createResponse();
  await makeHandler()({ method: "GET", url: "/api/v1/events?version=99" }, response);
  const body = JSON.parse(response.body);
  assert.equal(response.statusCode, 400);
  assert.equal(body.error.details[0].code, "UNKNOWN_VERSION");
});

test("不可恢复的服务错误返回稳定 500 且不泄露堆栈", async () => {
  const response = createResponse();
  await makeHandler({ loadCalendarImpl: async () => { throw new Error("upstream secret"); } })(
    { method: "GET", url: "/api/v1/events", headers: {} },
    response,
  );
  const body = JSON.parse(response.body);
  assert.equal(response.statusCode, 500);
  assert.equal(body.success, false);
  assert.equal(body.error.code, "INTERNAL_ERROR");
  assert.equal(JSON.stringify(body).includes("stack"), false);
});

test("同一 IP 超出限额后返回 429 和重试提示", async () => {
  const handler = makeHandler({
    rateLimiter: createMemoryRateLimiter({ windowMs: 60_000, max: 2 }),
  });
  const request = {
    method: "GET",
    url: "/api/v1/events",
    headers: { "x-forwarded-for": "203.0.113.8" },
  };

  const first = createResponse();
  const second = createResponse();
  const third = createResponse();
  await handler(request, first);
  await handler(request, second);
  await handler(request, third);

  assert.equal(first.statusCode, 200);
  assert.equal(first.getHeader("ratelimit-limit"), undefined);
  assert.equal(second.statusCode, 200);
  assert.equal(third.statusCode, 429);
  assert.equal(third.getHeader("ratelimit-limit"), "2");
  assert.equal(third.getHeader("ratelimit-remaining"), "0");
  assert.equal(third.getHeader("retry-after"), "60");
  assert.equal(third.getHeader("cache-control"), "no-store");
  assert.equal(third.getHeader("cdn-cache-control"), "no-store");
  assert.equal(JSON.parse(third.body).error.code, "RATE_LIMITED");
});

test("OPTIONS 不占额度且不同 IP 分别计数", async () => {
  const limiter = createMemoryRateLimiter({ windowMs: 60_000, max: 1 });
  const handler = makeHandler({ rateLimiter: limiter });

  const preflight = createResponse();
  await handler({
    method: "OPTIONS",
    url: "/api/v1/events",
    headers: { "x-forwarded-for": "203.0.113.9" },
  }, preflight);

  const firstIp = createResponse();
  await handler({
    method: "GET",
    url: "/api/v1/events",
    headers: { "x-forwarded-for": "203.0.113.9" },
  }, firstIp);

  const secondIp = createResponse();
  await handler({
    method: "GET",
    url: "/api/v1/events",
    headers: { "x-forwarded-for": "203.0.113.10" },
  }, secondIp);

  assert.equal(preflight.statusCode, 204);
  assert.equal(firstIp.statusCode, 200);
  assert.equal(secondIp.statusCode, 200);
});

test("限速窗口结束后恢复额度", () => {
  let currentTime = 1_000;
  const limiter = createMemoryRateLimiter({
    windowMs: 1_000,
    max: 1,
    now: () => currentTime,
  });

  assert.equal(limiter.check("client").allowed, true);
  assert.equal(limiter.check("client").allowed, false);
  currentTime = 2_000;
  const resetResult = limiter.check("client");
  assert.equal(resetResult.allowed, true);
  assert.equal(resetResult.remaining, 0);
});
