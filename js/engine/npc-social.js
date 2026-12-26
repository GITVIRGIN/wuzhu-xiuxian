import { REALMS, ROOTS } from '../data/world.js';
import { SKILLS, getItemById } from '../data/items-skills.js';
import {
  computeDerivedStats,
  addChronicle,
  addItem,
  removeItem,
  getItemQty,
  learnSkill,
  rollSkillAffix,
  randInt,
  pickRandom,
} from './state.js';
import { consumeDays } from './world-sim.js';
import { askNpcForCultivationGuide } from './mortal.js';

export const NPC_ACTIONS = [
  {
    id: 'chat',
    name: '闲聊',
    label: '闲聊',
    desc: '花1天陪对方说几句话，顺手攒点好感。',
    days: 1,
  },
  {
    id: 'guide',
    name: '请教引气',
    label: '请教引气',
    sub: '需好感25',
    desc: '凡胎开口请教引气门路，好感不低于25，且对方得是引气入道的修士。',
    mortalOnly: true,
  },
  {
    id: 'debate',
    name: '论道',
    label: '论道',
    desc: '花3天互通修行心得，按境界和好感得修为。',
    days: 3,
  },
  {
    id: 'gift',
    name: '赠礼',
    label: '赠礼',
    desc: '从背包挑一件东西送出去，按对方喜好涨好感。',
    requiresItem: true,
  },
  {
    id: 'ask',
    name: '索要',
    label: '索要',
    desc: '关系够近才好开口，成功能拿对方一件东西或灵钱。',
  },
  {
    id: 'spar',
    name: '切磋',
    label: '切磋',
    desc: '点到为止，不伤性命，赢输都会调整好感。',
    combat: true,
  },
  {
    id: 'swear',
    name: '结拜',
    label: '结拜',
    desc: '好感不低于55时可结为异姓兄弟。',
    threshold: 55,
  },
  {
    id: 'romance',
    name: '结为道侣',
    label: '结为道侣',
    desc: '好感不低于75时可结为道侣。',
    threshold: 75,
  },
  {
    id: 'apprentice',
    name: '拜师',
    label: '拜师',
    desc: '好感不低于45，且对方境界不低于你。',
    threshold: 45,
  },
  {
    id: 'steal',
    name: '偷窃',
    label: '偷窃',
    desc: '按双方身法判定，失手会掉大量好感，还可能被追打。',
    danger: true,
  },
  {
    id: 'kill',
    name: '截杀',
    label: '截杀',
    desc: '直接动手取命，会涨债印和恶名。',
    danger: true,
    combat: true,
  },
];

export const MENTOR_ACTIONS = [
  {
    id: 'mentor_teach',
    label: '师父点拨',
    sub: '每月1次 · 3天',
    desc: '请师父手把手拆解修行关窍，得大量修为并提升师父主修灵根。',
  },
  {
    id: 'mentor_art',
    label: '请授衣钵',
    sub: '好感60/75/90',
    desc: '随交情深浅向师父请授三阶看家功法（自带词条），学满则改为点化词条。',
  },
  {
    id: 'mentor_gift',
    label: '讨要护身资粮',
    sub: '每季1次 · 好感55',
    desc: '向师父讨些丹药、破境资粮或盘缠，境界越高给得越厚。',
  },
];

const ART_AFFINITY_THRESHOLDS = [60, 75, 90];

export function getMentorStatus(state, npc) {
  const clockMonth = Number(state && state.clock && state.clock.totalMonths) || 0;
  const playerRealm = Number(state && state.player && state.player.realmIdx) || 0;
  const affinity = Number(npc && npc.affinity) || 0;
  const artsGiven = Math.max(0, Number(npc && npc.mentorArtsGiven) || 0);
  const nextArtAffinity = artsGiven < 3 ? ART_AFFINITY_THRESHOLDS[artsGiven] : null;
  const lastGift = npc && typeof npc.lastMentorGiftMonth === 'number' ? npc.lastMentorGiftMonth : -99;
  const giftMonthsWait = Math.max(0, 3 - (clockMonth - lastGift));
  return {
    teachReady: !npc || npc.lastMentorTeachMonth !== clockMonth,
    artsGiven,
    nextArtAffinity,
    artReady: artsGiven < 3 && affinity >= nextArtAffinity,
    giftReady: affinity >= 55 && giftMonthsWait <= 0,
    giftMonthsWait,
    guardActive: Boolean(
      npc && npc.alive !== false && (Number(npc.realmIdx) || 0) >= playerRealm && affinity >= 50,
    ),
    guardPct: affinity >= 75 ? 22 : 15,
  };
}

export const COMPANION_ACTIONS = [
  {
    id: 'companion_dual',
    label: '双修合气',
    sub: '每月1次 · 5天',
    desc: '与道侣静坐互通气机，得大量修为并补满灵力，双方主灵根齐涨。',
  },
  {
    id: 'companion_heal',
    label: '温养本元',
    sub: '每月1次 · 2天',
    desc: '气血灵力饱腹一并养满；好感满85时每季还能替你化去一层债印。',
  },
  {
    id: 'companion_supply',
    label: '同心筹资',
    sub: '每季1次 · 好感75',
    desc: '道侣按你的境界分出一份修炼丹药、碎箓与盘缠。',
  },
];

const REALM_DUAL_BONUS = [40, 120, 300, 720, 1600, 3200, 6200, 11500, 21000, 38000];

export function getCompanionStatus(state, npc) {
  const clockMonth = Number(state && state.clock && state.clock.totalMonths) || 0;
  const affinity = Number(npc && npc.affinity) || 0;
  const lastSupply = npc && typeof npc.lastCompanionSupplyMonth === 'number' ? npc.lastCompanionSupplyMonth : -99;
  const supplyMonthsWait = Math.max(0, 3 - (clockMonth - lastSupply));
  const lastDebt = npc && typeof npc.lastCompanionClearDebt === 'number' ? npc.lastCompanionClearDebt : -99;
  const canClearDebt = affinity >= 85 && (clockMonth - lastDebt >= 3);
  return {
    dualReady: !npc || npc.lastCompanionDualMonth !== clockMonth,
    healReady: !npc || npc.lastCompanionHealMonth !== clockMonth,
    canClearDebt,
    supplyReady: affinity >= 75 && supplyMonthsWait <= 0,
    supplyMonthsWait,
    bonusActive: affinity >= 70,
    guardPct: affinity >= 90 ? 16 : 12,
  };
}

const ROOT_LIKED_IDS = {
  sword: ['xuanlu_shard', 'jianzheng_page', 'chijin_sword', 'leiyin_broken'],
  thunder: ['incense', 'leiyin_broken', 'copper_waist_token', 'xuanlu_shard'],
  water: ['triple_contract', 'shuiqi_scroll', 'xuanlu_shard'],
  ghost: ['incense', 'jianzheng_page', 'jianzheng_book', 'empty_roster'],
  body: ['zhijia_token', 'zhijia_armor', 'huixue_dan', 'guben_wan'],
  talisman: ['incense', 'cuoyin_zhusha', 'xuanlu_shard', 'jianzheng_page'],
};

const ROOT_BATTLE_SKILLS = {
  sword: [
    { name: '撩草剑', mult: 1.1 },
    { name: '断风斩', mult: 1.35, bleed: 2 },
  ],
  thunder: [
    { name: '掌心雷', mult: 1.15 },
    { name: '雷鞭裂甲', mult: 1.35, stun: 1 },
  ],
  water: [
    { name: '水针渡穴', mult: 1.1 },
    { name: '缠水锁', mult: 1.3, stun: 1 },
  ],
  ghost: [
    { name: '冷手扣脉', mult: 1.1 },
    { name: '阴爪翻册', mult: 1.3, bleed: 2 },
  ],
  body: [
    { name: '崩拳', mult: 1.15 },
    { name: '纸甲硬顶', mult: 1.25, shield: 14 },
  ],
  talisman: [
    { name: '桃木拍鬼符', mult: 1.1 },
    { name: '镇纸符', mult: 1.25, stun: 1 },
  ],
};

function cloneData(data) {
  return JSON.parse(JSON.stringify(data));
}

function getNpc(state, npcId) {
  if (!state || !Array.isArray(state.npcs)) return null;
  return state.npcs.find((npc) => npc && npc.id === npcId) || null;
}

function pickLine(npc, key, fallback = '') {
  const lines = npc && npc.lines && Array.isArray(npc.lines[key]) ? npc.lines[key] : [];
  if (lines.length === 0) return fallback;
  return pickRandom(lines) || fallback;
}

function updateRelation(npc) {
  if (!npc || npc.alive === false) return;
  const affinity = Number(npc.affinity) || 0;
  const special = ['结义', '道侣', '师徒'];
  if (special.includes(npc.relation)) {
    if (affinity >= 25) return;
    npc.relation = '相识';
    return;
  }
  if (affinity <= -30) {
    npc.relation = '仇敌';
    return;
  }
  if (npc.relation === '仇敌' && affinity < 10) return;
  if (affinity >= 45) npc.relation = '好友';
  else if (affinity >= 10) npc.relation = '相识';
  else npc.relation = '陌生';
}

function applyAffinity(state, npc, delta, opts = {}) {
  const before = Number(npc.affinity) || 0;
  let change = Number(delta) || 0;
  if (change > 0) {
    const derived = computeDerivedStats(state);
    change = Math.round(change * derived.affinityMul);
  }
  const after = Math.max(0, Math.min(100, before + change));
  npc.affinity = after;
  if (!opts.skipRelation) updateRelation(npc);
  return after - before;
}

function getGiftPreference(npc, item) {
  if (!npc || !item) return 'neutral';
  if (npc.id === 'shopkeeper' || String(npc.name).includes('断指掌柜')) {
    if (item.id === 'incense' || item.id === 'cuoyin_zhusha') return 'like';
    if (item.category === 'artifact') return 'dislike';
    return 'neutral';
  }
  if (npc.id === 'zhao_leigong' || String(npc.name).includes('赵雷公')) {
    if (item.category === 'pill' || item.category === 'breakthrough') return 'like';
    if (String(item.id).includes('jiu') || String(item.name).includes('酒')) return 'like';
    if (item.id === 'incense' || item.id === 'xuanlu_shard' || item.id === 'jianzheng_page') {
      return 'dislike';
    }
    return 'neutral';
  }
  const rootLikes = ROOT_LIKED_IDS[npc.root] || [];
  if (rootLikes.includes(item.id)) return 'like';
  if (item.category === 'pill' || item.category === 'breakthrough') {
    if (['sword', 'thunder', 'body'].includes(npc.root)) return 'like';
  }
  if (npc.root === 'water' && item.id === 'incense') return 'dislike';
  if (npc.root === 'thunder' && item.id === 'xuanlu_shard') return 'dislike';
  return 'neutral';
}

function takeFromNpc(state, npc, opts = {}) {
  const inventory = Array.isArray(npc.inventory)
    ? npc.inventory.filter((row) => row && row.qty > 0 && getItemById(row.id))
    : [];
  const money = Math.max(0, Number(npc.money) || 0);
  const canTakeItem = inventory.length > 0;
  const canTakeMoney = opts.allowMoney !== false && money >= 10;
  if (!canTakeItem && !canTakeMoney) return null;

  const preferItem = canTakeItem && (!canTakeMoney || Math.random() < 0.65);
  if (preferItem) {
    const picked = pickRandom(inventory);
    const row = npc.inventory.find((entry) => entry && entry.id === picked.id);
    if (!row) return null;
    row.qty = Math.max(0, (Number(row.qty) || 0) - 1);
    if (row.qty <= 0) {
      const idx = npc.inventory.indexOf(row);
      if (idx >= 0) npc.inventory.splice(idx, 1);
    }
    addItem(state, row.id, 1);
    const item = getItemById(row.id);
    return { type: 'item', id: row.id, name: item ? item.name : row.id, qty: 1 };
  }

  const baseTake = randInt(10, 30) + (Number(npc.realmIdx) || 0) * 10;
  const amount = Math.max(1, Math.min(money, baseTake));
  npc.money = money - amount;
  state.player.money = (Number(state.player.money) || 0) + amount;
  return { type: 'money', amount };
}

function hasMaster(state, npcId) {
  if (!state || !Array.isArray(state.npcs)) return false;
  return state.npcs.some(
    (npc) => npc && npc.id !== npcId && npc.alive !== false && npc.relation === '师徒',
  );
}

export function buildNpcEnemy(npc) {
  if (!npc || npc.alive === false) return null;
  const realmIdx = Math.max(0, Math.min(REALMS.length - 1, Number(npc.realmIdx) || 0));
  const realm = REALMS[realmIdx];
  const stageIdx = Math.max(0, Math.min(realm.stageNames.length - 1, Number(npc.stageIdx) || 0));
  const hpMax = Math.max(1, Math.round(Number(npc.hpMax) || realm.hpBase));
  const stageFactor = 1 + stageIdx * 0.08;
  const atk = Math.max(1, Math.round(Number(npc.atk) || realm.atkBase * stageFactor));
  const def = Math.max(0, Math.round(Number(npc.def) || realm.defBase * stageFactor));
  const spd = Math.max(1, Math.round(Number(npc.spd) || realm.spdBase * stageFactor));
  const skills = cloneData(ROOT_BATTLE_SKILLS[npc.root] || ROOT_BATTLE_SKILLS.body);
  const dropTable = (Array.isArray(npc.inventory) ? npc.inventory : [])
    .filter((row) => row && row.id && getItemById(row.id))
    .map((row) => ({
      itemId: row.id,
      chance: Math.min(0.85, 0.35 + realmIdx * 0.04),
      qty: Math.min(2, Math.max(1, Number(row.qty) || 1)),
    }));

  return {
    id: npc.id,
    npcId: npc.id,
    isNpc: true,
    isBoss: false,
    name: npc.name,
    title: npc.title || '',
    portrait: npc.portrait,
    avatar: npc.avatar,
    realmIdx,
    stageIdx,
    root: npc.root,
    gender: npc.gender,
    hp: hpMax,
    hpMax,
    mp: realm.mpBase,
    mpMax: realm.mpBase,
    atk,
    def,
    spd,
    crit: Math.min(0.28, 0.04 + realmIdx * 0.025 + stageIdx * 0.01),
    expReward: Math.max(
      40,
      Math.round(Number((realm.expNeed && realm.expNeed[stageIdx]) || 100) * 0.9 + realmIdx * 80),
    ),
    moneyReward: Math.min(
      Math.max(0, Number(npc.money) || 0),
      Math.round(60 + realmIdx * 90 + stageIdx * 35),
    ),
    shardChance: Math.min(0.9, 0.18 + realmIdx * 0.08),
    dropTable,
    skills,
    intro: `${npc.name}把架子拉开，${npc.title || '散修'}的手段不打算留手。`,
    defeatLine: `${npc.name}收了势，把这一场恩怨记回心里。`,
    affinity: Number(npc.affinity) || 0,
    relation: npc.relation,
  };
}

function makeResult(ok, msg, extra = {}) {
  return {
    ok,
    msg,
    lines: Array.isArray(extra.lines) ? extra.lines : [],
    affinityDelta: Number(extra.affinityDelta) || 0,
    ...extra,
  };
}

export function performNpcAction(state, npcId, actionId, payload = {}) {
  const npc = getNpc(state, npcId);
  if (!npc) return makeResult(false, '名录里找不到这个人。');
  if (npc.alive === false) return makeResult(false, `${npc.name}已经不在了。`);

  const player = state.player;
  const action = String(actionId || '');

  if (action === 'chat') {
    const { rolledMonth, monthEvents } = consumeDays(state, 1);
    const delta = applyAffinity(state, npc, randInt(2, 4));
    const chatLine = pickLine(npc, 'chat', `${npc.name}嗯了一声，没多说。`);
    const greetLine = (Number(npc.affinity) || 0) >= 10 ? pickLine(npc, 'greet', '') : '';
    const lines = [greetLine, chatLine].filter(Boolean);
    return makeResult(
      true,
      `你陪${npc.name}聊了一天，好感${delta >= 0 ? '+' : ''}${delta}。`,
      { lines, affinityDelta: delta, rolledMonth, monthEvents },
    );
  }

  if (action === 'guide') {
    if (player.isMortal !== true) {
      return makeResult(false, '已经引气入道，不必再请教这个。');
    }
    const res = askNpcForCultivationGuide(state, npcId);
    if (!res || !res.ok) {
      return makeResult(
        false,
        (res && res.msg) || `${npc.name}没接这个话。`,
        { lines: [], affinityDelta: 0, guideResult: res || null },
      );
    }
    return makeResult(
      true,
      res.msg || `${npc.name}替你指了引气的门路。`,
      {
        lines: Array.isArray(res.lines) ? res.lines : [res.guideText || res.msg],
        affinityDelta: 0,
        guideResult: res,
        ascendedResult: res,
        ascended: true,
      },
    );
  }

  if (action === 'debate') {
    const { rolledMonth, monthEvents } = consumeDays(state, 3);
    const derived = computeDerivedStats(state);
    const affinity = Number(npc.affinity) || 0;
    const npcRealm = Number(npc.realmIdx) || 0;
    const playerRealm = Number(player.realmIdx) || 0;
    let base = 14 + npcRealm * 10 + (Number(npc.stageIdx) || 0) * 4 + Math.floor(affinity / 12);
    if (npcRealm > playerRealm) base = Math.round(base * 1.5);
    else if (npcRealm < playerRealm - 1) base = Math.round(base * 0.6);
    const expGain = Math.max(5, Math.round(base * derived.expMul));
    player.exp = (Number(player.exp) || 0) + expGain;
    const delta = applyAffinity(state, npc, 3);
    const line = pickLine(npc, 'chat', `${npc.name}讲了几句修行上的门道。`);
    const lines = [`${npc.name}：${line}`, `论道三日，修为加${expGain}。`];
    addChronicle(
      state,
      '人物',
      `${player.name}与${npc.name}论道三日，修为加${expGain}，好感${delta >= 0 ? '+' : ''}${delta}。`,
    );
    return makeResult(
      true,
      `与${npc.name}论道三天，修为加${expGain}，好感${delta >= 0 ? '+' : ''}${delta}。`,
      { lines, affinityDelta: delta, expGain, rolledMonth, monthEvents },
    );
  }

  if (action === 'gift') {
    const giftPayload = payload && typeof payload === 'object' ? payload : { itemId: payload };
    const itemId = giftPayload.itemId || giftPayload.id;
    const amount = Math.max(1, Math.floor(Number(giftPayload.qty) || 1));
    if (!itemId) return makeResult(false, '没有选中要送的东西。');
    const item = getItemById(itemId);
    if (!item) return makeResult(false, '没有这件东西。');
    if (getItemQty(state, itemId) < amount) {
      return makeResult(false, `背包里没有${amount}份${item.name}。`);
    }
    if (!removeItem(state, itemId, amount)) {
      return makeResult(false, `背包里没有${amount}份${item.name}。`);
    }
    const totalPrice = Math.max(1, Number(item.price) || 1) * amount;
    const preference = getGiftPreference(npc, item);
    let baseDelta = 1;
    if (preference === 'like') baseDelta = Math.max(3, Math.min(30, Math.round(totalPrice / 5)));
    else if (preference === 'neutral') baseDelta = Math.max(1, Math.min(12, Math.round(totalPrice / 12)));
    else baseDelta = Math.max(0, Math.min(2, Math.round(totalPrice / 30)));
    const delta = applyAffinity(state, npc, baseDelta);
    const lineKey = preference === 'like'
      ? 'giftLike'
      : (preference === 'dislike' ? 'giftDislike' : 'chat');
    const fallback = preference === 'like'
      ? `${npc.name}收下${item.name}，点了点头。`
      : (preference === 'dislike'
        ? `${npc.name}把${item.name}放到一边，没多大兴趣。`
        : `${npc.name}收下${item.name}，记你一份人情。`);
    const lines = [`${npc.name}：${pickLine(npc, lineKey, fallback)}`];
    const reaction = preference === 'like' ? '正合心意' : (preference === 'dislike' ? '不太对路' : '收下了');
    addChronicle(
      state,
      '人物',
      `${player.name}送了${npc.name}${item.name}${amount > 1 ? `×${amount}` : ''}，${reaction}，好感${delta >= 0 ? '+' : ''}${delta}。`,
    );
    return makeResult(
      true,
      `把${item.name}${amount > 1 ? `×${amount}` : ''}送给${npc.name}，${reaction}，好感${delta >= 0 ? '+' : ''}${delta}。`,
      { lines, affinityDelta: delta, liked: preference === 'like', preference },
    );
  }

  if (action === 'ask') {
    const affinity = Number(npc.affinity) || 0;
    const relation = String(npc.relation || '陌生');
    let chance = 0.12 + affinity * 0.006;
    if (relation === '好友') chance += 0.18;
    if (['结义', '道侣', '师徒'].includes(relation)) chance += 0.28;
    if (relation === '仇敌') chance = 0.02;
    chance = Math.max(0.02, Math.min(0.9, chance));
    if (Math.random() >= chance) {
      const delta = applyAffinity(state, npc, -3);
      const lines = ['这点交情，还开不了口。', `${npc.name}摇摇头，把话岔开了。`];
      addChronicle(state, '人物', `${player.name}向${npc.name}开口讨东西，碰了一鼻子灰，好感${delta}。`);
      return makeResult(
        false,
        `开口没成，${npc.name}没接这个话，好感${delta}。`,
        { lines, affinityDelta: delta, rolledMonth: 0 },
      );
    }
    const loot = takeFromNpc(state, npc);
    if (!loot) {
      const delta = applyAffinity(state, npc, -1);
      return makeResult(
        false,
        `${npc.name}两手空空，什么也没讨到。`,
        { lines: [`${npc.name}：我自己都还缺钱。`], affinityDelta: delta },
      );
    }
    if (loot.type === 'item') {
      const lines = [`${npc.name}：拿去用，别再来磨我。`];
      addChronicle(state, '人物', `${player.name}向${npc.name}要走了${loot.name}。`);
      return makeResult(
        true,
        `${npc.name}分了你一份${loot.name}。`,
        { lines, affinityDelta: 0, loot, rolledMonth: 0 },
      );
    }
    const lines = [`${npc.name}：就这些，省着花。`];
    addChronicle(state, '人物', `${player.name}向${npc.name}要走了${loot.amount}文。`);
    return makeResult(
      true,
      `${npc.name}分了你${loot.amount}文。`,
      { lines, affinityDelta: 0, loot, rolledMonth: 0 },
    );
  }

  if (action === 'spar') {
    const enemy = buildNpcEnemy(npc);
    if (!enemy) return makeResult(false, `${npc.name}已经不在了。`);
    return makeResult(
      true,
      `${npc.name}摆开架势，等你先出手。`,
      {
        lines: [`${npc.name}：来，点到为止。`],
        affinityDelta: 0,
        enterCombat: {
          enemy,
          opts: { kind: 'spar', npcId: npc.id },
        },
      },
    );
  }

  if (action === 'swear') {
    const affinity = Number(npc.affinity) || 0;
    if (npc.relation === '结义' || npc.relation === '道侣') {
      return makeResult(false, `你和${npc.name}早就不是外人了。`);
    }
    if (affinity < 55) {
      return makeResult(false, `${npc.name}和你交情还浅，结拜要好感不低于55。`);
    }
    npc.relation = '结义';
    const delta = applyAffinity(state, npc, 5, { skipRelation: true });
    addChronicle(state, '人物', `${player.name}与${npc.name}结为异姓兄弟，好感${delta >= 0 ? '+' : ''}${delta}。`);
    return makeResult(
      true,
      `与${npc.name}结拜，从此同进同退。`,
      { lines: [`${npc.name}：从今天起，你我的恩怨绑在一处，谁也不许背后撂手。`], affinityDelta: delta },
    );
  }

  if (action === 'romance') {
    const affinity = Number(npc.affinity) || 0;
    if (npc.relation === '道侣') {
      return makeResult(false, `你和${npc.name}已经是道侣了。`);
    }
    if (affinity < 75) {
      return makeResult(false, `${npc.name}还没到谈道侣的份上，好感要到75。`);
    }
    npc.relation = '道侣';
    const delta = applyAffinity(state, npc, 5, { skipRelation: true });
    addChronicle(state, '人物', `${player.name}与${npc.name}结为道侣，好感${delta >= 0 ? '+' : ''}${delta}。`);
    return makeResult(
      true,
      `与${npc.name}结为道侣，从此同修同住。`,
      { lines: [`${npc.name}：往后你走的路，我陪你走一半。`], affinityDelta: delta },
    );
  }

  if (action === 'apprentice') {
    const affinity = Number(npc.affinity) || 0;
    const playerRealm = Number(player.realmIdx) || 0;
    const playerStage = Number(player.stageIdx) || 0;
    const npcRealm = Number(npc.realmIdx) || 0;
    const npcStage = Number(npc.stageIdx) || 0;
    if (affinity < 45) {
      return makeResult(false, `拜师要好感不低于45，${npc.name}还没点头。`);
    }
    const npcHigher = npcRealm > playerRealm
      || (npcRealm === playerRealm && npcStage >= playerStage);
    if (!npcHigher) {
      return makeResult(false, `${npc.name}境界不比你高，教不了你什么。`);
    }
    if (npc.relation === '师徒') {
      return makeResult(false, `${npc.name}已经是你的师父了。`);
    }
    if (hasMaster(state, npc.id)) {
      return makeResult(false, '你已经有一位师父了，先顾好眼前这一位。');
    }
    npc.relation = '师徒';
    const delta = applyAffinity(state, npc, 5, { skipRelation: true });
    addChronicle(state, '人物', `${player.name}拜${npc.name}为师，好感${delta >= 0 ? '+' : ''}${delta}。`);
    return makeResult(
      true,
      `拜${npc.name}为师，往后跟着学本事。`,
      { lines: [`${npc.name}：进了我的门，先学把字写端正，把事做明白。`], affinityDelta: delta },
    );
  }

  if (action === 'steal') {
    const derived = computeDerivedStats(state);
    const affinity = Number(npc.affinity) || 0;
    const diff = Number(derived.spd) - Number(npc.spd || 10);
    const chance = Math.max(0.08, Math.min(0.85, 0.35 + diff * 0.03 + affinity * 0.001));
    if (Math.random() < chance) {
      const loot = takeFromNpc(state, npc);
      if (!loot) {
        return makeResult(false, `${npc.name}身上没东西可摸。`, { lines: ['翻了半天，什么也没摸到。'] });
      }
      if (loot.type === 'item') {
        addChronicle(state, '人物', `${player.name}从${npc.name}身上顺走了${loot.name}。`);
        return makeResult(
          true,
          `手快，顺走了${npc.name}的${loot.name}。`,
          { lines: ['到手了，没人看见。'], affinityDelta: 0, loot },
        );
      }
      addChronicle(state, '人物', `${player.name}从${npc.name}钱袋里摸走了${loot.amount}文。`);
      return makeResult(
        true,
        `手快，从${npc.name}钱袋里摸走${loot.amount}文。`,
        { lines: ['钱袋轻了，人还没回头。'], affinityDelta: 0, loot },
      );
    }

    const brokeSpecial = ['结义', '道侣', '师徒'].includes(npc.relation);
    let delta = applyAffinity(state, npc, -20, { skipRelation: true });
    if (brokeSpecial) {
      npc.relation = '仇敌';
      delta = applyAffinity(state, npc, -10, { skipRelation: true });
    } else {
      updateRelation(npc);
    }
    const lines = [pickLine(npc, 'stealFail', `${npc.name}一把扣住你的手腕。`)];
    let enterCombat = undefined;
    let msg = `手被${npc.name}当场按住，好感${delta}。`;
    if (Math.random() < 0.45) {
      npc.relation = '仇敌';
      const enemy = buildNpcEnemy(npc);
      if (enemy) {
        enterCombat = { enemy, opts: { kind: 'ambush', npcId: npc.id } };
        msg = `偷窃失手，${npc.name}追了上来，好感${delta}。`;
        lines.push(`${npc.name}：偷到我头上，留下点东西再走。`);
      }
    }
    addChronicle(state, '人物', `${player.name}偷${npc.name}的东西失手，好感${delta}。`);
    return makeResult(false, msg, { lines, affinityDelta: delta, enterCombat });
  }

  if (action === 'kill') {
    const enemy = buildNpcEnemy(npc);
    if (!enemy) return makeResult(false, `${npc.name}已经不在了。`);
    return makeResult(
      true,
      `你朝${npc.name}亮了兵器，这一场没有退路。`,
      {
        lines: [`${npc.name}：你确定要走到这一步？`],
        affinityDelta: 0,
        enterCombat: {
          enemy,
          opts: { kind: 'kill_npc', npcId: npc.id },
        },
      },
    );
  }

  if (action === 'mentor_teach' || action === 'mentor_art' || action === 'mentor_gift') {
    if (npc.relation !== '师徒') {
      return makeResult(false, `${npc.name}还不是你的师父。`);
    }
    if (player.isMortal === true) {
      return makeResult(false, '先引气入道，再请师父传功点拨。');
    }

    if (action === 'mentor_teach') {
      const curMonth = Number(state.clock && state.clock.totalMonths) || 0;
      if (npc.lastMentorTeachMonth === curMonth) {
        return makeResult(false, `本月已经受过${npc.name}的点拨，先把门道消化了，下月再来。`);
      }
      const { rolledMonth, monthEvents } = consumeDays(state, 3);
      npc.lastMentorTeachMonth = Number(state.clock && state.clock.totalMonths) || curMonth;
      const derived = computeDerivedStats(state);
      const npcRealm = Number(npc.realmIdx) || 0;
      const affinity = Number(npc.affinity) || 0;
      const expGain = Math.max(25, Math.round((34 + npcRealm * 24 + affinity * 0.65) * derived.expMul));
      player.exp = (Number(player.exp) || 0) + expGain;
      const rootMeta = ROOTS.find((r) => r.id === npc.root);
      const rootLabel = rootMeta ? rootMeta.name : (npc.root || '');
      let rootNote = '';
      if (npc.root && player.roots && typeof player.roots[npc.root] === 'number') {
        player.roots[npc.root] += 2;
        rootNote = `，${rootLabel}灵根+2`;
      }
      const delta = applyAffinity(state, npc, 2, { skipRelation: true });
      const msg = `师父${npc.name}点拨三天，修为+${expGain}${rootNote}，好感+${delta}。`;
      addChronicle(state, '人物', `${player.name}受师父${npc.name}点拨三日，修为+${expGain}${rootNote}。`);
      return makeResult(
        true,
        msg,
        {
          lines: [
            `${npc.name}把几处卡壳的气口逐一拆给你看，又敲了敲你的手腕纠正起势。`,
            `三日下来，修为进了${expGain}${rootNote}。`,
          ],
          expGain,
          affinityDelta: delta,
          rolledMonth,
          monthEvents,
        },
      );
    }

    if (action === 'mentor_art') {
      const artsGiven = Math.max(0, Number(npc.mentorArtsGiven) || 0);
      if (artsGiven >= 3) {
        return makeResult(false, `${npc.name}看家的三阶衣钵都已经传给你了，往后靠你自己融会贯通。`);
      }
      const needAff = ART_AFFINITY_THRESHOLDS[artsGiven];
      const affinity = Number(npc.affinity) || 0;
      if (affinity < needAff) {
        return makeResult(false, `请授第${artsGiven + 1}阶衣钵需师徒好感达到${needAff}（当前${affinity}）。`);
      }
      const learned = Array.isArray(player.learnedSkills) ? player.learnedSkills : [];
      const maxRealm = Math.max(Number(npc.realmIdx) || 0, (Number(player.realmIdx) || 0) + 1);
      const tierAllow = artsGiven === 0
        ? ['blue', 'purple']
        : (artsGiven === 1
          ? ['purple', 'orange']
          : (affinity >= 95 && (Number(player.realmIdx) || 0) >= 5 ? ['orange', 'red'] : ['orange', 'purple']));
      const byTier = (list) => list.filter((s) => tierAllow.includes(s.rarity));
      const rootMatchAll = SKILLS
        .filter((s) => !s.isMortalSkill && s.root === npc.root && !learned.includes(s.id) && Number(s.realmMin || 0) <= maxRealm)
        .sort((a, b) => Number(a.realmMin || 0) - Number(b.realmMin || 0));
      const rootTiered = byTier(rootMatchAll);
      const fallbackAll = SKILLS
        .filter((s) => !s.isMortalSkill && !learned.includes(s.id) && Number(s.realmMin || 0) <= maxRealm)
        .sort((a, b) => Number(a.realmMin || 0) - Number(b.realmMin || 0));
      const fallbackTiered = byTier(fallbackAll);
      const chosenSkill = rootTiered[0] || fallbackTiered[0] || rootMatchAll[0] || fallbackAll[0] || null;

      if (chosenSkill) {
        learnSkill(state, chosenSkill.id);
        if (!player.skillAffixes || typeof player.skillAffixes !== 'object') player.skillAffixes = {};
        const curAffixes = Array.isArray(player.skillAffixes[chosenSkill.id])
          ? player.skillAffixes[chosenSkill.id]
          : [];
        const affix = rollSkillAffix(chosenSkill, curAffixes);
        if (affix && !curAffixes.includes(affix.id)) {
          player.skillAffixes[chosenSkill.id] = [...curAffixes, affix.id].slice(0, 3);
        }
        npc.mentorArtsGiven = artsGiven + 1;
        const affixNote = affix ? `（自带词条「${affix.name}」）` : '';
        const msg = `师父${npc.name}传你第${artsGiven + 1}阶衣钵「${chosenSkill.name}」${affixNote}！`;
        addChronicle(state, '人物', `${npc.name}将第${artsGiven + 1}阶衣钵「${chosenSkill.name}」传给了${player.name}。`);
        return makeResult(
          true,
          msg,
          {
            lines: [
              `${npc.name}从袖里抽出旧抄本推过来：“收好，别丢了门里的手艺。”`,
              `学会「${chosenSkill.name}」${affixNote}。`,
            ],
            skillId: chosenSkill.id,
          },
        );
      }

      player.shards = (Number(player.shards) || 0) + 1;
      npc.mentorArtsGiven = artsGiven + 1;
      let extraNote = '碎箓+1片';
      const firstLearnedId = learned[0];
      if (firstLearnedId) {
        const sk = SKILLS.find((s) => s.id === firstLearnedId);
        if (sk) {
          if (!player.skillAffixes || typeof player.skillAffixes !== 'object') player.skillAffixes = {};
          const curAffixes = Array.isArray(player.skillAffixes[sk.id]) ? player.skillAffixes[sk.id] : [];
          if (curAffixes.length < 3) {
            const affix = rollSkillAffix(sk, curAffixes);
            if (affix) {
              player.skillAffixes[sk.id] = [...curAffixes, affix.id];
              extraNote += `，「${sk.name}」添词条「${affix.name}」`;
            }
          } else {
            player.exp = (Number(player.exp) || 0) + 120;
            extraNote += '，修为+120';
          }
        }
      }
      const msg = `师父${npc.name}见你功法皆已上手，改授第${artsGiven + 1}阶衣钵点化：${extraNote}。`;
      addChronicle(state, '人物', `${npc.name}点化${player.name}第${artsGiven + 1}阶衣钵：${extraNote}。`);
      return makeResult(true, msg, { lines: [`${npc.name}替你理顺了几处旧招式。`, extraNote] });
    }

    const curMonth = Number(state.clock && state.clock.totalMonths) || 0;
    const affinity = Number(npc.affinity) || 0;
    if (affinity < 55) {
      return makeResult(false, `向师父讨资粮需好感不低于55（当前${affinity}）。`);
    }
    const playerRealmIdx = Number(player.realmIdx) || 0;
    if (
      npc.mentorGearGift
      && !npc.mentorGearGiven
      && affinity >= (Number(npc.mentorGearAffinity) || 85)
      && playerRealmIdx >= (Number(npc.mentorGearMinRealm) || 3)
    ) {
      const gItem = getItemById(npc.mentorGearGift);
      if (gItem) {
        addItem(state, gItem.id, 1);
        npc.mentorGearGiven = true;
        npc.lastMentorGiftMonth = curMonth;
        const msg = `师父${npc.name}见你火候到了，将压箱底的随身器物「${gItem.name}」赐予你！`;
        addChronicle(state, '人物', `${npc.name}将随身套装器物「${gItem.name}」传给了${player.name}。`);
        return makeResult(true, msg, {
          lines: [`${npc.name}解下压箱底的宝物推到你面前：“拿去用，别丢了咱们的名头。”`, `获得 ${gItem.name}×1。`],
          itemId: gItem.id,
        });
      }
    }
    const lastM = typeof npc.lastMentorGiftMonth === 'number' ? npc.lastMentorGiftMonth : -99;
    if (curMonth - lastM < 3) {
      return makeResult(false, `师父上回给的资粮还没满三个月，再等${3 - (curMonth - lastM)}个月来开口。`);
    }
    npc.lastMentorGiftMonth = curMonth;
    const derived = computeDerivedStats(state);
    const realm = REALMS[Math.max(0, Math.min(REALMS.length - 1, Number(player.realmIdx) || 0))];
    const coin = 45 + (Number(npc.realmIdx) || 0) * 35;
    player.money = (Number(player.money) || 0) + coin;
    let giftDesc = '';
    if (affinity >= 70 && realm && realm.breakthroughItem && getItemQty(state, realm.breakthroughItem) <= 0) {
      addItem(state, realm.breakthroughItem, 1);
      const bi = getItemById(realm.breakthroughItem);
      giftDesc = `${bi ? bi.name : realm.breakthroughItem}×1`;
    } else if (npc.id === 'lu_qinglu') {
      addItem(state, 'jianzheng_page', 1);
      addItem(state, 'juqi_san', 1);
      giftDesc = '蓝布见证残页×1、聚气散×1';
    } else if ((Number(player.hp) || 0) < derived.hpMax * 0.6) {
      addItem(state, 'huixue_dan', 2);
      giftDesc = '回血丹×2';
    } else {
      addItem(state, 'juqi_san', 2);
      giftDesc = '聚气散×2';
    }
    const msg = `师父${npc.name}递来护身资粮：${giftDesc}，另塞了${coin}文盘缠。`;
    addChronicle(state, '人物', `${npc.name}给了${player.name}护身资粮：${giftDesc}、${coin}文。`);
    return makeResult(
      true,
      msg,
      {
        lines: [`${npc.name}：“在外头少逞强，丹药贴身放稳。”`, `获得 ${giftDesc}，灵钱+${coin}文。`],
      },
    );
  }

  if (action === 'companion_dual' || action === 'companion_heal' || action === 'companion_supply') {
    if (npc.relation !== '道侣') {
      return makeResult(false, `${npc.name}还不是你的道侣。`);
    }
    if (player.isMortal === true) {
      return makeResult(false, '先引气入道，再谈道侣同修。');
    }
    const curMonth = Number(state.clock && state.clock.totalMonths) || 0;
    const affinity = Number(npc.affinity) || 0;

    if (action === 'companion_dual') {
      if (npc.lastCompanionDualMonth === curMonth) {
        return makeResult(false, `本月已经和${npc.name}双修合气过，下月再同坐。`);
      }
      const { rolledMonth, monthEvents } = consumeDays(state, 5);
      npc.lastCompanionDualMonth = Number(state.clock && state.clock.totalMonths) || curMonth;
      const derived = computeDerivedStats(state);
      const maxRealm = Math.max(Number(npc.realmIdx) || 0, Number(player.realmIdx) || 0);
      const dualBonus = REALM_DUAL_BONUS[Math.min(REALM_DUAL_BONUS.length - 1, maxRealm)] || 40;
      const expGain = Math.max(40, Math.round((45 + maxRealm * 32 + dualBonus) * derived.expMul));
      player.exp = (Number(player.exp) || 0) + expGain;
      player.mp = derived.mpMax;
      const rootNotes = [];
      if (npc.root && player.roots && typeof player.roots[npc.root] === 'number') {
        player.roots[npc.root] += 1;
        const rm = ROOTS.find((r) => r.id === npc.root);
        rootNotes.push(`${rm ? rm.name : npc.root}灵根+1`);
      }
      if (player.roots) {
        let bestRoot = null;
        let bestVal = -1;
        for (const r of ROOTS) {
          const val = Number(player.roots[r.id]) || 0;
          if (val > bestVal) {
            bestVal = val;
            bestRoot = r;
          }
        }
        if (bestRoot && bestRoot.id !== npc.root) {
          player.roots[bestRoot.id] += 1;
          rootNotes.push(`${bestRoot.name}灵根+1`);
        }
      }
      const delta = applyAffinity(state, npc, 3, { skipRelation: true });
      const rootText = rootNotes.length ? `，${rootNotes.join('、')}` : '';
      const msg = `与道侣${npc.name}双修合气五日，修为+${expGain}${rootText}，灵力回满，好感+${delta}。`;
      addChronicle(state, '人物', `${player.name}与道侣${npc.name}双修合气五日，修为+${expGain}。`);
      return makeResult(true, msg, {
        lines: [`${npc.name}和你背靠背引气周天，两股灵息合在一处，五日过得极稳。`, `修为+${expGain}${rootText}，灵力已回满。`],
        expGain,
        affinityDelta: delta,
        rolledMonth,
        monthEvents,
      });
    }

    if (action === 'companion_heal') {
      if (npc.lastCompanionHealMonth === curMonth) {
        return makeResult(false, `本月已经由${npc.name}温养过本元，下月再来。`);
      }
      const { rolledMonth, monthEvents } = consumeDays(state, 2);
      const afterMonth = Number(state.clock && state.clock.totalMonths) || curMonth;
      npc.lastCompanionHealMonth = afterMonth;
      const derived = computeDerivedStats(state);
      player.hp = derived.hpMax;
      player.mp = derived.mpMax;
      player.satiety = 100;
      let debtNote = '';
      const lastDebt = typeof npc.lastCompanionClearDebt === 'number' ? npc.lastCompanionClearDebt : -99;
      if (affinity >= 85 && (Number(player.debt) || 0) > 0 && afterMonth - lastDebt >= 3) {
        player.debt = Math.max(0, (Number(player.debt) || 0) - 1);
        npc.lastCompanionClearDebt = afterMonth;
        debtNote = '，并心脉同源替你化去1层债印';
      }
      const msg = `道侣${npc.name}替你温养本元两日，气血灵力饱腹皆回满${debtNote}。`;
      addChronicle(state, '人物', `${player.name}由道侣${npc.name}温养本元两日，状态尽复${debtNote}。`);
      return makeResult(true, msg, {
        lines: [`${npc.name}守在灯旁替你理顺经脉，又端来热汤压住暗伤。`, `气血、灵力与饱腹全部补满${debtNote}。`],
        rolledMonth,
        monthEvents,
      });
    }

    if (affinity < 75) {
      return makeResult(false, `同心筹资需道侣好感不低于75（当前${affinity}）。`);
    }
    const lastSupply = typeof npc.lastCompanionSupplyMonth === 'number' ? npc.lastCompanionSupplyMonth : -99;
    if (curMonth - lastSupply < 3) {
      return makeResult(false, `上回筹来的资粮还没满三个月，再等${3 - (curMonth - lastSupply)}个月。`);
    }
    npc.lastCompanionSupplyMonth = curMonth;
    const realmIdx = Math.max(0, Number(player.realmIdx) || 0);
    const coin = 90 + realmIdx * 70;
    player.money = (Number(player.money) || 0) + coin;
    const parts = [`灵钱+${coin}文`];
    const pillId = realmIdx >= 5 ? 'ningyuan_dan' : (realmIdx >= 2 ? 'peiyuan_dan' : 'juqi_san');
    const pillQty = realmIdx >= 5 ? 1 : 2;
    addItem(state, pillId, pillQty);
    const pi = getItemById(pillId);
    parts.push(`${pi ? pi.name : pillId}×${pillQty}`);
    if (realmIdx >= 3) {
      const shardGain = realmIdx >= 6 ? 2 : 1;
      player.shards = (Number(player.shards) || 0) + shardGain;
      parts.push(`碎箓+${shardGain}片`);
    }
    const msg = `道侣${npc.name}塞给你一份同心资粮：${parts.join('、')}。`;
    addChronicle(state, '人物', `${npc.name}替${player.name}筹来资粮：${parts.join('、')}。`);
    return makeResult(true, msg, {
      lines: [`${npc.name}：“外头花销大，这些你先拿着，别舍不得用。”`, `获得 ${parts.join('、')}。`],
    });
  }

  return makeResult(false, '没有这个动作。');
}
