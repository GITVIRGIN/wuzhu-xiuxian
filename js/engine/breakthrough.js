import {
  REALMS,
  ORIGINS,
  REGIONS,
  BREAKTHROUGH_FATES,
  getRegionSite,
} from '../data/world.js';
import { getItemById, getSkillById } from '../data/items-skills.js';
import { pickEnemyForRegion } from '../data/enemies.js';
import {
  getRealmLabel,
  getBiguStatus,
  getPillToxicityInfo,
  computeDerivedStats,
  syncPlayerPortrait,
  clampPlayerVitals,
  addChronicle,
  removeItem,
  getItemQty,
} from './state.js';
import { consumeDays, estimateFoodDaysAvailable, checkKarmaAmbush, buildEncounter } from './world-sim.js';
import { getCaveArrayInfo, isPlayerAtCave } from './cave.js';

function clampStageIdx(realm, stageIdx) {
  return Math.max(0, Math.min(realm.stageNames.length - 1, Math.floor(Number(stageIdx) || 0)));
}

function getOriginBonus(originId) {
  const origin = ORIGINS.find((item) => item.id === originId) || ORIGINS[0];
  return (origin && origin.bonusStats) || {};
}

function buildRealmBaseStats(realmIdx, originId) {
  const realm = REALMS[Math.max(0, Math.min(REALMS.length - 1, realmIdx))] || REALMS[0];
  const bonus = getOriginBonus(originId);
  return {
    hpMax: Math.round(Number(realm.hpBase) + Number(bonus.hp || 0)),
    mpMax: Math.round(Number(realm.mpBase) + Number(bonus.mp || 0)),
    atk: Math.round(Number(realm.atkBase) + Number(bonus.atk || 0)),
    def: Math.round(Number(realm.defBase) + Number(bonus.def || 0)),
    spd: Math.round(Number(realm.spdBase) + Number(bonus.spd || 0)),
    crit: Number(0.05 + Number(bonus.crit || 0)),
  };
}

function scaleMinorBaseStats(player) {
  const base = player.statsBase || {};
  player.statsBase = {
    hpMax: Math.max(1, Math.round((Number(base.hpMax) || 0) * 1.1)),
    mpMax: Math.max(0, Math.round((Number(base.mpMax) || 0) * 1.08)),
    atk: Math.max(1, Math.round((Number(base.atk) || 0) * 1.1)),
    def: Math.max(0, Math.round((Number(base.def) || 0) * 1.08)),
    spd: Math.max(1, Math.round((Number(base.spd) || 0) * 1.04)),
    crit: Number(base.crit) || 0.05,
  };
}

function getLedgerOption(state) {
  if (getItemQty(state, 'jianzheng_page') >= 1) {
    return { available: true, via: 'page', label: '蓝布见证残页×1' };
  }
  const lu = (state.npcs || []).find(
    (npc) => npc && npc.id === 'lu_qinglu' && npc.alive !== false,
  );
  if (lu && (Number(lu.affinity) || 0) >= 30) {
    return { available: true, via: 'favor', label: '陆青箓好感10点', npcId: lu.id };
  }
  const player = state.player;
  if (player.sectId === 'heishan') {
    return { available: true, via: 'sect', label: '黑山见证盟关系' };
  }
  return { available: false, via: null, label: '蓝布见证残页×1 或 黑山关系' };
}

function consumeLedgerCost(state, option) {
  const player = state.player;
  if (!option || !option.available) return false;
  if (option.via === 'page') return removeItem(state, 'jianzheng_page', 1);
  if (option.via === 'favor') {
    const lu = (state.npcs || []).find((npc) => npc && npc.id === (option.npcId || 'lu_qinglu'));
    if (!lu || (Number(lu.affinity) || 0) < 30) return false;
    lu.affinity = Math.max(0, (Number(lu.affinity) || 0) - 10);
    return true;
  }
  if (option.via === 'sect') {
    if (player.sectId !== 'heishan') return false;
    if ((Number(player.sectContrib) || 0) >= 10) player.sectContrib -= 10;
    return true;
  }
  return false;
}

function buildMethods(state) {
  const ledger = getLedgerOption(state);
  const incenseQty = getItemQty(state, 'incense');
  return [
    {
      id: 'brute',
      name: '硬抗雷纹',
      desc: '靠气血、防御和减劫硬扛，不耗外物，劫伤最重。',
      costText: '无额外消耗',
      available: true,
    },
    {
      id: 'ledger',
      name: '见证簿核验',
      desc: '翻见证簿，照旧例把劫雷抵过去，劫伤大减。',
      costText: ledger.label,
      available: ledger.available,
    },
    {
      id: 'incense',
      name: '烧柏木香贿规',
      desc: '烧两支贱柏木香糊弄旧雷部，劫伤轻些，事后多背一层债印。',
      costText: '贱柏木香×2，债印+1',
      available: incenseQty >= 2,
    },
  ];
}

function getMentorGuardInfo(state) {
  if (!state || !Array.isArray(state.npcs) || !state.player) return null;
  const playerRealm = Number(state.player.realmIdx) || 0;
  const master = state.npcs.find((npc) => (
    npc && npc.alive !== false
    && npc.relation === '师徒'
    && (Number(npc.realmIdx) || 0) >= playerRealm
    && (Number(npc.affinity) || 0) >= 50
  ));
  if (!master) return null;
  const high = (Number(master.affinity) || 0) >= 75;
  return {
    npcId: master.id,
    name: master.name,
    reduce: high ? 0.22 : 0.15,
    pct: high ? 22 : 15,
  };
}

function getCompanionGuardInfo(state) {
  if (!state || !Array.isArray(state.npcs) || !state.player) return null;
  const companion = state.npcs.find((npc) => (
    npc && npc.alive !== false
    && npc.relation === '道侣'
    && (Number(npc.affinity) || 0) >= 70
  ));
  if (!companion) return null;
  const high = (Number(companion.affinity) || 0) >= 90;
  return {
    npcId: companion.id,
    name: companion.name,
    reduce: high ? 0.16 : 0.12,
    pct: high ? 16 : 12,
    minorBonus: 0.06,
  };
}

const REALM_MED_BASE = [2, 4, 8, 16, 30, 56, 105, 195, 360, 660];

function getRealmMedBase(realmIdx) {
  const idx = Math.max(0, Math.min(REALM_MED_BASE.length - 1, Number(realmIdx) || 0));
  return REALM_MED_BASE[idx] || (2 + idx);
}

export function getBreakthroughLocationRisk(state, source = 'cave', isMajor = false) {
  const player = (state && state.player) || {};
  const caveStatus = isPlayerAtCave(state);
  if (source === 'cave' && caveStatus.owned && caveStatus.atCave) {
    return {
      source,
      riskLevel: 'safe',
      label: '自家洞府 · 护阵安稳',
      minorBonus: 0.04,
      dangerPenalty: 0,
      tribMul: 0.92,
      ambushChance: 0,
      warning: '',
    };
  }
  const region = REGIONS.find((r) => r.id === player.regionId) || REGIONS[0];
  const site = getRegionSite(region.id, player.siteId);
  if (site && site.isSafe) {
    return {
      source,
      riskLevel: 'low',
      label: '安全据点 · 较为安稳',
      minorBonus: 0,
      dangerPenalty: 0,
      tribMul: 1.0,
      ambushChance: isMajor ? 0.10 : 0.04,
      warning: '',
    };
  }
  const extremeRegion = ['xuanan', 'nantian', 'silu_ruin'].includes(region.id)
    || Number(region.minRealm || 0) > Number(player.realmIdx || 0);
  if (extremeRegion) {
    return {
      source,
      riskLevel: 'extreme',
      label: '绝地破境 · 极度凶险',
      minorBonus: 0,
      dangerPenalty: 0.20,
      tribMul: 1.32,
      ambushChance: isMajor ? 0.65 : 0.45,
      warning: '身处绝地强行破境，灵气剧震极易引来悍敌偷袭并加重雷劫反噬！强烈建议返回洞府或安稳据点再冲关。',
    };
  }
  return {
    source,
    riskLevel: 'high',
    label: '野外险地 · 易遭窥伺',
    minorBonus: 0,
    dangerPenalty: 0.12,
    tribMul: 1.18,
    ambushChance: isMajor ? 0.45 : 0.28,
    warning: '此处为野外险地，破境灵气外泄易惊动附近妖鬼或劫修趁虚偷袭！建议先回洞府或切换至安全据点。',
  };
}

export function getBreakthroughInfo(state, opts = {}) {
  const source = opts.source === 'map' ? 'map' : 'cave';
  const player = state.player;
  const realmIdx = Math.max(0, Math.min(REALMS.length - 1, Number(player.realmIdx) || 0));
  const realm = REALMS[realmIdx] || REALMS[0];
  const stageIdx = clampStageIdx(realm, player.stageIdx);
  const stageCount = realm.stageNames.length;
  const hasNextStage = stageIdx < stageCount - 1;
  const hasNextRealm = realmIdx < REALMS.length - 1;
  const hasNext = hasNextStage || hasNextRealm;
  const isMajor = !hasNextStage && hasNextRealm;
  const minorCfg = realm.minorBreakthrough || { itemId: null, itemCount: 0, shards: 0, days: 3 };
  const needExp = Number((realm.expNeed && realm.expNeed[stageIdx]) || 120);
  const curExp = Number(player.exp) || 0;
  const needItem = isMajor
    ? realm.breakthroughItem
    : (hasNext ? (minorCfg.itemId || null) : null);
  const needQty = needItem
    ? (isMajor
      ? Math.max(1, Number(realm.breakthroughItemCount) || 1)
      : Math.max(1, Number(minorCfg.itemCount) || 1))
    : 0;
  const curQty = needItem ? getItemQty(state, needItem) : 0;
  const needShards = isMajor
    ? Math.max(0, Number(realm.breakthroughShards) || 0)
    : (hasNext ? Math.max(0, Number(minorCfg.shards) || 0) : 0);
  const curShards = Math.max(0, Number(player.shards) || 0);
  const pendingFateChoices = Array.isArray(player.pendingFateChoices)
    ? player.pendingFateChoices
    : [];

  let nextRealmLabel = getRealmLabel(realmIdx, stageIdx);
  if (hasNextStage) nextRealmLabel = getRealmLabel(realmIdx, stageIdx + 1);
  else if (hasNextRealm) nextRealmLabel = getRealmLabel(realmIdx + 1, 0);

  const expOk = curExp >= needExp;
  const itemOk = !needItem || curQty >= needQty;
  const shardsOk = !needShards || curShards >= needShards;
  const itemName = needItem && getItemById(needItem) ? getItemById(needItem).name : needItem;

  const passiveId = player.equippedSkills && player.equippedSkills.passive;
  const passiveSkill = passiveId ? getSkillById(passiveId) : null;
  const manualRealmMax = passiveSkill && passiveSkill.realmMax !== undefined
    ? Number(passiveSkill.realmMax)
    : 1;
  const maxStageArr = (REALMS[manualRealmMax] && REALMS[manualRealmMax].stageNames) || ['初期', '中期', '后期'];
  const manualMaxLabel = getRealmLabel(manualRealmMax, maxStageArr.length - 1);
  const manualBlocked = isMajor && (realmIdx + 1) > manualRealmMax;
  const passiveSkillName = passiveSkill ? passiveSkill.name : '野路吐纳';

  let reason = '';
  if (pendingFateChoices.length > 0) reason = '先把上一回的逆天改命选定。';
  else if (!hasNext) reason = '已至当前境界尽头。';
  else if (manualBlocked) reason = `主修心法「${passiveSkillName}」最高仅能修至${manualMaxLabel}，需换修更高阶心法（或达标资质参悟巅峰传承心法）方可突破至${nextRealmLabel}。`;
  else if (!expOk) reason = `修为还差${needExp - curExp}点。`;
  else if (!itemOk) reason = `还缺${needQty - curQty}份${itemName}。`;
  else if (!shardsOk) reason = `还缺${needShards - curShards}片碎箓。`;

  const canBreak = hasNext && !manualBlocked && expOk && itemOk && shardsOk && pendingFateChoices.length === 0;
  const methods = isMajor ? buildMethods(state) : [];
  const mentorGuard = hasNext ? getMentorGuardInfo(state) : null;
  const companionGuard = hasNext ? getCompanionGuardInfo(state) : null;
  const caveInfo = getCaveArrayInfo(state);
  const debt = Math.max(0, Number(player.debt) || 0);
  const toxicityInfo = getPillToxicityInfo(player);
  const locationRisk = getBreakthroughLocationRisk(state, source, isMajor);
  const isWildDanger = locationRisk.riskLevel === 'high' || locationRisk.riskLevel === 'extreme';
  const minorSuccessRate = (realmIdx === 0 && !isWildDanger)
    ? Math.max(0.75, 1 - (toxicityInfo.btPenalty || 0))
    : Math.max(
      0.30,
      Math.min(
        0.96,
        0.88 - realmIdx * 0.06 + (Number(caveInfo.level) || 0) * 0.03
          + (mentorGuard ? 0.08 : 0) + (companionGuard ? companionGuard.minorBonus : 0)
          + (locationRisk.minorBonus || 0) - (locationRisk.dangerPenalty || 0)
          - (toxicityInfo.btPenalty || 0)
          - Math.min(0.25, debt * 0.04),
      ),
    );

  return {
    canBreak,
    isMajor,
    needExp,
    curExp,
    needItem,
    needQty,
    curQty,
    needItemName: itemName || null,
    needShards,
    curShards,
    minorDays: isMajor ? 0 : (Number(minorCfg.days) || 3),
    minorSuccessRate,
    minorSuccessPct: Math.round(minorSuccessRate * 100),
    locationRisk,
    toxicityInfo,
    nextRealmLabel,
    currentRealmLabel: getRealmLabel(realmIdx, stageIdx),
    realmIdx,
    stageIdx,
    hasNext,
    isFinal: !hasNext,
    canAscendFinale: !hasNext && realmIdx >= REALMS.length - 1,
    awaitingFate: pendingFateChoices.length > 0,
    methods,
    mentorGuard,
    companionGuard,
    passiveSkillName,
    manualRealmMax,
    manualMaxLabel,
    manualBlocked,
    reason,
  };
}

export function getMeditationOptions(state) {
  const player = state && state.player ? state.player : {};
  const realmIdx = Math.max(0, Number(player.realmIdx) || 0);
  const derived = computeDerivedStats(state);
  const caveInfo = getCaveArrayInfo(state);
  const arrayMul = Math.max(1, Number(caveInfo.expMul) || 1);
  const bigu = getBiguStatus(player);
  const foodDays = estimateFoodDaysAvailable(state);
  const basePerDay = getRealmMedBase(realmIdx);
  const juqiQty = getItemQty(state, 'juqi_san');
  const peiyuanQty = getItemQty(state, 'peiyuan_dan');
  const ningyuanQty = getItemQty(state, 'ningyuan_dan');
  const shardsQty = Math.max(0, Number(player.shards) || 0);

  const toxInfo = getPillToxicityInfo(player);
  const medToxMul = Math.max(0.35, toxInfo.blocked ? 0.35 : toxInfo.expMul);
  const mk = (id, name, days, mult, costLabel, hasResource, desc) => {
    const useToxMul = ['juqi', 'peiyuan', 'ningyuan'].includes(id) ? medToxMul : 1;
    const estExp = Math.max(1, Math.round(days * basePerDay * mult * derived.expMul * arrayMul * useToxMul));
    const foodOk = bigu.isFasting || foodDays >= days;
    return {
      id,
      name,
      days,
      mult,
      costLabel,
      estExp,
      hasResource,
      foodOk,
      available: hasResource && foodOk,
      desc,
    };
  };

  return [
    mk('bare', '吐纳枯坐', 5, 1, '免丹药 · 排毒15', true, '不靠外物慢慢熬气，同时排出15点丹毒，适合穷熬或排毒。'),
    mk('juqi', '服聚气散闭关', 10, 3, `聚气散×1（有${juqiQty}）`, juqiQty >= 1, '炼气期主力闭关法，修为三倍进账，丹毒仅+8。'),
    mk('peiyuan', '服培元丹闭关', 10, 4.5, `培元丹×1（有${peiyuanQty}）`, peiyuanQty >= 1, '药力浑厚，十日闭关顶寻常月余苦修，丹毒+10。'),
    mk('ningyuan', '服凝元宝丹闭关', 10, 6.5, `凝元宝丹×1（有${ningyuanQty}）`, ningyuanQty >= 1, '元婴及上境主力丹药，十日可抵数月打坐，丹毒+12。'),
    mk('shard', '炼化碎箓闭关', 10, 4, `碎箓×1（有${shardsQty}）`, shardsQty >= 1, '直接炼化天庭残箓里的旧灵机，进境极快且不积丹毒。'),
  ];
}

export function meditate(state, modeOrDays = 'bare', opts = {}) {
  const player = state.player;
  if (player.isMortal === true) {
    return { ok: false, msg: '还没引气入道，空坐一夜也聚不起灵气。' };
  }
  if (opts.fromCave) {
    const caveLoc = isPlayerAtCave(state);
    if (caveLoc.owned && !caveLoc.atCave) {
      return {
        ok: false,
        awayFromCave: true,
        msg: `洞府远在【${caveLoc.caveRegionName}】，须先赶回或传送回洞府再闭关。`,
      };
    }
  }
  const mode = typeof modeOrDays === 'string' ? modeOrDays : 'bare';
  const options = getMeditationOptions(state);
  const opt = options.find((row) => row.id === mode) || options[0];
  const count = opt.days;

  if (!opt.hasResource) {
    return { ok: false, msg: `${opt.name}需要${opt.costLabel.split('（')[0]}，背囊里不够。` };
  }
  const bigu = getBiguStatus(player);
  const foodDays = estimateFoodDaysAvailable(state);
  if (!bigu.isFasting && foodDays < count) {
    return {
      ok: false,
      hungry: true,
      msg: `现有饱腹与口粮只够撑${foodDays}天，扛不住${count}天闭关。先去坊市买点干粮或辟谷丹。`,
    };
  }

  if (mode === 'juqi') removeItem(state, 'juqi_san', 1);
  else if (mode === 'peiyuan') removeItem(state, 'peiyuan_dan', 1);
  else if (mode === 'ningyuan') removeItem(state, 'ningyuan_dan', 1);
  else if (mode === 'shard') player.shards = Math.max(0, (Number(player.shards) || 0) - 1);

  const realmIdx = Math.max(0, Number(player.realmIdx) || 0);
  const derived = computeDerivedStats(state);
  const caveInfo = getCaveArrayInfo(state);
  const arrayMul = Math.max(1, Number(caveInfo.expMul) || 1);
  const toxInfo = getPillToxicityInfo(player);
  const perDay = getRealmMedBase(realmIdx) * opt.mult;
  const medToxMul = ['juqi', 'peiyuan', 'ningyuan'].includes(mode)
    ? Math.max(0.35, toxInfo.blocked ? 0.35 : toxInfo.expMul)
    : 1;
  const expGain = Math.max(1, Math.round(count * perDay * derived.expMul * arrayMul * medToxMul));

  const { rolledMonth, monthEvents, survivalNote } = consumeDays(state, count);
  player.exp = (Number(player.exp) || 0) + expGain;
  let toxNote = '';
  const toxAddMap = { juqi: 8, peiyuan: 10, ningyuan: 12 };
  if (mode === 'bare') {
    const tBefore = Math.max(0, Math.round(Number(player.pillToxicity) || 0));
    player.pillToxicity = Math.max(0, tBefore - 15);
    if (tBefore > player.pillToxicity) toxNote = `排毒${tBefore - player.pillToxicity}`;
  } else if (toxAddMap[mode]) {
    const tBefore = Math.max(0, Math.round(Number(player.pillToxicity) || 0));
    player.pillToxicity = Math.min(100, tBefore + toxAddMap[mode]);
    toxNote = `丹毒+${toxAddMap[mode]}`;
  }

  const afterDerived = computeDerivedStats(state);
  const recoverRatio = Math.min(0.7, 0.025 * count);
  player.hp = Math.min(
    afterDerived.hpMax,
    (Number(player.hp) || 0) + Math.round(afterDerived.hpMax * recoverRatio),
  );
  player.mp = Math.min(
    afterDerived.mpMax,
    (Number(player.mp) || 0) + Math.round(afterDerived.mpMax * recoverRatio),
  );
  clampPlayerVitals(state);

  const info = getBreakthroughInfo(state);
  const readyToBreak = Boolean(info.hasNext && info.curExp >= info.needExp);
  const ambushEncounter = count >= 10 ? checkKarmaAmbush(state) : null;
  const msg = `${player.name}${opt.name}${count}天，修为加${expGain}${toxNote ? `，${toxNote}` : ''}。${survivalNote ? `（${survivalNote}）` : ''}`;
  if (readyToBreak) {
    addChronicle(state, '突破', `${player.name}${opt.name}${count}天，修为圆满，可以试着冲关。`);
  }
  return {
    ok: true,
    msg,
    mode: opt.id,
    expGain,
    rolledMonth,
    monthEvents,
    survivalNote,
    ambushEncounter,
    readyToBreak,
    realmLabel: getRealmLabel(player.realmIdx, player.stageIdx),
  };
}

function shufflePickFates(state) {
  const player = state.player;
  const chosen = new Set(player.breakthroughFates || []);
  let pool = BREAKTHROUGH_FATES.filter((fate) => !chosen.has(fate.id));
  if (pool.length < 3) pool = BREAKTHROUGH_FATES.slice();
  const copy = pool.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy.slice(0, 3);
}

function applyMajorSuccess(state, oldLabel) {
  const player = state.player;
  const oldRealmIdx = Number(player.realmIdx) || 0;
  player.realmIdx = oldRealmIdx + 1;
  player.stageIdx = 0;
  player.statsBase = buildRealmBaseStats(player.realmIdx, player.originId);
  clampPlayerVitals(state);
  const newLabel = getRealmLabel(player.realmIdx, player.stageIdx);
  const choices = shufflePickFates(state);
  player.pendingFateChoices = choices.map((fate) => fate.id);
  addChronicle(
    state,
    '突破',
    `${player.name}扛过雷劫，从${oldLabel}突破到${newLabel}，眼前浮出三道逆天改命。`,
  );
  return choices;
}

export function attemptBreakthrough(state, method = 'brute', opts = {}) {
  const player = state.player;
  const info = getBreakthroughInfo(state, opts);
  const risk = info.locationRisk || getBreakthroughLocationRisk(state, opts.source || 'cave', info.isMajor);
  const major = info.isMajor;

  if (!info.canBreak) {
    return {
      ok: false,
      major,
      msg: info.reason || '修为或破境丹不够，冲关还差一截。',
      info,
    };
  }

  const triggerAmbush = opts.forceAmbush === true
    || (!opts.skipAmbush && risk.ambushChance > 0 && Math.random() < risk.ambushChance);
  if (triggerAmbush) {
    const derivedNow = computeDerivedStats(state);
    const backlashPct = risk.riskLevel === 'extreme' ? 0.14 : 0.08;
    const hpLost = Math.max(1, Math.round(derivedNow.hpMax * backlashPct));
    player.hp = Math.max(1, (Number(player.hp) || 1) - hpLost);
    clampPlayerVitals(state);
    const ambushEnemy = pickEnemyForRegion(player.regionId, player.realmIdx, false, false);
    const ambushEncounter = ambushEnemy
      ? buildEncounter(state, ambushEnemy, {
        unavoidable: true,
        reasonText: '险地破境灵气外泄，这东西趁你行功不备扑了上来！',
      })
      : null;
    const msg = `险地破境惊动了附近活物，气机被打断反噬${hpLost}点气血（丹药与碎箓未损）。`;
    addChronicle(state, '突破', `${player.name}${msg}`);
    return {
      ok: false,
      interrupted: true,
      major,
      hpLost,
      ambushEncounter,
      ambushEnemy,
      msg,
      info,
    };
  }

  const realm = REALMS[info.realmIdx] || REALMS[0];
  const oldLabel = getRealmLabel(info.realmIdx, info.stageIdx);

  if (!major) {
    if (info.needItem && info.needQty > 0) removeItem(state, info.needItem, info.needQty);
    if ((Number(info.needShards) || 0) > 0) {
      player.shards = Math.max(0, (Number(player.shards) || 0) - info.needShards);
    }
    if ((Number(info.minorDays) || 0) > 0) consumeDays(state, info.minorDays);
    if (Math.random() >= (Number(info.minorSuccessRate) || 1)) {
      player.exp = Math.max(0, (Number(player.exp) || 0) - Math.round(info.needExp * 0.2));
      player.hp = Math.max(1, Math.floor((Number(player.hp) || 1) * 0.75));
      clampPlayerVitals(state);
      const failMsg = `经脉气机受阻，冲击${info.nextRealmLabel}未成，损了二成修为与两成半气血。布高阶聚灵阵、消债印或请师父护法能稳住关口。`;
      addChronicle(state, '突破', `${player.name}冲击${info.nextRealmLabel}失利，修为回落二成。`);
      return {
        ok: false,
        major: false,
        failed: true,
        msg: failMsg,
        exp: player.exp,
        hp: player.hp,
        mp: player.mp,
        nextRealmLabel: info.nextRealmLabel,
      };
    }
    player.exp = Math.max(0, (Number(player.exp) || 0) - info.needExp);
    player.stageIdx = clampStageIdx(realm, info.stageIdx + 1);
    scaleMinorBaseStats(player);
    const derived = computeDerivedStats(state);
    player.hp = Math.min(
      derived.hpMax,
      Math.max(1, (Number(player.hp) || 1) + Math.round(derived.hpMax * 0.2)),
    );
    player.mp = Math.min(
      derived.mpMax,
      Math.max(0, (Number(player.mp) || 0) + Math.round(derived.mpMax * 0.25)),
    );
    clampPlayerVitals(state);
    const newLabel = getRealmLabel(player.realmIdx, player.stageIdx);
    const guardNotes = [];
    if (info.mentorGuard && info.realmIdx >= 1) guardNotes.push(`师父${info.mentorGuard.name}护法`);
    if (info.companionGuard && info.realmIdx >= 1) guardNotes.push(`道侣${info.companionGuard.name}护心`);
    const guardNote = guardNotes.length ? `（${guardNotes.join('、')}，稳住了关口）` : '';
    const msg = `${player.name}闭关${info.minorDays}天，从${oldLabel}突破到${newLabel}。${guardNote}`;
    addChronicle(state, '突破', `${player.name}从${oldLabel}突破到${newLabel}。`);
    return {
      ok: true,
      major: false,
      msg,
      realmLabel: newLabel,
      exp: player.exp,
      hp: player.hp,
      mp: player.mp,
    };
  }

  const targetMethod = ['brute', 'ledger', 'incense'].includes(method) ? method : null;
  if (!targetMethod) {
    return { ok: false, major: true, msg: '没有这种渡劫法子。', info };
  }

  const methodInfo = info.methods.find((item) => item.id === targetMethod);
  if (!methodInfo || !methodInfo.available) {
    return { ok: false, major: true, msg: `${methodInfo ? methodInfo.name : '这个法子'}眼下用不了。`, info };
  }
  if (getItemQty(state, 'incense') < 2 && targetMethod === 'incense') {
    return { ok: false, major: true, msg: '贱柏木香不够两支，烧不起来。', info };
  }
  if (getItemQty(state, info.needItem) < info.needQty) {
    return { ok: false, major: true, msg: `还缺${info.needItemName}。`, info };
  }
  if ((Number(info.needShards) || 0) > 0 && (Number(player.shards) || 0) < info.needShards) {
    return { ok: false, major: true, msg: `大境界破关还要消耗${info.needShards}片碎箓，手上不够。`, info };
  }

  const ledgerOption = targetMethod === 'ledger' ? getLedgerOption(state) : null;
  if (targetMethod === 'ledger' && (!ledgerOption || !ledgerOption.available)) {
    return { ok: false, major: true, msg: '见证簿上合不齐旧例，这条法子用不了。', info };
  }

  removeItem(state, info.needItem, info.needQty);
  if ((Number(info.needShards) || 0) > 0) {
    player.shards = Math.max(0, (Number(player.shards) || 0) - info.needShards);
  }
  if (targetMethod === 'ledger') consumeLedgerCost(state, ledgerOption);
  if (targetMethod === 'incense') {
    removeItem(state, 'incense', 2);
    player.debt = (Number(player.debt) || 0) + 1;
  }

  const derived = computeDerivedStats(state);
  const mentorGuard = info.mentorGuard || getMentorGuardInfo(state);
  const companionGuard = info.companionGuard || getCompanionGuardInfo(state);
  const tribReduce = Math.max(
    0,
    Math.min(
      0.85,
      (Number(derived.tribulationReduce) || 0)
        + (mentorGuard ? mentorGuard.reduce : 0)
        + (companionGuard ? companionGuard.reduce : 0),
    ),
  );
  const methodMult = targetMethod === 'ledger' ? 0.3 : (targetMethod === 'incense' ? 0.45 : 1);
  const toxTribMul = (info.toxicityInfo && Number(info.toxicityInfo.tribMul)) || 1;
  const baseDamage = (Number(realm.tribulationDmg) || 20) * (1.6 + info.realmIdx * 0.5) * (Number(risk.tribMul) || 1) * toxTribMul;
  const damage = Math.max(
    1,
    Math.round(baseDamage * (1 - tribReduce) * methodMult - (Number(derived.def) || 0) * 0.35),
  );
  const oldHp = Math.max(1, Number(player.hp) || 1);
  const prevPortraitTier = Number(player.portraitTier || 0);

  if (oldHp <= damage) {
    const needExp = info.needExp;
    player.exp = Math.max(Math.ceil(needExp * 0.55), Math.floor(needExp * 0.65));
    player.hp = Math.max(1, Math.floor(oldHp * 0.3));
    player.mp = Math.max(0, Math.floor((Number(player.mp) || 0) * 0.4));
    clampPlayerVitals(state);
    const msg = `冲关失利，${info.nextRealmLabel}的雷纹压了下来。气血大伤，修为保住大半，还能再来。`;
    addChronicle(
      state,
      '突破',
      `${player.name}冲击${info.nextRealmLabel}失利，气血大伤，修为保住大半。`,
    );
    return {
      ok: false,
      major: true,
      failed: true,
      msg,
      method: targetMethod,
      hp: player.hp,
      mp: player.mp,
      exp: player.exp,
      nextRealmLabel: info.nextRealmLabel,
    };
  }

  player.hp = Math.max(1, oldHp - damage);
  const excess = Math.max(0, (Number(player.exp) || 0) - info.needExp);
  player.exp = Math.floor(excess * 0.2);
  const choices = applyMajorSuccess(state, oldLabel);
  const newPortrait = syncPlayerPortrait(player);
  const portraitTierChanged = newPortrait.tier > prevPortraitTier;
  if (portraitTierChanged) {
    addChronicle(state, '突破', `${player.name}破境后气度大变，法相晋入「${newPortrait.stageTitle}」。`);
  }
  const guardParts = [];
  if (mentorGuard) guardParts.push(`师父${mentorGuard.name}护法减伤${mentorGuard.pct}%`);
  if (companionGuard) guardParts.push(`道侣${companionGuard.name}护心减伤${companionGuard.pct}%`);
  const guardNote = guardParts.length ? `（${guardParts.join('、')}）` : '';
  const portraitNote = portraitTierChanged ? `法相已蜕变为「${newPortrait.stageTitle}」。` : '';
  const excessNote = excess > 0 ? `（旧境多余修为散去八成，留作${player.exp}点新境底蕴）` : '';
  const msg = `${player.name}扛过雷劫，从${oldLabel}突破到${getRealmLabel(player.realmIdx, player.stageIdx)}，得三道逆天改命可选。${portraitNote}${guardNote}${excessNote}`;
  return {
    ok: true,
    major: true,
    msg,
    method: targetMethod,
    damage,
    exp: player.exp,
    hp: player.hp,
    mp: player.mp,
    realmLabel: getRealmLabel(player.realmIdx, player.stageIdx),
    pendingFateChoices: choices,
    portraitTierChanged,
    newPortraitTier: portraitTierChanged ? newPortrait : null,
  };
}

export function chooseBreakthroughFate(state, fateId) {
  const player = state.player;
  if (!Array.isArray(player.breakthroughFates)) player.breakthroughFates = [];
  const pending = Array.isArray(player.pendingFateChoices) ? player.pendingFateChoices : [];
  if (pending.length > 0 && !pending.includes(fateId)) {
    return { ok: false, msg: '这道逆天改命不在待选的三种里。' };
  }
  if (player.breakthroughFates.includes(fateId)) {
    return { ok: false, msg: '这道逆天改命已经选过了。' };
  }
  const fate = BREAKTHROUGH_FATES.find((item) => item.id === fateId);
  if (!fate) return { ok: false, msg: '没有这道逆天改命。' };

  player.breakthroughFates.push(fate.id);
  const effects = fate.effects || {};
  if (effects.money) {
    player.money = Math.max(0, (Number(player.money) || 0) + Number(effects.money));
  }
  if (effects.debt) {
    player.debt = Math.max(0, (Number(player.debt) || 0) + Number(effects.debt));
  }
  if (effects.hp && Number(effects.hp) > 0) {
    player.hp = (Number(player.hp) || 0) + Number(effects.hp);
  }
  if (effects.mp && Number(effects.mp) > 0) {
    player.mp = (Number(player.mp) || 0) + Number(effects.mp);
  }
  player.pendingFateChoices = [];
  clampPlayerVitals(state);

  const msg = `选了「${fate.name}」。${fate.costNote || ''}`;
  addChronicle(state, '突破', `${player.name}逆天改命，选了「${fate.name}」。${fate.costNote || ''}`);
  return {
    ok: true,
    msg,
    fate,
    effects,
    breakthroughFates: player.breakthroughFates.slice(),
  };
}
