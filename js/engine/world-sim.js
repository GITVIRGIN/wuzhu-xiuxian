import {
  REALMS,
  REGIONS,
  SECTS,
  INNATE_FATES,
  BREAKTHROUGH_FATES,
  getRegionSite,
} from '../data/world.js';
import { ITEMS, SKILLS, getItemById, getSkillById } from '../data/items-skills.js';
import { ALCHEMY_RECIPES } from '../data/affixes.js';
import { ENEMIES, pickEnemyForRegion } from '../data/enemies.js';
import { ADVENTURE_EVENTS, MONTHLY_RUMORS, AUCTION_LOTS } from '../data/events.js';
import { MORTAL_EVENTS } from '../data/mortal-journey.js';
import {
  getDateLabel,
  getRealmLabel,
  getBiguStatus,
  computeDerivedStats,
  clampPlayerVitals,
  addChronicle,
  addItem,
  removeItem,
  getItemQty,
  learnSkill,
  grantSectRankManuals,
  checkSkillAptitude,
  randInt,
  pickRandom,
  ensureV2State,
} from './state.js';
import { tickCavePlots, getCaveArrayInfo } from './cave.js';
import { ascendFromMortal, useRecommendTokenToAscend, advanceMortalOmen } from './mortal.js';
import { maybeTriggerWorldCrisis, getActiveSecretRealm } from './crisis.js';
import { applySectTalentPlacement, getSectStipendMultiplier } from './sect-talent.js';

const DAYS_PER_MONTH = 30;
const DEBT_CLEAR_COST = {
  incense: 2,
  contrib: 20,
  money: 80,
};

function getRegion(regionId) {
  return REGIONS.find((region) => region.id === regionId) || REGIONS[0];
}

function getSect(sectId) {
  return SECTS.find((sect) => sect.id === sectId) || null;
}

function cloneData(data) {
  return JSON.parse(JSON.stringify(data));
}

function normalizeClock(state) {
  if (!state.clock) {
    state.clock = { year: 1644, month: 3, day: 1, totalMonths: 0, totalDays: 0 };
  }
  if (!Number.isFinite(Number(state.clock.totalMonths))) state.clock.totalMonths = 0;
  if (!Number.isFinite(Number(state.clock.totalDays))) state.clock.totalDays = 0;
  if (!Number.isFinite(Number(state.clock.day))) state.clock.day = 1;
  if (!Number.isFinite(Number(state.clock.month))) state.clock.month = 1;
  if (!Number.isFinite(Number(state.clock.year))) state.clock.year = 1644;
}

function pushMonthEvent(state, events, type, tag, text, extra = {}) {
  if (!text) return null;
  const entry = { type, tag, text, ...extra };
  events.push(entry);
  if (tag) addChronicle(state, tag, text);
  return entry;
}

function scaleNpcStats(npc, factor) {
  npc.hpMax = Math.max(1, Math.round((Number(npc.hpMax) || 1) * factor));
  npc.atk = Math.max(1, Math.round((Number(npc.atk) || 1) * factor));
  npc.def = Math.max(0, Math.round((Number(npc.def) || 0) * factor));
  npc.spd = Math.max(1, Math.round((Number(npc.spd) || 1) * (1 + (factor - 1) * 0.5)));
}

function setNpcRealmStats(npc, realmIdx) {
  const realm = REALMS[realmIdx];
  if (!realm) return;
  const hpFactor = 0.9 + Math.random() * 0.24;
  const statFactor = 0.92 + Math.random() * 0.2;
  npc.hpMax = Math.round(realm.hpBase * hpFactor);
  npc.atk = Math.round(realm.atkBase * statFactor);
  npc.def = Math.round(realm.defBase * statFactor);
  npc.spd = Math.round(realm.spdBase * statFactor);
}

function evolveNpcCultivation(npc) {
  const realm = REALMS[npc.realmIdx] || REALMS[0];
  const stageNames = realm.stageNames || ['初期', '中期', '后期'];
  const stageIdx = Math.max(0, Math.min(stageNames.length - 1, Number(npc.stageIdx) || 0));
  const need = Number((realm.expNeed && realm.expNeed[stageIdx]) || 100);
  const gain = randInt(12, 26) + (Number(npc.realmIdx) || 0) * 8;
  npc.exp = (Number(npc.exp) || 0) + gain;

  if (npc.exp < need) return { broke: false, gain };
  npc.exp -= need;

  if (stageIdx < stageNames.length - 1) {
    npc.stageIdx = stageIdx + 1;
    scaleNpcStats(npc, 1.06);
    return { broke: true, major: false, gain };
  }

  if ((Number(npc.realmIdx) || 0) < REALMS.length - 1) {
    npc.realmIdx = (Number(npc.realmIdx) || 0) + 1;
    npc.stageIdx = 0;
    setNpcRealmStats(npc, npc.realmIdx);
    return { broke: true, major: true, gain };
  }

  npc.stageIdx = stageNames.length - 1;
  npc.exp = Math.min(npc.exp, need);
  return { broke: false, gain };
}

function moveNpcRandomly(npc) {
  const current = getRegion(npc.regionId);
  const maxAllowed = Math.max(1, Number(npc.realmIdx) || 0);
  let candidates = REGIONS.filter(
    (region) => region.id !== current.id && Number(region.minRealm) <= maxAllowed,
  );
  if (candidates.length === 0) {
    candidates = REGIONS.filter((region) => region.id !== current.id);
  }
  const next = pickRandom(candidates);
  if (next) npc.regionId = next.id;
  return next;
}

function runNpcSocialEvent(state, events, npc, aliveNpcs) {
  const region = getRegion(npc.regionId);
  const others = aliveNpcs.filter((item) => item.id !== npc.id);
  const other = pickRandom(others);
  const roll = Math.random();

  if (roll < 0.38 && other) {
    const npcPower = (Number(npc.atk) || 1) + (Number(npc.hpMax) || 1) * 0.1;
    const otherPower = (Number(other.atk) || 1) + (Number(other.hpMax) || 1) * 0.1;
    const winner = npcPower >= otherPower ? npc : other;
    const loser = winner === npc ? other : npc;
    npc.affinity = Math.min(100, (Number(npc.affinity) || 0) + 2);
    other.affinity = Math.min(100, (Number(other.affinity) || 0) + 2);
    return pushMonthEvent(
      state,
      events,
      'npc',
      '人物',
      `${npc.name}与${other.name}在${region.shortName}切磋，${winner.name}占了上风，${loser.name}收手认负。`,
    );
  }

  if (roll < 0.72 && other) {
    npc.affinity = Math.min(100, (Number(npc.affinity) || 0) + 3);
    other.affinity = Math.min(100, (Number(other.affinity) || 0) + 3);
    return pushMonthEvent(
      state,
      events,
      'npc',
      '人物',
      `${npc.name}在${region.shortName}与${other.name}谈得投机，互相留了住处。`,
    );
  }

  const foundMoney = randInt(8, 36) + (Number(npc.realmIdx) || 0) * 6;
  npc.money = (Number(npc.money) || 0) + foundMoney;
  return pushMonthEvent(
    state,
    events,
    'npc',
    '人物',
    `${npc.name}在${region.name}翻出一处旧窖，摸到${foundMoney}文旧钱。`,
  );
}

function runNpcEvolution(state, events) {
  if (!Array.isArray(state.npcs)) return;
  const aliveNpcs = state.npcs.filter((npc) => npc && npc.alive !== false);
  for (const npc of aliveNpcs) {
    if (Math.random() < 0.35) moveNpcRandomly(npc);
    if (Math.random() < 0.3) evolveNpcCultivation(npc);
  }
  for (const npc of aliveNpcs) {
    if (Math.random() < 0.2) runNpcSocialEvent(state, events, npc, aliveNpcs);
  }
}

function fillRumorTemplate(template, state) {
  const aliveNpcs = (state.npcs || []).filter((npc) => npc && npc.alive !== false);
  const npc = pickRandom(aliveNpcs);
  const region = pickRandom(REGIONS);
  const sect = pickRandom(SECTS);
  const maxRealm = Math.min(REALMS.length - 1, Math.max(1, Number(state.player.realmIdx) || 0) + 1);
  const realm = REALMS[randInt(0, maxRealm)] || REALMS[0];
  return String(template)
    .replace(/\{name\}/g, npc ? npc.name : state.player.name)
    .replace(/\{region\}/g, region ? region.name : '永宁州城')
    .replace(/\{sect\}/g, sect ? sect.name : '钦天监残部')
    .replace(/\{realm\}/g, realm.name);
}

export function getSectStipend(state, sect, rankObj) {
  const player = (state && state.player) || {};
  const realmIdx = Math.max(0, Math.min(9, Number(player.realmIdx) || 0));
  const rank = rankObj
    || (sect && Array.isArray(sect.ranks)
      ? (sect.ranks.find((item) => Number(item.rank) === Number(player.sectRank || 0)) || sect.ranks[0])
      : null);
  if (!rank) return { money: 0, shards: 0, itemId: null, itemName: '', itemQty: 0 };
  const moneyMul = [1, 1.3, 1.7, 2.2, 2.8, 3.6, 4.6, 5.8, 7.2, 9.0][realmIdx] || 1;
  const talentMul = getSectStipendMultiplier(state, sect && sect.id);
  const money = Math.round((Number(rank.stipendMoney) || 80) * moneyMul * talentMul);
  const rankNum = Number(rank.rank) || 0;
  const baseShards = Number(rank.stipendShards) || 0;
  const shards = baseShards > 0
    ? baseShards + (realmIdx >= 3 ? 1 : 0) + (realmIdx >= 5 ? Math.max(1, rankNum) : 0) + (realmIdx >= 7 ? 2 : 0)
    : (realmIdx >= 3 ? 1 : 0);

  let itemId = rank.stipendItemId || 'juqi_san';
  let itemQty = Math.max(1, Number(rank.stipendItemQty) || 1);
  if (realmIdx >= 5 && rankNum >= 2) {
    itemId = 'ningyuan_dan';
    itemQty = rankNum >= 3 ? 2 : 1;
  } else if (realmIdx >= 3 && rankNum >= 1) {
    itemId = 'peiyuan_dan';
    itemQty = rankNum >= 2 ? 2 : 1;
  }
  const item = itemId ? getItemById(itemId) : null;
  return {
    money,
    shards,
    itemId,
    itemName: item ? item.name : itemId,
    itemQty,
    talentMul,
  };
}

function promoteSectRank(state) {
  const player = state.player;
  if (!player.sectId) return null;
  const sect = getSect(player.sectId);
  if (!sect || !Array.isArray(sect.ranks)) return null;
  let promoted = null;
  while (Number(player.sectRank || 0) < sect.ranks.length - 1) {
    const currentRank = Number(player.sectRank || 0);
    const next = sect.ranks.find((rank) => Number(rank.rank) === currentRank + 1)
      || sect.ranks[currentRank + 1];
    if (!next) break;
    if (Number(player.sectContrib || 0) < Number(next.contribNeed || 0)) break;
    player.sectRank = Number(next.rank);
    promoted = next;
    const sectManual = grantSectRankManuals(state);
    let recallNote = '';
    if (player.sectRank >= 1 && !player.caveRecallLearned) {
      player.caveRecallLearned = true;
      recallNote = '，并获传「归府缩地术」';
    }
    const manualNote = sectManual ? `，获传本门心法「${sectManual.name}」` : '';
    addChronicle(state, '宗门', `${player.name}在${sect.name}升为${next.name}${manualNote}${recallNote}。`);
  }
  return promoted;
}

function runMonth(state, events) {
  normalizeClock(state);
  const clock = state.clock;
  clock.day = 1;
  clock.month += 1;
  if (clock.month > 12) {
    clock.month = 1;
    clock.year += 1;
    state.player.age = (Number(state.player.age) || 20) + 1;
    state.player.lifespanUsed = (Number(state.player.lifespanUsed) || 0) + 1;
  }
  clock.totalMonths = (Number(clock.totalMonths) || 0) + 1;
  if (!state.world || typeof state.world !== 'object') state.world = {};
  if (!Array.isArray(state.world.eventsSeen)) state.world.eventsSeen = [];
  state.world.earnJobsThisMonth = 0;
  if (state.player && Number(state.player.pillToxicity) > 0) {
    state.player.pillToxicity = Math.max(0, Math.round(Number(state.player.pillToxicity) - 8));
  }

  const auctionOpen = clock.month === 3 || clock.month === 9;
  const wasOpen = Boolean(state.world.auctionOpen);
  state.world.auctionOpen = auctionOpen;
  if (auctionOpen && !wasOpen) {
    pushMonthEvent(
      state,
      events,
      'auction',
      '天下',
      '永宁半年拍卖会开张，坊间都在猜这回压轴的是什么货。',
    );
  } else if (!auctionOpen && wasOpen) {
    pushMonthEvent(
      state,
      events,
      'auction',
      '天下',
      '永宁拍卖会收了摊，拍到货的人揣着东西各回各家。',
    );
  }

  const surgeCandidates = REGIONS.filter((region) => region.id !== 'yongning');
  if (surgeCandidates.length > 0) {
    let surge = surgeCandidates[clock.totalMonths % surgeCandidates.length];
    if (surge && surge.id === state.world.errorSurgeRegionId) {
      surge = surgeCandidates[(clock.totalMonths + 1) % surgeCandidates.length];
    }
    if (surge && surge.id !== state.world.errorSurgeRegionId) {
      state.world.errorSurgeRegionId = surge.id;
      pushMonthEvent(
        state,
        events,
        'surge',
        '天下',
        `报错潮挪到了${surge.name}，那边碎箓和怪事都多起来。`,
      );
    } else if (surge) {
      state.world.errorSurgeRegionId = surge.id;
    }
  }
  state.world.errorSurgeMonth = clock.totalMonths;

  const player = state.player;
  const derived = computeDerivedStats(state);

  if (player.sectId) {
    const sect = getSect(player.sectId);
    if (sect) {
      promoteSectRank(state);
      const rank = (sect.ranks || []).find((item) => Number(item.rank) === Number(player.sectRank || 0))
        || (sect.ranks || [])[0];
      if (rank) {
        const stipend = getSectStipend(state, sect, rank);
        player.money = (Number(player.money) || 0) + stipend.money;
        player.shards = (Number(player.shards) || 0) + stipend.shards;
        if (stipend.itemId && stipend.itemQty > 0) {
          addItem(state, stipend.itemId, stipend.itemQty);
        }
        const parts = [`${stipend.money}文`];
        if (stipend.shards > 0) parts.push(`碎箓${stipend.shards}片`);
        if (stipend.itemId && stipend.itemQty > 0) parts.push(`${stipend.itemName}×${stipend.itemQty}`);
        pushMonthEvent(
          state,
          events,
          'sect',
          '宗门',
          `${sect.name}发了月俸（${rank.name}）：${parts.join('、')}。`,
        );
      }
    }
  }

  let upkeep = 0;
  for (const fateId of player.innateFates || []) {
    const fate = INNATE_FATES.find((item) => item.id === fateId);
    if (fate) upkeep += Number((fate.effects && fate.effects.upkeepMoney) || 0);
  }
  for (const fateId of player.breakthroughFates || []) {
    const fate = BREAKTHROUGH_FATES.find((item) => item.id === fateId);
    if (fate) upkeep += Number((fate.effects && fate.effects.upkeepMoney) || 0);
  }
  if (upkeep > 0) {
    if ((Number(player.money) || 0) >= upkeep) {
      player.money -= upkeep;
      pushMonthEvent(state, events, 'upkeep', '我', `本月香火与旧例开销${upkeep}文。`);
    } else {
      player.money = 0;
      player.debt = (Number(player.debt) || 0) + 1;
      pushMonthEvent(
        state,
        events,
        'upkeep',
        '我',
        `本月该交${upkeep}文香火钱，手头不够，身上多压了一层债印。`,
      );
    }
  }

  const caveInfo = getCaveArrayInfo(state);
  const regenBonus = Math.max(0, Number(caveInfo.monthlyRegenBonus) || 0);
  player.hp = Math.min(
    derived.hpMax,
    (Number(player.hp) || 0) + Math.round(derived.hpMax * 0.3) + regenBonus,
  );
  player.mp = Math.min(
    derived.mpMax,
    (Number(player.mp) || 0) + Math.round(derived.mpMax * 0.3) + regenBonus,
  );
  clampPlayerVitals(state);

  runNpcEvolution(state, events);
  promoteSectRank(state);

  const rumorCount = randInt(1, 2);
  const usedRumors = new Set();
  let guard = 0;
  while (usedRumors.size < rumorCount && guard < 20) {
    guard += 1;
    const template = pickRandom(MONTHLY_RUMORS);
    if (!template || usedRumors.has(template)) continue;
    usedRumors.add(template);
    const text = fillRumorTemplate(template, state);
    pushMonthEvent(state, events, 'rumor', '天下', text);
  }

  player.age = Number(player.age) || 20;
  player.lifespanUsed = Number(player.lifespanUsed) || 0;
  return events;
}

export function advanceMonth(state, count = 1) {
  normalizeClock(state);
  const months = Math.max(0, Math.floor(Number(count) || 0));
  const events = [];
  for (let i = 0; i < months; i += 1) {
    state.clock.totalDays = (Number(state.clock.totalDays) || 0) + DAYS_PER_MONTH;
    if (state.world && Number(state.world.crisisCooldown) > 0) {
      state.world.crisisCooldown = Math.max(0, Number(state.world.crisisCooldown) - 1);
    }
    runMonth(state, events);
    const matured = tickCavePlots(state, DAYS_PER_MONTH);
    for (const row of matured) {
      pushMonthEvent(state, events, 'cave', '洞府', row.msg);
    }
    getActiveSecretRealm(state);
  }
  clampPlayerVitals(state);
  const crisis = maybeTriggerWorldCrisis(state, 'month');
  if (crisis) events.crisis = crisis;
  return events;
}

export function estimateFoodDaysAvailable(state) {
  if (!state || !state.player) return 999;
  const player = state.player;
  const bigu = getBiguStatus(player);
  if (bigu.isFasting || bigu.dailyCost <= 0) return 999;
  let totalPoints = Math.max(0, Number(player.satiety !== undefined ? player.satiety : 85));
  let totalDays = Math.max(0, Number(player.biguDays) || 0);
  const biscuitQty = getItemQty(state, 'ration_biscuit');
  const meatQty = getItemQty(state, 'ration_meat');
  const biguQty = getItemQty(state, 'bigu_pill');
  totalPoints += biscuitQty * 35 + meatQty * 65;
  totalDays += biguQty * 15;
  return Math.floor(totalDays + totalPoints / bigu.dailyCost);
}

export function consumeSurvival(state, days) {
  if (!state || !state.player) return { note: '', starved: false, hpLost: 0, autoAte: [] };
  const player = state.player;
  const total = Math.max(0, Number(days) || 0);
  if (total <= 0) return { note: '', starved: false, hpLost: 0, autoAte: [] };
  const bigu = getBiguStatus(player);
  if (bigu.isFasting || bigu.dailyCost <= 0) {
    player.satiety = 100;
    return { note: '', starved: false, hpLost: 0, autoAte: [] };
  }

  let uncovered = total;
  const curBiguDays = Math.max(0, Number(player.biguDays) || 0);
  if (curBiguDays > 0) {
    const used = Math.min(curBiguDays, uncovered);
    player.biguDays = Math.max(0, Math.round((curBiguDays - used) * 10) / 10);
    uncovered -= used;
  }
  if (uncovered <= 0) {
    player.satiety = 100;
    return { note: '', starved: false, hpLost: 0, autoAte: [] };
  }

  let sat = player.satiety !== undefined ? Number(player.satiety) : 85;
  sat -= uncovered * bigu.dailyCost;
  const autoAte = [];
  const eatOrder = [
    { id: 'ration_biscuit', name: '杂面干粮', satiety: 35, biguDays: 0 },
    { id: 'ration_meat', name: '熏肉饼', satiety: 65, biguDays: 0 },
    { id: 'bigu_pill', name: '辟谷丹', satiety: 100, biguDays: 15 },
  ];
  while (sat < 30) {
    let ate = false;
    for (const food of eatOrder) {
      if (getItemQty(state, food.id) > 0) {
        removeItem(state, food.id, 1);
        sat = Math.min(100, sat + food.satiety);
        if (food.biguDays > 0) {
          player.biguDays = Math.max(0, (Number(player.biguDays) || 0) + food.biguDays);
        }
        autoAte.push(food.name);
        ate = true;
        break;
      }
    }
    if (!ate) break;
  }

  let starved = false;
  let hpLost = 0;
  if (sat <= 0) {
    sat = 0;
    starved = true;
    const derived = computeDerivedStats(state);
    hpLost = Math.max(4, Math.round(derived.hpMax * 0.12));
    player.hp = Math.max(1, (Number(player.hp) || 1) - hpLost);
    addChronicle(state, '我', `断了口粮饿得眼前发黑，掉了${hpLost}点气血。`);
  }
  player.satiety = Math.max(0, Math.min(100, Math.round(sat)));

  const parts = [];
  if (autoAte.length > 0) {
    const counts = {};
    for (const name of autoAte) counts[name] = (counts[name] || 0) + 1;
    parts.push(`途中啃了${Object.entries(counts).map(([k, v]) => `${k}×${v}`).join('、')}垫肚子`);
  }
  if (starved) parts.push(`断粮挨饿，气血-${hpLost}`);
  return { note: parts.join('，'), starved, hpLost, autoAte };
}

export function eatHotMeal(state) {
  if (!state || !state.player) return { ok: false, msg: '没有可用的角色存档。' };
  ensureV2State(state);
  const player = state.player;
  const bigu = getBiguStatus(player);
  if (bigu.isFasting) {
    return { ok: false, msg: '你已辟谷，五谷烟火进不进嘴都无碍。' };
  }
  const derived = computeDerivedStats(state);
  const curSat = player.satiety !== undefined ? Number(player.satiety) : 85;
  if (curSat >= 98 && (Number(player.hp) || 0) >= derived.hpMax) {
    return { ok: false, msg: '肚皮滚圆，吃不下第二碗了。' };
  }
  const money = Number(player.money) || 0;
  if (money >= 12) {
    const hpAdd = Math.max(15, Math.round(derived.hpMax * 0.1));
    player.money = money - 12;
    player.satiety = Math.min(100, curSat + 55);
    player.hp = Math.min(derived.hpMax, (Number(player.hp) || 0) + hpAdd);
    clampPlayerVitals(state);
    const msg = `花12文在摊上扒了碗热汤面，额头冒出微汗，饱腹+55，气血+${hpAdd}。`;
    addChronicle(state, '我', msg);
    return { ok: true, free: false, cost: 12, msg, satiety: player.satiety, hp: player.hp };
  }
  if (curSat < 35) {
    consumeDays(state, 1);
    player.satiety = Math.min(100, Math.max(player.satiety, curSat) + 35);
    player.hp = Math.min(derived.hpMax, (Number(player.hp) || 0) + 5);
    clampPlayerVitals(state);
    const msg = '兜里摸不出十二个铜板，只好去庙门口讨了碗稀粥勉强垫肚，耗1天，饱腹+35，气血+5。';
    addChronicle(state, '我', msg);
    return { ok: true, free: true, cost: 0, msg, satiety: player.satiety, hp: player.hp };
  }
  return { ok: false, msg: '买碗热面要12文，钱袋不够。' };
}

export function selectSite(state, siteId) {
  if (!state || !state.player) return { ok: false, msg: '没有可用的角色存档。' };
  ensureV2State(state);
  const region = getRegion(state.player.regionId);
  const site = (region.sites || []).find((row) => row.id === siteId);
  if (!site) return { ok: false, msg: '这一带没有这个据点。' };
  state.player.siteId = site.id;
  return { ok: true, site, msg: `来到${region.shortName} · ${site.name}。` };
}

export function consumeDays(state, days) {
  normalizeClock(state);
  const total = Math.max(0, Math.floor(Number(days) || 0));
  if (total === 0) return { rolledMonth: 0, monthEvents: [], matured: [], survivalNote: '', starved: false };

  const clock = state.clock;
  clock.totalDays = (Number(clock.totalDays) || 0) + total;
  if (state.player && Number(state.player.injuryDays) > 0) {
    state.player.injuryDays = Math.max(0, Math.round(Number(state.player.injuryDays) - total));
  }
  const matured = tickCavePlots(state, total);

  let remaining = total;
  let rolledMonth = 0;
  const monthEvents = [];

  while (remaining > 0) {
    const daysLeft = DAYS_PER_MONTH - clock.day + 1;
    if (remaining < daysLeft) {
      clock.day += remaining;
      remaining = 0;
    } else {
      remaining -= daysLeft;
      clock.day = 1;
      rolledMonth += 1;
      runMonth(state, monthEvents);
    }
  }

  for (const row of matured) {
    pushMonthEvent(state, monthEvents, 'cave', '洞府', row.msg);
  }

  const survival = consumeSurvival(state, total);
  if (clock.day > DAYS_PER_MONTH) clock.day = DAYS_PER_MONTH;
  clampPlayerVitals(state);
  return { rolledMonth, monthEvents, matured, survivalNote: survival.note, starved: survival.starved };
}

function powerScore(unit) {
  return (Number(unit.hpMax || unit.hp) || 1) * 0.45
    + (Number(unit.atk) || 1) * 6
    + (Number(unit.def) || 0) * 3.5;
}

export function buildEncounter(state, enemy, opts = {}) {
  const player = state.player;
  const derived = computeDerivedStats(state);
  const eCopy = cloneData(enemy);
  const pScore = powerScore({ hpMax: derived.hpMax, atk: derived.atk, def: derived.def });
  const eScore = powerScore({ hpMax: eCopy.hpMax || eCopy.hp, atk: eCopy.atk, def: eCopy.def });
  const ratio = eScore / Math.max(1, pScore);

  let strengthTier = 'even';
  let strengthLabel = '旗鼓相当';
  if (player.isMortal === true && Number(eCopy.realmIdx || 0) >= 1) {
    strengthTier = 'deadly';
    strengthLabel = '非凡胎可敌';
  } else if (ratio <= 0.78) {
    strengthTier = 'easy';
    strengthLabel = '略占上风';
  } else if (ratio <= 1.25) {
    strengthTier = 'even';
    strengthLabel = '旗鼓相当';
  } else if (ratio <= 1.85) {
    strengthTier = 'hard';
    strengthLabel = '气息凶悍，远胜于你';
  } else {
    strengthTier = 'deadly';
    strengthLabel = '凶威逼人，九死一生';
  }

  const isGhost = /鬼|魂|尸|差|判官|纸|吏|雷/.test(eCopy.name || '');
  const bribeOption = opts.unavoidable
    ? null
    : (isGhost
      ? { kind: 'item', itemId: 'incense', qty: 1, label: '点一支贱柏木香绕路' }
      : { kind: 'money', amount: 15, label: '塞15文过路钱脱身' });

  return {
    id: `enc_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    enemy: eCopy,
    strengthTier,
    strengthLabel,
    ratio: Math.round(ratio * 100) / 100,
    unavoidable: Boolean(opts.unavoidable),
    isMissionTarget: Boolean(opts.isMissionTarget),
    reasonText: opts.reasonText || '',
    bribeOption,
    combatOpts: opts.combatOpts || { kind: 'wild' },
  };
}

export function checkKarmaAmbush(state) {
  if (!state || !state.player) return null;
  if (!state.world || typeof state.world !== 'object') state.world = {};
  const totalDays = Number(state.clock && state.clock.totalDays) || 0;
  const lastAmbush = Number(state.world.lastAmbushDay);
  if (Number.isFinite(lastAmbush) && totalDays - lastAmbush < 12) return null;

  const player = state.player;
  const debt = Number(player.debt) || 0;
  const enemies = Array.isArray(state.npcs)
    ? state.npcs.filter((npc) => npc && npc.alive !== false && npc.relation === '仇敌')
    : [];

  if (enemies.length > 0 && Math.random() < 0.16) {
    const npc = pickRandom(enemies);
    const realm = REALMS[Math.max(0, Math.min(REALMS.length - 1, Number(npc.realmIdx) || 0))];
    const enemy = {
      id: npc.id,
      npcId: npc.id,
      isNpc: true,
      name: npc.name,
      title: npc.title || '',
      portrait: npc.portrait,
      avatar: npc.avatar,
      realmIdx: Number(npc.realmIdx) || 0,
      stageIdx: Number(npc.stageIdx) || 0,
      hp: Number(npc.hpMax) || realm.hpBase,
      hpMax: Number(npc.hpMax) || realm.hpBase,
      mp: realm.mpBase,
      mpMax: realm.mpBase,
      atk: Number(npc.atk) || realm.atkBase,
      def: Number(npc.def) || realm.defBase,
      spd: Number(npc.spd) || realm.spdBase,
      expReward: 90 + (Number(npc.realmIdx) || 0) * 60,
      moneyReward: Math.min(180, Number(npc.money) || 40),
      shardChance: 0.3,
      dropTable: [],
      skills: [{ name: '恨意重击', mult: 1.25 }],
      intro: `${npc.name}提着兵器冷不丁堵住了去路：“上回结的怨，今儿一并了断！”`,
    };
    state.world.lastAmbushDay = totalDays;
    return buildEncounter(state, enemy, {
      unavoidable: true,
      reasonText: '仇敌寻上门，退无可退。',
      combatOpts: { kind: 'ambush', npcId: npc.id },
    });
  }

  if (debt >= 3 && Math.random() < Math.min(0.18, 0.06 + (debt - 3) * 0.03)) {
    const base = ENEMIES.find((row) => row.id === 'heishan_paper_runner')
      || ENEMIES.find((row) => row.id === 'corner_wraith')
      || ENEMIES[0];
    const pRealmIdx = Math.max(0, Math.min(REALMS.length - 1, Number(player.realmIdx) || 0));
    const pRealm = REALMS[pRealmIdx] || REALMS[0];
    const scaled = cloneData(base);
    scaled.name = '阴司追债差';
    scaled.realmIdx = pRealmIdx;
    scaled.stageIdx = 0;
    scaled.hp = Math.max(60, Math.round(pRealm.hpBase * 0.85));
    scaled.hpMax = scaled.hp;
    scaled.atk = Math.max(9, Math.round(pRealm.atkBase * 0.85));
    scaled.def = Math.max(2, Math.round(pRealm.defBase * 0.75));
    scaled.spd = Math.max(8, Math.round(pRealm.spdBase * 0.9));
    scaled.expReward = 40 + pRealmIdx * 35;
    scaled.moneyReward = 20 + pRealmIdx * 20;
    scaled.intro = `你眉梢的债印烧得生疼，${debt}层阴气引来了一只黑脸纸差，铁链拖得哗啦响。`;
    state.world.lastAmbushDay = totalDays;
    const enc = buildEncounter(state, scaled, {
      unavoidable: true,
      reasonText: `身上债印已攒到${debt}层，鬼差寻上门了。点两支柏木香能打发它走。`,
      combatOpts: { kind: 'wild' },
    });
    enc.bribeOption = { kind: 'item', itemId: 'incense', qty: 2, label: '点两支贱柏木香打发鬼差' };
    return enc;
  }

  return null;
}

export function resolveEncounterAction(state, encounter, action) {
  if (!state || !state.player || !encounter || !encounter.enemy) {
    return { ok: false, msg: '这场遭遇已经散了。' };
  }
  const derived = computeDerivedStats(state);
  const enemy = encounter.enemy;

  if (action === 'fight') {
    return { ok: true, action: 'fight', enterCombat: true, enemy, combatOpts: encounter.combatOpts || { kind: 'wild' } };
  }

  if (action === 'evade') {
    if (encounter.unavoidable) {
      return { ok: false, msg: '因果找上门，想悄悄绕开已经晚了。' };
    }
    const { survivalNote } = consumeDays(state, 1);
    const spdDiff = Number(derived.spd || 10) - Number(enemy.spd || 10);
    const hungryPenalty = derived.hungryNote ? -0.25 : 0;
    const chance = Math.max(0.28, Math.min(0.92, 0.65 + spdDiff * 0.04 + hungryPenalty));
    if (Math.random() < chance) {
      const msg = `你贴着墙根绕出二里地，甩开了${enemy.name}。${survivalNote ? `（${survivalNote}）` : ''}`;
      addChronicle(state, '我', msg);
      return { ok: true, action: 'evade', escaped: true, enterCombat: false, msg };
    }
    const msg = `绕路时踩塌了碎石，被${enemy.name}追了个正着，只能硬接！${survivalNote ? `（${survivalNote}）` : ''}`;
    return { ok: true, action: 'evade', escaped: false, enterCombat: true, enemy, combatOpts: encounter.combatOpts || { kind: 'wild' }, msg };
  }

  if (action === 'bribe') {
    if (!encounter.bribeOption) {
      return { ok: false, msg: '这回送东西不好使。' };
    }
    const opt = encounter.bribeOption;
    if (opt.kind === 'item') {
      if (getItemQty(state, opt.itemId) < opt.qty) {
        const item = getItemById(opt.itemId);
        return { ok: false, msg: `背囊里${item ? item.name : opt.itemId}不足${opt.qty}份。` };
      }
      removeItem(state, opt.itemId, opt.qty);
      const item = getItemById(opt.itemId);
      const msg = `你划燃${opt.qty}支${item ? item.name : opt.itemId}插在地上，${enemy.name}吸饱青烟，收起铁链让开了道。`;
      addChronicle(state, '我', msg);
      return { ok: true, action: 'bribe', escaped: true, enterCombat: false, msg };
    }
    if ((Number(state.player.money) || 0) < opt.amount) {
      return { ok: false, msg: `兜里不够${opt.amount}文，打发不了。` };
    }
    state.player.money -= opt.amount;
    const msg = `你丢过去${opt.amount}文铜钱，${enemy.name}啐了口唾沫，蹲下去捡钱不再拦你。`;
    addChronicle(state, '我', msg);
    return { ok: true, action: 'bribe', escaped: true, enterCombat: false, msg };
  }

  if (action === 'breakout') {
    if (!encounter.unavoidable) {
      return { ok: false, msg: '普通遇敌不必硬冲突围，直接绕道就行。' };
    }
    const hpPct = (Number(state.player.hp) || 0) / Math.max(1, derived.hpMax);
    if (hpPct < 0.25) {
      return { ok: false, msg: '气血不到二成五，强突怕是要把命丢在这儿，只能硬拼。' };
    }
    const hpLost = Math.max(1, Math.round(derived.hpMax * 0.15));
    const moneyLost = Math.min(60, Math.round((Number(state.player.money) || 0) * 0.15));
    state.player.hp = Math.max(1, (Number(state.player.hp) || 1) - hpLost);
    state.player.money = Math.max(0, (Number(state.player.money) || 0) - moneyLost);
    clampPlayerVitals(state);
    const msg = `你硬挨一记往外猛窜，丢下${moneyLost}文买命钱、损了${hpLost}点气血，总算冲出了包围。`;
    addChronicle(state, '我', msg);
    return { ok: true, action: 'breakout', escaped: true, enterCombat: false, msg };
  }

  return { ok: false, msg: '没有这个应对法子。' };
}

export function getTravelPlan(state, targetRegionId) {
  const player = (state && state.player) || {};
  const target = REGIONS.find((region) => region.id === targetRegionId);
  if (!target) return null;
  const isMortal = player.isMortal === true;
  const realmIdx = isMortal ? -1 : Math.max(0, Math.min(9, Number(player.realmIdx) || 0));
  const baseDays = Math.max(1, Number(target.travelDays) || 1);
  const baseMoney = Math.max(0, Number(target.travelCostMoney) || 0);

  let modeName = '徒步雇车';
  let days = baseDays;
  let moneyCost = baseMoney;
  let mpCost = 0;
  let ambushScale = 1;
  let desc = '沿官道雇车赶路，耗时耗钱，路途最易撞见截道妖鬼。';

  if (isMortal) {
    modeName = '徒步雇车';
    desc = '凡胎走水陆官道，按程付脚费并耗口粮。';
  } else if (realmIdx === 0) {
    modeName = '轻身赶路';
    desc = '炼气初涉，脚力比凡人轻快有限，仍须雇车花钱赶程。';
  } else if (realmIdx === 1) {
    modeName = '御风疾行';
    days = Math.max(1, Math.round(baseDays * 0.65));
    moneyCost = Math.round(baseMoney * 0.5);
    mpCost = 10;
    ambushScale = 0.7;
    desc = '借微风提速，路程与脚钱省去一截，只耗少量灵气。';
  } else if (realmIdx === 2) {
    modeName = '御剑赶路';
    days = Math.max(1, Math.round(baseDays * 0.45));
    moneyCost = Math.round(baseMoney * 0.25);
    mpCost = 14;
    ambushScale = 0.45;
    desc = '金丹御剑凌风，耗时减半，偶有高空妖禽窥伺。';
  } else if (realmIdx === 3) {
    modeName = '御剑遁空';
    days = Math.max(1, Math.round(baseDays * 0.25));
    moneyCost = 0;
    mpCost = 18;
    ambushScale = 0.25;
    desc = '具灵御剑直遁长空，不再花费凡间路费，仅耗灵气。';
  } else if (realmIdx === 4) {
    modeName = '御剑遁空';
    days = Math.max(1, Math.round(baseDays * 0.15));
    moneyCost = 0;
    mpCost = 20;
    ambushScale = 0.12;
    desc = '元婴横掠云层，一日千里，寻常小妖难以追及。';
  } else if (realmIdx === 5) {
    modeName = '缩地成寸';
    days = 1;
    moneyCost = 0;
    mpCost = 20;
    ambushScale = 0.06;
    desc = '化神已窥空间皮毛，跨州只需一日与些许灵气。';
  } else if (realmIdx === 6) {
    modeName = '缩地成寸';
    days = 0;
    moneyCost = 0;
    mpCost = 18;
    ambushScale = 0.05;
    desc = '悟道一步数十里，耗灵气瞬息而至，不废光阴。';
  } else if (realmIdx === 7 || realmIdx === 8) {
    modeName = '羽化挪移';
    days = 0;
    moneyCost = 0;
    mpCost = 14;
    ambushScale = 0;
    desc = '羽化挪移跨州，瞬息抵达，不受拦路小妖惊扰。';
  } else {
    modeName = '仙步跨州';
    days = 0;
    moneyCost = 0;
    mpCost = 10;
    ambushScale = 0;
    desc = '登仙一步跨过九州，仅耗十点灵气，瞬息即到。';
  }

  const curMoney = Math.max(0, Number(player.money) || 0);
  const curMp = Math.max(0, Number(player.mp) || 0);
  const underRealm = Number(player.realmIdx || 0) < Number(target.minRealm || 0);
  const canAffordMoney = curMoney >= moneyCost;
  const canAffordMp = mpCost <= 0 || curMp >= mpCost;

  return {
    target,
    modeName,
    days,
    moneyCost,
    mpCost,
    ambushScale,
    desc,
    underRealm,
    canAffordMoney,
    canAffordMp,
    canTravel: canAffordMoney && canAffordMp,
  };
}

export function travelToRegion(state, targetRegionId) {
  const player = state.player;
  const target = REGIONS.find((region) => region.id === targetRegionId);
  if (!target) return { ok: false, msg: '舆图上没有这个地方。' };
  if (player.regionId === target.id) return { ok: false, msg: `人已经在${target.name}了。` };
  const plan = getTravelPlan(state, target.id);
  if (!plan.canAffordMoney) {
    return { ok: false, needMoney: true, plan, msg: `去${target.name}要${plan.moneyCost}文路费，钱袋不够。` };
  }
  if (!plan.canAffordMp) {
    return { ok: false, needMp: true, plan, msg: `施展「${plan.modeName}」需要${plan.mpCost}点灵力，当前仅${Math.floor(Number(player.mp) || 0)}点，可先调息回气或服丹。` };
  }

  if (plan.moneyCost > 0) player.money = Math.max(0, (Number(player.money) || 0) - plan.moneyCost);
  if (plan.mpCost > 0) player.mp = Math.max(0, (Number(player.mp) || 0) - plan.mpCost);
  let rolledMonth = false;
  let monthEvents = [];
  let survivalNote = '';
  if (plan.days > 0) {
    const consumed = consumeDays(state, plan.days);
    rolledMonth = consumed.rolledMonth;
    monthEvents = consumed.monthEvents;
    survivalNote = consumed.survivalNote || '';
  }

  player.regionId = target.id;
  // 若当前任务指向此区域，自动落脚到对应子地点，省去来回翻找
  let landSite = getRegionSite(target.id);
  const mission = player.activeMission;
  if (mission && mission.targetRegionId === target.id && mission.targetSiteId) {
    const ms = getRegionSite(target.id, mission.targetSiteId);
    if (ms) landSite = ms;
  }
  if (landSite) player.siteId = landSite.id;

  const costParts = [];
  if (plan.moneyCost > 0) costParts.push(`${plan.moneyCost}文`);
  if (plan.mpCost > 0) costParts.push(`灵力${plan.mpCost}`);
  const timeText = plan.days > 0 ? `耗时${plan.days}天` : '瞬息而至';
  const costText = costParts.length ? `（${costParts.join(' · ')}，${timeText}）` : `（${timeText}）`;
  addChronicle(state, '我', `${player.name}${plan.modeName}赶往${target.name}${landSite ? `·${landSite.name}` : ''}${costText}。${survivalNote ? `（${survivalNote}）` : ''}`);
  clampPlayerVitals(state);

  let ambushEncounter = plan.days > 0 ? checkKarmaAmbush(state) : null;
  const skipWildAmbush = plan.ambushScale <= 0 || (player.isMortal !== true && Number(player.realmIdx || 0) >= Number(target.minRealm || 0) + 2);
  if (!ambushEncounter && !skipWildAmbush) {
    const isSurge = state.world && state.world.errorSurgeRegionId === target.id;
    const baseAmbush = isSurge ? 0.34 : (plan.underRealm ? 0.42 : 0.16);
    const ambushChance = baseAmbush * plan.ambushScale;
    if (Math.random() < ambushChance) {
      const ambushEnemy = pickEnemyForRegion(target.id, player.realmIdx, false, player.isMortal === true);
      if (ambushEnemy) {
        ambushEncounter = buildEncounter(state, ambushEnemy, {
          unavoidable: false,
          reasonText: '半道上撞见拦路的活物，打还是避全凭你自己。',
        });
      }
    }
  }

  const warning = plan.underRealm
    ? `此地凶险，推荐${getRealmLabel(target.minRealm, 0)}再来。`
    : '';
  return {
    ok: true,
    plan,
    msg: `${plan.modeName}到了${target.name}${landSite ? `·${landSite.name}` : ''}${costText}。${warning}${survivalNote ? `（${survivalNote}）` : ''}`,
    ambushEncounter,
    ambushEnemy: ambushEncounter ? ambushEncounter.enemy : null,
    underRealm: plan.underRealm,
    rolledMonth,
    monthEvents,
  };
}

export function restAndRecover(state, opts = {}) {
  const player = state && state.player;
  if (!player) return { ok: false, msg: '没有可用的角色存档。' };
  ensureV2State(state);
  const source = opts.source === 'cave' ? 'cave' : 'map';
  const days = Math.max(1, Math.round(Number(opts.days) || 3));
  const isMortal = player.isMortal === true;

  if (source === 'cave' && state.cave && state.cave.owned && player.regionId !== state.cave.regionId) {
    const caveReg = getRegion(state.cave.regionId);
    return {
      ok: false,
      awayFromCave: true,
      msg: `洞府远在【${caveReg.name}】，须先赶回或传送回洞府再行调息。`,
    };
  }

  const derived = computeDerivedStats(state);
  const curHp = Math.max(0, Number(player.hp) || 0);
  const curMp = Math.max(0, Number(player.mp) || 0);
  const hpFull = curHp >= derived.hpMax;
  const mpFull = isMortal || curMp >= derived.mpMax;
  if (hpFull && mpFull) {
    return { ok: false, msg: isMortal ? '气血已经满盈，不必再歇。' : '气血与灵力都已满盈，不必多费光阴。' };
  }

  const region = getRegion(player.regionId);
  const site = getRegionSite(region.id, player.siteId);
  let hpRatio = 0.42;
  let mpRatio = 0.50;
  let ambushChance = 0.18;
  let placeLabel = site ? site.name : region.name;

  if (source === 'cave') {
    const arrayLevel = Math.max(0, Number(state.cave && state.cave.arrayLevel) || 0);
    hpRatio = Math.min(1, 0.70 + arrayLevel * 0.06);
    mpRatio = Math.min(1, 0.80 + arrayLevel * 0.05);
    ambushChance = 0;
    placeLabel = (state.cave && state.cave.owned && state.cave.name) ? state.cave.name : '居所';
  } else if (site && site.isSafe) {
    hpRatio = 0.55;
    mpRatio = 0.65;
    ambushChance = 0;
  } else if (['xuanan', 'nantian', 'silu_ruin'].includes(region.id)) {
    ambushChance = 0.28;
  }

  const { rolledMonth, monthEvents, survivalNote } = consumeDays(state, days);
  let toxCleared = 0;
  let injuryHealed = false;
  if (source === 'cave') {
    const tBefore = Math.max(0, Math.round(Number(player.pillToxicity) || 0));
    player.pillToxicity = Math.max(0, tBefore - 10);
    toxCleared = tBefore - player.pillToxicity;
    if ((Number(player.injuryDays) || 0) > 0) {
      player.injuryDays = 0;
      injuryHealed = true;
    }
  } else if (site && site.isSafe) {
    const tBefore = Math.max(0, Math.round(Number(player.pillToxicity) || 0));
    player.pillToxicity = Math.max(0, tBefore - 6);
    toxCleared = tBefore - player.pillToxicity;
    if ((Number(player.injuryDays) || 0) > 0) {
      player.injuryDays = Math.max(0, Math.round(Number(player.injuryDays) - 5));
      if (player.injuryDays === 0) injuryHealed = true;
    }
  }
  const afterDerived = computeDerivedStats(state);
  const hpBefore = Math.max(0, Number(player.hp) || 0);
  const mpBefore = Math.max(0, Number(player.mp) || 0);
  const hpTarget = Math.min(afterDerived.hpMax, hpBefore + Math.max(1, Math.round(afterDerived.hpMax * hpRatio)));
  const mpTarget = isMortal
    ? mpBefore
    : Math.min(afterDerived.mpMax, mpBefore + Math.max(1, Math.round(afterDerived.mpMax * mpRatio)));
  player.hp = hpTarget;
  player.mp = mpTarget;
  clampPlayerVitals(state);

  const hpGain = Math.max(0, Math.round(player.hp - hpBefore));
  const mpGain = Math.max(0, Math.round(player.mp - mpBefore));

  let ambushEncounter = null;
  if (ambushChance > 0 && Math.random() < ambushChance) {
    const ambushEnemy = pickEnemyForRegion(region.id, player.realmIdx, false, isMortal);
    if (ambushEnemy) {
      ambushEncounter = buildEncounter(state, ambushEnemy, {
        unavoidable: false,
        reasonText: '野外调息时气息外散，附近游荡的活物摸了过来。',
      });
    }
  }

  const parts = [];
  if (hpGain > 0) parts.push(`气血+${hpGain}`);
  if (!isMortal && mpGain > 0) parts.push(`灵力+${mpGain}`);
  if (toxCleared > 0) parts.push(`排毒${toxCleared}`);
  if (injuryHealed) parts.push('重伤已愈');
  const msg = `在${placeLabel}调息${days}天，${parts.join('、') || '气息平复了些'}。${survivalNote ? `（${survivalNote}）` : ''}`;
  addChronicle(state, '我', `${player.name}${msg}`);
  return {
    ok: true,
    source,
    days,
    hpGain,
    mpGain,
    survivalNote,
    ambushEncounter,
    rolledMonth,
    monthEvents,
    msg,
  };
}

function pickAdventureEvent(state, region) {
  const player = state.player;
  const seen = Array.isArray(state.world.eventsSeen) ? state.world.eventsSeen : [];
  const eligible = ADVENTURE_EVENTS.filter(
    (event) => Array.isArray(event.regionIds)
      && event.regionIds.includes(region.id)
      && Number(event.minRealm || 0) <= Number(player.realmIdx || 0),
  );
  if (eligible.length === 0) return null;

  const weighted = eligible.map((event) => {
    const base = Math.max(1, Number(event.weight) || 1);
    return { event, weight: seen.includes(event.id) ? base * 0.35 : base };
  });
  const total = weighted.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * total;
  let picked = weighted[weighted.length - 1].event;
  for (const item of weighted) {
    roll -= item.weight;
    if (roll <= 0) {
      picked = item.event;
      break;
    }
  }
  if (!state.world.eventsSeen.includes(picked.id)) {
    state.world.eventsSeen.push(picked.id);
    if (state.world.eventsSeen.length > 80) state.world.eventsSeen.shift();
  }
  return picked;
}

function pickMortalEvent(state, region) {
  if (!state.world || typeof state.world !== 'object') state.world = {};
  if (!Array.isArray(state.world.eventsSeen)) state.world.eventsSeen = [];
  const seen = state.world.eventsSeen;
  const eligible = MORTAL_EVENTS.filter(
    (event) => Array.isArray(event.regionIds) && event.regionIds.includes(region.id),
  );
  if (eligible.length === 0) return null;
  const weighted = eligible.map((event) => {
    const base = Math.max(1, Number(event.weight) || 1);
    return { event, weight: seen.includes(event.id) ? base * 0.35 : base };
  });
  const total = weighted.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * total;
  let picked = weighted[weighted.length - 1].event;
  for (const item of weighted) {
    roll -= item.weight;
    if (roll <= 0) {
      picked = item.event;
      break;
    }
  }
  if (!seen.includes(picked.id)) {
    seen.push(picked.id);
    if (seen.length > 80) seen.shift();
  }
  return picked;
}

function pickEnemyFromSitePool(site, regionId, playerRealmIdx, isMortal) {
  const poolIds = isMortal
    ? (Array.isArray(site && site.mortalEnemyIds) ? site.mortalEnemyIds : [])
    : (Array.isArray(site && site.enemyIds) ? site.enemyIds : []);
  if (poolIds.length > 0) {
    const id = pickRandom(poolIds);
    const found = ENEMIES.find((row) => row.id === id);
    if (found) return cloneData(found);
  }
  return pickEnemyForRegion(regionId, isMortal ? 0 : playerRealmIdx, false, isMortal);
}

function scaleMissionEnemy(template, playerRealmIdx, tier) {
  if (!template) return null;
  const tplRealm = Number(template.realmIdx) || 0;
  const pRealm = Math.max(0, Math.min(REALMS.length - 1, Number(playerRealmIdx) || 0));
  const isHardTier = tier === 'jia' || tier === 'tian';
  if (pRealm <= tplRealm && !isHardTier) {
    return JSON.parse(JSON.stringify(template));
  }
  const targetRealmIdx = Math.max(tplRealm, pRealm);
  const realm = REALMS[targetRealmIdx] || REALMS[0];
  const tierHpMult = tier === 'tian' ? 1.45 : (tier === 'jia' ? 1.18 : 1.0);
  const tierAtkMult = tier === 'tian' ? 1.22 : (tier === 'jia' ? 1.08 : 0.95);
  const tierDefMult = tier === 'tian' ? 1.15 : (tier === 'jia' ? 1.05 : 0.95);
  const clone = JSON.parse(JSON.stringify(template));
  clone.realmIdx = targetRealmIdx;
  clone.hp = Math.max(1, Math.round(Number(realm.hpBase) * tierHpMult));
  clone.hpMax = clone.hp;
  clone.atk = Math.max(1, Math.round(Number(realm.atkBase) * tierAtkMult));
  clone.def = Math.max(0, Math.round(Number(realm.defBase) * tierDefMult));
  clone.spd = Math.max(1, Math.round(Number(realm.spdBase) * 1.05));
  clone.expReward = Math.max(Number(template.expReward) || 40, Math.round(Number(realm.expNeed && realm.expNeed[0] || 120) * (tier === 'tian' ? 0.35 : 0.22)));
  clone.moneyReward = Math.max(Number(template.moneyReward) || 30, Math.round((80 + targetRealmIdx * 120) * (tier === 'tian' ? 1.6 : 1.0)));
  if (tier === 'tian') clone.isBoss = true;
  return clone;
}

export function executeMissionAtSite(state, siteId) {
  if (!state || !state.player) return { ok: false, msg: '没有可用的角色存档。' };
  ensureV2State(state);
  const player = state.player;
  const mission = player.activeMission;
  if (!mission) return { ok: false, msg: '手上没有宗门差事。' };
  const targetRegionId = mission.targetRegionId;
  const targetSiteId = mission.targetSiteId;
  if (targetRegionId && player.regionId !== targetRegionId) {
    const reg = getRegion(targetRegionId);
    return { ok: false, msg: `这桩差事在${reg.name}，得先赶过去。` };
  }
  const activeSite = getRegionSite(player.regionId, siteId || player.siteId);
  if (targetSiteId && activeSite && activeSite.id !== targetSiteId) {
    const ts = getRegionSite(player.regionId, targetSiteId);
    return { ok: false, msg: `先切到「${ts ? ts.name : targetSiteId}」再办理差事。` };
  }
  const siteName = activeSite ? activeSite.name : getRegion(player.regionId).name;
  const tier = mission.tier || 'bing';

  if (mission.targetType === 'hunt' || mission.targetType === 'boss_bounty') {
    const rawTpl = (mission.targetEnemyId && ENEMIES.find((row) => row.id === mission.targetEnemyId))
      || pickEnemyFromSitePool(activeSite, player.regionId, player.realmIdx, false);
    const template = scaleMissionEnemy(rawTpl, player.realmIdx, tier);
    if (!template) return { ok: false, msg: '这一带暂时没搜到目标踪迹。' };
    const isBounty = mission.targetType === 'boss_bounty';
    const encounter = buildEncounter(state, template, {
      unavoidable: false,
      isMissionTarget: true,
      reasonText: isBounty
        ? `【天字悬赏】你在${siteName}堵住了强敌「${template.name}」，这一战躲不开。`
        : `你在${siteName}顺着脚印摸到了差事目标「${template.name}」。`,
      combatOpts: { kind: 'wild', missionType: mission.targetType },
    });
    return {
      ok: true,
      type: 'encounter',
      encounter,
      msg: `在${siteName}找到了差事目标「${template.name}」。`,
    };
  }

  // collect / explore / clear_debt: no mindless free click — 55% ambush battle, 45% tactical dilemma
  const ambushRoll = Math.random();
  if (ambushRoll < 0.55) {
    const rawGuard = pickEnemyFromSitePool(activeSite, player.regionId, player.realmIdx, false)
      || ENEMIES.find((row) => !row.mortalOnly && row.realmIdx <= player.realmIdx + 1)
      || ENEMIES[0];
    const scaled = scaleMissionEnemy(rawGuard, player.realmIdx, tier === 'tian' ? 'jia' : tier);
    if (scaled) {
      const reasonMap = {
        collect: `刚在${siteName}翻出线索，守在这儿的「${scaled.name}」就围了上来！打赢才能拿稳这一份。`,
        explore: `你在${siteName}巡查时惊动了暗处的「${scaled.name}」，先放倒它才能把这一段路巡完。`,
        clear_debt: `正要在${siteName}替人抹掉阴印，半路杀出「${scaled.name}」拦着不让销！`,
      };
      const encounter = buildEncounter(state, scaled, {
        unavoidable: false,
        isMissionTarget: true,
        reasonText: reasonMap[mission.targetType] || `在${siteName}撞见「${scaled.name}」拦路。`,
        combatOpts: { kind: 'wild', missionType: mission.targetType },
      });
      return {
        ok: true,
        type: 'encounter',
        encounter,
        msg: `在${siteName}办理差事时被「${scaled.name}」拦住了去路。`,
      };
    }
  }

  const derived = computeDerivedStats(state);
  const realmIdx = Math.max(0, Number(player.realmIdx) || 0);
  const mpCost = Math.max(12, Math.round(derived.mpMax * 0.15));
  const hpCost = Math.max(12, Math.round(derived.hpMax * 0.18));
  const bonusCoin = Math.round((25 + realmIdx * 35) * (tier === 'jia' || tier === 'tian' ? 1.5 : 1));
  const bonusShard = tier === 'jia' || tier === 'tian' ? 1 : 0;
  const choiceTitleMap = {
    collect: `据点险情 · ${siteName}`,
    explore: `巡山岔路 · ${siteName}`,
    clear_debt: `销印阻碍 · ${siteName}`,
  };
  const choiceDescMap = {
    collect: `线索卡在${siteName}残阵里，阵纹还在嗡嗡跳动，硬撬、细拆还是强冲，你得拿个主意。`,
    explore: `${siteName}前头起了一层浓雾，旧规漏电贴着地面窜，绕远、硬闯还是借野印过去，看你挑哪条。`,
    clear_debt: `那人眉梢的阴印扎得很深，普通香火压不住，得换个法子把印记连根撬出来。`,
  };
  const extraMoney = mission.targetType === 'clear_debt' ? 30 : 0;
  const choiceSpec = {
    missionId: mission.id,
    missionType: mission.targetType,
    targetItemId: mission.targetItemId || null,
    siteName,
    title: choiceTitleMap[mission.targetType] || `差事波折 · ${siteName}`,
    desc: choiceDescMap[mission.targetType] || `${siteName}状况有变，选个应对法子。`,
    options: [
      {
        id: 'force_mp',
        label: `耗灵力强破（-${mpCost}灵力 · 1天）`,
        sub: `稳推进度+1，顺手多得 ${bonusCoin}文${bonusShard ? `、碎箓+${bonusShard}` : ''}`,
        mpCost,
        hpCost: 0,
        days: 1,
        moneyCost: 0,
        incenseCost: 0,
        debtDelta: 0,
        bonusMoney: bonusCoin,
        bonusShards: bonusShard,
      },
      {
        id: 'steady',
        label: mission.targetType === 'clear_debt'
          ? '稳妥周旋（烧香1捆或30文 · 2天）'
          : '稳妥周旋（3天 · 多耗口粮）',
        sub: '不伤经脉不惹债印，稳妥推进度+1',
        mpCost: 0,
        hpCost: 0,
        days: mission.targetType === 'clear_debt' ? 2 : 3,
        moneyCost: extraMoney,
        incenseCost: mission.targetType === 'clear_debt' ? 1 : 0,
        debtDelta: 0,
        bonusMoney: 0,
        bonusShards: 0,
      },
      {
        id: 'risky',
        label: `冒进硬扛（-${hpCost}气血 · 债印+1 · 1天）`,
        sub: `速推并抢到重利：+${bonusCoin * 2}文`,
        mpCost: 0,
        hpCost,
        days: 1,
        moneyCost: 0,
        incenseCost: 0,
        debtDelta: 1,
        bonusMoney: bonusCoin * 2,
        bonusShards: 0,
      },
    ],
  };
  return {
    ok: true,
    type: 'mission_choice',
    choiceSpec,
    msg: `在${siteName}遇上了差事波折，需要当场抉择。`,
  };
}

export function resolveMissionChoice(state, choiceSpec, choiceIdx) {
  if (!state || !state.player || !choiceSpec) return { ok: false, msg: '抉择已经失效。' };
  ensureV2State(state);
  const player = state.player;
  const mission = player.activeMission;
  if (!mission) return { ok: false, msg: '手上没有在办的宗门差事。' };
  const opt = Array.isArray(choiceSpec.options) ? choiceSpec.options[Number(choiceIdx)] : null;
  if (!opt) return { ok: false, msg: '没有这个应对法子。' };

  if (opt.mpCost > 0 && (Number(player.mp) || 0) < opt.mpCost) {
    return { ok: false, msg: `灵力不到${opt.mpCost}点，强破不开。先回点灵再选。` };
  }
  if (opt.hpCost > 0 && (Number(player.hp) || 1) <= opt.hpCost + 1) {
    return { ok: false, msg: `气血太低，硬扛要出人命。先补血再选。` };
  }
  let paidClearDebt = '';
  if (opt.incenseCost > 0 && getItemQty(state, 'incense') >= opt.incenseCost) {
    removeItem(state, 'incense', opt.incenseCost);
    paidClearDebt = `贱柏木香×${opt.incenseCost}`;
  } else if (opt.moneyCost > 0) {
    if ((Number(player.money) || 0) < opt.moneyCost) {
      return { ok: false, msg: `需要1捆贱柏木香或${opt.moneyCost}文铜钱才能销印。` };
    }
    player.money -= opt.moneyCost;
    paidClearDebt = `${opt.moneyCost}文`;
  }

  if (opt.mpCost > 0) player.mp = Math.max(0, (Number(player.mp) || 0) - opt.mpCost);
  if (opt.hpCost > 0) player.hp = Math.max(1, (Number(player.hp) || 1) - opt.hpCost);
  if (opt.debtDelta > 0) player.debt = (Number(player.debt) || 0) + opt.debtDelta;

  const { survivalNote } = consumeDays(state, opt.days || 1);
  if (opt.bonusMoney > 0) player.money = (Number(player.money) || 0) + opt.bonusMoney;
  if (opt.bonusShards > 0) player.shards = (Number(player.shards) || 0) + opt.bonusShards;

  if (mission.targetType === 'collect' && mission.targetItemId) {
    addItem(state, mission.targetItemId, 1);
  }
  const prog = recordMissionProgress(state, mission.targetType, 1);
  const bonusParts = [];
  if (paidClearDebt) bonusParts.push(`耗${paidClearDebt}`);
  if (opt.bonusMoney > 0) bonusParts.push(`得${opt.bonusMoney}文`);
  if (opt.bonusShards > 0) bonusParts.push(`碎箓+${opt.bonusShards}`);
  if (opt.debtDelta > 0) bonusParts.push(`债印+${opt.debtDelta}`);
  const extra = bonusParts.length ? `（${bonusParts.join(' · ')}）` : '';
  const msg = `差事「${mission.title}」推进到 ${prog ? prog.progress : '?'}/${prog ? prog.target : '?'}${extra}。${survivalNote ? `（${survivalNote}）` : ''}`;
  addChronicle(state, '宗门', `${player.name}在${choiceSpec.siteName || '据点'}妥善处置了差事波折，${mission.title} ${prog ? `${prog.progress}/${prog.target}` : ''}。`);
  return { ok: true, msg, missionProgress: prog };
}

export function submitMissionItemFromBag(state) {
  if (!state || !state.player || !state.player.activeMission) {
    return { ok: false, msg: '手上没有在办的宗门差事。' };
  }
  const mission = state.player.activeMission;
  if (mission.targetType !== 'collect' || !mission.targetItemId) {
    return { ok: false, msg: '当前差事不收背囊存货。' };
  }
  const target = Math.max(1, Number(mission.targetValue) || 1);
  if ((Number(mission.progress) || 0) >= target) {
    return { ok: false, msg: '差事已经齐了，直接交差领赏吧。' };
  }
  if (getItemQty(state, mission.targetItemId) < 1) {
    const it = getItemById(mission.targetItemId);
    return { ok: false, msg: `背囊里没有${it ? it.name : mission.targetItemId}。` };
  }
  removeItem(state, mission.targetItemId, 1);
  const it = getItemById(mission.targetItemId);
  const prog = recordMissionProgress(state, 'collect', 1);
  const msg = `上缴背囊里的${it ? it.name : mission.targetItemId}×1，差事进度 ${prog ? prog.progress : '?'}/${target}。`;
  addChronicle(state, '宗门', `${state.player.name}上缴${it ? it.name : mission.targetItemId}×1，推进「${mission.title}」。`);
  return { ok: true, msg, missionProgress: prog };
}

export function exploreSite(state, siteId) {
  const player = state.player;
  const region = getRegion(player.regionId);
  ensureV2State(state);
  const site = getRegionSite(region.id, siteId || player.siteId);
  if (site) player.siteId = site.id;
  const siteName = site ? site.name : region.name;

  // 先检定时间消耗与口粮（安全据点也耗1天逛街）
  const { survivalNote } = consumeDays(state, 1);

  // 因果寻仇优先级最高（不可避）
  const karmaEnc = checkKarmaAmbush(state);
  if (karmaEnc) {
    return {
      type: 'encounter',
      encounter: karmaEnc,
      title: karmaEnc.enemy.name,
      text: karmaEnc.enemy.intro,
      msg: `${karmaEnc.reasonText}${survivalNote ? `（${survivalNote}）` : ''}`,
    };
  }

  // 若处于凡人阶段，每次出门探索都会累积预兆感应
  if (player.isMortal === true) {
    const omenTriggered = advanceMortalOmen(state, 18, 'explore');
    const mortalRoll = Math.random();
    const canFightHere = site && !site.isSafe && Array.isArray(site.mortalEnemyIds) && site.mortalEnemyIds.length > 0;
    if (mortalRoll < (canFightHere ? 0.62 : 0.8)) {
      const event = pickMortalEvent(state, region);
      if (event) {
        return {
          type: 'event',
          title: event.title,
          text: event.text,
          event,
          omenTriggered,
          msg: `在${siteName}遇到奇遇：${event.title}${survivalNote ? `（${survivalNote}）` : ''}`,
        };
      }
    }
    if (canFightHere && mortalRoll < 0.88) {
      const enemy = pickEnemyFromSitePool(site, region.id, 0, true);
      if (enemy) {
        const encounter = buildEncounter(state, enemy, {
          unavoidable: false,
          reasonText: `你在${siteName}撞上了${enemy.name}。`,
        });
        return {
          type: 'encounter',
          encounter,
          enemy,
          omenTriggered,
          title: `遭遇${enemy.name}`,
          text: enemy.intro || `${siteName}里窜出${enemy.name}。`,
          msg: `在${siteName}撞上了${enemy.name}，打还是绕由你拿主意。`,
        };
      }
    }
    const coinGain = Math.max(2, randInt(4, 14));
    player.money = (Number(player.money) || 0) + coinGain;
    let foundFood = '';
    if (Math.random() < 0.35) {
      addItem(state, 'ration_biscuit', 1);
      foundFood = '，还顺手捡了块干粮';
    }
    const coinText = `在${siteName}溜达了一天，摸到${coinGain}文铜钱${foundFood}。${survivalNote ? `（${survivalNote}）` : ''}`;
    addChronicle(state, '我', coinText);
    return {
      type: 'loot',
      title: `${siteName}走动`,
      text: coinText,
      money: coinGain,
      shards: 0,
      exp: 0,
      omenTriggered,
      msg: coinText,
    };
  }

  recordMissionProgress(state, 'explore', 1);

  const derived = computeDerivedStats(state);
  const isSurge = state.world && state.world.errorSurgeRegionId === region.id;
  const isSafe = Boolean(site && site.isSafe);

  const roll = Math.random();
  const eventChance = isSafe ? 0.68 : (isSurge ? 0.5 : 0.4);
  const combatChance = isSafe ? 0.08 : (isSurge ? 0.3 : 0.38);

  if (roll < eventChance) {
    const event = pickAdventureEvent(state, region);
    if (event) {
      return {
        type: 'event',
        title: event.title,
        text: event.text,
        event,
        msg: `在${siteName}遇到奇遇：${event.title}${survivalNote ? `（${survivalNote}）` : ''}`,
      };
    }
  }

  if (roll < eventChance + combatChance) {
    const enemy = pickEnemyFromSitePool(site, region.id, player.realmIdx, false);
    if (enemy) {
      const encounter = buildEncounter(state, enemy, {
        unavoidable: false,
        reasonText: `你在${siteName}搜寻时撞见${enemy.name}。`,
      });
      return {
        type: 'encounter',
        encounter,
        enemy,
        title: `遭遇${enemy.name}`,
        text: enemy.intro || `${siteName}里窜出${enemy.name}。`,
        msg: `在${siteName}撞上了${enemy.name}，迎战还是绕道你自己定。`,
      };
    }
  }

  const moneyGain = Math.max(1, Math.round(randInt(8, 28) * derived.lootMul));
  const expGain = Math.max(1, Math.round(randInt(4, 12) * derived.expMul));
  player.money = (Number(player.money) || 0) + moneyGain;
  player.exp = (Number(player.exp) || 0) + expGain;

  let shardGain = 0;
  const shardChance = isSurge ? 0.78 : Math.min(0.4, 0.12 * derived.lootMul);
  if (Math.random() < shardChance) {
    shardGain = isSurge ? randInt(1, 2) : 1;
    player.shards = (Number(player.shards) || 0) + shardGain;
  }

  const parts = [`捡到${moneyGain}文`];
  if (shardGain > 0) parts.push(`碎箓${shardGain}片`);
  parts.push(`修为加${expGain}`);
  const text = `在${siteName}${isSurge ? '（正赶报错潮）' : ''}搜寻一天：${parts.join('，')}。${survivalNote ? `（${survivalNote}）` : ''}`;
  addChronicle(state, '我', text);
  return {
    type: 'loot',
    title: isSurge ? '报错潮里的碎箓' : `${siteName}拾遗`,
    text,
    money: moneyGain,
    shards: shardGain,
    exp: expGain,
    msg: text,
  };
}

export function triggerExplore(state) {
  return exploreSite(state, state && state.player ? state.player.siteId : null);
}

function checkChoiceRequirement(state, choice) {
  const player = state.player;
  if (choice.costMoney && (Number(player.money) || 0) < Number(choice.costMoney)) {
    return `要${choice.costMoney}文，钱袋不够。`;
  }
  if (Array.isArray(choice.costItems)) {
    for (const cost of choice.costItems) {
      if (getItemQty(state, cost.id) < Number(cost.qty || 1)) {
        const item = getItemById(cost.id);
        return `还缺${cost.qty || 1}份${item ? item.name : cost.id}。`;
      }
    }
  }
  if (choice.requireRoot) {
    const value = Number((player.roots && player.roots[choice.requireRoot]) || 0);
    if (value <= 0) return '灵根不合，做不了这一步。';
  }
  if (choice.requireDebtAtLeast !== undefined) {
    if ((Number(player.debt) || 0) < Number(choice.requireDebtAtLeast)) {
      return `身上债印不到${choice.requireDebtAtLeast}层。`;
    }
  }
  if (choice.requireDebtLess !== undefined) {
    if ((Number(player.debt) || 0) >= Number(choice.requireDebtLess)) {
      return `债印到了${choice.requireDebtLess}层，这条路走不通。`;
    }
  }
  return '';
}

function pickOutcome(choice) {
  const outcomes = Array.isArray(choice.outcomes) ? choice.outcomes : [];
  if (outcomes.length === 0) return null;
  const total = outcomes.reduce((sum, outcome) => sum + Math.max(0, Number(outcome.chance) || 0), 0);
  if (total <= 0) return outcomes[0];
  let roll = Math.random() * total;
  for (const outcome of outcomes) {
    roll -= Math.max(0, Number(outcome.chance) || 0);
    if (roll <= 0) return outcome;
  }
  return outcomes[outcomes.length - 1];
}

export function resolveEventChoice(state, event, choiceIdx) {
  ensureV2State(state);
  const targetEvent = typeof event === 'string'
    ? (MORTAL_EVENTS.find((item) => item.id === event)
      || ADVENTURE_EVENTS.find((item) => item.id === event))
    : event;
  if (!targetEvent) return { ok: false, msg: '没有这件奇遇。' };
  const choice = Array.isArray(targetEvent.choices) ? targetEvent.choices[Number(choiceIdx)] : null;
  if (!choice) return { ok: false, msg: '没有这个选项。' };

  const failReason = checkChoiceRequirement(state, choice);
  if (failReason) return { ok: false, msg: failReason };

  const player = state.player;
  const derived = computeDerivedStats(state);

  if (choice.costMoney) player.money = Math.max(0, (Number(player.money) || 0) - Number(choice.costMoney));
  if (Array.isArray(choice.costItems)) {
    for (const cost of choice.costItems) {
      removeItem(state, cost.id, Number(cost.qty || 1));
    }
  }

  const outcome = pickOutcome(choice);
  if (!outcome) return { ok: false, msg: '这件事没有下文。' };
  const effects = outcome.effects || {};
  const applied = {};

  if (effects.rootBonus && typeof effects.rootBonus === 'object') {
    if (!player.roots || typeof player.roots !== 'object') player.roots = {};
    const appliedRoots = {};
    for (const [rootId, delta] of Object.entries(effects.rootBonus)) {
      const add = Number(delta) || 0;
      if (!add) continue;
      player.roots[rootId] = Math.max(0, (Number(player.roots[rootId]) || 0) + add);
      appliedRoots[rootId] = add;
    }
    if (Object.keys(appliedRoots).length > 0) applied.rootBonus = appliedRoots;
  }

  if (effects.recommendedSectId) {
    if (!player.mortalState || typeof player.mortalState !== 'object') {
      player.mortalState = {
        wins: 0,
        jobsDone: 0,
        studyCount: 0,
        recommendedSectId: null,
        ascensionPath: null,
        pendingAscension: null,
      };
    }
    player.mortalState.recommendedSectId = effects.recommendedSectId;
    applied.recommendedSectId = effects.recommendedSectId;
  }

  let ascendedResult = null;
  if (effects.ascendPath && typeof effects.ascendPath === 'object') {
    ascendedResult = ascendFromMortal(state, effects.ascendPath);
    applied.ascendPath = effects.ascendPath;
    applied.ascended = Boolean(ascendedResult && ascendedResult.ok);
  }

  if (effects.money) {
    player.money = Math.max(0, (Number(player.money) || 0) + Number(effects.money));
    applied.money = Number(effects.money);
  }
  if (effects.exp) {
    const gain = Math.max(1, Math.round(Number(effects.exp) * derived.expMul));
    player.exp = (Number(player.exp) || 0) + gain;
    applied.exp = gain;
  }
  if (effects.hp) {
    player.hp = Math.max(0, (Number(player.hp) || 0) + Number(effects.hp));
    applied.hp = Number(effects.hp);
  }
  if (effects.mp) {
    player.mp = Math.max(0, (Number(player.mp) || 0) + Number(effects.mp));
    applied.mp = Number(effects.mp);
  }
  if (effects.shards) {
    player.shards = Math.max(0, (Number(player.shards) || 0) + Number(effects.shards));
    applied.shards = Number(effects.shards);
  }
  if (effects.debt) {
    player.debt = Math.max(0, (Number(player.debt) || 0) + Number(effects.debt));
    applied.debt = Number(effects.debt);
  }
  if (effects.karma) {
    player.karma = Math.max(0, (Number(player.karma) || 0) + Number(effects.karma));
    applied.karma = Number(effects.karma);
  }
  if (effects.reputation) {
    player.reputation = (Number(player.reputation) || 0) + Number(effects.reputation);
    applied.reputation = Number(effects.reputation);
  }

  if (Array.isArray(effects.items)) {
    let totalItems = 0;
    for (const item of effects.items) {
      const qty = Math.max(1, Number(item.qty) || 1);
      if (addItem(state, item.id, qty)) totalItems += qty;
    }
    if (totalItems > 0) {
      applied.items = effects.items;
      recordMissionProgress(state, 'collect', totalItems);
    }
  }

  if (effects.skillId) {
    const learned = learnSkill(state, effects.skillId);
    applied.skillId = effects.skillId;
    applied.skillLearned = Boolean(learned && learned.ok);
  }

  if (effects.affinityDeltaRandom) {
    const sameRegion = (state.npcs || []).filter(
      (npc) => npc && npc.alive !== false && npc.regionId === player.regionId,
    );
    const pool = sameRegion.length > 0
      ? sameRegion
      : (state.npcs || []).filter((npc) => npc && npc.alive !== false);
    const npc = pickRandom(pool);
    if (npc) {
      const delta = randInt(1, Math.max(1, Number(effects.affinityDeltaRandom) || 1));
      npc.affinity = Math.min(100, (Number(npc.affinity) || 0) + delta);
      applied.npcId = npc.id;
      applied.affinityDelta = delta;
    }
  }

  if (effects.moveRegion) {
    const nextRegion = REGIONS.find((region) => region.id === effects.moveRegion);
    if (nextRegion) {
      player.regionId = nextRegion.id;
      applied.moveRegion = nextRegion.id;
    }
  }

  clampPlayerVitals(state);

  if (state.world && Array.isArray(state.world.eventsSeen)
    && !state.world.eventsSeen.includes(targetEvent.id)) {
    state.world.eventsSeen.push(targetEvent.id);
    if (state.world.eventsSeen.length > 80) state.world.eventsSeen.shift();
  }

  let combatEnemy = null;
  if (effects.combatEnemyId) {
    const template = ENEMIES.find((enemy) => enemy.id === effects.combatEnemyId);
    if (template) combatEnemy = cloneData(template);
  }

  const log = outcome.log || targetEvent.title;
  addChronicle(state, '我', log);

  return {
    ok: true,
    log,
    msg: log,
    event: targetEvent,
    choice,
    outcome,
    effects,
    applied,
    ascendedResult,
    ascended: ascendedResult,
    combatEnemy,
    enemy: combatEnemy,
  };
}

function skillMarketPrice(skill) {
  const rarityBonus = {
    green: 10,
    blue: 40,
    purple: 90,
    orange: 160,
    red: 220,
  };
  return Math.max(40, 30 + Number(skill.realmMin || 0) * 40 + (rarityBonus[skill.rarity] || 20));
}

function getFocusRoot(state, region) {
  const sect = region && region.sectId ? getSect(region.sectId) : null;
  if (sect && sect.rootFocus) return sect.rootFocus;
  const roots = (state.player && state.player.roots) || {};
  let best = 'sword';
  let bestValue = -Infinity;
  for (const key of Object.keys(roots)) {
    const value = Number(roots[key]) || 0;
    if (value > bestValue) {
      best = key;
      bestValue = value;
    }
  }
  return best;
}

export function getMarketStock(state) {
  const player = state.player;
  const region = getRegion(player.regionId);
  const realmIdx = Number(player.realmIdx) || 0;
  const realm = REALMS[realmIdx] || REALMS[0];
  const regionIdx = Math.max(0, REGIONS.findIndex((item) => item.id === region.id));
  const stock = [];
  const monthKey = `${Number(state.clock && state.clock.totalMonths) || 0}:${region.id}`;
  const boughtMap = (state.world && state.world.marketBought) || {};

  const pushItemEntry = (itemId, qty) => {
    const item = getItemById(itemId);
    if (!item) return;
    const bought = Math.max(0, Number(boughtMap[`${monthKey}:${item.id}`]) || 0);
    const left = Math.max(0, qty - bought);
    stock.push({
      kind: 'item',
      id: item.id,
      itemId: item.id,
      name: item.name,
      price: Number(item.price) || 1,
      qty: left,
      stock: left,
      maxStock: qty,
      rarity: item.rarity,
      icon: item.icon,
      category: item.category,
      desc: item.desc,
    });
  };

  const breakthroughId = realmIdx === 0 ? 'zhuji_pill' : (realmIdx === 1 ? 'ningjing_san' : null);
  const localTrade = ITEMS.filter((item) => item.category === 'trade' && item.originRegionId === region.id);
  for (const tg of localTrade) pushItemEntry(tg.id, 12);
  pushItemEntry('ration_biscuit', 30);
  pushItemEntry('ration_meat', 15);
  pushItemEntry('bigu_pill', 10);
  pushItemEntry('juqi_san', 10);
  if (realmIdx <= 2) pushItemEntry('peiyuan_dan', 1);
  pushItemEntry('incense', 20);
  pushItemEntry('huixue_dan', 12);
  pushItemEntry('huiling_dan', 12);
  pushItemEntry('guben_wan', 6);
  if (region.hasMarket) {
    pushItemEntry('herb_qinglu', 10);
    pushItemEntry('herb_chixue', 6);
    pushItemEntry('cave_return_talisman', 5);
  }
  if (breakthroughId) pushItemEntry(breakthroughId, 2);
  if (region.id === 'yongning') {
    pushItemEntry('herb_yinbai', 4);
    pushItemEntry('seed_qinglu', 6);
    pushItemEntry('seed_chixue', 6);
    pushItemEntry('seed_yinbai', 6);
    if (player.isMortal === true) {
      pushItemEntry('market_yinqi_book', 1);
    }
  }
  if (region.id === 'nantian') {
    pushItemEntry('herb_tianlu', 5);
    pushItemEntry('seed_tianlu', 4);
    pushItemEntry('ningyuan_dan', 3);
  }

  // V19 五档分级：普通坊市轮换上架 3件凡品(绿) + 2件良品(蓝) 器物；紫/橙/红严禁在坊市出售
  const rot = regionIdx * 3 + (Number(state.clock && state.clock.totalMonths) || 0);
  const pickRotating = (arr, n) => {
    if (!arr.length) return [];
    const out = [];
    for (let i = 0; i < Math.min(n, arr.length); i += 1) {
      out.push(arr[(rot + i) % arr.length]);
    }
    return out;
  };
  const greenGear = ITEMS.filter((it) => it.category === 'artifact' && it.rarity === 'green');
  const blueGear = ITEMS.filter((it) => it.category === 'artifact' && it.rarity === 'blue');
  for (const artifact of [...pickRotating(greenGear, 3), ...pickRotating(blueGear, 2)]) {
    pushItemEntry(artifact.id, 1);
  }

  const usedSkillIds = new Set();
  const pushSkillEntry = (skill) => {
    if (!skill || usedSkillIds.has(skill.id)) return;
    usedSkillIds.add(skill.id);
    stock.push({
      kind: 'skill',
      id: skill.id,
      skillId: skill.id,
      name: skill.name,
      price: skillMarketPrice(skill),
      qty: 1,
      stock: 1,
      rarity: skill.rarity,
      icon: skill.icon,
      category: 'skill',
      slot: skill.slot,
      root: skill.root,
      realmMin: skill.realmMin,
      realmMax: skill.realmMax,
      expMul: skill.expMul,
      aptitudeReq: skill.aptitudeReq,
      desc: skill.desc,
    });
  };

  // V19: 主动功法 2凡品(绿) + 1良品(蓝)，心法 1凡品(绿) + 1良品(蓝)
  const greenActive = SKILLS.filter((s) => !s.isMortalSkill && s.slot !== 'passive' && s.rarity === 'green');
  const blueActive = SKILLS.filter((s) => !s.isMortalSkill && s.slot !== 'passive' && s.rarity === 'blue' && Number(s.realmMin || 0) <= Math.max(1, realmIdx));
  const greenPassive = SKILLS.filter((s) => s.slot === 'passive' && s.rarity === 'green');
  const bluePassive = SKILLS.filter((s) => s.slot === 'passive' && s.rarity === 'blue' && Number(s.realmMin || 0) <= Math.max(1, realmIdx));
  for (const sk of pickRotating(greenActive, 2)) pushSkillEntry(sk);
  for (const sk of pickRotating(blueActive, 1)) pushSkillEntry(sk);
  for (const sk of pickRotating(greenPassive, 1)) pushSkillEntry(sk);
  for (const sk of pickRotating(bluePassive, 1)) pushSkillEntry(sk);

  return stock;
}

export function buyMarketItem(state, itemId, qty = 1) {
  const player = state.player;
  const region = getRegion(player.regionId);
  if (!region.hasMarket) return { ok: false, msg: `${region.name}没有坊市，买不了东西。` };
  const amount = Math.max(1, Math.floor(Number(qty) || 1));
  const stock = getMarketStock(state);
  const entry = stock.find(
    (row) => row.id === itemId || row.itemId === itemId || row.skillId === itemId,
  );
  if (!entry) return { ok: false, msg: '坊市货单上没有这件东西。' };

  if (entry.kind === 'skill') {
    const skill = getSkillById(entry.id);
    if (!skill) return { ok: false, msg: '这本功法册子受潮烂了。' };
    if (Number(skill.realmMin || 0) > Number(player.realmIdx || 0)) {
      return { ok: false, msg: `境界不够，翻不开${skill.name}。` };
    }
    const apt = checkSkillAptitude(player, skill);
    if (!apt.ok) {
      return { ok: false, msg: apt.reason };
    }
    if ((player.learnedSkills || []).includes(skill.id)) {
      return { ok: false, msg: `${skill.name}已经学会了。` };
    }
    const total = Number(entry.price) * 1;
    if ((Number(player.money) || 0) < total) return { ok: false, msg: `买下${skill.name}要${total}文，钱不够。` };
    player.money -= total;
    const learned = learnSkill(state, skill.id);
    if (!learned.ok) {
      player.money += total;
      return { ok: false, msg: learned.msg };
    }
    addChronicle(state, '我', `${player.name}在${region.shortName}坊市花${total}文买下${skill.name}秘籍。`);
    return { ok: true, msg: `买下${skill.name}，当场学会了。`, spent: total, entry };
  }

  const item = getItemById(entry.id);
  if (!item) return { ok: false, msg: '坊市货单上没有这件东西。' };
  const availStock = Math.max(0, Number(entry.stock) || 0);
  if (availStock <= 0) {
    return { ok: false, msg: `${item.name}本月货架已售罄，下月再来。` };
  }
  if (availStock < amount) {
    return { ok: false, msg: `${item.name}本月余货仅剩${availStock}份。` };
  }
  const total = Number(entry.price) * amount;
  if ((Number(player.money) || 0) < total) {
    return { ok: false, msg: `买${amount}份${item.name}要${total}文，钱不够。` };
  }
  player.money -= total;
  addItem(state, item.id, amount);
  if (!state.world) state.world = {};
  if (!state.world.marketBought || typeof state.world.marketBought !== 'object') {
    state.world.marketBought = {};
  }
  const monthKey = `${Number(state.clock && state.clock.totalMonths) || 0}:${region.id}`;
  const bKey = `${monthKey}:${item.id}`;
  state.world.marketBought[bKey] = (Number(state.world.marketBought[bKey]) || 0) + amount;
  if (player.activeMission && player.activeMission.targetType === 'collect' && player.activeMission.targetItemId === item.id) {
    recordMissionProgress(state, 'collect', amount);
  }
  addChronicle(state, '我', `${player.name}在${region.shortName}坊市花${total}文买了${item.name}${amount > 1 ? `×${amount}` : ''}。`);
  return { ok: true, msg: `买了${item.name}×${amount}，花了${total}文。`, spent: total, stockLeft: Math.max(0, availStock - amount), entry };
}

export function sellMarketItem(state, itemId, qty = 1) {
  const player = state.player;
  const region = getRegion(player.regionId);
  const amount = Math.max(1, Math.floor(Number(qty) || 1));
  const item = getItemById(itemId);
  if (!item) return { ok: false, msg: '没有这件东西。' };
  if (getItemQty(state, itemId) < amount) {
    return { ok: false, msg: `背包里没有${amount}份${item.name}。` };
  }
  if (!removeItem(state, itemId, amount)) {
    return { ok: false, msg: `背包里没有${amount}份${item.name}。` };
  }
  const priceEach = item.category === 'trade' && item.sellPrices
    ? Math.max(1, Number(item.sellPrices[region.id] || Math.floor(Number(item.price) * 0.75)))
    : Math.max(1, Math.floor(Number(item.price) * 0.55));
  const total = priceEach * amount;
  player.money = (Number(player.money) || 0) + total;
  if (getItemQty(state, itemId) <= 0) {
    if (player.equippedGear && typeof player.equippedGear === 'object') {
      for (const s of ['weapon', 'armor', 'talisman', 'ornament']) {
        if (player.equippedGear[s] === itemId) player.equippedGear[s] = null;
      }
      const filled = ['weapon', 'armor', 'talisman', 'ornament'].map((s) => player.equippedGear[s]).filter(Boolean);
      player.equippedArtifacts = [filled[0] || null, filled[1] || null];
    } else if (Array.isArray(player.equippedArtifacts)) {
      player.equippedArtifacts = player.equippedArtifacts.map((slot) => (slot === itemId ? null : slot));
    }
    clampPlayerVitals(state);
  }
  addChronicle(state, '我', `${player.name}在${region.shortName}坊市卖了${item.name}${amount > 1 ? `×${amount}` : ''}，换回${total}文。`);
  return { ok: true, msg: `卖了${item.name}×${amount}，得了${total}文。`, earned: total };
}

export function getTradeQuote(itemId, regionId) {
  const item = getItemById(itemId);
  if (!item || item.category !== 'trade') return null;
  const sellMap = item.sellPrices || {};
  const sellHere = Math.max(1, Number(sellMap[regionId] || Math.floor(Number(item.price) * 0.75)));
  const isOrigin = item.originRegionId === regionId;
  let bestRegionId = regionId;
  let bestPrice = sellHere;
  for (const [rid, p] of Object.entries(sellMap)) {
    if (Number(p) > bestPrice) {
      bestPrice = Number(p);
      bestRegionId = rid;
    }
  }
  const bestRegion = REGIONS.find((r) => r.id === bestRegionId);
  const originRegion = REGIONS.find((r) => r.id === item.originRegionId);
  return {
    item,
    isOrigin,
    buyPrice: Number(item.price) || 20,
    sellHere,
    originName: originRegion ? originRegion.shortName : item.originRegionId,
    bestRegionId,
    bestRegionName: bestRegion ? bestRegion.shortName : bestRegionId,
    bestPrice,
    bestProfit: bestPrice - (Number(item.price) || 20),
  };
}

export function buyRegionalTradeGood(state, itemId, qty = 1) {
  const player = state.player;
  const region = getRegion(player.regionId);
  const item = getItemById(itemId);
  if (!item || item.category !== 'trade') return { ok: false, msg: '这不是跑商特产。' };
  if (item.originRegionId !== region.id) {
    const q = getTradeQuote(itemId, region.id);
    return { ok: false, msg: `${item.name}要去产地${q ? q.originName : ''}进货才便宜。` };
  }
  const amount = Math.max(1, Math.floor(Number(qty) || 1));
  const total = (Number(item.price) || 1) * amount;
  if ((Number(player.money) || 0) < total) {
    return { ok: false, msg: `买${amount}份${item.name}要${total}文，钱袋不够。` };
  }
  player.money -= total;
  addItem(state, item.id, amount);
  const q = getTradeQuote(item.id, region.id);
  const tip = q ? `运到${q.bestRegionName}能卖${q.bestPrice}文/份。` : '';
  addChronicle(state, '我', `${player.name}在${region.shortName}进了${amount}份${item.name}，花了${total}文。`);
  return { ok: true, msg: `进了${item.name}×${amount}（花${total}文）。${tip}`, spent: total };
}

export function sellAtStall(state, itemId, qty = 1) {
  const player = state.player;
  const region = getRegion(player.regionId);
  const amount = Math.max(1, Math.floor(Number(qty) || 1));
  const item = getItemById(itemId);
  if (!item) return { ok: false, msg: '没有这件东西。' };
  if (getItemQty(state, itemId) < amount) {
    return { ok: false, msg: `背囊里没有${amount}份${item.name}。` };
  }
  const { survivalNote } = consumeDays(state, 1);
  removeItem(state, itemId, amount);
  const priceEach = item.category === 'trade' && item.sellPrices
    ? Math.max(1, Number(item.sellPrices[region.id] || Math.floor(Number(item.price) * 0.8)))
    : Math.max(1, Math.floor(Number(item.price) * 0.68));
  const total = priceEach * amount;
  player.money = (Number(player.money) || 0) + total;
  if (getItemQty(state, itemId) <= 0) {
    if (player.equippedGear && typeof player.equippedGear === 'object') {
      for (const s of ['weapon', 'armor', 'talisman', 'ornament']) {
        if (player.equippedGear[s] === itemId) player.equippedGear[s] = null;
      }
      const filled = ['weapon', 'armor', 'talisman', 'ornament'].map((s) => player.equippedGear[s]).filter(Boolean);
      player.equippedArtifacts = [filled[0] || null, filled[1] || null];
    } else if (Array.isArray(player.equippedArtifacts)) {
      player.equippedArtifacts = player.equippedArtifacts.map((slot) => (slot === itemId ? null : slot));
    }
    clampPlayerVitals(state);
  }
  const msg = `支摊卖了一天，${item.name}×${amount}出手得${total}文。${survivalNote ? `（${survivalNote}）` : ''}`;
  addChronicle(state, '我', msg);
  return { ok: true, msg, earned: total };
}

const REGION_EARN_JOBS = {
  yongning: {
    id: 'earn_yongning_errand',
    name: '替香摊跑腿押货',
    days: 2,
    payMin: 32,
    payMax: 46,
    hpCost: 5,
    mpCost: 0,
    foodIncluded: true,
    bonusNote: '管顿热饭，偶得贱柏木香',
    bonusItem: { id: 'incense', chance: 0.35, qty: 1 },
    desc: '替街口香摊送货到码头和城角更楼，路线熟，工钱当天结清。',
  },
  liaodong: {
    id: 'earn_liaodong_armor',
    name: '替关口补纸甲',
    days: 3,
    payMin: 48,
    payMax: 70,
    hpCost: 8,
    mpCost: 0,
    foodIncluded: true,
    bonusNote: '管顿热饭，稳赚不赔',
    bonusItem: { id: 'zhijia_token', chance: 0.18, qty: 1 },
    desc: '蹲在关墙棚下刷桐油补旧纸甲，味儿冲了点，钱比扛包多。',
  },
  heishan: {
    id: 'earn_heishan_copy',
    name: '帮见证盟抄旧簿',
    days: 3,
    payMin: 46,
    payMax: 66,
    hpCost: 4,
    mpCost: 0,
    foodIncluded: true,
    bonusNote: '管饭，偶得蓝布残页',
    bonusItem: { id: 'jianzheng_page', chance: 0.2, qty: 1 },
    desc: '把受潮发糊的见证名册重新誊清，字迹工整就能多拿几文赏钱。',
  },
  chenyin: {
    id: 'earn_chenyin_escort',
    name: '帮船帮押水契',
    days: 3,
    payMin: 54,
    payMax: 80,
    hpCost: 7,
    mpCost: 0,
    foodIncluded: true,
    bonusNote: '船上管饭，稳赚现钱',
    bonusItem: { id: 'ration_biscuit', chance: 0.35, qty: 1 },
    desc: '跟着乌篷船送一趟水契木箱到渡口，风平浪静，顺手蹭顿鱼汤。',
  },
  kunlun: {
    id: 'earn_kunlun_forge',
    name: '替剑炉拉风箱',
    days: 3,
    payMin: 54,
    payMax: 78,
    hpCost: 10,
    mpCost: 0,
    foodIncluded: true,
    bonusNote: '管顿干粮，偶得青露草',
    bonusItem: { id: 'herb_qinglu', chance: 0.25, qty: 1 },
    desc: '帮山脚剑炉添炭拉风箱，累得一身汗，好在剑修给钱痛快。',
  },
  xuanan: {
    id: 'earn_xuanan_salvage',
    name: '古道扒残铁',
    days: 3,
    payMin: 90,
    payMax: 135,
    hpCost: 12,
    mpCost: 0,
    foodIncluded: false,
    bonusNote: '风险稍高，偶得碎箓',
    bonusItem: { id: 'xuanlu_shard', chance: 0.22, qty: 1 },
    desc: '在旧驿塌方外缘捡还能卖钱的铜铁件，干完直接去州城换银子。',
  },
  nantian: {
    id: 'earn_nantian_repair',
    name: '替裁员天兵修补旧甲',
    days: 2,
    payMin: 220,
    payMax: 320,
    hpCost: 0,
    mpCost: 24,
    foodIncluded: false,
    bonusNote: '高薪稳赚，偶得天露玉芝',
    bonusItem: { id: 'herb_tianlu', chance: 0.24, qty: 1 },
    desc: '拿灵力替落魄天兵焊好崩裂的雷部甲片，他们手头紧，给钱倒是爽快。',
  },
  silu_ruin: {
    id: 'earn_silu_decode',
    name: '帮乱码玉简校字捡漏',
    days: 3,
    payMin: 380,
    payMax: 540,
    hpCost: 18,
    mpCost: 40,
    foodIncluded: false,
    bonusNote: '死境高酬，偶得碎箓2片',
    bonusItem: { id: 'xuanlu_shard', chance: 0.35, qty: 2 },
    desc: '趁大阵间隙进殿挑出能辨认的残简带回黑市卖，赚得盆满钵满。',
  },
};

export function getEarnJobs(state) {
  if (!state || !state.player) return [];
  const player = state.player;
  const isMortal = player.isMortal === true;
  const realmIdx = Math.max(0, Number(player.realmIdx) || 0);
  const region = getRegion(player.regionId);
  const curMp = Math.max(0, Number(player.mp) || 0);
  const curHp = Math.max(1, Number(player.hp) || 1);

  const list = [];
  const local = REGION_EARN_JOBS[region.id] || REGION_EARN_JOBS.yongning;
  list.push({
    ...local,
    available: curHp > local.hpCost + 1,
    reason: curHp <= local.hpCost + 1 ? '气血太低，先歇歇再干活。' : '',
  });

  if (!isMortal) {
    list.push({
      id: 'earn_talisman',
      name: '接坊市驱邪画符私活',
      days: 2,
      payMin: 45 + realmIdx * 38,
      payMax: 65 + realmIdx * 48,
      hpCost: 0,
      mpCost: 12,
      foodIncluded: false,
      bonusNote: '纯赚快钱，偶得香火缘',
      desc: '替铺子老板写几张镇宅安门的符纸，有灵力底子就能稳稳接单。',
      available: curMp >= 12,
      reason: curMp < 12 ? '灵力不到12点，画不稳符纹。' : '',
    });
    list.push({
      id: 'earn_caravan',
      name: '替大商队押镖护送',
      days: 4,
      payMin: 100 + realmIdx * 65,
      payMax: 135 + realmIdx * 85,
      hpCost: 15,
      mpCost: 0,
      foodIncluded: true,
      bonusNote: '路上包饭，报酬丰厚',
      desc: '帮粮行或药帮护送货车走一趟官道，按修为高低给足护镖银子。',
      available: curHp > 20,
      reason: curHp <= 20 ? '气血不足20点，先补血再接镖。' : '',
    });
    list.push({
      id: 'earn_nurture',
      name: '借灵力替人温养旧器',
      days: 3,
      payMin: 75 + realmIdx * 50,
      payMax: 100 + realmIdx * 65,
      hpCost: 0,
      mpCost: 25,
      foodIncluded: false,
      bonusNote: '耗灵力，偶得碎箓1片',
      bonusItem: { id: 'xuanlu_shard', chance: 0.28, qty: 1 },
      desc: '富户和当铺总有些发冷的古法器，灌三天灵力温养一遍就能拿厚酬。',
      available: curMp >= 25,
      reason: curMp < 25 ? '灵力不到25点，先回点灵。' : '',
    });
    if (realmIdx >= 5) {
      list.push({
        id: 'earn_heaven_patch',
        name: '清理南天门残箓报错',
        days: 4,
        payMin: 360 + (realmIdx - 5) * 160,
        payMax: 520 + (realmIdx - 5) * 220,
        hpCost: 20,
        mpCost: 60,
        foodIncluded: false,
        bonusNote: '上境大活，高概率得碎箓2片',
        bonusItem: { id: 'xuanlu_shard', chance: 0.45, qty: 2 },
        desc: '帮各路商帮与天兵黑市压平乱码雷纹，只有元婴以上的大修士才敢接这一单。',
        available: curMp >= 60 && curHp > 25,
        reason: curMp < 60 ? '灵力不到60点，压不住残箓报错。' : (curHp <= 25 ? '气血偏低，先补血。' : ''),
      });
    }
  }
  const doneThisMonth = Math.max(0, Math.floor(Number(state.world && state.world.earnJobsThisMonth) || 0));
  const payScale = doneThisMonth < 2 ? 1 : (doneThisMonth < 4 ? 0.65 : 0.35);
  const quotaNote = doneThisMonth < 2
    ? `本月第${doneThisMonth + 1}/2单全额`
    : (doneThisMonth < 4 ? `本月活多衰减65%` : `本月活源饱和35%`);
  return list.map((job) => ({
    ...job,
    payMin: Math.max(1, Math.round(job.payMin * payScale)),
    payMax: Math.max(1, Math.round(job.payMax * payScale)),
    payScale,
    doneThisMonth,
    quotaNote,
  }));
}

export function doEarnJob(state, jobId) {
  if (!state || !state.player) return { ok: false, msg: '没有可用的角色存档。' };
  ensureV2State(state);
  const player = state.player;
  const jobs = getEarnJobs(state);
  const job = jobs.find((row) => row.id === jobId);
  if (!job) return { ok: false, msg: '这里没有这桩营生。' };
  if (!job.available) return { ok: false, msg: job.reason || '眼下接不了这单。' };

  if (job.mpCost > 0) player.mp = Math.max(0, (Number(player.mp) || 0) - job.mpCost);
  if (job.hpCost > 0) player.hp = Math.max(1, (Number(player.hp) || 1) - job.hpCost);

  const { survivalNote, rolledMonth, monthEvents } = consumeDays(state, job.days);
  if (!state.world) state.world = {};
  state.world.earnJobsThisMonth = Math.max(0, Math.floor(Number(state.world.earnJobsThisMonth) || 0)) + 1;
  if (job.foodIncluded) {
    player.satiety = Math.min(100, (Number(player.satiety) || 0) + 25);
  }
  const pay = randInt(job.payMin, job.payMax);
  player.money = (Number(player.money) || 0) + pay;

  let bonusText = '';
  if (job.bonusItem && Math.random() < Number(job.bonusItem.chance || 0)) {
    const item = getItemById(job.bonusItem.id);
    if (item && addItem(state, item.id, job.bonusItem.qty || 1)) {
      bonusText = `，对方又顺手塞了你${item.name}×${job.bonusItem.qty || 1}`;
    }
  }
  let omenTriggered = null;
  if (player.isMortal === true) {
    omenTriggered = advanceMortalOmen(state, 20, 'job');
  }
  clampPlayerVitals(state);
  const mealNote = job.foodIncluded ? '（管饭）' : '';
  const msg = `忙活了${job.days}天「${job.name}」${mealNote}，稳稳到手${pay}文${bonusText}。${survivalNote ? ` ${survivalNote}` : ''}`;
  addChronicle(state, '我', msg);
  return { ok: true, msg, pay, bonusText, omenTriggered, rolledMonth, monthEvents };
}

export function bidAuctionLot(state, lot, bidMoney) {
  const player = state.player;
  if (!state.world || !state.world.auctionOpen) {
    return { ok: false, msg: '永宁拍卖会还没开张。' };
  }
  const targetLot = typeof lot === 'string'
    ? AUCTION_LOTS.find((item) => item.id === lot)
    : (lot || null);
  if (!targetLot) return { ok: false, msg: '没有这件拍品。' };
  const bid = Math.floor(Number(bidMoney) || 0);
  const basePrice = Math.max(1, Number(targetLot.basePrice) || 1);
  if (bid < basePrice) return { ok: false, msg: `这号拍品底价${basePrice}文，出价太低。` };
  if ((Number(player.money) || 0) < bid) {
    return { ok: false, msg: `兜里只有${Number(player.money) || 0}文，出不起${bid}文。` };
  }
  if (!Array.isArray(state.world.auctionSold)) state.world.auctionSold = [];
  if (state.world.auctionSold.includes(targetLot.id)) {
    return { ok: false, msg: `${targetLot.name}已经被人拍走了。` };
  }

  if (targetLot.kind === 'skill') {
    const skill = getSkillById(targetLot.skillId);
    if (!skill) return { ok: false, msg: '这本秘籍缺页，拍不得。' };
    if (Number(skill.realmMin || 0) > Number(player.realmIdx || 0)) {
      return { ok: false, msg: `境界不够，拍回去也翻不开${skill.name}。` };
    }
    if ((player.learnedSkills || []).includes(skill.id)) {
      return { ok: false, msg: `${skill.name}已经学会了，不必再拍。` };
    }
    player.money -= bid;
    const learned = learnSkill(state, skill.id);
    if (!learned.ok) {
      player.money += bid;
      return { ok: false, msg: learned.msg };
    }
  } else {
    const item = getItemById(targetLot.itemId);
    if (!item) return { ok: false, msg: '拍品清单对不上号。' };
    player.money -= bid;
    addItem(state, item.id, Math.max(1, Number(targetLot.qty) || 1));
  }

  state.world.auctionSold.push(targetLot.id);
  addChronicle(state, '我', `${player.name}在永宁拍卖会以${bid}文拍下${targetLot.name}。`);
  return { ok: true, msg: `以${bid}文拍下${targetLot.name}。`, paid: bid, lot: targetLot };
}

export function joinSect(state, sectId) {
  const player = state.player;
  const sect = getSect(sectId);
  if (!sect) return { ok: false, msg: '没有这个宗门。' };
  if (player.isMortal === true) {
    if (getItemQty(state, 'sect_recommend_token') <= 0) {
      return { ok: false, msg: '凡胎没有引荐信，守门弟子连眼皮都不抬一下。' };
    }
    ensureV2State(state);
    player.mortalState.recommendedSectId = sect.id;
    const ascended = useRecommendTokenToAscend(state);
    return { ...ascended, sect };
  }
  if (player.sectId === sect.id) return { ok: false, msg: `已经在${sect.name}门下了。` };
  if (player.sectId) {
    return { ok: false, msg: `已经入了${(getSect(player.sectId) || {}).name || '别的宗门'}，先退门再投。` };
  }
  player.sectId = sect.id;
  player.sectRank = 0;
  player.sectContrib = 0;
  player.sectTalentTier = 0;
  player.sectHonorTitle = '';
  player.activeMission = null;
  const placed = applySectTalentPlacement(state, sect.id, { mode: 'join' });
  return {
    ...placed,
    sect,
  };
}

export function leaveSect(state) {
  const player = state.player;
  if (!player.sectId) return { ok: false, msg: '本来就没入宗门。' };
  const sect = getSect(player.sectId);
  const sectName = sect ? sect.name : '宗门';
  player.sectId = null;
  player.sectRank = 0;
  player.sectContrib = 0;
  player.sectTalentTier = 0;
  player.sectHonorTitle = '';
  player.activeMission = null;
  addChronicle(state, '宗门', `${player.name}退了${sectName}的门，把牌子交了回去。`);
  return { ok: true, msg: `退了${sectName}，贡献和差事都已清零。` };
}

export const MISSION_TIER_META = {
  bing: { id: 'bing', label: '丙等', sub: '杂务巡查', cls: 'bing' },
  yi: { id: 'yi', label: '乙等', sub: '清剿核印', cls: 'yi' },
  jia: { id: 'jia', label: '甲等', sub: '险差夺物', cls: 'jia' },
  tian: { id: 'tian', label: '天字悬赏', sub: '绝密首领', cls: 'tian' },
};

export function getScaledMissionPreview(state, mission) {
  const player = (state && state.player) || {};
  const realmIdx = Math.max(0, Math.min(9, Number(player.realmIdx) || 0));
  const tier = (mission && mission.tier) || 'bing';
  const expMul = [1, 1.8, 3.2, 5.5, 9, 15, 24, 38, 60, 95][realmIdx] || 1;
  const moneyMul = [1, 1.4, 2.0, 2.8, 3.8, 5.0, 6.5, 8.2, 10.0, 12.0][realmIdx] || 1;
  const scaledMoney = Math.round((Number(mission && mission.rewardMoney) || 40) * moneyMul);
  const scaledExp = Math.round((Number(mission && mission.rewardExp) || 70) * expMul);
  const scaledContrib = Number(mission && mission.rewardContrib) || 20;
  const baseShards = Number(mission && mission.rewardShards) || 0;
  const scaledShards = baseShards > 0
    ? baseShards + (realmIdx >= 5 ? 1 : 0) + (realmIdx >= 7 ? 2 : 0)
    : (tier === 'yi' && realmIdx >= 3 ? 1 : 0);
  let bonusItemId = (mission && mission.rewardItemId) || null;
  if (!bonusItemId && tier === 'jia') {
    bonusItemId = realmIdx >= 5 ? 'ningyuan_dan' : 'peiyuan_dan';
  }
  if (bonusItemId === 'peiyuan_dan' && realmIdx >= 5 && (tier === 'jia' || tier === 'tian')) {
    bonusItemId = 'ningyuan_dan';
  }
  const bonusItem = bonusItemId ? getItemById(bonusItemId) : null;
  return {
    tier,
    tierMeta: MISSION_TIER_META[tier] || MISSION_TIER_META.bing,
    scaledMoney,
    scaledExp,
    scaledContrib,
    scaledShards,
    bonusItemId,
    bonusItemName: bonusItem ? bonusItem.name : '',
  };
}

export function acceptSectMission(state, missionId) {
  const player = state.player;
  if (!player.sectId) return { ok: false, msg: '还没入宗门，领不了差事。' };
  const sect = getSect(player.sectId);
  if (!sect) return { ok: false, msg: '宗门名册对不上。' };
  if (player.activeMission) {
    return { ok: false, msg: `手头还有差事「${player.activeMission.title}」没交。` };
  }
  const mission = (sect.missions || []).find((item) => item.id === missionId);
  if (!mission) return { ok: false, msg: '宗门里没有这桩差事。' };
  const minRealm = Number(mission.minRealm) || 0;
  if ((Number(player.realmIdx) || 0) < minRealm) {
    return { ok: false, msg: `这桩悬赏凶险，需达到${getRealmLabel(minRealm, 0)}才接得动。` };
  }
  const preview = getScaledMissionPreview(state, mission);
  player.activeMission = {
    id: mission.id,
    missionId: mission.id,
    sectId: sect.id,
    tier: preview.tier,
    minRealm,
    title: mission.title,
    desc: mission.desc,
    targetType: mission.targetType,
    targetValue: Number(mission.targetValue) || 1,
    targetRegionId: mission.targetRegionId || null,
    targetSiteId: mission.targetSiteId || null,
    targetSiteName: mission.targetSiteName || '',
    targetEnemyId: mission.targetEnemyId || null,
    targetItemId: mission.targetItemId || null,
    progress: 0,
    rewardContrib: preview.scaledContrib,
    rewardMoney: preview.scaledMoney,
    rewardExp: preview.scaledExp,
    rewardShards: preview.scaledShards,
    rewardItemId: preview.bonusItemId,
    acceptedAt: getDateLabel(state.clock),
  };
  addChronicle(state, '宗门', `${player.name}在${sect.name}接了${preview.tierMeta.label}差事「${mission.title}」。`);
  return { ok: true, msg: `领了差事「${mission.title}」。`, mission: player.activeMission };
}

export function recordMissionProgress(state, type, amount = 1) {
  const mission = state && state.player ? state.player.activeMission : null;
  if (!mission) return null;
  if (mission.targetType !== type) return null;
  const add = Math.max(0, Number(amount) || 0);
  if (add <= 0) return { progress: mission.progress, target: mission.targetValue, completed: false, mission };
  const before = Number(mission.progress) || 0;
  const target = Math.max(1, Number(mission.targetValue) || 1);
  mission.progress = Math.min(target, before + add);
  const completed = mission.progress >= target;
  if (completed && before < target) {
    addChronicle(state, '宗门', `差事「${mission.title}」已办妥，可以回宗门交差。`);
  }
  return {
    progress: mission.progress,
    target,
    completed,
    mission,
  };
}

export function turnInSectMission(state) {
  const player = state.player;
  if (!player.sectId) return { ok: false, msg: '还没入宗门。' };
  const mission = player.activeMission;
  if (!mission) return { ok: false, msg: '手头没有可交的差事。' };
  const target = Math.max(1, Number(mission.targetValue) || 1);
  if ((Number(mission.progress) || 0) < target) {
    return { ok: false, msg: `差事才办了${Number(mission.progress) || 0}/${target}，还不能交。` };
  }
  const sect = getSect(player.sectId);
  const derived = computeDerivedStats(state);
  const money = Number(mission.rewardMoney) || 0;
  const contrib = Number(mission.rewardContrib) || 0;
  const shards = Math.max(0, Number(mission.rewardShards) || 0);
  const exp = Math.max(1, Math.round((Number(mission.rewardExp) || 0) * derived.expMul));
  const bonusItemId = mission.rewardItemId || null;
  const bonusItem = bonusItemId ? getItemById(bonusItemId) : null;

  player.money = (Number(player.money) || 0) + money;
  player.sectContrib = (Number(player.sectContrib) || 0) + contrib;
  player.exp = (Number(player.exp) || 0) + exp;
  if (shards > 0) player.shards = (Number(player.shards) || 0) + shards;
  if (bonusItem) addItem(state, bonusItem.id, 1);
  player.reputation = (Number(player.reputation) || 0) + (mission.tier === 'tian' ? 8 : 2);
  const title = mission.title;
  player.activeMission = null;
  const promoted = promoteSectRank(state);
  const parts = [`${money}文`, `${contrib}贡献`, `${exp}修为`];
  if (shards > 0) parts.push(`碎箓${shards}片`);
  if (bonusItem) parts.push(`${bonusItem.name}×1`);
  addChronicle(
    state,
    '宗门',
    `${player.name}交了差事「${title}」，得${parts.join('、')}。`,
  );
  return {
    ok: true,
    msg: `交了「${title}」，得${parts.join('、')}。${promoted ? `升为${promoted.name}。` : ''}`,
    reward: { money, contrib, exp, shards, itemId: bonusItemId },
    promoted,
    sect: sect ? sect.name : '',
  };
}

export function buySectShopItem(state, entry, qty = 1) {
  const player = state.player;
  if (!player.sectId) return { ok: false, msg: '还没入宗门，进不了藏经阁。' };
  const sect = getSect(player.sectId);
  if (!sect) return { ok: false, msg: '宗门名册对不上。' };
  if (!entry) return { ok: false, msg: '藏经阁没有这件东西。' };
  const lookup = typeof entry === 'string'
    ? (sect.shopItems || []).find((item) => item.id === entry)
    : (sect.shopItems || []).find(
      (item) => item.kind === entry.kind && item.id === entry.id,
    );
  if (!lookup) return { ok: false, msg: '藏经阁没有这件东西。' };
  const target = lookup;
  const cost = Number(target.cost);
  if (!Number.isFinite(cost) || cost <= 0) return { ok: false, msg: '这件东西没标价。' };

  if (target.kind === 'skill') {
    if ((Number(player.sectContrib) || 0) < cost) {
      return { ok: false, msg: `要${cost}点宗门贡献，手上只有${Number(player.sectContrib) || 0}点。` };
    }
    const skill = getSkillById(target.id);
    if (!skill) return { ok: false, msg: '这本功法册子缺页。' };
    if (Number(skill.realmMin || 0) > Number(player.realmIdx || 0)) {
      return { ok: false, msg: `境界不够，换回去也参不透${skill.name}。` };
    }
    if ((player.learnedSkills || []).includes(skill.id)) {
      return { ok: false, msg: `${skill.name}已经学会了。` };
    }
    player.sectContrib -= cost;
    const learned = learnSkill(state, skill.id);
    if (!learned.ok) {
      player.sectContrib += cost;
      return { ok: false, msg: learned.msg };
    }
    addChronicle(state, '宗门', `${player.name}在${sect.name}藏经阁用${cost}点贡献换了${skill.name}。`);
    return { ok: true, msg: `换了${skill.name}，当场学会了。`, cost, entry: target };
  }

  const item = getItemById(target.id);
  if (!item) return { ok: false, msg: '藏经阁货架上没有这件东西。' };
  const amount = Math.max(1, Math.floor(Number(qty) || 1));
  const totalCost = cost * amount;
  if ((Number(player.sectContrib) || 0) < totalCost) {
    return { ok: false, msg: `换${amount}份${item.name}要${totalCost}点宗门贡献，手上只有${Number(player.sectContrib) || 0}点。` };
  }
  player.sectContrib -= totalCost;
  addItem(state, item.id, amount);
  if (player.activeMission && player.activeMission.targetType === 'collect' && player.activeMission.targetItemId === item.id) {
    recordMissionProgress(state, 'collect', amount);
  }
  addChronicle(state, '宗门', `${player.name}在${sect.name}藏经阁用${totalCost}点贡献换了${item.name}${amount > 1 ? `×${amount}` : ''}。`);
  return { ok: true, msg: `换了${item.name}×${amount}，花了${totalCost}点贡献。`, cost: totalCost, qty: amount, entry: target };
}

export function clearDebtAtHeishan(state, mode) {
  const player = state.player;
  if ((Number(player.debt) || 0) <= 0) return { ok: false, msg: '身上没有债印，不用消。' };
  if (!Object.prototype.hasOwnProperty.call(DEBT_CLEAR_COST, mode)) {
    return { ok: false, msg: '消债只有烧香、贡献、灵钱三条路。' };
  }

  let paidText = '';
  if (mode === 'incense') {
    const need = DEBT_CLEAR_COST.incense;
    if (getItemQty(state, 'incense') < need) {
      return { ok: false, msg: `烧香消债要${need}份贱柏木香，背包不够。` };
    }
    removeItem(state, 'incense', need);
    paidText = `${need}份贱柏木香`;
    player.karma = (Number(player.karma) || 0) + 1;
  } else if (mode === 'contrib') {
    const need = DEBT_CLEAR_COST.contrib;
    if ((Number(player.sectContrib) || 0) < need) {
      return { ok: false, msg: `用贡献消债要${need}点宗门贡献，手上不够。` };
    }
    player.sectContrib -= need;
    paidText = `${need}点宗门贡献`;
  } else {
    const need = DEBT_CLEAR_COST.money;
    if ((Number(player.money) || 0) < need) {
      return { ok: false, msg: `用灵钱消债要${need}文，钱袋不够。` };
    }
    player.money -= need;
    paidText = `${need}文灵钱`;
  }

  player.debt = Math.max(0, (Number(player.debt) || 0) - 1);
  const progress = recordMissionProgress(state, 'clear_debt', 1);
  addChronicle(
    state,
    '我',
    `${player.name}在黑山见证簿上用${paidText}销掉一层债印，还剩${player.debt}层。`,
  );
  return {
    ok: true,
    msg: `用${paidText}销掉一层债印，还剩${player.debt}层。`,
    debt: player.debt,
    missionProgress: progress,
  };
}

const YONGNING_BUYABLE_IDS = new Set([
  'herb_qinglu',
  'herb_chixue',
  'herb_yinbai',
  'seed_qinglu',
  'seed_chixue',
  'seed_yinbai',
  'incense',
  'huixue_dan',
  'huiling_dan',
  'bigu_pill',
  'juqi_san',
  'peiyuan_dan',
  'ningyuan_dan',
  'zhuji_pill',
  'ningjing_san',
  'jiedan_fuwan',
  'juling_dan',
  'huaying_wan',
  'huashen_dan',
  'wudao_cha',
  'yuhua_lu',
  'dengxian_yin',
]);

export function getResourceAcquireGuide(state, resourceId) {
  ensureV2State(state);
  const player = state.player;
  const region = getRegion(player.regionId);
  const localStock = region.hasMarket ? getMarketStock(state) : [];

  if (resourceId === 'money') {
    return {
      id: 'money',
      name: '灵钱',
      icon: '',
      canQuickBuyHere: false,
      unitPrice: 0,
      marketName: `${region.name}坊市`,
      reasonIfNoBuy: '灵钱靠营生、差事和跑商赚取。',
      buyRegionId: null,
      sources: [
        '营生赚银：去「舆图 → 营生赚银」接稳定营生、跨州跑商或摆摊变现。',
        '宗门差事与月俸：办完宗门差事或过月领俸禄。',
        '打野与案卷：探索据点、击败敌人或结办黑山案卷。',
      ],
    };
  }

  if (resourceId === 'shards' || resourceId === 'xuanlu_shard') {
    const item = getItemById('xuanlu_shard');
    return {
      id: resourceId,
      name: item ? item.name : '碎箓',
      icon: item ? item.icon : 'assets/items/item-xuanlu-shard.webp',
      canQuickBuyHere: false,
      unitPrice: 0,
      marketName: `${region.name}坊市`,
      reasonIfNoBuy: '碎箓不在普通坊市零售，需靠探索、拍场或案卷获取。',
      buyRegionId: null,
      sources: [
        '险地探索：去昆仑·雷击焦林、玄黯古道探索或击杀报错雷灵、失控雷傀掉落。',
        '永宁拍卖会：永宁州城的黑市夜拍与半年大拍常出碎《玄箓》残页。',
        '黑山案卷：在「宗门 → 黑山案卷」办完案卷结案可得碎箓。',
        '宗门月俸与差事：晋升内门后每月发碎箓，昆仑「捡残箓」差事也会产出。',
      ],
    };
  }

  const item = getItemById(resourceId);
  const stockEntry = item
    ? localStock.find((row) => row.kind === 'item' && row.id === resourceId)
    : null;
  const stockLeft = stockEntry ? Math.max(0, Number(stockEntry.stock) || 0) : 0;
  const canQuickBuyHere = Boolean(region.hasMarket && stockEntry && stockLeft > 0);
  const unitPrice = stockEntry ? (Number(stockEntry.price) || Number(item && item.price) || 0) : (Number(item && item.price) || 0);
  const reasonIfNoBuy = canQuickBuyHere
    ? ''
    : (!region.hasMarket
      ? `当前所在【${region.name}】没有坊市。`
      : (stockEntry && stockLeft <= 0
        ? `本地坊市本月已售罄，下月补货或前往他州坊市。`
        : `当前【${region.name}坊市】不卖此物。`));

  let buyRegionId = null;
  if (!canQuickBuyHere) {
    if ((resourceId === 'herb_tianlu' || resourceId === 'seed_tianlu') && region.id !== 'nantian') {
      buyRegionId = 'nantian';
    } else if (region.id !== 'yongning' && YONGNING_BUYABLE_IDS.has(resourceId)) {
      buyRegionId = 'yongning';
    }
  }

  let sources = [];
  if (resourceId === 'herb_qinglu') {
    sources = [
      '坊市直购：永宁州城、辽东纸甲关、江南沉印泽坊市均有售（16文/株）。',
      '洞府药圃自种：在永宁坊市买青露草籽（30文），种下12天收3株。',
    ];
  } else if (resourceId === 'herb_chixue') {
    sources = [
      '坊市直购：永宁、辽东、沉印泽坊市均有售（28文/截）。',
      '洞府药圃自种：在永宁坊市买赤血藤籽（55文），种下16天收2截。',
    ];
  } else if (resourceId === 'herb_yinbai') {
    sources = [
      '永宁坊市直购：永宁州城坊市有售（45文/枝）。',
      '洞府药圃自种：在永宁坊市买阴柏苗（80文），养足20天收2枝。',
    ];
  } else if (resourceId === 'herb_tianlu' || resourceId === 'seed_tianlu') {
    sources = [
      '南天门废阶天兵黑市直购：天露玉芝（110文/株）、天露玉芝孢（180文/份）。',
      '洞府药圃自种：买天露玉芝孢种下24天可收2株。',
      '险地掉落：南天门废阶与司箓废庭探索或击杀巡天废雷将、封门镇天傀掉落。',
    ];
  } else if (resourceId === 'mat_liaodong_iron') {
    sources = ['坊市无售：前往【辽东纸甲关】推进主线或挑战首领「残编百户」必掉。'];
  } else if (resourceId === 'mat_jiangnan_pearl') {
    sources = ['坊市无售：前往【江南沉印泽】推进主线或挑战首领「泥胎判官」必掉。'];
  } else if (resourceId === 'mat_heishan_wick') {
    sources = ['坊市无售：前往【北地黑山】推进主线或挑战首领「卷宗食客」必掉。'];
  } else if (resourceId === 'mat_kunlun_jade') {
    sources = ['坊市无售：前往【昆仑山门遗址】推进主线或挑战首领「失控雷傀」必掉。'];
  } else if (resourceId === 'mat_xuanan_ink') {
    sources = ['坊市无售：前往【玄黯古道】推进主线或挑战首领「蚀月镇将」必掉。'];
  } else if (resourceId === 'mat_nantian_seal') {
    sources = ['坊市无售：前往【南天门废阶】推进主线或挑战首领「乱码司箓官」必掉。'];
  } else if (resourceId === 'mat_silu_core') {
    sources = ['坊市无售：前往【司箓废庭】推进主线或挑战首领「失控天命核」必掉。'];
  } else if (['seed_qinglu', 'seed_chixue', 'seed_yinbai'].includes(resourceId)) {
    sources = [
      '永宁坊市直购：仅永宁州城坊市有售灵草种子。',
    ];
  } else {
    const recipe = ALCHEMY_RECIPES.find((r) => r.outItemId === resourceId);
    if (recipe) {
      const ingDesc = (recipe.ingredients || []).map((ing) => {
        const ii = getItemById(ing.id);
        return `${ii ? ii.name : ing.id}×${ing.qty}`;
      }).join('、');
      sources.push(`洞府丹炉自炼：用「${recipe.name}」（需 ${ingDesc}）开炉炼制。`);
    }
    if (item && item.category === 'breakthrough') {
      if (['zhuji_pill', 'ningjing_san'].includes(resourceId)) {
        sources.push('初阶破境丹：坊市有售，也可在洞府丹炉自炼或宗门藏经阁兑换。');
      } else {
        sources.push('坊市无售：中高阶破境丹须通过洞府丹炉自炼（配齐对应州域首领掉落主材）、永宁半年大拍竞价、宗门藏经阁贡献兑换或高阶奇遇获取。');
      }
    } else if (sources.length === 0) {
      sources.push('坊市购买：前往永宁州城、辽东纸甲关或江南沉印泽坊市碰碰运气。');
    }
  }

  return {
    id: resourceId,
    name: item ? item.name : resourceId,
    icon: item ? item.icon : '',
    canQuickBuyHere,
    stockLeft,
    unitPrice,
    marketName: `${region.name}坊市`,
    reasonIfNoBuy,
    buyRegionId,
    sources,
  };
}

export function abandonSectMission(state) {
  if (!state || !state.player || !state.player.activeMission) {
    return { ok: false, msg: '手头没有在办的宗门差事。' };
  }
  const title = state.player.activeMission.title || '无名差事';
  state.player.activeMission = null;
  addChronicle(state, '宗门', `${state.player.name}放弃了差事「${title}」。`);
  return { ok: true, msg: `已放弃差事「${title}」，可以另接一桩。` };
}

export function getSectMissionGuide(state, mission) {
  ensureV2State(state);
  const m = mission || state.player.activeMission;
  if (!m) return null;
  const targetRegion = m.targetRegionId ? getRegion(m.targetRegionId) : null;
  const targetSite = targetRegion && m.targetSiteId ? getRegionSite(targetRegion.id, m.targetSiteId) : null;
  const currentRegion = getRegion(state.player.regionId);
  const currentSite = getRegionSite(currentRegion.id, state.player.siteId);
  const inTargetRegion = Boolean(targetRegion && currentRegion.id === targetRegion.id);
  const inTargetSite = Boolean(inTargetRegion && (!targetSite || (currentSite && currentSite.id === targetSite.id)));
  const siteLabel = m.targetSiteName
    || (targetRegion && targetSite ? `${targetRegion.name} · ${targetSite.name}` : (targetRegion ? targetRegion.name : '按差事说明办理'));
  const targetValue = Math.max(1, Number(m.targetValue) || 1);

  let stepHint = '';
  if (m.targetType === 'hunt' || m.targetType === 'boss_bounty') {
    stepHint = `前往【${siteLabel}】点「办理任务」，迎战并击败缩放强敌（共 ${targetValue} 次）。`;
  } else if (m.targetType === 'explore') {
    stepHint = `前往【${siteLabel}】点「办理任务」巡查，途中会遇伏或触发据点险情抉择（共 ${targetValue} 次）。`;
  } else if (m.targetType === 'collect') {
    stepHint = `前往【${siteLabel}】点「办理任务」闯阵或打赢守敌夺取（共 ${targetValue} 份）；背囊有存货也可直接上缴。`;
  } else if (m.targetType === 'clear_debt') {
    stepHint = `前往【${siteLabel}】点「办理任务」顶住拦截或破除阴印（若自己有债印，也可点下方黑山见证簿消债）。`;
  } else {
    stepHint = `前往【${siteLabel}】按提示办理即可。`;
  }

  let locationHint = '';
  if (!targetRegion) {
    locationHint = '请查看差事说明办理。';
  } else if (inTargetSite) {
    locationHint = `你正身处【${siteLabel}】，点下方按钮就能直接办理。`;
  } else if (inTargetRegion) {
    locationHint = `你已在【${targetRegion.name}】，切到据点【${targetSite ? targetSite.name : ''}】后点「办理任务」即可。`;
  } else {
    locationHint = `你现在在【${currentRegion.name}】，需先赶路去【${targetRegion.name}】，再到【${targetSite ? targetSite.name : ''}】点「办理任务」。`;
  }

  return {
    targetRegion,
    targetSite,
    siteLabel,
    inTargetRegion,
    inTargetSite,
    stepHint,
    locationHint,
  };
}

export const ENDGAME_ENDINGS = [
  {
    id: 'smash_throne',
    title: '砸碎空座 · 还世间无主',
    sub: '不替天庭当差，也不许任何人坐上去',
    text: '你举起兵刃劈裂那张空了三百年的交椅，乱码玉简与清场雷纹轰然散入云层。地上照样有饥荒、有纷争、有江湖快意，但从这一天起，再也没有一本写死众生寿数的《玄箓》压在头顶。',
  },
  {
    id: 'take_seal',
    title: '接掌司箓 · 重写新天规',
    sub: '压下顾无咎，自己提笔立新规',
    text: '你接过无主空印，当场划掉旧天庭的三百条荒唐旧例，把清场大阵拆成护地灵脉。人间官府不敢再拿死册骗人，各路散修也终于有了正经的晋升阶梯。',
  },
  {
    id: 'wander_free',
    title: '袖手逍遥 · 留身在江湖',
    sub: '空座爱谁坐谁坐，我回坊市吃碗热面',
    text: '你绕开空座转身走下废庭，顺手捎了两壶南天门的旧酒回永宁州城。市井里依旧讨价还价，茶摊边人声鼎沸，你收起修为在老街坐下，听了一下午新编的评书。',
  },
];

export function triggerEndgameEnding(state, endingId) {
  if (!state || !state.player) return { ok: false, msg: '没有可用的角色存档。' };
  const ending = ENDGAME_ENDINGS.find((e) => e.id === endingId) || ENDGAME_ENDINGS[0];
  state.player.endingId = ending.id;
  state.player.endingTitle = ending.title;
  addChronicle(state, '终章', `${state.player.name}登仙圆满，择下「${ending.title}」结局。`);
  return { ok: true, ending, msg: `已定下终章：「${ending.title}」。` };
}
