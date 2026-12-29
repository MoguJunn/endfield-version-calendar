const source = 'https://i0.hdslb.com/bfs/new_dyn/bdf3900140a9bc743b9cc019b5f752041265652806.jpg';
const start = '2027-01-07T12:00:00+08:00';
const rerunStart = '2027-01-22T12:00:00+08:00';
const rerunEnd = '2027-02-12T11:59:00+08:00';
const secondStart = '2027-01-28T12:00:00+08:00';
export const warfarinEnd = '2027-01-28T11:59:00+08:00';
// 仅用于画时间轴。理智补给 2 月 11 日结束，按相隔一周暂估，维护时刻未公布。
export const estimatedVersionNineEnd = '2027-02-18T06:00:00+08:00';

const pools = [
  { id: 'warfarin', poolId: 'special_manual_limited_pool_ltmrjh_20270107_155g2p', category: 'operator',
    name: '罗德岛的血脉', up: '华法琳', start, end: warfarinEnd, color: '#972336' },
  { id: 'beacon', poolId: 'weaponbox_manual_weapon_pool_42rxsl_20270107_1x8509', category: 'arsenal',
    name: '引航申领', up: '赤红道标', start, endLabel: '从「罗德岛的血脉」起算，第 3 次特许寻访结束时', color: '#812237' },
  { id: 'zhuang', poolId: 'joint_manual_extra_pool_13i0jf_20270122_1ycpdf', category: 'operator',
    name: '枝上青霆', up: '庄方宜', start: rerunStart, end: rerunEnd, rerun: true, color: '#246656' },
  { id: 'boat', poolId: 'joint_manual_extra_pool_6cxvd0_20270122_yot8ie', category: 'arsenal',
    name: '行霆申领', up: '孤舟', start: rerunStart, end: rerunEnd, rerun: true, color: '#50652d' },
  { id: 'namtch', poolId: 'special_manual_limited_pool_1b4fed_20270128_l6at7z', category: 'operator',
    name: '金绒花的传唱', up: '南契', start: secondStart, endLabel: '下次版本更新维护前', color: '#975615' },
  { id: 'thunder', poolId: 'weaponbox_manual_weapon_pool_1jab74_20270128_1pj8c7', category: 'arsenal',
    name: '粲然申领', up: '惊雷', start: secondStart, endLabel: '从「金绒花的传唱」起算，第 3 次特许寻访结束时', color: '#71531f' },
];

const events = pools.map(({ id, poolId, category, name, up, start: opens, end, endLabel, color, rerun }) => {
  const operator = category === 'operator';
  const suffix = rerun ? `重构${operator ? '寻访' : '申领'} · 第1期` : operator ? '特许寻访' : '';
  return {
    id: `pale-pool-${id}`, poolId, category, title: `「${name}」${suffix}`,
    start: opens, end: end ?? null, endLabel, color,
    poolKind: rerun ? 'reconstruction' : 'standard', extraSeriesPhase: rerun ? 1 : null,
    visual: rerun ? 'reconstruction' : category, symbol: operator ? '访' : '武',
    image: `./assets/events/pale-pool-${id}.webp`,
    description: `六星${operator ? '干员' : '武器'}「${up}」获取概率提升。${endLabel ? `截止至${endLabel}。` : ''}`,
    sourceNote: `${opens === start ? '版本更新后开启，开服时刻暂按主站日程显示。' : ''}2.0 版本官方前瞻 ${source}`,
  };
});

export const versionNine = Object.freeze({
  versionKey: 'version-9', versionNumber: '9', title: '苍白的终结者', revision: 1,
  startsAt: start, endsAt: estimatedVersionNineEnd,
  content: { activitiesComplete: false, events }, pools: [], poolNames: {},
  sourceMeta: { source, author: '明日方舟：终末地官方' },
});
