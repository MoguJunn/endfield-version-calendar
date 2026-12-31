# 公开活动 API

日历站提供只读、免密且允许跨域调用的公开活动接口。接口返回日历页面使用的最终合并数据，包括人工整理活动、主站版本快照、角色寻访和武库申领。

生产端点：

```text
GET https://ef-cal.mogujun.icu/api/v1/events
```

在线阅读：[独立接口说明页面](../api-docs.html)

机器可读契约：[OpenAPI 3.1](../openapi.json)

数据维护、来源核对与近期修改说明：[维护说明](./MAINTENANCE.md)

## 快速调用

```bash
curl "https://ef-cal.mogujun.icu/api/v1/events?version=9&lang=ja&poolKind=reconstruction&extraSeriesPhase=1"
```

```js
const response = await fetch(
  "https://ef-cal.mogujun.icu/api/v1/events?version=9&category=operator,arsenal&lang=ko",
);
const payload = await response.json();

if (!payload.success) throw new Error(payload.error.message);
for (const event of payload.data.events) {
  console.log(event.title, event.statusLabel, event.original?.title);
}
```

接口不使用 Cookie 或 API Key，并返回 `Access-Control-Allow-Origin: *`，因此浏览器、服务端程序和命令行工具均可直接调用。

## 查询参数

| 参数 | 默认值 | 说明 |
| --- | --- | --- |
| `lang` | 省略即简中 | 返回指定语言的展示文案，支持下列 14 种语言 |
| `version` | `all` | `all`、版本键（如 `version-5`）或版本号（如 `5`） |
| `category` | `all` | 逗号分隔的 `operator`、`arsenal`、`permanent`、`limited`、`update` |
| `poolKind` | `all` | `standard` 只选普通池，`reconstruction` 只选重构池，`all` 包括无类型的活动 |
| `extraSeriesPhase` | 不限 | 重构期次，十进制正整数，例如 `1`。未标注期次的卡池不匹配 |
| `status` | `all` | `all`、`upcoming`、`live`、`ended` |
| `from` | 无 | ISO 8601 时间；返回与 `[from, to)` 相交的事件 |
| `to` | 无 | ISO 8601 时间；返回与 `[from, to)` 相交的事件 |

`category` 可以组合，例如 `?category=operator,arsenal`。时间筛选采用区间相交语义，而不是只比较开始时间。没有确定结束时间的常驻活动会被视为持续开放；单次更新节点只在其发生时刻与查询区间相交。

各条件取交集。参数非法、重复、为空、版本不存在或 `from` 不早于 `to` 时返回 HTTP `400`。条件合法但无匹配时返回 `200` 和空事件列表。

### 指定语言

支持 `zh` 简体中文、`en` 英语、`ja` 日语、`ko` 韩语、`zh-TW` 繁体中文、`es` 西班牙语、`pt` 葡萄牙语、`fr` 法语、`de` 德语、`ru` 俄语、`it` 意大利语、`id` 印度尼西亚语、`th` 泰语、`vi` 越南语。每次请求只选一种语言。大小写不敏感，支持 `ja-JP`、`ko_KR`、`pt-BR` 等地区写法。`zh-Hant`、`zh-HK`、`zh-MO` 归为 `zh-TW`，显式 `zh-Hans` 归为 `zh`。

- 不传 `lang` 时保留原有 v1 简中响应结构，不读取 `Accept-Language`。传入 `lang=zh` 也会增加展示标签。
- `meta.filters.lang` 返回规范化代码。成功响应头 `Content-Language` 采用相同代码，简中使用 `zh-CN`。缓存应区分完整查询字符串。
- `data.versions[].title` 以及 `data.events[]` 的 `title`、`description`、`startLabel` 和 `endLabel` 随语言切换。非简中请求在对应对象的 `original` 内保留上述字段的简中原文。`related`、`sourceNote`、素材信息和错误提示保留原文。
- 所有语言沿用国服时间和 `Asia/Shanghai` 时区。用 `id`、`versionKey`、`poolId` 关联记录，用 `category` 和 `status` 判断分类与状态。各语言的名称和摘要含非官方翻译，缺译时使用已有英文或中文原文。
- `data.versions[].sourceMeta.nameEn` 和活动的 `nameEn` 表示主站提供的英文名，不随语言改变。`activitiesComplete` 为 `false` 表示该版活动尚未收录完整，`endsAt` 可为 `null`。

## 成功响应

```json
{
  "success": true,
  "apiVersion": "1",
  "generatedAt": "2026-07-12T00:00:00.000Z",
  "timeZone": "Asia/Shanghai",
  "source": {
    "mode": "origin",
    "partial": false,
    "updatedAt": "2026-07-11T18:16:32.446Z"
  },
  "data": {
    "activeVersionKey": "version-5",
    "versions": [],
    "events": []
  },
  "meta": {
    "total": 0,
    "filters": {
      "version": "all",
      "categories": ["all"],
      "status": "all",
      "from": null,
      "to": null
    }
  }
}
```

### 数据来源状态

| `source.mode` | 含义 |
| --- | --- |
| `origin` | 主站版本快照读取成功，并与日历仓库人工活动合并 |
| `partial` | 只取得部分上游数据，缺失部分已由本地数据补齐 |
| `fallback` | 上游不可用，完整使用仓库内置版本与活动数据 |

调用方不应只根据 HTTP `200` 判断数据是否来自上游；请同时检查 `source.mode` 和 `source.partial`。

### 卡池时间与备份规则

主站公开版本快照中的 `pools`，或回退目录 `pool_catalog` 的数据库卡池记录，提供权威的 `startsAt` / `endsAt`。这些值优先于本地活动及远端 `content.events` 的时间，包含明确的 `null`：

- `endsAt: null` 保留为事件的 `end: null`。第九版「引航申领」和「粲然申领」在尚无具体截止时间时保留 `endLabel` 中的第三期特许寻访结束规则。请用 `permanent` 判断常驻，避免将这两期武库误判为常驻。
- `startsAt: null` 不使用本地日期虚构时间轴位置，该卡池暂不出现在最终事件列表。
- 时间字段缺失与明确的 `null` 不同，缺失时可使用对应活动备份值。
- 没有对应数据库卡池时，保留现有本地日历及远端活动备份规则；远端活动携带 `poolId` 不代表它就是数据库卡池记录。

浏览器恢复接口结果时保留服务端已合并的卡池时间，不再次用本地日期覆盖，也不补回服务端已排除的卡池。数据库值优先描述的是合并规则；更新可见时间仍受下方缓存机制影响。

### 事件字段

| 字段 | 说明 |
| --- | --- |
| `id` | 稳定事件 ID |
| `versionKey` | 事件所属版本键 |
| `poolId` | 对应主站卡池 ID；非卡池活动为 `null` |
| `category` | 活动分类 |
| `title` | 活动标题 |
| `shortName` | 指定 `lang` 时返回的短标题，可用于紧凑布局 |
| `categoryLabel` / `statusLabel` | 指定 `lang` 时返回的分类及状态显示名 |
| `original` | 非简中请求的原始中文文案，包含 `title`、`description`、`startLabel` 和 `endLabel` |
| `related` | 配套签到、作战演练等关联内容 |
| `start` / `end` | ISO 8601 时间；未知或开放式结束为 `null` |
| `status` | `upcoming`、`live` 或 `ended` |
| `startUnknown` | `start` 是否仅为时间轴定位锚点 |
| `startLabel` / `endLabel` | 未确定或相对时间的展示说明 |
| `permanent` | 是否为常驻内容 |
| `milestone` | 是否为单次更新节点 |
| `overlayFor` | 更新节点所依附的活动 ID |
| `image` | 可直接访问的绝对图片 URL，或 `null` |
| `color` / `eventInk` | 时间轴背景色与建议文字色 |
| `description` | 活动说明 |
| `sourceNote` | 数据来源或不确定性说明 |

排轨位置、浏览器 `Date` 对象和数据库管理字段不会公开。

`poolKind` 用于区分普通卡池（`standard`）和重构卡池（`reconstruction`），非卡池为 `null`；重构池继续使用 `operator` / `arsenal` 分类。正式 ID 替换手动 ID 后，按类别、名称与开池日期唯一匹配的日程会合并，并返回正式 `poolId`。

`extraSeriesPhase` 为后台维护的重构系列期次（正整数或 `null`），标题同时显示“重构寻访 · 第N期”或“重构申领 · 第N期”。未维护期次时不会推算序号；旧第六版离线备份保留第一期标注。

`displayEnd` 为可空的 ISO 8601 时间，仅限制常驻活动条的绘制范围。它通常指向下一版本分割线，不代表游戏内容关闭，不参与 `status` 或时间范围筛选；真实结束时间仍以 `end` 为准。

## 错误响应

```json
{
  "success": false,
  "apiVersion": "1",
  "error": {
    "code": "INVALID_QUERY",
    "message": "查询参数无效",
    "details": [{ "parameter": "poolKind", "code": "INVALID_POOL_KIND", "message": "poolKind 必须是 all、standard 或 reconstruction", "value": "limited" }]
  }
}
```

| HTTP 状态 | 场景 |
| --- | --- |
| `400` | 查询参数非法 |
| `405` | 使用了 GET、OPTIONS 之外的方法 |
| `429` | 同一客户端在限速窗口内请求过多 |
| `500` | 服务端发生无法通过本地数据恢复的错误 |

语言、卡池类型和重构期次校验失败时，`error.details[].code` 分别为 `INVALID_LANGUAGE`、`INVALID_POOL_KIND` 和 `INVALID_SERIES_PHASE`。空值和重复参数分别为 `EMPTY_PARAMETER` 和 `DUPLICATE_PARAMETER`。

上游主站超时或暂时不可用时，接口会尝试使用仓库内置数据并通过 `source.mode` 告知调用方。

## 请求频率限制

接口默认按客户端 IP 提供每 60 秒 60 次函数请求的基础保护。超过限额时返回 HTTP `429`、错误代码 `RATE_LIMITED`，并通过 `Retry-After` 告知建议等待秒数：

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 42
RateLimit-Limit: 60
RateLimit-Remaining: 0
Cache-Control: no-store
```

跨域预检 `OPTIONS` 不占用额度。由 ESA 或 Vercel CDN 直接命中的缓存响应通常不会进入函数，因此也不会消耗函数内额度。当前限制在每个 Vercel 函数实例内独立计数，主要用于抑制单实例突发请求，并不是跨全部实例的严格全局配额。

部署方可通过 `CALENDAR_API_RATE_LIMIT_WINDOW_MS`（限速窗口毫秒数）和 `CALENDAR_API_RATE_LIMIT_MAX`（窗口内最多请求数）调整默认值。

## 缓存与实时状态

接口允许共享 CDN 缓存 60 秒，并允许在后台重新验证期间短暂使用旧响应：

```http
Cache-Control: public, max-age=0, s-maxage=60, stale-while-revalidate=300
```

共享缓存可保留响应 60 秒，并在后台重新验证期间额外使用最多 300 秒的旧响应，响应中的 `status` 也可能随旧响应延迟；主站公开接口自身缓存还可能延迟卡池时间更新。需要在临界秒级判断状态的调用方，应使用已取得的事件时间字段重新计算；这不会让尚未取得的新日程提前生效。

已打开的日历页面会根据现有日程计算状态与倒计时，但不会定时重拉日程；更新后需刷新页面重新请求。现有请求失败回退链路保留，不另发请求绕过缓存。

所有错误响应（包括 `400`、`405`、`429` 和 `500`）均使用 `no-store`，避免 CDN 缓存临时错误或限速结果。

## 数据来源与免责声明

规范版本与卡池信息来自抽卡主站公开接口。Version 5「向渊行」依据官方版本日历，并保留早期社区时间轴参考；Version 6「雪凇幽梦」依据官方版本日历、罗德岛蜜饼工坊时间轴（Ver 26.08.29b）及后续官方活动动态核对。天地墨显、10 月理智补给与幽影刻形／刻影的正文、时间依据和三张海报原图见 [官方来源记录](../assets/events/OFFICIAL_SOURCES.md)。

当前记录区分 2026 年 10 月 15 日 06:00 开始维护与 12:00 开启新版本；“维护前结束”不能填成版本开启时间，活动自身明确的截止时间也不统一替换为维护时间。来源核对按 2026-10-07 记录，已确认官方账号身份与已列活动，但不表示完成历史动态全量核验。

接口是社区维护的非官方服务，与鹰角网络、峘形山工作室及相关权利方不存在隶属、授权或背书关系。素材权利与原始日历链接见 [第三方声明](../THIRD_PARTY_NOTICES.md)。

若接口内容与官方公告或游戏内显示不一致，请以官方信息为准。调用方展示数据时应保留适当的非官方说明和来源信息。
