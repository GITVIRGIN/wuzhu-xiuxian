import {
  REALMS,
  ROOTS,
  REGIONS,
  SECTS,
  ORIGINS,
  INNATE_FATES,
  FATE_LINEAGES,
  FATE_SYNERGIES,
  BREAKTHROUGH_FATES,
  PORTRAIT_PATHS,
  AVATAR_PATHS,
  getPortraitTierForPlayer,
  getRegionSite,
} from '../data/world.js';
import { SKILLS, getItemById, getSkillById, getGearSetById } from '../data/items-skills.js';
import { createInitialNpcs } from '../data/npcs.js';
import {
  BUILD_TAGS,
  BUILD_SYNERGIES,
  SKILL_AFFIXES,
  getAffixById,
  getSynergyById,
} from '../data/affixes.js';
import { PROLOGUE_SCENARIOS } from '../data/prologue.js';

export const SAVE_KEY_PREFIX = 'wuzhu_xiuxian_slot_';
export const ACTIVE_SLOT_KEY = 'wuzhu_xiuxian_active_slot';

const RARITY_WEIGHTS = [
  ['red', 5],
  ['orange', 12],
  ['purple', 23],
  ['blue', 32],
  ['green', 28],
];

let chronicleSeq = 0;

function hashSeed(seed) {
  const text = String(seed);
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function createRng(seed) {
  let t = typeof seed === 'number' ? seed >>> 0 : hashSeed(seed);
  return function next() {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function randInt(min, max) {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  return lo + Math.floor(Math.random() * (hi - lo + 1));
}

export function pickRandom(arr) {
  if (!Array.isArray(arr) || arr.length === 0) return undefined;
  return arr[Math.floor(Math.random() * arr.length)];
}

function rollRarity(rng) {
  const total = RARITY_WEIGHTS.reduce((sum, item) => sum + item[1], 0);
  let roll = rng() * total;
  for (const [rarity, weight] of RARITY_WEIGHTS) {
    roll -= weight;
    if (roll < 0) return rarity;
  }
  return 'green';
}

export function rollInnateFates(count = 3, rng = Math.random, lockedFates = []) {
  const total = Math.max(0, Math.floor(count));
  const result = new Array(total).fill(null);
  const used = new Set();

  if (Array.isArray(lockedFates)) {
    for (let i = 0; i < total; i += 1) {
      const entry = lockedFates[i];
      const fate = entry && typeof entry === 'object' ? getFateById(entry.id) || entry : getFateById(entry);
      if (fate && fate.id && !used.has(fate.id)) {
        result[i] = fate;
        used.add(fate.id);
      }
    }
  }

  for (let i = 0; i < total; i += 1) {
    if (result[i]) continue;
    let picked = null;
    let guard = 0;
    while (!picked && guard < 24) {
      guard += 1;
      const rarity = rollRarity(rng);
      const pool = INNATE_FATES.filter((fate) => fate.rarity === rarity && !used.has(fate.id));
      const fallback = pool.length > 0
        ? pool
        : INNATE_FATES.filter((fate) => !used.has(fate.id));
      if (fallback.length === 0) break;
      picked = fallback[Math.floor(rng() * fallback.length)];
    }
    if (!picked) {
      picked = INNATE_FATES.find((fate) => !used.has(fate.id)) || null;
    }
    if (picked) {
      used.add(picked.id);
      result[i] = picked;
    }
  }

  return result.filter(Boolean);
}

const FATE_RARITY_RANK = { green: 1, blue: 2, purple: 3, orange: 4, red: 5 };

export function computeInnateFateSynergies(stateOrFates) {
  let raw = [];
  if (Array.isArray(stateOrFates)) {
    raw = stateOrFates;
  } else if (stateOrFates && stateOrFates.player && Array.isArray(stateOrFates.player.innateFates)) {
    raw = stateOrFates.player.innateFates;
  }
  const fates = [];
  const seen = new Set();
  for (const entry of raw) {
    const id = entry && typeof entry === 'object' ? entry.id : entry;
    const f = getFateById(id) || (entry && typeof entry === 'object' ? entry : null);
    if (f && f.id && !seen.has(f.id)) {
      seen.add(f.id);
      fates.push(f);
    }
  }

  const activeList = [];
  const combinedStats = {};
  const combinedCombatMods = {};
  const startRootBonus = {};
  let startAllRoots = 0;
  let startMoney = 0;

  const mergeStats = (src) => {
    if (!src || typeof src !== 'object') return;
    for (const [k, v] of Object.entries(src)) {
      if (typeof v === 'number') {
        if (k === 'expMul' || k === 'lootMul' || k === 'affinityMul') {
          combinedStats[k] = (combinedStats[k] || 1) * v;
        } else {
          combinedStats[k] = (Number(combinedStats[k]) || 0) + v;
        }
      } else if (v === true) {
        combinedStats[k] = true;
      }
    }
  };
  const mergeCombat = (src) => {
    if (!src || typeof src !== 'object') return;
    for (const [k, v] of Object.entries(src)) {
      if (typeof v === 'number') {
        combinedCombatMods[k] = (Number(combinedCombatMods[k]) || 0) + v;
      } else if (v === true) {
        combinedCombatMods[k] = true;
      }
    }
  };
  const applyStart = (tierObj) => {
    if (!tierObj) return;
    if (tierObj.startAllRoots) startAllRoots += Number(tierObj.startAllRoots) || 0;
    if (tierObj.startMoney) startMoney += Number(tierObj.startMoney) || 0;
    if (tierObj.startRootBonus && typeof tierObj.startRootBonus === 'object') {
      for (const [rid, val] of Object.entries(tierObj.startRootBonus)) {
        startRootBonus[rid] = (startRootBonus[rid] || 0) + Number(val || 0);
      }
    }
  };

  let hasSupreme = false;
  for (const syn of FATE_SYNERGIES) {
    const matched = fates.filter((f) => Array.isArray(f.tags) && f.tags.includes(syn.lineage));
    const count = matched.length;
    if (count < 2) continue;
    const ranks = matched.map((f) => FATE_RARITY_RANK[f.rarity] || 1);
    const reds = ranks.filter((r) => r >= 5).length;
    const oranges = ranks.filter((r) => r === 4).length;
    const purplesOrAbove = ranks.filter((r) => r >= 3).length;
    const isSupreme = count >= 3 && purplesOrAbove >= 3 && ((reds >= 1 && oranges >= 1) || reds >= 2);
    const tier = isSupreme ? 'supreme' : (count >= 3 ? 'tier3' : 'tier2');
    const obj = syn[tier];
    if (!obj) continue;
    if (isSupreme) hasSupreme = true;
    mergeStats(obj.stats);
    mergeCombat(obj.combat);
    applyStart(obj);
    const lMeta = FATE_LINEAGES.find((l) => l.id === syn.lineage);
    activeList.push({
      id: syn.id,
      lineage: syn.lineage,
      lineageName: lMeta ? lMeta.name : syn.lineage,
      color: syn.color,
      tier,
      tierLabel: isSupreme ? '超级联动' : (count >= 3 ? '大成' : '小成'),
      name: obj.name,
      desc: obj.desc,
      count,
    });
  }

  // Cross-lineage rarity synergies
  const allRanks = fates.map((f) => FATE_RARITY_RANK[f.rarity] || 1);
  const redCount = allRanks.filter((r) => r >= 5).length;
  const orangeCount = allRanks.filter((r) => r === 4).length;
  const purpleUpCount = allRanks.filter((r) => r >= 3).length;

  if (fates.length >= 3 && redCount >= 3) {
    const triRed = {
      id: 'rarity_triple_red',
      lineage: 'rarity',
      lineageName: '三红',
      color: '#B33A2B',
      tier: 'supreme',
      tierLabel: '超级联动',
      name: '三红逆天命',
      desc: '六灵根各+12、气血/灵力/攻击/防御各+22%、修炼×1.3、战利×1.25、开局护盾+18%',
      count: 3,
      startAllRoots: 12,
      stats: { hpPct: 0.22, mpPct: 0.22, atkPct: 0.22, defPct: 0.22, expMul: 1.3, lootMul: 1.25 },
      combat: { startShieldPct: 0.18 },
    };
    mergeStats(triRed.stats);
    mergeCombat(triRed.combat);
    applyStart(triRed);
    activeList.push(triRed);
  } else if (fates.length >= 3 && !hasSupreme && purpleUpCount >= 3 && (redCount >= 1 && (orangeCount >= 1 || redCount >= 2))) {
    const triad = {
      id: 'rarity_rop_triad',
      lineage: 'rarity',
      lineageName: '三才',
      color: '#B36A2B',
      tier: 'tier3',
      tierLabel: '大成',
      name: '三才聚命 · 红橙紫',
      desc: '六灵根各+8、气血/灵力/攻击/防御各+14%、修炼×1.18、神通绝技伤+16%',
      count: 3,
      startAllRoots: 8,
      stats: { hpPct: 0.14, mpPct: 0.14, atkPct: 0.14, defPct: 0.14, expMul: 1.18 },
      combat: { skillDmgPct: 0.16 },
    };
    mergeStats(triad.stats);
    mergeCombat(triad.combat);
    applyStart(triad);
    activeList.push(triad);
  }

  activeList.sort((a, b) => {
    const order = { supreme: 0, tier3: 1, tier2: 2 };
    return (order[a.tier] ?? 9) - (order[b.tier] ?? 9);
  });

  return { activeList, combinedStats, combinedCombatMods, startRootBonus, startAllRoots, startMoney };
}

function getOrigin(originId) {
  return ORIGINS.find((item) => item.id === originId) || ORIGINS[0];
}

function getFateById(id) {
  return INNATE_FATES.find((item) => item.id === id) || null;
}

const MORTAL_STARTER_BY_ORIGIN = {
  liaodong_deserter: 'mortal_chop',
  failed_scholar: 'mortal_staff',
  jiangnan_merchant: 'mortal_dagger',
  heishan_watch: 'mortal_lantern',
};

function getMortalStarterSkill(originId) {
  const skillId = MORTAL_STARTER_BY_ORIGIN[originId] || 'mortal_staff';
  return getSkillById(skillId) || SKILLS.find((skill) => skill && skill.isMortalSkill) || SKILLS[0];
}

function pickStarterSkill(roots) {
  let bestRoot = ROOTS[0].id;
  let bestValue = -Infinity;
  for (const root of ROOTS) {
    const value = Number(roots[root.id] || 0);
    if (value > bestValue) {
      bestValue = value;
      bestRoot = root.id;
    }
  }
  const candidates = SKILLS.filter(
    (skill) => skill.slot === 'attack'
      && !skill.isMortalSkill
      && skill.root === bestRoot
      && skill.realmMin <= 0,
  );
  return candidates[0]
    || SKILLS.find((skill) => skill.slot === 'attack' && !skill.isMortalSkill && skill.realmMin <= 0)
    || SKILLS[0];
}

export function createNewGame({
  name,
  gender = 'male',
  originId,
  fateIds,
  slot = 0,
  withPrologue = true,
} = {}) {
  const origin = getOrigin(originId);
  const safeGender = gender === 'female' ? 'female' : 'male';
  const playerName = typeof name === 'string' && name.trim() ? name.trim() : '无名客';

  let chosenFates = [];
  if (Array.isArray(fateIds) && fateIds.length > 0) {
    const used = new Set();
    for (const entry of fateIds) {
      const id = entry && typeof entry === 'object' ? entry.id : entry;
      const fate = getFateById(id);
      if (fate && !used.has(fate.id)) {
        used.add(fate.id);
        chosenFates.push(fate);
      }
    }
  }
  if (chosenFates.length === 0) {
    chosenFates = rollInnateFates(3);
  }

  const realm = REALMS[0];
  const bonus = origin.bonusStats || {};
  const now = new Date().toISOString();

  const roots = {};
  for (const root of ROOTS) {
    roots[root.id] = Number((origin.bonusRoots && origin.bonusRoots[root.id]) || 0);
  }

  let money = Number(origin.startMoney || 0);
  let shards = Number(origin.startShards || 0);
  let debt = Number(origin.startDebt || 0);
  let karma = Number(origin.startKarma || 0);

  for (const fate of chosenFates) {
    const effects = fate.effects || {};
    if (effects.roots) {
      for (const root of ROOTS) {
        roots[root.id] += Number(effects.roots || 0);
      }
    }
    if (effects.rootBonus && typeof effects.rootBonus === 'object') {
      for (const [rid, val] of Object.entries(effects.rootBonus)) {
        if (roots[rid] !== undefined) roots[rid] += Number(val || 0);
      }
    }
    money += Number(effects.money || 0);
    shards += Number(effects.shards || 0);
    debt += Number(effects.debt || 0);
    karma += Number(effects.karma || 0);
  }

  const fateSyn = computeInnateFateSynergies(chosenFates);
  if (fateSyn.startAllRoots) {
    for (const root of ROOTS) roots[root.id] += fateSyn.startAllRoots;
  }
  if (fateSyn.startRootBonus) {
    for (const [rid, val] of Object.entries(fateSyn.startRootBonus)) {
      if (roots[rid] !== undefined) roots[rid] += Number(val || 0);
    }
  }
  money += Number(fateSyn.startMoney || 0);

  const inventory = (origin.startItems || []).map((item) => ({
    id: item.id,
    qty: item.qty,
  }));

  const isMortalStart = origin.startMode === 'mortal';
  const starter = isMortalStart ? getMortalStarterSkill(origin.id) : pickStarterSkill(roots);

  const prologueDone = isMortalStart ? true : !withPrologue;
  const isMortal = isMortalStart;
  const startRegionId = origin.startRegionId || 'yongning';
  const startSite = getRegionSite(startRegionId);
  const startSiteId = startSite ? startSite.id : null;

  const state = {
    version: 2,
    slot,
    createdAt: now,
    updatedAt: now,
    clock: {
      year: 1644,
      month: 3,
      day: 1,
      totalMonths: 0,
      totalDays: 0,
    },
    player: {
      name: playerName,
      gender: safeGender,
      age: 20,
      originId: origin.id,
      portrait: PORTRAIT_PATHS[safeGender],
      avatar: AVATAR_PATHS[safeGender],
      regionId: startRegionId,
      siteId: startSiteId,
      satiety: 90,
      biguDays: 0,
      realmIdx: 0,
      stageIdx: 0,
      prologueDone,
      prologueBeat: 0,
      isMortal,
      exp: 0,
      hp: 1,
      mp: 0,
      money: Math.max(0, Math.round(money)),
      shards: Math.max(0, Math.round(shards)),
      debt: Math.max(0, Math.round(debt)),
      karma: Math.max(0, Math.round(karma)),
      reputation: 0,
      lifespanUsed: 0,
      innateFates: chosenFates.map((fate) => fate.id),
      breakthroughFates: [],
      sectId: null,
      sectRank: 0,
      sectContrib: 0,
      activeMission: null,
      roots,
      learnedSkills: [starter.id],
      skillAffixes: {},
      equippedSkills: {
        attack: starter.id,
        heavy: null,
        movement: null,
        ultimate: null,
        passive: null,
      },
      equippedArtifacts: [null, null],
      inventory,
      statsBase: {
        hpMax: Math.round(Number(realm.hpBase) + Number(bonus.hp || 0)),
        mpMax: Math.round(Number(realm.mpBase) + Number(bonus.mp || 0)),
        atk: Math.round(Number(realm.atkBase) + Number(bonus.atk || 0)),
        def: Math.round(Number(realm.defBase) + Number(bonus.def || 0)),
        spd: Math.round(Number(realm.spdBase) + Number(bonus.spd || 0)),
        crit: Number(0.05 + Number(bonus.crit || 0)),
      },
    },
    npcs: createInitialNpcs(),
    world: {
      errorSurgeRegionId: 'liaodong',
      errorSurgeMonth: 0,
      auctionOpen: false,
      killedBosses: [],
      eventsSeen: [],
    },
    chronicle: [],
    uiFlags: {
      bossKeyOn: false,
      autoBattle: true,
      battleSpeed: 1,
    },
  };

  ensureV2State(state);
  syncPlayerPortrait(state.player);
  if (!isMortalStart) {
    const starterAffix = rollSkillAffix(starter);
    if (starterAffix) state.player.skillAffixes[starter.id] = [starterAffix.id];
  }

  const derived = computeDerivedStats(state);
  state.player.hp = derived.hpMax;
  state.player.mp = derived.mpMax;

  const startRegion = REGIONS.find((region) => region.id === startRegionId) || REGIONS[0];
  const startPlace = startRegion ? startRegion.name : '永宁州城';
  addChronicle(
    state,
    '我',
    isMortalStart
      ? `${getDateLabel(state.clock)}，${playerName}以${origin.name}的身份落在${startPlace}，身上还没沾过灵气。`
      : `${getDateLabel(state.clock)}，${playerName}以${origin.name}的身份走进${startPlace}。`,
  );

  return state;
}

export const GEAR_SLOTS = ['weapon', 'armor', 'talisman', 'ornament'];
export const GEAR_SLOT_LABEL = { weapon: '兵刃', armor: '护甲', talisman: '法宝', ornament: '佩饰' };

export function getEquippedGearItems(player) {
  if (!player) return [];
  const seen = new Set();
  const out = [];
  const push = (itemId) => {
    if (!itemId || seen.has(itemId)) return;
    const item = getItemById(itemId);
    if (item && item.category === 'artifact') {
      seen.add(itemId);
      out.push(item);
    }
  };
  if (player.equippedGear && typeof player.equippedGear === 'object') {
    for (const slot of GEAR_SLOTS) push(player.equippedGear[slot]);
  }
  if (Array.isArray(player.equippedArtifacts)) {
    for (const itemId of player.equippedArtifacts) push(itemId);
  }
  return out;
}

export function checkSkillAptitude(player, skill) {
  if (!skill || !skill.aptitudeReq) return { ok: true, reason: '', reqText: '' };
  const req = skill.aptitudeReq;
  const roots = (player && player.roots) || {};
  if (req.root) {
    const meta = ROOTS.find((r) => r.id === req.root);
    const label = meta ? meta.name : req.root;
    const have = Number(roots[req.root]) || 0;
    const need = Number(req.min) || 0;
    const reqText = `需${label}灵根≥${need}`;
    if (have < need) {
      return { ok: false, reqText, reason: `参悟${skill.name}${reqText}（当前${have}）。` };
    }
    return { ok: true, reqText, reason: '' };
  }
  if (req.anyRootMin) {
    const maxRoot = Math.max(0, ...ROOTS.map((r) => Number(roots[r.id]) || 0));
    const need = Number(req.anyRootMin) || 0;
    const reqText = `需任一灵根≥${need}`;
    if (maxRoot < need) {
      return { ok: false, reqText, reason: `参悟${skill.name}${reqText}（当前最高${maxRoot}）。` };
    }
    return { ok: true, reqText, reason: '' };
  }
  return { ok: true, reason: '', reqText: '' };
}

export function ensureV2State(state) {
  if (!state || typeof state !== 'object') return state;
  state.version = 2;
  if (!state.player || typeof state.player !== 'object') return state;
  const player = state.player;

  if (typeof player.prologueDone !== 'boolean') player.prologueDone = true;
  if (typeof player.prologueBeat !== 'number' || !Number.isFinite(player.prologueBeat)) {
    player.prologueBeat = 0;
  }
  player.prologueBeat = Math.max(0, Math.floor(player.prologueBeat));
  if (typeof player.isMortal !== 'boolean') player.isMortal = !player.prologueDone;
  if (!player.skillAffixes || typeof player.skillAffixes !== 'object' || Array.isArray(player.skillAffixes)) {
    player.skillAffixes = {};
  }
  if (!player.mortalState || typeof player.mortalState !== 'object' || Array.isArray(player.mortalState)) {
    player.mortalState = {};
  }
  const mortalState = player.mortalState;
  if (typeof mortalState.wins !== 'number' || !Number.isFinite(mortalState.wins)) mortalState.wins = 0;
  mortalState.wins = Math.max(0, Math.floor(mortalState.wins));
  if (typeof mortalState.jobsDone !== 'number' || !Number.isFinite(mortalState.jobsDone)) mortalState.jobsDone = 0;
  mortalState.jobsDone = Math.max(0, Math.floor(mortalState.jobsDone));
  if (typeof mortalState.studyCount !== 'number' || !Number.isFinite(mortalState.studyCount)) mortalState.studyCount = 0;
  mortalState.studyCount = Math.max(0, Math.floor(mortalState.studyCount));
  if (typeof mortalState.omenStage !== 'number' || !Number.isFinite(mortalState.omenStage)) mortalState.omenStage = 0;
  mortalState.omenStage = Math.max(0, Math.min(3, Math.floor(mortalState.omenStage)));
  if (typeof mortalState.omenProgress !== 'number' || !Number.isFinite(mortalState.omenProgress)) mortalState.omenProgress = 0;
  mortalState.omenProgress = Math.max(0, Math.min(100, Math.floor(mortalState.omenProgress)));
  if (!Array.isArray(mortalState.omenLogs)) mortalState.omenLogs = [];
  if (!mortalState.omenTarget || typeof mortalState.omenTarget !== 'object') {
    const omenByRegion = {
      liaodong: { regionId: 'liaodong', siteId: 'liaodong_temple', hint: '关外破庙里常窝着醉酒的老兵，打听打听他的破酒葫芦。' },
      yongning: { regionId: 'yongning', siteId: 'yongning_market', hint: '永宁坊市茶摊的断指掌柜识货，常替人捎带旧纸残页。' },
      chenyin: { regionId: 'chenyin', siteId: 'chenyin_dock', hint: '沉印泽船帮码头的鬼市旧摊，偶有水里捞上来的吐纳册子。' },
      heishan: { regionId: 'heishan', siteId: 'heishan_desk', hint: '黑山见证盟青石案后坐着陆青箓，混熟了兴许肯点拨几句。' },
    };
    const fallbackOmen = { regionId: 'yongning', siteId: 'yongning_market', hint: '去大城坊市茶摊转转，或者帮宗门杂役跑几趟腿。' };
    mortalState.omenTarget = omenByRegion[player.regionId] || fallbackOmen;
  }
  if (mortalState.recommendedSectId === undefined) mortalState.recommendedSectId = null;
  if (mortalState.ascensionPath === undefined) mortalState.ascensionPath = null;
  if (mortalState.pendingAscension === undefined) mortalState.pendingAscension = null;

  const validSite = getRegionSite(player.regionId, player.siteId);
  if (validSite) player.siteId = validSite.id;
  if (typeof player.satiety !== 'number' || !Number.isFinite(player.satiety)) player.satiety = 85;
  player.satiety = Math.max(0, Math.min(100, Math.round(player.satiety)));
  if (typeof player.biguDays !== 'number' || !Number.isFinite(player.biguDays)) player.biguDays = 0;
  player.biguDays = Math.max(0, Math.round(player.biguDays));
  if (!player.sectTierClaimed || typeof player.sectTierClaimed !== 'object' || Array.isArray(player.sectTierClaimed)) {
    player.sectTierClaimed = {};
  }
  if (typeof player.sectTalentTier !== 'number' || !Number.isFinite(player.sectTalentTier)) {
    player.sectTalentTier = 0;
  }
  player.sectTalentTier = Math.max(0, Math.min(3, Math.floor(player.sectTalentTier)));
  if (typeof player.sectHonorTitle !== 'string') player.sectHonorTitle = '';
  if (typeof player.caveRecallLearned !== 'boolean') {
    player.caveRecallLearned = Boolean(player.sectId && Number(player.sectRank) >= 1);
  }
  if (typeof player.pillToxicity !== 'number' || !Number.isFinite(player.pillToxicity)) {
    player.pillToxicity = 0;
  }
  player.pillToxicity = Math.max(0, Math.min(100, Math.round(player.pillToxicity)));
  if (typeof player.injuryDays !== 'number' || !Number.isFinite(player.injuryDays)) {
    player.injuryDays = 0;
  }
  player.injuryDays = Math.max(0, Math.round(player.injuryDays));

  if (!player.equippedGear || typeof player.equippedGear !== 'object') {
    player.equippedGear = { weapon: null, armor: null, talisman: null, ornament: null };
  }
  for (const s of GEAR_SLOTS) {
    if (player.equippedGear[s] === undefined) player.equippedGear[s] = null;
  }
  if (Array.isArray(player.equippedArtifacts)) {
    for (const id of player.equippedArtifacts) {
      if (!id) continue;
      const it = getItemById(id);
      const gs = (it && it.gearSlot) || 'talisman';
      if (!player.equippedGear[gs]) player.equippedGear[gs] = id;
    }
  }

  if (player.isMortal !== true) {
    if (!Array.isArray(player.learnedSkills)) player.learnedSkills = [];
    if (!player.equippedSkills || typeof player.equippedSkills !== 'object') {
      player.equippedSkills = { attack: null, heavy: null, movement: null, ultimate: null, passive: null };
    }
    const hasPassive = player.learnedSkills.some((sid) => {
      const sk = getSkillById(sid);
      return sk && sk.slot === 'passive';
    });
    if (!hasPassive && (Number(player.realmIdx) || 0) <= 1 && !player.sectId) {
      player.learnedSkills.push('cultivate_tunafa');
      if (!player.equippedSkills.passive) player.equippedSkills.passive = 'cultivate_tunafa';
    }
    if (player.sectId) {
      grantSectRankManuals(state);
    }
  }

  if (player.activeMission && typeof player.activeMission === 'object') {
    const active = player.activeMission;
    const sectHint = SECTS.find((s) => s.id === (active.sectId || player.sectId));
    let canon = null;
    if (sectHint && Array.isArray(sectHint.missions)) {
      canon = sectHint.missions.find((m) => (
        (active.id && m.id === active.id)
        || (active.missionId && m.id === active.missionId)
        || (active.title && m.title === active.title)
      )) || null;
    }
    if (!canon) {
      for (const s of SECTS) {
        const hit = (s.missions || []).find((m) => (
          (active.id && m.id === active.id)
          || (active.missionId && m.id === active.missionId)
          || (active.title && m.title === active.title)
        ));
        if (hit) {
          canon = hit;
          break;
        }
      }
    }
    if (canon) {
      const hadSiteName = Boolean(active.targetSiteName);
      if (!active.targetRegionId && canon.targetRegionId) active.targetRegionId = canon.targetRegionId;
      if (!active.targetSiteId && canon.targetSiteId) active.targetSiteId = canon.targetSiteId;
      if (!active.targetSiteName && canon.targetSiteName) active.targetSiteName = canon.targetSiteName;
      if (!active.targetEnemyId && canon.targetEnemyId) active.targetEnemyId = canon.targetEnemyId;
      if (!active.targetItemId && canon.targetItemId) active.targetItemId = canon.targetItemId;
      if (!active.tier && canon.tier) active.tier = canon.tier;
      if (active.minRealm === undefined && canon.minRealm !== undefined) active.minRealm = canon.minRealm;
      if (active.rewardShards === undefined && canon.rewardShards !== undefined) active.rewardShards = canon.rewardShards;
      if (!active.rewardItemId && canon.rewardItemId) active.rewardItemId = canon.rewardItemId;
      if (canon.desc && (!active.desc || !hadSiteName)) active.desc = canon.desc;
    }
  }

  if (!state.cave || typeof state.cave !== 'object') state.cave = {};
  const cave = state.cave;
  if (!Array.isArray(cave.plots)) cave.plots = [null, null, null];
  while (cave.plots.length < 3) cave.plots.push(null);
  if (cave.plots.length > 3) cave.plots.length = 3;
  if (typeof cave.alchemyCount !== 'number' || !Number.isFinite(cave.alchemyCount)) cave.alchemyCount = 0;
  if (typeof cave.comprehendCount !== 'number' || !Number.isFinite(cave.comprehendCount)) {
    cave.comprehendCount = 0;
  }
  const hasExistingTrace = cave.plots.some(Boolean)
    || cave.alchemyCount > 0
    || (typeof cave.arrayLevel === 'number' && cave.arrayLevel >= 2);
  if (typeof cave.owned !== 'boolean') {
    cave.owned = hasExistingTrace;
    if (hasExistingTrace) {
      if (typeof cave.plotsUnlocked !== 'number') cave.plotsUnlocked = 3;
      if (typeof cave.hasFurnace !== 'boolean') cave.hasFurnace = true;
      if (!cave.source) cave.source = 'bought';
      if (!cave.name) cave.name = '荒山石洞';
    } else {
      cave.arrayLevel = 0;
      cave.plotsUnlocked = 0;
      cave.hasFurnace = false;
      cave.source = 'none';
      cave.name = '';
    }
  }
  if (typeof cave.arrayLevel !== 'number' || !Number.isFinite(cave.arrayLevel)) cave.arrayLevel = 0;
  cave.arrayLevel = Math.max(0, Math.min(7, Math.floor(cave.arrayLevel)));
  if (typeof cave.plotsUnlocked !== 'number' || !Number.isFinite(cave.plotsUnlocked)) {
    cave.plotsUnlocked = cave.owned ? 1 : 0;
  }
  cave.plotsUnlocked = Math.max(0, Math.min(3, Math.floor(cave.plotsUnlocked)));
  if (typeof cave.hasFurnace !== 'boolean') cave.hasFurnace = false;
  if (typeof cave.source !== 'string' || !['none', 'bought', 'sect', 'claimed'].includes(cave.source)) {
    cave.source = cave.owned ? 'bought' : 'none';
  }
  if (typeof cave.name !== 'string') cave.name = cave.owned ? '荒山石洞' : '';
  if (cave.owned) {
    if (!cave.regionId || typeof cave.regionId !== 'string') {
      const sectObj = cave.source === 'sect' && player.sectId
        ? SECTS.find((s) => s.id === player.sectId)
        : null;
      cave.regionId = (sectObj && sectObj.regionId) || player.regionId || 'yongning';
    }
  } else if (cave.regionId === undefined) {
    cave.regionId = null;
  }
  if (!state.world || typeof state.world !== 'object') state.world = {};
  if (!state.world.regionBossCooldowns || typeof state.world.regionBossCooldowns !== 'object' || Array.isArray(state.world.regionBossCooldowns)) {
    state.world.regionBossCooldowns = {};
  }
  if (!state.world.marketBought || typeof state.world.marketBought !== 'object' || Array.isArray(state.world.marketBought)) {
    state.world.marketBought = {};
  }
  if (typeof state.world.earnJobsThisMonth !== 'number' || !Number.isFinite(state.world.earnJobsThisMonth)) {
    state.world.earnJobsThisMonth = 0;
  }
  state.world.earnJobsThisMonth = Math.max(0, Math.floor(state.world.earnJobsThisMonth));

  if (!state.cases || typeof state.cases !== 'object') state.cases = {};
  const cases = state.cases;
  if (cases.activeId === undefined) cases.activeId = null;
  if (!cases.progress || typeof cases.progress !== 'object' || Array.isArray(cases.progress)) {
    cases.progress = {};
  }
  if (!Array.isArray(cases.completed)) cases.completed = [];
  if (!Array.isArray(cases.testimonyLog)) cases.testimonyLog = [];

  if (!state.auction || typeof state.auction !== 'object') state.auction = {};
  const auction = state.auction;
  if (typeof auction.lastNightMonth !== 'number' || !Number.isFinite(auction.lastNightMonth)) {
    auction.lastNightMonth = -1;
  }
  if (typeof auction.lastGrandMonth !== 'number' || !Number.isFinite(auction.lastGrandMonth)) {
    auction.lastGrandMonth = -1;
  }
  if (!Array.isArray(auction.history)) auction.history = [];

  if (!state.story || typeof state.story !== 'object') state.story = {};
  if (typeof state.story.chapterIdx !== 'number' || !Number.isFinite(state.story.chapterIdx)) state.story.chapterIdx = 0;
  if (typeof state.story.stepIdx !== 'number' || !Number.isFinite(state.story.stepIdx)) state.story.stepIdx = 0;
  if (!Array.isArray(state.story.completedChapters)) state.story.completedChapters = [];
  if (!state.story.flags || typeof state.story.flags !== 'object') state.story.flags = {};

  if (!state.world || typeof state.world !== 'object') state.world = {};
  if (state.world.activeCrisis === undefined) state.world.activeCrisis = null;
  if (typeof state.world.crisisCooldown !== 'number' || !Number.isFinite(state.world.crisisCooldown)) {
    state.world.crisisCooldown = 0;
  }
  if (state.world.secretRealm === undefined) state.world.secretRealm = null;
  if (!Array.isArray(state.world.bossesDefeated)) state.world.bossesDefeated = [];

  // V21: Safe incremental sync for 36 NPCs & unique portraits (never overwrites player progress)
  const freshNpcs = createInitialNpcs();
  if (!Array.isArray(state.npcs)) {
    state.npcs = freshNpcs;
  } else {
    const byId = new Map(state.npcs.filter((n) => n && n.id).map((n) => [n.id, n]));
    for (const fresh of freshNpcs) {
      const existing = byId.get(fresh.id);
      if (existing) {
        existing.portrait = fresh.portrait;
        existing.avatar = fresh.avatar;
        if (fresh.mentorGearGift) existing.mentorGearGift = fresh.mentorGearGift;
        if (fresh.mentorGearAffinity !== undefined) existing.mentorGearAffinity = fresh.mentorGearAffinity;
        if (fresh.mentorGearMinRealm !== undefined) existing.mentorGearMinRealm = fresh.mentorGearMinRealm;
      } else {
        state.npcs.push(fresh);
      }
    }
  }

  syncPlayerPortrait(player);
  return state;
}

export function syncPlayerPortrait(player) {
  if (!player || typeof player !== 'object') return getPortraitTierForPlayer(null);
  const info = getPortraitTierForPlayer(player);
  player.portrait = info.portrait;
  player.avatar = info.avatar;
  player.portraitTier = info.tier;
  return info;
}

const AFFIX_RARITY_BASE = { green: 30, blue: 32, purple: 20, orange: 8 };

export function rollSkillAffix(skill, excludeIds = [], rareBonus = 0) {
  const excluded = new Set(Array.isArray(excludeIds) ? excludeIds : []);
  const all = SKILL_AFFIXES.filter((affix) => affix && !excluded.has(affix.id));
  if (all.length === 0) return null;
  const buildTag = skill && skill.buildTag ? skill.buildTag : null;
  const sameTag = buildTag ? all.filter((affix) => affix.tag === buildTag) : [];
  const mixed = buildTag ? all.filter((affix) => affix.tag !== buildTag) : all;

  let pool = all;
  if (sameTag.length > 0 && Math.random() < 0.6) pool = sameTag;
  else if (mixed.length > 0) pool = mixed;

  const bonus = Math.max(0, Number(rareBonus) || 0);
  const weightOf = (affix) => {
    const base = AFFIX_RARITY_BASE[affix.rarity] || 20;
    if (affix.rarity === 'purple' || affix.rarity === 'orange') return base * (1 + bonus * 8);
    return base;
  };
  const total = pool.reduce((sum, affix) => sum + weightOf(affix), 0);
  if (total <= 0) return pool[0] || null;
  let roll = Math.random() * total;
  for (const affix of pool) {
    roll -= weightOf(affix);
    if (roll < 0) return affix;
  }
  return pool[pool.length - 1];
}

export function computeActiveSynergies(state) {
  const counts = {};
  for (const tag of BUILD_TAGS) counts[tag.id] = 0;

  const player = state && state.player ? state.player : {};
  const equipped = player.equippedSkills || {};
  const affixMap = player.skillAffixes && typeof player.skillAffixes === 'object'
    ? player.skillAffixes
    : {};

  for (const slot of ['attack', 'heavy', 'movement', 'ultimate', 'passive']) {
    const skillId = equipped[slot];
    if (!skillId) continue;
    const skill = getSkillById(skillId);
    if (!skill) continue;
    if (Object.prototype.hasOwnProperty.call(counts, skill.buildTag)) {
      counts[skill.buildTag] += 1;
    }
    const affixIds = Array.isArray(affixMap[skillId]) ? affixMap[skillId] : [];
    for (const affixId of affixIds) {
      const affix = getAffixById(affixId);
      if (!affix || !affix.tag || affix.tag === 'general' || affix.tag === skill.buildTag) continue;
      if (Object.prototype.hasOwnProperty.call(counts, affix.tag)) {
        counts[affix.tag] += 1;
        break;
      }
    }
  }

  const activeList = [];
  const combinedMods = {};
  for (const tag of BUILD_TAGS) {
    const count = counts[tag.id] || 0;
    if (count < 2) continue;
    const synergy = getSynergyById(tag.id) || BUILD_SYNERGIES.find((item) => item.id === tag.id);
    if (!synergy) continue;
    const tier = count >= 4 ? 4 : 2;
    const mods = tier === 4 ? (synergy.mods4 || {}) : (synergy.mods2 || {});
    for (const [key, value] of Object.entries(mods)) {
      if (typeof value === 'number') combinedMods[key] = (combinedMods[key] || 0) + value;
      else combinedMods[key] = value;
    }
    activeList.push({
      id: tag.id,
      name: tag.name,
      color: tag.color,
      count,
      tier,
      desc2: synergy.desc2,
      desc4: synergy.desc4,
      mods2: synergy.mods2,
      mods4: synergy.mods4,
    });
  }

  return { counts, activeList, combinedMods };
}

function bumpNpcAffinity(state, npcId, delta) {
  if (!state || !Array.isArray(state.npcs) || !npcId) return 0;
  const npc = state.npcs.find((row) => row && row.id === npcId && row.alive !== false);
  if (!npc) return 0;
  const before = Number(npc.affinity) || 0;
  const after = Math.max(0, Math.min(100, before + Number(delta || 0)));
  npc.affinity = after;
  if (!['结义', '道侣', '师徒'].includes(npc.relation)) {
    if (after >= 45) npc.relation = '好友';
    else if (after >= 10 && npc.relation !== '仇敌') npc.relation = '相识';
  }
  return after - before;
}

export function applyPrologueChoice(state, originId, beatIdx, choiceId) {
  if (!state || typeof state !== 'object' || !state.player) {
    return { ok: false, msg: '没有可用的角色存档。' };
  }
  ensureV2State(state);
  const player = state.player;
  const scenario = PROLOGUE_SCENARIOS[originId] || PROLOGUE_SCENARIOS[player.originId];
  if (!scenario || !Array.isArray(scenario.beats)) {
    return { ok: false, msg: '这段出身里没有序章可走。' };
  }
  const beatNumber = Math.floor(Number(beatIdx));
  const beat = scenario.beats[beatNumber];
  if (!beat) return { ok: false, msg: '序章没有这一幕。' };
  const choice = Array.isArray(beat.choices)
    ? beat.choices.find((item) => item && item.id === choiceId)
    : null;
  if (!choice) return { ok: false, msg: '这一幕没有这个选项。' };

  const effects = choice.effects || {};
  if (!player.roots || typeof player.roots !== 'object') player.roots = {};
  if (effects.rootBonus) {
    for (const [rootId, delta] of Object.entries(effects.rootBonus)) {
      player.roots[rootId] = Math.max(0, Number(player.roots[rootId] || 0) + Number(delta || 0));
    }
  }
  if (effects.money) player.money = Math.max(0, (Number(player.money) || 0) + Number(effects.money));
  if (effects.karma) player.karma = Math.max(0, (Number(player.karma) || 0) + Number(effects.karma));
  if (effects.debt) player.debt = Math.max(0, (Number(player.debt) || 0) + Number(effects.debt));
  if (effects.atk) {
    if (!player.statsBase) player.statsBase = {};
    player.statsBase.atk = Math.max(1, (Number(player.statsBase.atk) || 1) + Number(effects.atk));
  }
  if (effects.hp) player.hp = Math.max(0, (Number(player.hp) || 0) + Number(effects.hp));
  if (effects.mp) player.mp = Math.max(0, (Number(player.mp) || 0) + Number(effects.mp));
  if (Array.isArray(effects.items)) {
    for (const entry of effects.items) {
      if (!entry || !entry.id) continue;
      addItem(state, entry.id, Math.max(1, Number(entry.qty) || 1));
    }
  }
  if (effects.affinity && effects.affinity.npcId) {
    bumpNpcAffinity(state, effects.affinity.npcId, effects.affinity.delta);
  }
  if (effects.skillId) {
    const learned = learnSkill(state, effects.skillId);
    if (learned && learned.ok && effects.affixId) {
      if (!player.skillAffixes || typeof player.skillAffixes !== 'object') player.skillAffixes = {};
      player.skillAffixes[effects.skillId] = [effects.affixId];
    }
  }

  const totalBeats = scenario.beats.length;
  player.prologueBeat = Math.max(Number(player.prologueBeat) || 0, Math.min(totalBeats, beatNumber + 1));

  const isFinal = beatNumber >= totalBeats - 1 || beatNumber === 2;
  if (isFinal) {
    player.prologueDone = true;
    player.isMortal = false;
    player.prologueBeat = totalBeats;
    player.realmIdx = 0;
    player.stageIdx = 0;
    const derived = computeDerivedStats(state);
    player.hp = derived.hpMax;
    player.mp = derived.mpMax;
    const guideId = scenario.guideNpcId;
    const guide = Array.isArray(state.npcs)
      ? state.npcs.find((npc) => npc && npc.id === guideId)
      : null;
    const guideName = guide ? guide.name : '引路的人';
    addChronicle(
      state,
      '我',
      `${player.name}照着${guideName}的法子把第一口真气沉进丹田，自此踏入炼气初期。`,
    );
  }
  clampPlayerVitals(state);

  return {
    ok: true,
    msg: choice.resultText || '',
    resultText: choice.resultText || '',
    choice,
    effects,
    beatIdx: beatNumber,
    prologueBeat: player.prologueBeat,
    prologueDone: Boolean(player.prologueDone),
    prologueFinished: isFinal,
  };
}

export function skipPrologue(state) {
  if (!state || typeof state !== 'object' || !state.player) {
    return { ok: false, msg: '没有可用的角色存档。' };
  }
  ensureV2State(state);
  const player = state.player;

  if (!Array.isArray(player.learnedSkills)) player.learnedSkills = [];
  if (!player.equippedSkills || typeof player.equippedSkills !== 'object') {
    player.equippedSkills = { attack: null, heavy: null, movement: null, ultimate: null, passive: null };
  }
  if (!player.skillAffixes || typeof player.skillAffixes !== 'object') player.skillAffixes = {};

  if (player.learnedSkills.length === 0) {
    const starter = pickStarterSkill(player.roots || {});
    if (starter) player.learnedSkills.push(starter.id);
  }
  if (!player.equippedSkills.attack) {
    const fallback = player.learnedSkills
      .map((id) => getSkillById(id))
      .find((skill) => skill && skill.slot === 'attack');
    if (fallback) player.equippedSkills.attack = fallback.id;
  }
  for (const skillId of player.learnedSkills) {
    const current = player.skillAffixes[skillId];
    if (Array.isArray(current) && current.length > 0) continue;
    const skill = getSkillById(skillId);
    if (!skill) continue;
    const affix = rollSkillAffix(skill);
    if (affix) player.skillAffixes[skillId] = [affix.id];
  }

  player.prologueDone = true;
  player.isMortal = false;
  if (!Number.isFinite(Number(player.prologueBeat))) player.prologueBeat = 0;
  player.prologueBeat = Math.max(Number(player.prologueBeat) || 0, 3);
  if (!Number(player.realmIdx)) {
    player.realmIdx = 0;
    player.stageIdx = 0;
  }

  const derived = computeDerivedStats(state);
  player.hp = derived.hpMax;
  player.mp = derived.mpMax;
  clampPlayerVitals(state);
  addChronicle(state, '我', `${player.name}收拢心神，把入门那口真气稳住，自此踏入炼气初期。`);

  return {
    ok: true,
    msg: '序章翻过去了，人已踏上炼气初期。',
    prologueDone: true,
    prologueBeat: player.prologueBeat,
  };
}

const CN_MONTHS = [
  '一', '二', '三', '四', '五', '六',
  '七', '八', '九', '十', '十一', '十二',
];

export function getDateLabel(clock) {
  if (!clock) return '崇祯十七年三月';
  const year = Number(clock.year) || 1644;
  const rawMonth = Math.floor(Number(clock.month) || 1);
  const month = ((rawMonth - 1) % 12 + 12) % 12 + 1;
  const monthLabel = CN_MONTHS[month - 1];
  if (year === 1644) return `崇祯十七年${monthLabel}月`;
  if (year > 1644) return `无主历${year - 1644}年${monthLabel}月`;
  return `甲申前${1644 - year}年${monthLabel}月`;
}

export function getBiguStatus(player) {
  if (!player || player.isMortal === true) {
    return { tier: 'mortal', label: '凡胎食烟火', dailyCost: 6, isFasting: false };
  }
  const realmIdx = Math.max(0, Math.floor(Number(player.realmIdx) || 0));
  if (realmIdx === 0) return { tier: 'lianqi', label: '未辟谷', dailyCost: 5, isFasting: false };
  if (realmIdx === 1) return { tier: 'zhuji', label: '半辟谷', dailyCost: 2.5, isFasting: false };
  return { tier: 'fasting', label: '已辟谷', dailyCost: 0, isFasting: true };
}

export function getRealmLabel(realmIdx, stageIdx = 0, isMortal = false) {
  if (isMortal) return '凡人';
  const rIdx = Math.max(0, Math.min(REALMS.length - 1, Math.floor(Number(realmIdx) || 0)));
  const realm = REALMS[rIdx];
  const sIdx = Math.max(0, Math.min(realm.stageNames.length - 1, Math.floor(Number(stageIdx) || 0)));
  return `${realm.name}${realm.stageNames[sIdx]}`;
}

export function computeActiveGearSets(state) {
  const player = state && state.player ? state.player : {};
  const counts = new Map();
  for (const item of getEquippedGearItems(player)) {
    if (!item || !item.setId) continue;
    counts.set(item.setId, (counts.get(item.setId) || 0) + 1);
  }
  const equippedSets = [];
  const activeList = [];
  const combinedStats = {};
  const combinedCombatMods = {};

  const mergeObj = (target, src) => {
    if (!src || typeof src !== 'object') return;
    for (const [k, v] of Object.entries(src)) {
      if (typeof v === 'number') {
        if (k === 'expMul' || k === 'lootMul' || k === 'affinityMul') {
          target[k] = (target[k] || 1) * v;
        } else {
          target[k] = (Number(target[k]) || 0) + v;
        }
      } else if (v === true) {
        target[k] = true;
      } else if (v !== undefined) {
        target[k] = v;
      }
    }
  };

  for (const [setId, count] of counts.entries()) {
    const set = getGearSetById(setId);
    if (!set) continue;
    const maxCount = Number(set.pieceCount) || 4;
    const has2 = count >= 2 && Boolean(set.bonus2);
    const has4 = count >= 4 && Boolean(set.bonus4);
    const activeTier = has4 ? 4 : (has2 ? 2 : 0);
    const entry = { id: set.id, set, count, maxCount, activeTier, has2, has4 };
    equippedSets.push(entry);
    if (has2) {
      mergeObj(combinedStats, set.bonus2.stats);
      mergeObj(combinedCombatMods, set.bonus2.combat);
    }
    if (has4) {
      mergeObj(combinedStats, set.bonus4.stats);
      mergeObj(combinedCombatMods, set.bonus4.combat);
    }
    if (activeTier >= 2) {
      activeList.push(entry);
    }
  }

  return { equippedSets, activeList, combinedStats, combinedCombatMods };
}

function addEffectStats(bucket, effects) {
  if (!effects) return;
  bucket.hpMax += Number(effects.hp || 0);
  bucket.mpMax += Number(effects.mp || 0);
  bucket.atk += Number(effects.atk || 0);
  bucket.def += Number(effects.def || 0);
  bucket.spd += Number(effects.spd || 0);
  bucket.crit += Number(effects.crit || 0);
  bucket.hpPct += Number(effects.hpPct || 0);
  bucket.mpPct += Number(effects.mpPct || 0);
  bucket.atkPct += Number(effects.atkPct || 0);
  bucket.defPct += Number(effects.defPct || 0);
  if (typeof effects.expMul === 'number') bucket.expMul *= effects.expMul;
  if (typeof effects.lootMul === 'number') bucket.lootMul *= effects.lootMul;
  if (typeof effects.affinityMul === 'number') bucket.affinityMul *= effects.affinityMul;
  if (typeof effects.tribulationReduce === 'number') {
    bucket.tribulationReduce += effects.tribulationReduce;
  }
}

export function computeDerivedStats(state) {
  const player = state && state.player ? state.player : {};
  const base = player.statsBase || {};
  const bucket = {
    hpMax: Number(base.hpMax || 0),
    mpMax: Number(base.mpMax || 0),
    atk: Number(base.atk || 0),
    def: Number(base.def || 0),
    spd: Number(base.spd || 0),
    crit: Number(base.crit || 0),
    hpPct: 0,
    mpPct: 0,
    atkPct: 0,
    defPct: 0,
    expMul: 1,
    lootMul: 1,
    affinityMul: 1,
    tribulationReduce: 0,
  };

  const roots = player.roots || {};
  let rootTotal = 0;
  for (const root of ROOTS) rootTotal += Math.max(0, Number(roots[root.id] || 0));
  bucket.hpMax += Math.round(rootTotal * 0.5);
  bucket.mpMax += Math.round(rootTotal * 0.3);
  bucket.atk += Math.round(rootTotal * 0.08);
  bucket.def += Math.round(rootTotal * 0.04);

  const equippedSkills = player.equippedSkills || {};
  if (equippedSkills.passive) {
    const passive = getSkillById(equippedSkills.passive);
    if (passive && passive.passiveStats) addEffectStats(bucket, passive.passiveStats);
    if (passive && typeof passive.expMul === 'number' && passive.expMul > 0) {
      bucket.expMul *= passive.expMul;
    }
  }

  for (const item of getEquippedGearItems(player)) {
    if (item && item.stats) addEffectStats(bucket, item.stats);
  }

  const gearSets = computeActiveGearSets(state);
  if (gearSets && gearSets.combinedStats) {
    addEffectStats(bucket, gearSets.combinedStats);
  }

  for (const fateId of player.innateFates || []) {
    const fate = getFateById(fateId);
    if (fate) addEffectStats(bucket, fate.effects);
  }
  const fateSyn = computeInnateFateSynergies(player.innateFates || []);
  if (fateSyn && fateSyn.combinedStats) {
    addEffectStats(bucket, fateSyn.combinedStats);
  }

  for (const fateId of player.breakthroughFates || []) {
    const fate = BREAKTHROUGH_FATES.find((item) => item.id === fateId);
    if (fate) addEffectStats(bucket, fate.effects);
  }

  let debtPenaltyNote = '';
  const debt = Number(player.debt || 0);
  if (debt >= 3) {
    const layers = debt - 2;
    const critGain = Math.min(0.08, layers * 0.02);
    const ignoreDef = (gearSets && gearSets.combinedStats && gearSets.combinedStats.ignoreDebtDefPenalty)
      || (fateSyn && fateSyn.combinedStats && fateSyn.combinedStats.ignoreDebtDefPenalty);
    if (ignoreDef) {
      bucket.crit += critGain;
      debtPenaltyNote = `见证/幽命护体：债印${debt}层已抵消降防，保留暴击+${Math.round(critGain * 100)}%。`;
    } else {
      bucket.def = Math.round(bucket.def * 0.9);
      bucket.crit += critGain;
      debtPenaltyNote = `债印${debt}层：防御压低一成，暴击增加${Math.round(critGain * 100)}%。`;
    }
  }

  if (player.isMortal === true) {
    bucket.mpMax = 0;
    bucket.hpMax = Math.max(90, Math.min(130, bucket.hpMax));
    bucket.atk = Math.max(12, Math.min(18, bucket.atk));
  }
  let hungryNote = '';
  const bigu = getBiguStatus(player);
  const satiety = player.satiety !== undefined ? Number(player.satiety) : 85;
  const biguDays = Math.max(0, Number(player.biguDays) || 0);
  if (!bigu.isFasting && biguDays <= 0 && satiety < 25) {
    bucket.atk = Math.max(1, Math.round(bucket.atk * 0.85));
    bucket.expMul *= 0.6;
    hungryNote = '饥肠辘辘：攻击降一成半，修为效率大减，先找点吃的。';
  }
  let injuryNote = '';
  const injuryDays = Math.max(0, Math.round(Number(player.injuryDays) || 0));
  if (injuryDays > 0) {
    bucket.hpMax = Math.max(1, Math.round(bucket.hpMax * 0.85));
    bucket.atk = Math.max(1, Math.round(bucket.atk * 0.85));
    injuryNote = `重伤虚弱（剩余${injuryDays}天）：气血上限与攻击降一成半，可在洞府调息或服固本丸/清心护脉散疗愈。`;
  }
  const hasCompanionBonus = Array.isArray(state && state.npcs) && state.npcs.some(
    (npc) => npc && npc.alive !== false && npc.relation === '道侣' && (Number(npc.affinity) || 0) >= 70,
  );
  if (hasCompanionBonus) {
    bucket.expMul *= 1.1;
  }
  bucket.hpMax = Math.max(1, Math.round(bucket.hpMax * (1 + bucket.hpPct)));
  bucket.mpMax = Math.max(0, Math.round(bucket.mpMax * (1 + bucket.mpPct)));
  bucket.atk = Math.max(1, Math.round(bucket.atk * (1 + bucket.atkPct)));
  bucket.def = Math.max(0, Math.round(bucket.def * (1 + bucket.defPct)));
  bucket.spd = Math.max(1, Math.round(bucket.spd));
  bucket.crit = Math.max(0, Math.min(0.85, bucket.crit));
  bucket.expMul = Math.round(bucket.expMul * 1000) / 1000;
  bucket.lootMul = Math.round(bucket.lootMul * 1000) / 1000;
  bucket.affinityMul = Math.round(bucket.affinityMul * 1000) / 1000;
  bucket.tribulationReduce = Math.max(0, Math.min(0.75, Math.round(bucket.tribulationReduce * 1000) / 1000));

  return { ...bucket, debtPenaltyNote, hungryNote, injuryNote, hasCompanionBonus };
}

const RARITY_SCORE = { green: 1, blue: 1.6, purple: 2.6, orange: 3.9, red: 5.5 };

export function computeCombatPowerProfile(state) {
  const player = state && state.player ? state.player : {};
  const realmIdx = Math.max(0, Math.min(REALMS.length - 1, Number(player.realmIdx) || 0));
  const derived = computeDerivedStats(state);
  const realmScore = Math.round(derived.hpMax * 0.16 + derived.atk * 2.2 + derived.def * 2.4 + derived.spd * 1.5);

  const equippedSkills = player.equippedSkills || {};
  const affixMap = player.skillAffixes || {};
  let manualScore = 0;
  let activeSlotsFilled = 0;
  for (const slot of ['attack', 'heavy', 'movement', 'ultimate', 'passive']) {
    const sid = equippedSkills[slot];
    if (!sid) continue;
    const sk = getSkillById(sid);
    if (!sk) continue;
    if (slot !== 'passive') activeSlotsFilled += 1;
    const rw = RARITY_SCORE[sk.rarity] || 1;
    const affCount = Array.isArray(affixMap[sid]) ? affixMap[sid].length : 0;
    manualScore += Math.round((slot === 'passive' ? 58 : 34) * rw * (1 + realmIdx * 0.22) + affCount * 16 * (1 + realmIdx * 0.18));
  }

  const gearItems = getEquippedGearItems(player);
  const gearSlotsFilled = gearItems.length;
  let gearScore = 0;
  for (const it of gearItems) {
    const rw = RARITY_SCORE[it.rarity] || 1;
    gearScore += Math.round(52 * rw * (1 + realmIdx * 0.24));
  }

  const roots = player.roots || {};
  const rootTotal = ROOTS.reduce((s, r) => s + Math.max(0, Number(roots[r.id]) || 0), 0);
  const syn = computeActiveSynergies(state);
  const gearSets = computeActiveGearSets(state);
  let setPowerBonus = 0;
  for (const entry of gearSets.activeList || []) {
    const rw = RARITY_SCORE[(entry.set && entry.set.rarity) || 'green'] || 1;
    if (entry.activeTier >= 4) setPowerBonus += Math.round((175 + realmIdx * 48) * (0.6 + rw * 0.14));
    else if (entry.activeTier >= 2) setPowerBonus += Math.round((65 + realmIdx * 22) * (0.6 + rw * 0.14));
  }
  const fateSyn = computeInnateFateSynergies(state);
  let fateSynBonus = 0;
  for (const entry of fateSyn.activeList || []) {
    if (entry.tier === 'supreme') fateSynBonus += 300 + realmIdx * 65;
    else if (entry.tier === 'tier3') fateSynBonus += 140 + realmIdx * 34;
    else fateSynBonus += 60 + realmIdx * 16;
  }
  const synergyScore = Math.round(rootTotal * (2.5 + realmIdx * 0.5) + (syn.activeList || []).length * (45 + realmIdx * 18) + setPowerBonus + fateSynBonus);

  const totalPower = realmScore + manualScore + gearScore + synergyScore;
  const expectedByRealm = [260, 480, 920, 1650, 2750, 4300, 6500, 9600, 13800, 19500];
  const expectedPower = expectedByRealm[realmIdx] || 500;
  const readinessRatio = Math.round((totalPower / Math.max(1, expectedPower)) * 100) / 100;

  let verdict = '根基扎实';
  let verdictTone = 'normal';
  const isHollow = !player.isMortal && realmIdx >= 2 && readinessRatio < 0.72;
  if (isHollow) {
    verdict = '空境虚浮 · 易被越阶斩杀';
    verdictTone = 'hollow';
  } else if (readinessRatio < 0.92) {
    verdict = '武备偏薄';
    verdictTone = 'warn';
  } else if (readinessRatio >= 1.45) {
    verdict = '越阶之姿';
    verdictTone = 'strong';
  } else if (readinessRatio >= 1.18) {
    verdict = '同阶翘楚';
    verdictTone = 'good';
  }

  return {
    realmScore,
    manualScore,
    gearScore,
    synergyScore,
    totalPower,
    expectedPower,
    readinessRatio,
    gearSlotsFilled,
    activeSlotsFilled,
    isHollow,
    verdict,
    verdictTone,
  };
}

export function clampPlayerVitals(state) {
  if (!state || !state.player) return null;
  const derived = computeDerivedStats(state);
  const player = state.player;
  player.hp = Math.max(0, Math.min(derived.hpMax, Math.round(Number(player.hp) || 0)));
  player.mp = Math.max(0, Math.min(derived.mpMax, Math.round(Number(player.mp) || 0)));
  return derived;
}

export function addChronicle(state, tag, text) {
  if (!state || !text) return null;
  if (!Array.isArray(state.chronicle)) state.chronicle = [];
  chronicleSeq += 1;
  const clock = state.clock || { year: 1644, month: 3, day: 1 };
  const dateLabel = getDateLabel(clock);
  const entry = {
    id: `chr_${clock.year || 1644}_${clock.month || 1}_${clock.day || 1}_${chronicleSeq}`,
    dateLabel,
    tag,
    text: String(text),
  };
  state.chronicle.unshift(entry);
  if (state.chronicle.length > 180) state.chronicle.length = 180;
  return entry;
}

function ensureInventory(state) {
  if (!state || !state.player) return [];
  if (!Array.isArray(state.player.inventory)) state.player.inventory = [];
  return state.player.inventory;
}

export function getItemQty(state, itemId) {
  const inventory = ensureInventory(state);
  const entry = inventory.find((row) => row && row.id === itemId);
  return entry ? Number(entry.qty) || 0 : 0;
}

export function addItem(state, itemId, qty = 1) {
  const amount = Math.floor(Number(qty) || 0);
  if (!state || !state.player || !itemId || amount <= 0) return false;
  if (!getItemById(itemId)) return false;
  const inventory = ensureInventory(state);
  const entry = inventory.find((row) => row && row.id === itemId);
  if (entry) entry.qty = (Number(entry.qty) || 0) + amount;
  else inventory.push({ id: itemId, qty: amount });
  return true;
}

export function removeItem(state, itemId, qty = 1) {
  const amount = Math.floor(Number(qty) || 0);
  if (!state || !state.player || !itemId || amount < 0) return false;
  if (amount === 0) return true;
  const inventory = ensureInventory(state);
  const index = inventory.findIndex((row) => row && row.id === itemId);
  if (index < 0) return false;
  const entry = inventory[index];
  const current = Number(entry.qty) || 0;
  if (current < amount) return false;
  if (current === amount) inventory.splice(index, 1);
  else entry.qty = current - amount;
  return true;
}

export const SECT_RANK_PASSIVES = {
  kunlun: ['cultivate_qingyun', 'sword_yangqi', 'kunlun_zhenchuan_jue', 'kunlun_zhenchuan_jue'],
  heishan: ['cultivate_qingyun', 'ghost_breath', 'heishan_zhenchuan_jue', 'heishan_zhenchuan_jue'],
  longgong: ['cultivate_qingyun', 'water_jingshui', 'longgong_zhenchuan_jue', 'longgong_zhenchuan_jue'],
  qintian: ['cultivate_qingyun', 'cultivate_qingyun', 'thunder_yanmai', 'thunder_yanmai'],
};

export function grantSectRankManuals(state) {
  if (!state || !state.player) return null;
  const player = state.player;
  if (player.isMortal === true || !player.sectId) return null;
  const table = SECT_RANK_PASSIVES[player.sectId];
  if (!Array.isArray(table)) return null;
  const rankIdx = Math.max(0, Math.min(table.length - 1, Number(player.sectRank) || 0));
  const targetId = table[rankIdx];
  const targetSkill = targetId ? getSkillById(targetId) : null;
  if (!targetSkill) return null;

  const hadBefore = Array.isArray(player.learnedSkills) && player.learnedSkills.includes(targetId);
  const res = learnSkill(state, targetId, { bypassRealmMin: true });
  if (!res || !res.ok) return null;

  if (!player.equippedSkills || typeof player.equippedSkills !== 'object') {
    player.equippedSkills = { attack: null, heavy: null, movement: null, ultimate: null, passive: null };
  }
  const curId = player.equippedSkills.passive;
  const curSkill = curId ? getSkillById(curId) : null;
  const curMax = curSkill && curSkill.realmMax !== undefined ? Number(curSkill.realmMax) : -1;
  const nextMax = targetSkill.realmMax !== undefined ? Number(targetSkill.realmMax) : 9;
  if (!curSkill || curMax < nextMax) {
    player.equippedSkills.passive = targetId;
  }
  return hadBefore ? null : targetSkill;
}

export function learnSkill(state, skillId, opts = {}) {
  if (!state || !state.player) return { ok: false, msg: '没有可用的角色存档。' };
  const skill = getSkillById(skillId);
  if (!skill) return { ok: false, msg: '没有这门功法。' };
  const player = state.player;
  if (!Array.isArray(player.learnedSkills)) player.learnedSkills = [];
  if (player.learnedSkills.includes(skillId)) {
    return { ok: true, already: true, msg: `已经学会${skill.name}。` };
  }
  if (!opts.bypassRealmMin && Number(skill.realmMin || 0) > Number(player.realmIdx || 0)) {
    const needRealm = REALMS[skill.realmMin] ? REALMS[skill.realmMin].name : '更高境界';
    return { ok: false, msg: `需到${needRealm}境才能参悟${skill.name}。` };
  }
  const apt = checkSkillAptitude(player, skill);
  if (!apt.ok) {
    return { ok: false, msg: apt.reason };
  }
  player.learnedSkills.push(skillId);
  if (!player.skillAffixes || typeof player.skillAffixes !== 'object') player.skillAffixes = {};
  const currentAffixes = player.skillAffixes[skillId];
  if (!skill.isMortalSkill && (!Array.isArray(currentAffixes) || currentAffixes.length === 0)) {
    const affix = rollSkillAffix(skill);
    if (affix) player.skillAffixes[skillId] = [affix.id];
  }
  if (!player.equippedSkills) {
    player.equippedSkills = { attack: null, heavy: null, movement: null, ultimate: null, passive: null };
  }
  if (!player.equippedSkills[skill.slot]) player.equippedSkills[skill.slot] = skillId;
  return { ok: true, msg: `学会了${skill.name}。`, skill };
}

export function equipSkill(state, skillId) {
  if (!state || !state.player) return { ok: false, msg: '没有可用的角色存档。' };
  const player = state.player;
  if (!player.equippedSkills) {
    player.equippedSkills = { attack: null, heavy: null, movement: null, ultimate: null, passive: null };
  }
  if (!skillId) return { ok: false, msg: '没有选中功法。' };
  const skill = getSkillById(skillId);
  if (!skill) return { ok: false, msg: '没有这门功法。' };
  if (!Array.isArray(player.learnedSkills) || !player.learnedSkills.includes(skillId)) {
    return { ok: false, msg: `还没学会${skill.name}。` };
  }
  const apt = checkSkillAptitude(player, skill);
  if (!apt.ok) return { ok: false, msg: apt.reason };
  player.equippedSkills[skill.slot] = skillId;
  clampPlayerVitals(state);
  return { ok: true, msg: `已将${skill.name}装入${skill.slot}槽。`, slot: skill.slot, skillId };
}

export function equipArtifact(state, itemId, slotOrIdx) {
  if (!state || !state.player) return { ok: false, msg: '没有可用的角色存档。' };
  const item = getItemById(itemId);
  if (!item || item.category !== 'artifact') return { ok: false, msg: '这不是能装备的器物。' };
  if (getItemQty(state, itemId) <= 0) return { ok: false, msg: '背包里没有这件器物。' };

  const player = state.player;
  if (!player.equippedGear || typeof player.equippedGear !== 'object') {
    player.equippedGear = { weapon: null, armor: null, talisman: null, ornament: null };
  }
  let targetSlot = GEAR_SLOTS.includes(slotOrIdx)
    ? slotOrIdx
    : (item.gearSlot && GEAR_SLOTS.includes(item.gearSlot) ? item.gearSlot : 'talisman');
  if (item.gearSlot && GEAR_SLOTS.includes(slotOrIdx) && item.gearSlot !== slotOrIdx) {
    targetSlot = item.gearSlot;
  }
  for (const s of GEAR_SLOTS) {
    if (s !== targetSlot && player.equippedGear[s] === itemId) {
      player.equippedGear[s] = null;
    }
  }
  const previous = player.equippedGear[targetSlot] || null;
  player.equippedGear[targetSlot] = itemId;
  const filled = GEAR_SLOTS.map((s) => player.equippedGear[s]).filter(Boolean);
  player.equippedArtifacts = [filled[0] || null, filled[1] || null];
  clampPlayerVitals(state);
  const slotName = GEAR_SLOT_LABEL[targetSlot] || targetSlot;
  let msg = `已将${item.name}装入${slotName}栏。`;
  if (previous && previous !== itemId) {
    const oldItem = getItemById(previous);
    msg = `已在${slotName}栏换上${item.name}，${oldItem ? oldItem.name : '旧器物'}收回背包。`;
  }
  return { ok: true, msg, slot: targetSlot, previous };
}

export function getPillToxicityInfo(player) {
  const val = Math.max(0, Math.min(100, Math.round(Number(player && player.pillToxicity) || 0)));
  if (val >= 100) {
    return { val, level: 'full', label: '丹毒闭脉', expMul: 0, btPenalty: 0.22, tribMul: 1.3, blocked: true };
  }
  if (val >= 70) {
    return { val, level: 'heavy', label: '丹毒攻心', expMul: 0.3, btPenalty: 0.15, tribMul: 1.2, blocked: false };
  }
  if (val >= 40) {
    return { val, level: 'mild', label: '丹气积郁', expMul: 0.65, btPenalty: 0.06, tribMul: 1.08, blocked: false };
  }
  return { val, level: 'clean', label: '经脉通畅', expMul: 1, btPenalty: 0, tribMul: 1, blocked: false };
}

export function useItem(state, itemId) {
  if (!state || !state.player) return { ok: false, msg: '没有可用的角色存档。' };
  const item = getItemById(itemId);
  if (!item) return { ok: false, msg: '没有这件物品。' };
  if (getItemQty(state, itemId) <= 0) return { ok: false, msg: '背包里没有这件物品。' };
  if (item.category === 'breakthrough') return { ok: false, msg: `${item.name}需在冲关时使用。` };
  if (!item.usable) return { ok: false, msg: `${item.name}不能直接使用。` };
  if (item.learnCaveRecall) {
    if (state.player.caveRecallLearned === true) {
      return { ok: false, msg: '已经学会「归府缩地术」，不必再读。' };
    }
    removeItem(state, itemId, 1);
    state.player.caveRecallLearned = true;
    addChronicle(state, '我', `${state.player.name}研读${item.name}，习得「归府缩地术」。`);
    return {
      ok: true,
      learnedCaveRecall: true,
      msg: '研读秘卷有得，已习得「归府缩地术」，此后可耗灵力跨州瞬回洞府。',
    };
  }

  const player = state.player;
  const toxInfo = getPillToxicityInfo(player);
  if (item.addExp && !item.healHp && !item.healHpPct && !item.healMp && !item.healMpPct && !item.satiety && !item.biguDays && toxInfo.blocked) {
    return {
      ok: false,
      msg: '丹毒闭脉（100/100），此刻再吞修为丹药毫无进益，请先实战斗法、吐纳枯坐或服清心护脉散排毒。',
    };
  }

  const derived = computeDerivedStats(state);
  const hpBefore = Number(player.hp) || 0;
  const mpBefore = Number(player.mp) || 0;
  const satBefore = player.satiety !== undefined ? Number(player.satiety) : 85;
  const toxBefore = Math.max(0, Math.round(Number(player.pillToxicity) || 0));
  const injBefore = Math.max(0, Math.round(Number(player.injuryDays) || 0));

  const hpHealAmt = (Number(item.healHp) || 0) + Math.round(derived.hpMax * (Number(item.healHpPct) || 0));
  const mpHealAmt = (Number(item.healMp) || 0) + Math.round(derived.mpMax * (Number(item.healMpPct) || 0));
  const hpAfter = hpHealAmt > 0 ? Math.min(derived.hpMax, hpBefore + hpHealAmt) : hpBefore;
  const mpAfter = mpHealAmt > 0 ? Math.min(derived.mpMax, mpBefore + mpHealAmt) : mpBefore;
  const satAfter = item.satiety ? Math.min(100, satBefore + Number(item.satiety)) : satBefore;
  const expGain = item.addExp && !toxInfo.blocked
    ? Math.max(1, Math.round(Number(item.addExp) * toxInfo.expMul))
    : 0;
  const canClearTox = Boolean(item.clearToxicity && toxBefore > 0);
  const canCureInj = Boolean(item.cureInjury && injBefore > 0);
  const hasOther = expGain > 0 || item.clearDebt || item.biguDays || canClearTox || canCureInj;
  const changed = hpAfter > hpBefore || mpAfter > mpBefore || satAfter > satBefore || hasOther;
  if (!changed) {
    if (item.addExp && toxInfo.blocked) {
      return { ok: false, msg: '丹毒闭脉（100/100），先实战斗法、吐纳枯坐或服清心护脉散排毒。' };
    }
    return { ok: false, msg: '气血、灵力、饱腹与经脉状态都无须再补。' };
  }

  removeItem(state, itemId, 1);
  player.hp = hpAfter;
  player.mp = mpAfter;
  if (item.satiety) player.satiety = Math.round(satAfter);
  if (item.biguDays) {
    player.biguDays = Math.max(0, Math.round((Number(player.biguDays) || 0) + Number(item.biguDays)));
  }
  if (expGain > 0) player.exp = (Number(player.exp) || 0) + expGain;
  if (item.toxicityAdd && expGain > 0) {
    player.pillToxicity = Math.max(0, Math.min(100, toxBefore + Number(item.toxicityAdd)));
  }
  if (item.clearToxicity) {
    player.pillToxicity = Math.max(0, Math.round((Number(player.pillToxicity) || 0) - Number(item.clearToxicity)));
  }
  if (canCureInj) player.injuryDays = 0;
  if (item.clearDebt) player.debt = Math.max(0, (Number(player.debt) || 0) - item.clearDebt);
  if (item.debtCost) player.debt = (Number(player.debt) || 0) + item.debtCost;
  clampPlayerVitals(state);

  const parts = [];
  if (satAfter > satBefore) parts.push(`饱腹回${Math.round(satAfter - satBefore)}`);
  if (item.biguDays) parts.push(`辟谷+${item.biguDays}天`);
  if (hpAfter > hpBefore) parts.push(`气血回${hpAfter - hpBefore}`);
  if (mpAfter > mpBefore) parts.push(`灵力回${mpAfter - mpBefore}`);
  if (expGain > 0) parts.push(`修为+${expGain}${toxInfo.expMul < 1 ? `（丹毒折算${Math.round(toxInfo.expMul * 100)}%）` : ''}`);
  if (item.toxicityAdd && expGain > 0) parts.push(`丹毒+${item.toxicityAdd}`);
  if (canClearTox) parts.push(`排毒${Math.min(toxBefore, Number(item.clearToxicity))}`);
  if (canCureInj) parts.push('重伤已愈');
  if (item.clearDebt) parts.push(`债印减${item.clearDebt}`);
  return {
    ok: true,
    msg: `用了${item.name}，${parts.join('，') || '气息稳了些'}。`,
    hpAfter,
    mpAfter,
    expGain,
    pillToxicity: player.pillToxicity,
    injuryDays: player.injuryDays,
    satietyAfter: player.satiety,
    biguDays: player.biguDays,
  };
}

function getStorage() {
  try {
    if (typeof globalThis === 'undefined' || !globalThis.localStorage) return null;
    return globalThis.localStorage;
  } catch (err) {
    return null;
  }
}

function normalizeLoadedState(data) {
  if (!data || typeof data !== 'object' || !data.player) return null;
  if (!data.clock) data.clock = { year: 1644, month: 3, day: 1, totalMonths: 0, totalDays: 0 };
  if (!Array.isArray(data.npcs)) data.npcs = createInitialNpcs();
  if (!data.world || typeof data.world !== 'object') {
    data.world = {
      errorSurgeRegionId: 'liaodong',
      errorSurgeMonth: 0,
      auctionOpen: false,
      killedBosses: [],
      eventsSeen: [],
    };
  }
  if (!Array.isArray(data.world.killedBosses)) data.world.killedBosses = [];
  if (!Array.isArray(data.world.eventsSeen)) data.world.eventsSeen = [];
  if (!Array.isArray(data.chronicle)) data.chronicle = [];
  if (!data.uiFlags || typeof data.uiFlags !== 'object') {
    data.uiFlags = { bossKeyOn: false, autoBattle: true, battleSpeed: 1 };
  }
  if (!Array.isArray(data.player.learnedSkills)) data.player.learnedSkills = [];
  if (!data.player.equippedSkills || typeof data.player.equippedSkills !== 'object') {
    data.player.equippedSkills = {
      attack: null,
      heavy: null,
      movement: null,
      ultimate: null,
      passive: null,
    };
  }
  if (!Array.isArray(data.player.equippedArtifacts) || data.player.equippedArtifacts.length < 2) {
    data.player.equippedArtifacts = [null, null];
  }
  if (!Array.isArray(data.player.inventory)) data.player.inventory = [];
  if (!Array.isArray(data.player.innateFates)) data.player.innateFates = [];
  if (!Array.isArray(data.player.breakthroughFates)) data.player.breakthroughFates = [];
  ensureV2State(data);
  clampPlayerVitals(data);
  return data;
}

export function saveGame(state, slot) {
  if (!state || typeof state !== 'object') return false;
  const storage = getStorage();
  if (!storage) return false;
  const targetSlot = slot === undefined || slot === null ? Number(state.slot) || 0 : Math.floor(Number(slot));
  try {
    state.slot = targetSlot;
    state.updatedAt = new Date().toISOString();
    storage.setItem(`${SAVE_KEY_PREFIX}${targetSlot}`, JSON.stringify(state));
    storage.setItem(ACTIVE_SLOT_KEY, String(targetSlot));
    return true;
  } catch (err) {
    return false;
  }
}

export function loadGame(slot) {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const raw = storage.getItem(`${SAVE_KEY_PREFIX}${slot}`);
    if (!raw) return null;
    return normalizeLoadedState(JSON.parse(raw));
  } catch (err) {
    return null;
  }
}

export function listSaveSlots() {
  const storage = getStorage();
  const slots = [];
  for (let slot = 0; slot < 3; slot += 1) {
    if (!storage) {
      slots.push({ slot, exists: false });
      continue;
    }
    try {
      const raw = storage.getItem(`${SAVE_KEY_PREFIX}${slot}`);
      if (!raw) {
        slots.push({ slot, exists: false });
        continue;
      }
      const data = JSON.parse(raw);
      slots.push({
        slot,
        exists: true,
        name: data && data.player ? data.player.name : '无名客',
        realmLabel: data && data.player
          ? getRealmLabel(data.player.realmIdx, data.player.stageIdx, Boolean(data.player.isMortal))
          : '炼气初期',
        dateLabel: data && data.clock ? getDateLabel(data.clock) : '崇祯十七年三月',
        updatedAt: data ? data.updatedAt || '' : '',
      });
    } catch (err) {
      slots.push({ slot, exists: false });
    }
  }
  return slots;
}

export function deleteSaveSlot(slot) {
  const storage = getStorage();
  if (!storage) return false;
  try {
    storage.removeItem(`${SAVE_KEY_PREFIX}${slot}`);
    const active = Number(storage.getItem(ACTIVE_SLOT_KEY));
    if (String(active) === String(slot)) storage.removeItem(ACTIVE_SLOT_KEY);
    return true;
  } catch (err) {
    return false;
  }
}

function utf8ToBase64(text) {
  const bytes = new TextEncoder().encode(text);
  if (typeof globalThis.btoa === 'function') {
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return globalThis.btoa(binary);
  }
  if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
  throw new Error('当前环境缺少 Base64 编码器。');
}

function base64ToUtf8(code) {
  const clean = String(code).replace(/\s+/g, '');
  if (typeof globalThis.atob === 'function') {
    const binary = globalThis.atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  if (typeof Buffer !== 'undefined') {
    return new TextDecoder().decode(new Uint8Array(Buffer.from(clean, 'base64')));
  }
  throw new Error('当前环境缺少 Base64 解码器。');
}

export function exportSaveCode(state) {
  try {
    if (!state || typeof state !== 'object') return '';
    return utf8ToBase64(JSON.stringify(state));
  } catch (err) {
    return '';
  }
}

export function importSaveCode(code) {
  try {
    if (typeof code !== 'string' || !code.trim()) return null;
    const json = base64ToUtf8(code.trim());
    const data = JSON.parse(json);
    return normalizeLoadedState(data);
  } catch (err) {
    return null;
  }
}
