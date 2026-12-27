import { getItemById, getSkillById } from '../data/items-skills.js';
import { getAffixById } from '../data/affixes.js';
import {
  computeDerivedStats,
  computeCombatPowerProfile,
  computeActiveGearSets,
  computeInnateFateSynergies,
  clampPlayerVitals,
  addChronicle,
  addItem,
  removeItem,
  getItemQty,
  getEquippedGearItems,
  pickRandom,
  computeActiveSynergies,
} from './state.js';
import { recordMissionProgress, consumeDays } from './world-sim.js';
import { buildNpcEnemy } from './npc-social.js';
import { recordCaseCombatWin, advanceActiveCase } from './cases.js';
import { checkMartialAscension } from './mortal.js';
import { getMainStoryStatus, onStoryCombatWin, setRegionBossCooldown, REGION_BOSS_COOLDOWN_DAYS } from './storyline.js';
import { onSecretRealmWin } from './crisis.js';

let combatSeq = 0;

const ACTIVE_SLOTS = ['attack', 'heavy', 'movement', 'ultimate'];

function makeStatus() {
  return { bleed: 0, poison: 0, shield: 0, stun: 0, focus: 0, defend: 0, vulnerable: 0 };
}

function collectGearTraits(state, gearSets = null, fateSyn = null) {
  const agg = {
    startShieldPct: 0,
    startThunderCharge: 0,
    turnHpPct: 0,
    turnMp: 0,
    turnShieldPct: 0,
    skillDmgPct: 0,
    mpDiscount: 0,
    missingHpDmgPct: 0,
    lifestealPct: 0,
    shieldBreakPct: 0,
    counterPct: 0,
    critMpRefund: 0,
    critCdReduce: 0,
    thunderCharge: 0,
    critDmgBonus: 0,
    vulnerableChance: 0,
    followupAtkPct: 0,
    thornsAtkPct: 0,
    bleedAdd: 0,
    poisonAdd: 0,
    paperSummon: 0,
    siluErrorBolt: false,
    chijinLowHpMul: 0,
    chijinExecute: 0,
    heishanReflectPct: 0,
    lujieRandomProc: false,
    names: [],
    setNames: [],
    fateSynNames: [],
  };
  for (const item of getEquippedGearItems(state && state.player)) {
    const t = item && item.trait;
    if (!t || typeof t !== 'object') continue;
    if (t.name) agg.names.push(t.name);
    for (const key of Object.keys(agg)) {
      if (key === 'names' || key === 'setNames' || key === 'fateSynNames') continue;
      if (typeof t[key] === 'number') agg[key] += t[key];
      else if (t[key] === true) agg[key] = true;
    }
  }
  const gs = gearSets || computeActiveGearSets(state);
  if (gs && gs.combinedCombatMods) {
    for (const [k, v] of Object.entries(gs.combinedCombatMods)) {
      if (k in agg) {
        if (typeof v === 'number') agg[k] += v;
        else if (v === true) agg[k] = true;
      }
    }
  }
  if (gs && Array.isArray(gs.activeList)) {
    for (const entry of gs.activeList) {
      if (entry && entry.set && entry.set.name) {
        agg.setNames.push(`${entry.set.name}(${entry.activeTier}件)`);
      }
    }
  }
  const fs = fateSyn || computeInnateFateSynergies(state);
  if (fs && fs.combinedCombatMods) {
    for (const [k, v] of Object.entries(fs.combinedCombatMods)) {
      if (k in agg) {
        if (typeof v === 'number') agg[k] += v;
        else if (v === true) agg[k] = true;
      }
    }
  }
  if (fs && Array.isArray(fs.activeList)) {
    for (const entry of fs.activeList) {
      if (entry && entry.name) agg.fateSynNames.push(entry.name);
    }
  }
  return agg;
}

function pickNextEnemySkill(enemy) {
  const skills = Array.isArray(enemy && enemy.skills) && enemy.skills.length > 0
    ? enemy.skills
    : [{ name: '近身扑打', mult: 1 }];
  return pickRandom(skills) || skills[0];
}

function mergeMods(target, mods) {
  if (!mods || typeof mods !== 'object') return target;
  for (const [key, value] of Object.entries(mods)) {
    if (typeof value === 'number') target[key] = (Number(target[key]) || 0) + value;
    else target[key] = value;
  }
  return target;
}

function getSkillAffixMods(state, skillId) {
  const merged = {};
  if (!state || !state.player || !skillId) return merged;
  const affixMap = state.player.skillAffixes;
  if (!affixMap || typeof affixMap !== 'object') return merged;
  const ids = Array.isArray(affixMap[skillId]) ? affixMap[skillId] : [];
  for (const affixId of ids) {
    const affix = getAffixById(affixId);
    if (affix && affix.mods) mergeMods(merged, affix.mods);
  }
  return merged;
}

function getEquippedAffixCounter(state) {
  if (!state || !state.player) return 0;
  const equipped = state.player.equippedSkills || {};
  let counter = 0;
  for (const slot of ['attack', 'heavy', 'movement', 'ultimate', 'passive']) {
    const mods = getSkillAffixMods(state, equipped[slot]);
    counter += Number(mods.counterPct || 0);
  }
  return counter;
}

function hasSynergy(session, id) {
  const list = session && session.synergies && Array.isArray(session.synergies.activeList)
    ? session.synergies.activeList
    : [];
  return list.some((row) => row && row.id === id);
}

function linkStatusAliases(unit) {
  if (!unit || !unit.status) return;
  for (const key of ['bleed', 'poison', 'shield', 'stun']) {
    Object.defineProperty(unit, key, {
      enumerable: true,
      configurable: true,
      get() {
        return this.status[key];
      },
      set(value) {
        this.status[key] = value;
      },
    });
  }
}

function emit(session, payload) {
  if (!session || typeof session.onEvent !== 'function') return;
  try {
    session.onEvent({ turn: session.turn, session, ...payload });
  } catch (err) {
    // 回调方自己的异常不打断战斗
  }
}

function addLog(session, text, side = 'system', extra = {}) {
  if (!session || !text) return;
  const message = String(text);
  const entry = { turn: session.turn, side, text: message, ...extra };
  session.log.push(message);
  session.logEntries.push(entry);
  emit(session, { type: 'log', side, text: message, ...extra });
}

function getNpcById(state, npcId) {
  if (!state || !Array.isArray(state.npcs) || !npcId) return null;
  return state.npcs.find((npc) => npc && npc.id === npcId) || null;
}

function syncNpcRelation(npc) {
  if (!npc || npc.alive === false) return;
  if (['结义', '道侣', '师徒'].includes(npc.relation)) {
    if ((Number(npc.affinity) || 0) < 25) npc.relation = '相识';
    return;
  }
  const affinity = Number(npc.affinity) || 0;
  if (affinity <= -30) npc.relation = '仇敌';
  else if (npc.relation === '仇敌' && affinity < 10) return;
  else if (affinity >= 45) npc.relation = '好友';
  else if (affinity >= 10) npc.relation = '相识';
  else npc.relation = '陌生';
}

export function getCombatUsableItems(state) {
  const inventory = state && state.player && Array.isArray(state.player.inventory)
    ? state.player.inventory
    : [];
  const result = [];
  for (const row of inventory) {
    if (!row || !row.id) continue;
    const item = getItemById(row.id);
    if (item && item.combatUsable) {
      result.push({ ...item, qty: Number(row.qty) || 0 });
    }
  }
  return result;
}

export function createCombatSession(state, enemy, opts = {}) {
  const kind = opts.kind || 'wild';
  const player = state.player;
  const derived = computeDerivedStats(state);
  let enemyData = enemy;

  if (!enemyData && opts.npcId) {
    const npc = getNpcById(state, opts.npcId);
    if (npc) enemyData = buildNpcEnemy(npc);
  }
  if (!enemyData) return null;

  const enemyCopy = JSON.parse(JSON.stringify(enemyData));
  const enemyHpMax = Math.max(1, Number(enemyCopy.hpMax || enemyCopy.hp || 1));
  const enemyHp = Math.max(1, Math.min(enemyHpMax, Number(enemyCopy.hp || enemyHpMax)));
  const enemyMpMax = Math.max(0, Number(enemyCopy.mpMax || enemyCopy.mp || 60));
  const enemyMp = Math.max(0, Number(enemyCopy.mp || enemyMpMax));
  const playerHpMax = Math.max(1, Math.round(Number(derived.hpMax) || 1));
  const playerMpMax = Math.max(0, Math.round(Number(derived.mpMax) || 0));
  const playerHp = Math.max(1, Math.min(playerHpMax, Math.round(Number(player.hp) || 1)));
  const playerMp = Math.max(0, Math.min(playerMpMax, Math.round(Number(player.mp) || 0)));

  combatSeq += 1;
  const synergies = computeActiveSynergies(state);
  const combined = synergies.combinedMods || {};
  const gearSets = computeActiveGearSets(state);
  const fateSynergies = computeInnateFateSynergies(state);
  const gearTraits = collectGearTraits(state, gearSets, fateSynergies);
  const powerProfile = computeCombatPowerProfile(state);
  const startPaper = Math.max(0, Math.floor((Number(combined.paperSummon) || 0) + (Number(gearTraits.paperSummon) || 0)));
  const playerHpMaxPre = Math.max(1, Math.round(Number(derived.hpMax) || 1));
  const startShield = Math.max(0, Number(combined.shieldAdd) || 0)
    + Math.round(playerHpMaxPre * Math.min(0.6, gearTraits.startShieldPct));
  const session = {
    id: `combat_${Date.now()}_${combatSeq}`,
    kind,
    npcId: opts.npcId || null,
    missionType: opts.missionType || null,
    caseId: opts.caseId || null,
    caseStepIdx: opts.caseStepIdx !== undefined && opts.caseStepIdx !== null
      ? Number(opts.caseStepIdx)
      : null,
    opts: { ...opts },
    turn: 0,
    status: 'running',
    winner: null,
    settled: false,
    onEvent: typeof opts.onEvent === 'function' ? opts.onEvent : null,
    synergies,
    gearSets,
    fateSynergies,
    combinedMods: combined,
    gearTraits,
    powerProfile,
    playerRoots: { ...(player.roots || {}) },
    skillAffixes: player.skillAffixes ? JSON.parse(JSON.stringify(player.skillAffixes)) : {},
    thunderCharge: Math.max(0, Math.floor(Number(gearTraits.startThunderCharge) || 0)),
    shieldCounterPct: Number(combined.counterPct || 0) + getEquippedAffixCounter(state) + gearTraits.counterPct,
    paperExplodePct: Number(combined.paperExplode || 0),
    shuiduBurstTurn: -1,
    nextEnemyIntent: null,
    player: {
      name: player.name,
      portrait: player.portrait,
      avatar: player.avatar,
      hp: playerHp,
      hpMax: playerHpMax,
      mp: playerMp,
      mpMax: playerMpMax,
      atk: derived.atk,
      def: derived.def,
      spd: derived.spd,
      crit: derived.crit,
      status: makeStatus(),
    },
    enemy: {
      ...enemyCopy,
      hp: enemyHp,
      hpMax: enemyHpMax,
      mp: enemyMp,
      mpMax: enemyMpMax,
      atk: Math.max(1, Number(enemyCopy.atk) || 1),
      def: Math.max(0, Number(enemyCopy.def) || 0),
      spd: Math.max(1, Number(enemyCopy.spd) || 1),
      crit: Math.max(0, Number(enemyCopy.crit) || 0.05),
      realmIdx: Number(enemyCopy.realmIdx) || 0,
      skills: Array.isArray(enemyCopy.skills) && enemyCopy.skills.length > 0
        ? enemyCopy.skills
        : [{ name: '近身扑打', mult: 1 }],
      dropTable: Array.isArray(enemyCopy.dropTable) ? enemyCopy.dropTable : [],
      status: makeStatus(),
    },
    cooldowns: { attack: 0, heavy: 0, movement: 0, ultimate: 0 },
    paperSoldiers: startPaper,
    paperSoldierTurns: startPaper > 0 ? 3 : 0,
    paperSummonCount: startPaper,
    log: [],
    logEntries: [],
    rewards: null,
    result: null,
  };
  session.battleLog = session.log;
  linkStatusAliases(session.player);
  linkStatusAliases(session.enemy);
  session.player.hp = Math.min(session.player.hp, session.player.hpMax);
  session.player.mp = Math.min(session.player.mp, session.player.mpMax);
  if (startShield > 0) session.player.status.shield = startShield;
  session.nextEnemyIntent = pickNextEnemySkill(session.enemy);

  addLog(session, session.enemy.intro || `${session.enemy.name}挡在面前，动手避不开。`, 'system');
  if (powerProfile && powerProfile.isHollow) {
    addLog(session, '空有境界而无对应功法器物护身，破绽尽露，极易遭对手越阶重创！', 'enemy', { kind: 'warn' });
  }
  if (gearTraits.names.length > 0) {
    addLog(session, `随身器物共鸣：${gearTraits.names.join('、')}。`, 'system', { kind: 'gear' });
  }
  if (gearTraits.setNames.length > 0) {
    addLog(session, `套装共鸣：${gearTraits.setNames.join('、')}已成阵。`, 'system', { kind: 'gearset' });
  }
  if (gearTraits.fateSynNames.length > 0) {
    addLog(session, `先天气运共鸣：${gearTraits.fateSynNames.join('、')}已觉醒！`, 'player', { kind: 'fatesyn' });
  }
  if (startPaper > 0) {
    addLog(
      session,
      `草人册一翻，${startPaper}个纸甲兵从纸灰里拱出来，纸刀朝外斜斜一指，先替${session.player.name}立住了阵脚。`,
      'player',
      { kind: 'summon' },
    );
  }
  if (startShield > 0) {
    addLog(
      session,
      `${session.player.name}周身气机一沉，护体薄光先浮起${startShield}点。`,
      'player',
      { kind: 'shield' },
    );
  }
  if (synergies.activeList.length > 0) {
    addLog(
      session,
      `场上气象变了：${synergies.activeList.map((row) => `${row.name}${row.count}件`).join('、')}的架子已经搭稳。`,
      'system',
      { kind: 'synergy' },
    );
  }
  emit(session, { type: 'start', kind });
  return session;
}

function applyDamage(target, rawDamage) {
  const dmg = Math.max(1, Math.round(rawDamage));
  if (!target.status) target.status = makeStatus();
  const shield = Math.max(0, Number(target.status.shield) || 0);
  const absorbed = Math.min(shield, dmg);
  if (absorbed > 0) target.status.shield = shield - absorbed;
  const hpDamage = dmg - absorbed;
  target.hp = Math.max(0, (Number(target.hp) || 0) - hpDamage);
  return { damage: dmg, absorbed, hpDamage, hpLeft: target.hp };
}

function rollAttack(attacker, defender, power, extraCrit = 0) {
  const base = Number(attacker.atk || 1) * Math.max(0.1, Number(power) || 1)
    - Number(defender.def || 0) * 0.55;
  let raw = Math.max(1, base) * (0.92 + Math.random() * 0.16);
  const critChance = Math.max(0, Math.min(0.75, (Number(attacker.crit) || 0) + (Number(extraCrit) || 0)));
  const crit = Math.random() < critChance;
  if (crit) raw *= 1.65;
  const result = applyDamage(defender, raw);
  return { ...result, crit };
}

function tickDot(target, kind, sourceAtk) {
  if (!target.status) return null;
  const turns = Number(target.status[kind]) || 0;
  if (turns <= 0) return null;
  target.status[kind] = turns - 1;
  const atk = Number(sourceAtk) || 1;
  const hpMax = Number(target.hpMax) || 1;
  const raw = kind === 'bleed'
    ? Math.max(2, atk * 0.22 + hpMax * 0.008)
    : Math.max(2, atk * 0.16 + hpMax * 0.012);
  const result = applyDamage(target, raw);
  return { ...result, kind, remaining: target.status[kind] };
}

function triggerThunderStrike(session, extraStunChance = 0) {
  const enemy = session.enemy;
  const player = session.player;
  if (!enemy || enemy.hp <= 0) return null;
  const base = Number(player.atk || 1) * 1.75 - Number(enemy.def || 0) * 0.55 * 0.5;
  const raw = Math.max(1, base) * (0.95 + Math.random() * 0.1);
  const result = applyDamage(enemy, raw);
  const combined = session.combinedMods || {};
  const stunChance = Math.max(Number(combined.stunChance || 0), Number(extraStunChance || 0));
  let stunned = false;
  if (enemy.hp > 0 && stunChance > 0 && Math.random() < stunChance) {
    enemy.status.stun = Math.max(Number(enemy.status.stun) || 0, 1);
    stunned = true;
  }
  addLog(
    session,
    `雷荷在${player.name}头顶攒满三匝，一道惊雷从云缝里直劈下来，正中${enemy.name}，削去${result.hpDamage}点气血${result.absorbed > 0 ? `（护盾挡下${result.absorbed}）` : ''}。${stunned ? `${enemy.name}半边身子发麻，下一回合抬不起手。` : ''}`,
    'player',
    { kind: 'thunder', damage: result.hpDamage, stunned },
  );
  return { ...result, stunned };
}

function maybeTriggerShuiduBurst(session) {
  const enemy = session.enemy;
  if (!enemy || enemy.hp <= 0) return null;
  if (!hasSynergy(session, 'shuidu')) return null;
  if (session.shuiduBurstTurn === session.turn) return null;
  const bleed = Number(enemy.status.bleed) || 0;
  const poison = Number(enemy.status.poison) || 0;
  if (bleed <= 0 || poison <= 0) return null;
  const combined = session.combinedMods || {};
  const executeBonus = Math.max(0, Number(combined.executePct) || 0);
  const raw = Math.max(1, session.player.atk * (0.4 + (bleed + poison) * 0.12) * (1 + executeBonus));
  const result = applyDamage(enemy, raw);
  session.shuiduBurstTurn = session.turn;
  addLog(
    session,
    `血毒被潮气催开，${enemy.name}身上的旧伤噗地裂了一道，又蚀去${result.hpDamage}点气血${result.absorbed > 0 ? `（护盾挡下${result.absorbed}）` : ''}。`,
    'player',
    { kind: 'shuidu', damage: result.hpDamage },
  );
  return result;
}

function triggerPaperExplosion(session, count) {
  const pct = Number(session.paperExplodePct) || 0;
  const enemy = session.enemy;
  if (pct <= 0 || count <= 0 || !enemy || enemy.hp <= 0) return null;
  const raw = Math.max(1, session.player.atk * (0.45 + count * 0.35) * (0.5 + pct));
  const result = applyDamage(enemy, raw);
  addLog(
    session,
    `纸甲兵散架时引燃了芯里的暗火，纸灰扑了${enemy.name}满脸，又烧去${result.hpDamage}点气血${result.absorbed > 0 ? `（护盾挡下${result.absorbed}）` : ''}。`,
    'player',
    { kind: 'paper', damage: result.hpDamage },
  );
  return result;
}

function tickPlayerDots(session) {
  const player = session.player;
  const bleedResult = tickDot(player, 'bleed', session.enemy.atk);
  if (bleedResult) {
    addLog(
      session,
      `${player.name}伤口渗血，掉了${bleedResult.hpDamage}点气血${bleedResult.absorbed > 0 ? `（护盾挡下${bleedResult.absorbed}）` : ''}。`,
      'enemy',
      { kind: 'dot', dot: 'bleed' },
    );
  }
  const poisonResult = tickDot(player, 'poison', session.enemy.atk);
  if (poisonResult) {
    addLog(
      session,
      `${player.name}体内水毒翻涌，掉了${poisonResult.hpDamage}点气血${poisonResult.absorbed > 0 ? `（护盾挡下${poisonResult.absorbed}）` : ''}。`,
      'enemy',
      { kind: 'dot', dot: 'poison' },
    );
  }
}

function tickEnemyDots(session) {
  const enemy = session.enemy;
  const bleedResult = tickDot(enemy, 'bleed', session.player.atk);
  if (bleedResult) {
    addLog(
      session,
      `${enemy.name}的伤口又渗出血来，丢了${bleedResult.hpDamage}点气血${bleedResult.absorbed > 0 ? `（护盾挡下${bleedResult.absorbed}）` : ''}。`,
      'player',
      { kind: 'dot', dot: 'bleed' },
    );
  }
  const poisonResult = tickDot(enemy, 'poison', session.player.atk);
  if (poisonResult) {
    addLog(
      session,
      `${enemy.name}体内的水毒翻上来，丢了${poisonResult.hpDamage}点气血${poisonResult.absorbed > 0 ? `（护盾挡下${poisonResult.absorbed}）` : ''}。`,
      'player',
      { kind: 'dot', dot: 'poison' },
    );
  }
  if (enemy.hp > 0) maybeTriggerShuiduBurst(session);
}

function useCombatItem(session, state, itemId) {
  const item = getItemById(itemId);
  if (!item || !item.combatUsable) return false;
  if (getItemQty(state, itemId) <= 0) return false;
  const player = session.player;
  const hpHeal = (Number(item.healHp) || 0) + Math.round(player.hpMax * (Number(item.healHpPct) || 0));
  const mpHeal = (Number(item.healMp) || 0) + Math.round(player.mpMax * (Number(item.healMpPct) || 0));
  const hpAfter = hpHeal > 0 ? Math.min(player.hpMax, player.hp + hpHeal) : player.hp;
  const mpAfter = mpHeal > 0 ? Math.min(player.mpMax, player.mp + mpHeal) : player.mp;
  const hasDebuff = Boolean(item.cleanse && ((Number(player.status.bleed) || 0) > 0 || (Number(player.status.poison) || 0) > 0));
  const hasTox = Boolean(item.clearToxicity && (Number(state.player.pillToxicity) || 0) > 0);
  const hasInj = Boolean(item.cureInjury && (Number(state.player.injuryDays) || 0) > 0);
  if (hpAfter <= player.hp && mpAfter <= player.mp && !item.clearDebt && !hasDebuff && !item.grantFocus && !hasTox && !hasInj) return false;

  removeItem(state, itemId, 1);
  const healedHp = hpAfter - player.hp;
  const healedMp = mpAfter - player.mp;
  player.hp = hpAfter;
  player.mp = mpAfter;
  if (item.cleanse) {
    player.status.bleed = 0;
    player.status.poison = 0;
  }
  if (item.grantFocus) {
    player.status.focus = 1;
    session.thunderCharge = Math.min(3, (Number(session.thunderCharge) || 0) + 1);
  }
  if (item.clearToxicity) {
    state.player.pillToxicity = Math.max(0, Math.round((Number(state.player.pillToxicity) || 0) - Number(item.clearToxicity)));
  }
  if (item.cureInjury && (Number(state.player.injuryDays) || 0) > 0) {
    state.player.injuryDays = 0;
  }
  if (item.debtCost) {
    state.player.debt = (Number(state.player.debt) || 0) + Number(item.debtCost);
  }
  const parts = [];
  if (healedHp > 0) parts.push(`气血回${healedHp}`);
  if (healedMp > 0) parts.push(`灵力回${healedMp}`);
  if (hasDebuff) parts.push('净除流血水毒');
  if (item.grantFocus) parts.push('当场蓄势·雷荷+1');
  if (hasTox) parts.push(`排毒${item.clearToxicity}`);
  if (hasInj) parts.push('重伤已愈');
  addLog(
    session,
    `${player.name}掏出${item.name}服下，${parts.join('，') || '气息稳了些'}。`,
    'player',
    { kind: 'item', itemId },
  );
  return true;
}

function getSkillScore(skill, player) {
  if (!skill) return -Infinity;
  let score = Number(skill.power) || 0;
  if (skill.heal) {
    const missing = Math.max(0, player.hpMax - player.hp);
    score += Math.min(1.2, Number(skill.heal) / Math.max(1, missing)) * 1.6;
    if (missing / Math.max(1, player.hpMax) > 0.5) score += 0.8;
  }
  if (skill.shield) score += 0.25;
  if (skill.stun) score += 0.35;
  if (skill.summonPaper) score += 0.6;
  if (skill.bleed) score += 0.2 * Number(skill.bleed);
  if (skill.poison) score += 0.18 * Number(skill.poison);
  return score;
}

function pickAutoSkill(session, state) {
  const player = session.player;
  const equipped = state.player.equippedSkills || {};
  const learned = Array.isArray(state.player.learnedSkills) ? state.player.learnedSkills : [];
  let best = null;
  let bestScore = -Infinity;

  for (const slot of ACTIVE_SLOTS) {
    const skillId = equipped[slot];
    if (!skillId) continue;
    if (!learned.includes(skillId)) continue;
    if ((Number(session.cooldowns[slot]) || 0) > 0) continue;
    const skill = getSkillById(skillId);
    if (!skill || skill.slot === 'passive') continue;
    if ((Number(skill.mpCost) || 0) > player.mp) continue;
    const score = getSkillScore(skill, player);
    if (score > bestScore) {
      bestScore = score;
      best = { slot, skill };
    }
  }

  if (best) return { kind: 'skill', ...best };
  return {
    kind: 'skill',
    slot: null,
    skill: { id: null, name: '普攻', slot: 'attack', power: 1, mpCost: 0, cdTurns: 0 },
  };
}

function validateManualSkill(session, state, manualAction) {
  const slot = manualAction.slot;
  if (!slot || !ACTIVE_SLOTS.includes(slot)) return null;
  const equipped = state.player.equippedSkills || {};
  const skillId = equipped[slot];
  if (!skillId) return null;
  const learned = Array.isArray(state.player.learnedSkills) ? state.player.learnedSkills : [];
  if (!learned.includes(skillId)) return null;
  if ((Number(session.cooldowns[slot]) || 0) > 0) return null;
  const skill = getSkillById(skillId);
  if (!skill || skill.slot === 'passive') return null;
  if ((Number(skill.mpCost) || 0) > session.player.mp) return null;
  return { kind: 'skill', slot, skill };
}

function executePlayerSkill(session, state, slot, skill) {
  const player = session.player;
  const enemy = session.enemy;
  const combined = session.combinedMods || {};
  const affixMods = skill && skill.id ? getSkillAffixMods(state, skill.id) : {};

  const gt = session.gearTraits || {};
  const baseMp = Math.max(0, Number(skill.mpCost) || 0);
  const mpDiscount = Math.max(0, Math.min(0.8, (Number(affixMods.mpDiscount) || 0) + (Number(gt.mpDiscount) || 0)));
  const mpCost = Math.round(baseMp * (1 - mpDiscount));
  player.mp = Math.max(0, player.mp - mpCost);
  if (slot && skill.id) {
    const cd = Math.max(0, (Number(skill.cdTurns) || 0) - Math.floor(Number(affixMods.cdReduce) || 0));
    session.cooldowns[slot] = cd;
  }

  if (skill.id && (Number(skill.debtCost) || 0) > 0) {
    const debtCost = Number(skill.debtCost) || 0;
    state.player.debt = (Number(state.player.debt) || 0) + debtCost;
    addLog(session, `${skill.name}借了旧印的势，身上又压了${debtCost}层债印。`, 'player', { kind: 'debt' });
  }

  if (skill.heal || Number(affixMods.healPct) > 0) {
    const before = player.hp;
    const healAmt = (Number(skill.heal) || 0) + Math.round(player.hpMax * (Number(affixMods.healPct) || 0));
    if (healAmt > 0) {
      player.hp = Math.min(player.hpMax, player.hp + healAmt);
      if (player.hp > before) {
        addLog(session, `${skill.name}把散掉的元气收回来，气血回${player.hp - before}。`, 'player', { kind: 'heal' });
      }
    }
  }

  const totalShield = (Number(skill.shield) || 0) + (Number(affixMods.shieldAdd) || 0);
  if (totalShield > 0) {
    player.status.shield = (Number(player.status.shield) || 0) + totalShield;
    addLog(session, `${skill.name}护住周身，护盾加${totalShield}。`, 'player', { kind: 'shield' });
  }

  const paperCount = Math.max(
    0,
    (Number(skill.summonPaper) || 0) + Math.floor(Number(affixMods.paperSummon) || 0),
  );
  if (paperCount > 0) {
    session.paperSoldiers += paperCount;
    session.paperSummonCount += paperCount;
    session.paperSoldierTurns = Math.max(Number(session.paperSoldierTurns) || 0, 3);
    addLog(session, `${skill.name}抖出纸兵${paperCount}个，纸甲兵从纸灰里站起来助战。`, 'player', { kind: 'summon' });
  }
  if (Number(affixMods.paperExplode) > 0) {
    session.paperExplodePct = Math.max(Number(session.paperExplodePct) || 0, Number(affixMods.paperExplode));
  }

  let power = Math.max(0.1, Number(skill.power) || 1);
  if (skill.root && session.playerRoots) {
    const rootVal = Math.max(0, Number(session.playerRoots[skill.root]) || 0);
    if (rootVal > 0) power *= 1 + Math.min(0.85, rootVal * 0.014);
  }
  power *= 1 + Math.max(0, Number(affixMods.dmgPct) || 0);
  if ((slot === 'heavy' || slot === 'ultimate') && Number(gt.skillDmgPct) > 0) {
    power *= 1 + Number(gt.skillDmgPct);
  }

  let focusCritBonus = 0;
  if ((Number(player.status.focus) || 0) > 0) {
    power *= 1.45;
    focusCritBonus = 0.2;
    player.status.focus = 0;
    addLog(session, `${player.name}借着蓄势一击，灵力如潮轰出！`, 'player', { kind: 'focus' });
  }
  if ((Number(enemy.status.vulnerable) || 0) > 0) {
    power *= 1.25;
    enemy.status.vulnerable = Math.max(0, enemy.status.vulnerable - 1);
  }

  const enemyLow = enemy.hpMax > 0 && enemy.hp / enemy.hpMax <= 0.5;
  const playerLow = player.hpMax > 0 && player.hp / player.hpMax <= 0.5;
  const chijinActive = hasSynergy(session, 'chijin');
  let lifesteal = Math.max(0, (Number(affixMods.lifestealPct) || 0) + (Number(gt.lifestealPct) || 0));
  if (chijinActive && (enemyLow || playerLow)) {
    power *= 1 + Math.max(0, Number(combined.dmgPct) || 0);
    lifesteal += Math.max(0, Number(combined.lifestealPct) || 0);
  }
  let executePct = Math.max(0, Number(affixMods.executePct) || 0);
  if (chijinActive && enemyLow) executePct += Math.max(0, Number(combined.executePct) || 0);
  if (enemyLow && executePct > 0) power *= 1 + executePct;

  const debtCount = Math.max(0, Number(state.player.debt) || 0);
  if (Number(affixMods.debtDamagePct) > 0 && debtCount > 0) {
    power *= 1 + debtCount * Number(affixMods.debtDamagePct);
  }
  if (Number(gt.chijinLowHpMul) > 0 && player.hpMax > 0) {
    const lostRatio = Math.max(0, 1 - player.hp / player.hpMax);
    const stacks = Math.floor(lostRatio * 10);
    if (stacks > 0) power *= 1 + stacks * Number(gt.chijinLowHpMul);
  }

  const extraCrit = Math.max(0, Number(affixMods.critAdd) || 0) + focusCritBonus;
  const result = rollAttack(player, enemy, power, extraCrit);
  let bonusGearDmg = 0;
  if (result.crit && Number(gt.critDmgBonus) > 0 && enemy.hp > 0) {
    const extra = applyDamage(enemy, Math.round(result.hpDamage * Number(gt.critDmgBonus)));
    bonusGearDmg += extra.hpDamage;
  }
  if (Number(gt.missingHpDmgPct) > 0 && enemy.hp > 0) {
    const missing = Math.max(0, enemy.hpMax - enemy.hp);
    if (missing > 0) {
      const extra = applyDamage(enemy, Math.round(missing * Math.min(0.2, Number(gt.missingHpDmgPct))));
      bonusGearDmg += extra.hpDamage;
    }
  }
  if (Number(gt.chijinExecute) > 0 && enemy.hp > 0 && enemy.hp / Math.max(1, enemy.hpMax) < Number(gt.chijinExecute)) {
    const execDmg = applyDamage(enemy, Math.round(player.atk * 0.65));
    bonusGearDmg += execDmg.hpDamage;
    addLog(session, `赤烬·裂岳斩杀触发，追加${execDmg.hpDamage}点焚骨重伤！`, 'player', { kind: 'execute' });
  }
  if (Number(gt.shieldBreakPct) > 0 && (Number(enemy.status.shield) || 0) > 0) {
    enemy.status.shield = Math.max(0, enemy.status.shield - Math.round(result.absorbed * Number(gt.shieldBreakPct)));
  }
  const shownDmg = result.hpDamage + bonusGearDmg;
  const critText = result.crit ? '，打中要害' : '';
  const shieldText = result.absorbed > 0 ? `，护盾挡下${result.absorbed}` : '';
  const skillLabel = skill.id ? `使出${skill.name}` : '抢步递出一招';
  addLog(
    session,
    `${player.name}${skillLabel}，正中${enemy.name}，削去${shownDmg}点气血${critText}${shieldText}。`,
    'player',
    { kind: 'skill', skillId: skill.id || null, damage: shownDmg, crit: result.crit },
  );
  if (result.crit && (Number(gt.critMpRefund) > 0 || Number(gt.critCdReduce) > 0)) {
    if (Number(gt.critMpRefund) > 0) {
      player.mp = Math.min(player.mpMax, player.mp + Math.round(Number(gt.critMpRefund)));
    }
    if (Number(gt.critCdReduce) > 0 && (Number(session.cooldowns.heavy) || 0) > 0) {
      session.cooldowns.heavy = Math.max(0, session.cooldowns.heavy - Math.round(Number(gt.critCdReduce)));
    }
  }
  if (Number(gt.vulnerableChance) > 0 && enemy.hp > 0 && Math.random() < Number(gt.vulnerableChance)) {
    enemy.status.vulnerable = 1;
    addLog(session, `镇魂铃声震乱了${enemy.name}的气息，下一击将承受重创！`, 'player', { kind: 'vulnerable' });
  }
  if ((slot === 'heavy' || slot === 'ultimate') && Number(gt.followupAtkPct) > 0 && enemy.hp > 0) {
    const fRes = applyDamage(enemy, Math.max(1, player.atk * Number(gt.followupAtkPct) - enemy.def * 0.2));
    addLog(session, `剑光追影再斩${enemy.name}，追加${fRes.hpDamage}点伤！`, 'player', { kind: 'followup' });
  }

  if (lifesteal > 0 && result.hpDamage > 0 && player.hp > 0) {
    const beforeHp = player.hp;
    player.hp = Math.min(
      player.hpMax,
      player.hp + Math.max(1, Math.round(result.hpDamage * lifesteal)),
    );
    if (player.hp > beforeHp) {
      addLog(session, `${player.name}顺着刀口讨回${player.hp - beforeHp}点气血。`, 'player', { kind: 'heal' });
    }
  }

  const bleedTurns = Math.max(0, Number(skill.bleed) || 0)
    + Math.floor(Math.max(0, Number(affixMods.bleedAdd) || 0))
    + Math.floor(Math.max(0, Number(gt.bleedAdd) || 0));
  if (bleedTurns > 0) {
    enemy.status.bleed = Math.max(Number(enemy.status.bleed) || 0, bleedTurns);
    addLog(session, `${enemy.name}身上添了口子，血还要渗${enemy.status.bleed}回合。`, 'player', { kind: 'dot' });
  }
  const poisonTurns = Math.max(0, Number(skill.poison) || 0)
    + Math.floor(Math.max(0, Number(affixMods.poisonAdd) || 0))
    + Math.floor(Math.max(0, Number(gt.poisonAdd) || 0));
  if (poisonTurns > 0) {
    enemy.status.poison = Math.max(Number(enemy.status.poison) || 0, poisonTurns);
    addLog(session, `${enemy.name}沾了水毒，寒气还要往骨缝里钻${enemy.status.poison}回合。`, 'player', { kind: 'dot' });
  }

  // Red set: 无主司箓 (4pc) 天规报错雷斩
  if (gt.siluErrorBolt && enemy.hp > 0 && session.turn % 2 === 1) {
    const shieldCut = Math.round((Number(enemy.status.shield) || 0) * 0.35);
    if (shieldCut > 0) enemy.status.shield = Math.max(0, enemy.status.shield - shieldCut);
    const trueDmg = Math.max(1, Math.round(player.atk * 1.15));
    enemy.hp = Math.max(0, enemy.hp - trueDmg);
    const debtVuln = debtCount >= 3;
    if (debtVuln) enemy.status.vulnerable = 1;
    addLog(
      session,
      `【天规报错】旧天庭残机错位放电，无视护盾劈下${trueDmg}点真伤${shieldCut > 0 ? `并碎盾${shieldCut}` : ''}${debtVuln ? '，顺带挂上易伤' : ''}！`,
      'player',
      { kind: 'silu_bolt', damage: trueDmg },
    );
  }

  // Red set: 路界·八域乱拼 (4pc) 异域援手
  if (gt.lujieRandomProc && enemy.hp > 0) {
    const roll = Math.floor(Math.random() * 4);
    if (roll === 0) {
      session.thunderCharge = (Number(session.thunderCharge) || 0) + 2;
      addLog(session, '【异域援手】路界雷光窜入经脉，雷荷+2！', 'player', { kind: 'lujie' });
      if (session.thunderCharge >= 3) {
        session.thunderCharge = 0;
        triggerThunderStrike(session, affixMods.stunChance || 0);
      }
    } else if (roll === 1) {
      session.paperSoldiers = (Number(session.paperSoldiers) || 0) + 1;
      session.paperSoldierTurns = Math.max(Number(session.paperSoldierTurns) || 0, 3);
      addLog(session, '【异域援手】辽东纸灰卷起，多出1名纸甲兵助阵！', 'player', { kind: 'lujie' });
    } else if (roll === 2) {
      enemy.status.poison = Math.max(Number(enemy.status.poison) || 0, 3);
      addLog(session, `【异域援手】东海泽毒漫来，${enemy.name}沾上3回合水毒！`, 'player', { kind: 'lujie' });
    } else {
      const sh = Math.max(8, Math.round(player.hpMax * 0.15));
      player.status.shield = (Number(player.status.shield) || 0) + sh;
      addLog(session, `【异域援手】古铜残光罩体，叠起${sh}点护盾！`, 'player', { kind: 'lujie' });
    }
  }

  const stunChance = Math.min(0.85, Math.max(0, Number(affixMods.stunChance) || 0));
  if (skill.stun) {
    enemy.status.stun = Math.max(Number(enemy.status.stun) || 0, Number(skill.stun) || 0);
    addLog(session, `${enemy.name}被镇住，下一回合动不了。`, 'player', { kind: 'stun' });
  } else if (stunChance > 0 && enemy.hp > 0 && Math.random() < stunChance) {
    enemy.status.stun = Math.max(Number(enemy.status.stun) || 0, 1);
    addLog(session, `${enemy.name}半边身子一麻，下一回合慢了半拍。`, 'player', { kind: 'stun' });
  }

  if (enemy.hp > 0) maybeTriggerShuiduBurst(session);

  if (skill.id && enemy.hp > 0) {
    const chargeGain = Math.max(0, Number(combined.thunderCharge) || 0)
      + Math.floor(Math.max(0, Number(affixMods.thunderCharge) || 0))
      + Math.floor(Math.max(0, Number(gt.thunderCharge) || 0));
    if (chargeGain > 0) {
      session.thunderCharge = (Number(session.thunderCharge) || 0) + chargeGain;
      if (session.thunderCharge >= 3) {
        session.thunderCharge = 0;
        triggerThunderStrike(session, affixMods.stunChance || 0);
      } else {
        addLog(session, `雷荷在经脉里滚了${session.thunderCharge}匝，还差一点才响。`, 'player', { kind: 'thunder_charge' });
      }
    }
  }
}

function paperSoldiersAct(session) {
  if (session.paperSoldiers <= 0) return;
  if (session.enemy.hp <= 0) return;
  const count = session.paperSoldiers;
  const enemy = session.enemy;
  const raw = Math.max(1, session.player.atk * 0.45 * count - enemy.def * 0.35);
  const result = applyDamage(enemy, raw);
  addLog(
    session,
    `纸甲兵${count}个一拥而上，草刀乱砍，在${enemy.name}身上削去${result.hpDamage}点气血${result.absorbed > 0 ? `，护盾挡下${result.absorbed}` : ''}。`,
    'player',
    { kind: 'paper', damage: result.hpDamage },
  );
  session.paperSoldierTurns = Math.max(0, (Number(session.paperSoldierTurns) || 0) - 1);
  if (session.paperSoldierTurns <= 0) {
    const burnt = session.paperSoldiers;
    session.paperSoldiers = 0;
    if (burnt > 0 && enemy.hp > 0) triggerPaperExplosion(session, burnt);
    addLog(session, '纸甲兵烧成了灰，散回册子里。', 'system', { kind: 'paper' });
  }
}

function enemyAct(session) {
  const enemy = session.enemy;
  const player = session.player;
  if ((Number(enemy.status.stun) || 0) > 0) {
    enemy.status.stun = Math.max(0, enemy.status.stun - 1);
    addLog(session, `${enemy.name}被镇在原地，抬不起手。`, 'player', { kind: 'stun' });
    return;
  }

  const skill = session.nextEnemyIntent || pickNextEnemySkill(enemy);
  const mult = Math.max(0.1, Number(skill.mult) || 1);

  if (skill.shield) {
    enemy.status.shield = (Number(enemy.status.shield) || 0) + Number(skill.shield);
    addLog(session, `${enemy.name}使出${skill.name}，撑起${skill.shield}点护盾。`, 'enemy', { kind: 'shield' });
  }

  const shieldBefore = Math.max(0, Number(player.status.shield) || 0);
  const defendActive = (Number(player.status.defend) || 0) > 0;
  if (defendActive) player.status.defend = 0;
  const pp = session.powerProfile;
  const hollowMul = (pp && pp.isHollow)
    ? 1 + Math.min(0.38, Math.max(0, (0.75 - Number(pp.readinessRatio || 0)) * 0.95))
    : 1;
  const effMult = (defendActive ? mult * 0.65 : mult) * hollowMul;
  const result = rollAttack(enemy, player, effMult);

  let hpDamageShown = result.hpDamage;
  if (result.hpDamage > 0 && session.paperSoldiers > 0 && player.hp > 0 && Math.random() < 0.35) {
    const saved = Math.max(1, Math.round(result.hpDamage * 0.5));
    player.hp = Math.min(player.hpMax, player.hp + saved);
    hpDamageShown = Math.max(0, result.hpDamage - saved);
    session.paperSoldiers = Math.max(0, session.paperSoldiers - 1);
    addLog(
      session,
      `一个纸甲兵抢步挡在${player.name}身前，硬吃了半截力道，纸身被拍得粉碎，这一下少受${saved}点伤。`,
      'player',
      { kind: 'paper' },
    );
    if (Number(session.paperExplodePct) > 0 && enemy.hp > 0) triggerPaperExplosion(session, 1);
  }

  const shieldText = result.absorbed > 0 ? `，护盾挡下${result.absorbed}` : '';
  addLog(
    session,
    `${enemy.name}使出${skill.name}，扑到${player.name}跟前，削去${hpDamageShown}点气血${result.crit ? '，打中要害' : ''}${shieldText}。`,
    'enemy',
    { kind: 'skill', damage: hpDamageShown, crit: result.crit },
  );

  if (result.absorbed > 0 && Number(session.shieldCounterPct) > 0 && enemy.hp > 0) {
    const reflected = Math.max(1, Math.round(result.absorbed * Number(session.shieldCounterPct)));
    const back = applyDamage(enemy, reflected);
    addLog(
      session,
      `护体镜面一晃，把${reflected}点力道原路震回${enemy.name}身上${back.absorbed > 0 ? `（护盾挡下${back.absorbed}）` : ''}。`,
      'player',
      { kind: 'counter', damage: back.hpDamage },
    );
  }

  if (hasSynergy(session, 'fanzhang') && shieldBefore > 0 && (Number(player.status.shield) || 0) <= 0) {
    const healPct = Math.max(0, Number((session.combinedMods || {}).healPct) || 0);
    if (healPct > 0 && player.hp > 0) {
      const beforeHp = player.hp;
      player.hp = Math.min(player.hpMax, player.hp + Math.round(player.hpMax * healPct));
      if (player.hp > beforeHp) {
        addLog(
          session,
          `护盾碎开的一瞬，镜心余气倒灌回来，${player.name}气血回${player.hp - beforeHp}。`,
          'player',
          { kind: 'heal' },
        );
      }
    }
  }

  const egt = session.gearTraits || {};
  if (Number(egt.thornsAtkPct) > 0 && enemy.hp > 0 && (result.hpDamage > 0 || result.absorbed > 0)) {
    const tRes = applyDamage(enemy, Math.max(1, player.atk * Number(egt.thornsAtkPct)));
    addLog(session, `护身雷纹反噬${enemy.name}，电去${tRes.hpDamage}点气血！`, 'player', { kind: 'counter', damage: tRes.hpDamage });
  }
  // Red set: 黑山·见证六法 (4pc) 见证返照
  if (Number(egt.heishanReflectPct) > 0 && enemy.hp > 0 && result.damage > 0) {
    const refRaw = Math.max(1, Math.round(result.damage * Number(egt.heishanReflectPct)));
    const rRes = applyDamage(enemy, refRaw);
    addLog(session, `【见证返照】蓝布簿页一翻，把${rRes.damage}点伤原样记回${enemy.name}身上！`, 'player', { kind: 'heishan_reflect', damage: rRes.hpDamage });
  }

  if (skill.bleed) {
    player.status.bleed = Math.max(Number(player.status.bleed) || 0, Number(skill.bleed) || 0);
    addLog(session, `${player.name}挂了彩，流血还要拖${player.status.bleed}回合。`, 'enemy');
  }
  if (skill.poison) {
    player.status.poison = Math.max(Number(player.status.poison) || 0, Number(skill.poison) || 0);
    addLog(session, `${player.name}沾了毒，还要毒${player.status.poison}回合。`, 'enemy');
  }
  if (skill.stun) {
    player.status.stun = Math.max(Number(player.status.stun) || 0, Number(skill.stun) || 0);
    addLog(session, `${player.name}被控住，下一回合动不了。`, 'enemy');
  }
  session.nextEnemyIntent = pickNextEnemySkill(enemy);
}

function syncPlayerToState(session, state) {
  const player = state.player;
  session.player.hp = Math.max(0, Math.min(session.player.hpMax, Math.round(session.player.hp)));
  session.player.mp = Math.max(0, Math.min(session.player.mpMax, Math.round(session.player.mp)));
  player.hp = session.player.hp;
  player.mp = session.player.mp;
  clampPlayerVitals(state);
  session.player.hp = state.player.hp;
  session.player.mp = state.player.mp;
}

function settleCombat(session, state) {
  if (!session || session.settled) return session;
  const player = state.player;
  const enemy = session.enemy;
  const kind = session.kind;

  if (session.status === 'running') {
    if (enemy.hp <= 0) session.status = 'won';
    else if (session.player.hp <= 0) session.status = 'lost';
  }
  session.settled = true;
  session.winner = session.status === 'won'
    ? 'player'
    : (session.status === 'lost' ? 'enemy' : null);

  const derived = computeDerivedStats(state);
  const rewards = {
    exp: 0,
    money: 0,
    shards: 0,
    items: [],
    affinityDelta: 0,
    npcDead: false,
    moneyLost: 0,
    npcLine: '',
  };

  if (session.status === 'won' && kind !== 'spar' && kind !== 'tribulation') {
    const enemyRealm = Math.max(0, Number(enemy.realmIdx) || 0);
    const playerRealm = Math.max(0, Number(player.realmIdx) || 0);
    const realmDiff = enemyRealm - playerRealm;
    const fightExpMul = realmDiff >= 0 ? 1.25 : (realmDiff === -1 ? 1 : 0.6);
    const fightMoneyMul = realmDiff >= 0 ? 1.3 : (realmDiff === -1 ? 1 : 0.6);
    const toxClearAmt = realmDiff >= 0 ? (enemy.isBoss ? 18 : 12) : (realmDiff === -1 ? 8 : 4);
    const tBefore = Math.max(0, Math.round(Number(player.pillToxicity) || 0));
    if (tBefore > 0) {
      player.pillToxicity = Math.max(0, tBefore - toxClearAmt);
      rewards.toxCleared = tBefore - player.pillToxicity;
    }

    const expGain = Math.max(0, Math.round((Number(enemy.expReward) || 0) * derived.expMul * fightExpMul));
    const mpMaxNow = Math.max(0, Math.round(Number(derived.mpMax) || 0));
    session.player.mpMax = mpMaxNow;
    session.player.mp = Math.max(0, Math.min(mpMaxNow, Number(session.player.mp) || 0));
    const moneyGain = Math.max(0, Math.round((Number(enemy.moneyReward) || 0) * derived.lootMul * fightMoneyMul));
    let shardGain = 0;
    const shardChance = Math.min(
      0.98,
      (Number(enemy.shardChance) || 0) + Math.max(0, derived.lootMul - 1) * 0.5,
    );
    if (Math.random() < shardChance) {
      shardGain = Math.max(1, Math.floor(Number(enemy.shardQty) || 1));
      player.shards = (Number(player.shards) || 0) + shardGain;
    }
    player.exp = (Number(player.exp) || 0) + expGain;
    player.money = (Number(player.money) || 0) + moneyGain;
    rewards.exp = expGain;
    rewards.money = moneyGain;
    rewards.shards = shardGain;

    const activeMission = player.activeMission;
    let targetDropCount = 0;
    for (const drop of enemy.dropTable || []) {
      if (!drop || !drop.itemId) continue;
      const chance = Math.min(1, Math.max(0, Number(drop.chance) || 0) * derived.lootMul);
      if (Math.random() >= chance) continue;
      const qty = Math.max(1, Math.floor(Number(drop.qty) || 1));
      if (addItem(state, drop.itemId, qty)) {
        rewards.items.push({ id: drop.itemId, qty });
        if (activeMission && activeMission.targetType === 'collect' && drop.itemId === activeMission.targetItemId) {
          targetDropCount += qty;
        }
      }
    }
    if (shardGain > 0 && activeMission && activeMission.targetType === 'collect' && activeMission.targetItemId === 'xuanlu_shard') {
      targetDropCount += shardGain;
    }

    const mt = session.opts && session.opts.missionType;
    if (activeMission && activeMission.targetType === 'collect') {
      if (targetDropCount > 0) {
        rewards.missionProgress = recordMissionProgress(state, 'collect', targetDropCount);
      } else if (mt === 'collect') {
        if (activeMission.targetItemId) addItem(state, activeMission.targetItemId, 1);
        rewards.missionProgress = recordMissionProgress(state, 'collect', 1);
      }
    }

    if (kind === 'wild' || kind === 'boss') {
      const huntProg = recordMissionProgress(state, 'hunt', 1);
      if (huntProg) rewards.missionProgress = huntProg;
      if (activeMission && activeMission.targetType === 'boss_bounty' && (mt === 'boss_bounty' || enemy.id === activeMission.targetEnemyId)) {
        rewards.missionProgress = recordMissionProgress(state, 'boss_bounty', 1);
      }
      if (mt && !['hunt', 'collect', 'boss_bounty'].includes(mt)) {
        const extraProg = recordMissionProgress(state, mt, 1);
        if (extraProg) rewards.missionProgress = extraProg;
      }
    }
    if (enemy.isBoss) {
      if (!state.world) state.world = {};
      if (!Array.isArray(state.world.killedBosses)) state.world.killedBosses = [];
      if (!state.world.killedBosses.includes(enemy.id)) state.world.killedBosses.push(enemy.id);
      if (!Array.isArray(state.world.bossesDefeated)) state.world.bossesDefeated = [];
      if (!state.world.bossesDefeated.includes(enemy.id)) state.world.bossesDefeated.push(enemy.id);
      player.reputation = (Number(player.reputation) || 0) + 5;
    }
    let storyMeta = session.opts && session.opts.storyMeta;
    if (!storyMeta) {
      const stStatus = getMainStoryStatus(state);
      if (
        stStatus && !stStatus.allDone && stStatus.isCombatStep
        && stStatus.inTargetRegion && !stStatus.realmLocked
        && stStatus.step && stStatus.step.combatEnemyId === enemy.id
      ) {
        storyMeta = {
          chapterId: stStatus.chapter.id,
          chapterIdx: stStatus.chapterIdx,
          stepIdx: stStatus.stepIdx,
        };
      }
    }
    if (storyMeta) {
      const storyWin = onStoryCombatWin(state, storyMeta);
      if (storyWin) {
        rewards.storyWin = storyWin;
        addLog(session, `主线推进·${storyWin.chapterTitle}：${storyWin.text}`, 'system', { kind: 'story' });
      }
    }
    if (session.opts && session.opts.secretRealmId) {
      const srWin = onSecretRealmWin(state, session.opts.secretRealmId);
      if (srWin) {
        rewards.secretRealmWin = srWin;
        addLog(session, `秘境「${srWin.realmName}」已通关，获得：${srWin.gained.join('、')}。`, 'system', { kind: 'secret' });
      }
    }
    if (session.opts && session.opts.isRegionBoss && session.opts.regionId) {
      setRegionBossCooldown(state, session.opts.regionId, REGION_BOSS_COOLDOWN_DAYS);
      rewards.bossCooldownDays = REGION_BOSS_COOLDOWN_DAYS;
      addLog(session, `该区域镇守首领元气大伤，需${REGION_BOSS_COOLDOWN_DAYS}日后方可再次挑战。`, 'system', { kind: 'boss_cd' });
    }

    if (player.isMortal === true && kind === 'wild') {
      const ascendResult = checkMartialAscension(state);
      rewards.ascended = ascendResult;
      if (ascendResult && ascendResult.ascended) {
        session.player.hpMax = Math.max(1, Math.round(Number(ascendResult.hpMax) || session.player.hpMax));
        session.player.mpMax = Math.max(0, Math.round(Number(ascendResult.mpMax) || 0));
        session.player.hp = Math.max(1, Number(state.player.hp) || session.player.hpMax);
        session.player.mp = Math.max(0, Number(state.player.mp) || 0);
        addLog(session, ascendResult.msg || '胸中那口闷气练开了，自此引气入道。', 'system', { kind: 'ascend' });
      }
    }

    const dropNames = rewards.items
      .map((row) => {
        const item = getItemById(row.id);
        return `${item ? item.name : row.id}×${row.qty}`;
      })
      .join('、');
    const rewardParts = [`${expGain}修为`, `${moneyGain}文`];
    if (shardGain > 0) rewardParts.push(`碎箓${shardGain}片`);
    if (dropNames) rewardParts.push(dropNames);
    const defeatLine = enemy.defeatLine ? ` ${enemy.defeatLine}` : '';
    addLog(
      session,
      `击败${enemy.name}，得${rewardParts.join('、')}。${defeatLine}`,
      'system',
      { kind: 'victory' },
    );
    addChronicle(
      state,
      '战斗',
      `${player.name}击败${enemy.name}，得${rewardParts.join('、')}。`,
    );
  }

  if (kind === 'spar') {
    const npc = getNpcById(state, session.npcId);
    let delta = 0;
    if (session.status === 'won') delta = 4;
    else if (session.status === 'lost') delta = 2;
    else if (session.status === 'fled') delta = -1;
    if (npc && npc.alive !== false) {
      npc.affinity = Math.max(0, Math.min(100, (Number(npc.affinity) || 0) + delta));
      syncNpcRelation(npc);
      rewards.affinityDelta = delta;
      const lines = npc.lines || {};
      const pool = session.status === 'won'
        ? lines.sparLose
        : (session.status === 'lost' ? lines.sparWin : []);
      const line = Array.isArray(pool) && pool.length > 0 ? pickRandom(pool) : '';
      rewards.npcLine = line || '';
      const resultText = session.status === 'won'
        ? `${player.name}赢了半招`
        : (session.status === 'lost' ? `${npc.name}占了上风` : `${player.name}收了手`);
      if (line) addLog(session, `${npc.name}：${line}`, 'system', { kind: 'spar' });
      addChronicle(
        state,
        '人物',
        `${player.name}与${npc.name}切磋，${resultText}，好感${delta >= 0 ? '+' : ''}${delta}。`,
      );
    }
    session.player.hp = Math.max(1, session.player.hp);
  }

  if (session.status === 'won' && (kind === 'kill_npc' || kind === 'ambush') && session.npcId) {
    const npc = getNpcById(state, session.npcId);
    if (npc && npc.alive !== false) {
      npc.alive = false;
      npc.deathCause = '截杀';
      npc.relation = '仇敌';
      rewards.npcDead = true;
      player.debt = (Number(player.debt) || 0) + 1;
      player.karma = Math.max(0, (Number(player.karma) || 0) - 5);
      player.reputation = (Number(player.reputation) || 0) - 8;
      addLog(session, `${npc.name}倒了下去，身上多压一层债印，恶名也传了出去。`, 'system', { kind: 'kill' });
      addChronicle(
        state,
        '战斗',
        `${player.name}截杀了${npc.name}，债印加1层，恶名传出老远。`,
      );
    }
  }

  if (session.status === 'lost') {
    if (kind === 'tribulation') {
      session.player.hp = 1;
      session.player.mp = 0;
      addChronicle(state, '战斗', `${player.name}渡劫失利，护住心脉退了下来。`);
    } else if (kind !== 'spar') {
      const moneyBefore = Number(player.money) || 0;
      const isMortalDefeat = player.isMortal === true;
      const isBossFight = Boolean(enemy.isBoss || kind === 'boss');
      const moneyPct = isMortalDefeat ? 0.15 : (isBossFight ? 0.25 : 0.2);
      const moneyLost = Math.min(
        moneyBefore,
        Math.max(isMortalDefeat ? 4 : 15, Math.round(moneyBefore * moneyPct)),
      );
      player.money = Math.max(0, moneyBefore - moneyLost);
      session.player.hp = 1;
      rewards.moneyLost = moneyLost;

      if (!isMortalDefeat) {
        const expBefore = Math.max(0, Number(player.exp) || 0);
        const expPct = isBossFight ? 0.15 : 0.12;
        const expLost = Math.round(expBefore * expPct);
        if (expLost > 0) {
          player.exp = Math.max(0, expBefore - expLost);
          rewards.expLost = expLost;
        }
        consumeDays(state, 5);
        player.injuryDays = Math.max(Number(player.injuryDays) || 0, 15);
        rewards.injuryDays = 15;

        if (Math.random() < 0.35 && Array.isArray(player.inventory)) {
          const droppable = player.inventory.filter((row) => {
            if (!row || !row.id || (Number(row.qty) || 0) <= 0) return false;
            if (row.id.startsWith('mat_') || row.id === 'sect_recommend_token' || row.id === 'yinqi_broken_page') return false;
            const it = getItemById(row.id);
            return it && (it.category === 'material' || it.category === 'trade');
          });
          if (droppable.length > 0) {
            const pick = pickRandom(droppable);
            const pItem = getItemById(pick.id);
            if (removeItem(state, pick.id, 1)) {
              rewards.droppedItemName = pItem ? pItem.name : pick.id;
            }
          }
        }
        player.regionId = 'yongning';
      } else {
        consumeDays(state, 3);
        player.injuryDays = Math.max(Number(player.injuryDays) || 0, 6);
        rewards.injuryDays = 6;
      }

      const npc = getNpcById(state, session.npcId);
      if (npc && kind === 'kill_npc') {
        npc.affinity = Math.max(0, (Number(npc.affinity) || 0) - 25);
        npc.relation = '仇敌';
      }
      const penParts = [`丢了${moneyLost}文`];
      if (rewards.expLost > 0) penParts.push(`散了${rewards.expLost}修为`);
      if (rewards.droppedItemName) penParts.push(`遗落${rewards.droppedItemName}×1`);
      if (isMortalDefeat) {
        addLog(
          session,
          `${player.name}没顶住，跌坐在${enemy.name}脚边，${penParts.join('、')}，带伤歇了3天缓过气。`,
          'system',
          { kind: 'defeat' },
        );
        addChronicle(
          state,
          '战斗',
          `${player.name}在${enemy.name}手下吃了败仗，${penParts.join('、')}。`,
        );
      } else {
        addLog(
          session,
          `${player.name}没顶住，${penParts.join('、')}，耗5天逃回永宁州城养伤（重伤虚弱15天）。`,
          'system',
          { kind: 'defeat' },
        );
        addChronicle(
          state,
          '战斗',
          `${player.name}在${enemy.name}手下吃了败仗，${penParts.join('、')}，逃回永宁州城重伤15天。`,
        );
      }
    }
  }

  if (session.status === 'fled' && kind !== 'spar') {
    const moneyBefore = Number(player.money) || 0;
    const fleeCost = Math.min(moneyBefore, 40, Math.round(moneyBefore * 0.05));
    if (fleeCost > 0) {
      player.money = Math.max(0, moneyBefore - fleeCost);
      rewards.moneyLost = fleeCost;
    }
    consumeDays(state, 1);
    addLog(session, `${player.name}从${enemy.name}面前抽身退走（耗1天${fleeCost > 0 ? `，丢了${fleeCost}文` : ''}）。`, 'system', { kind: 'flee' });
    addChronicle(state, '战斗', `${player.name}与${enemy.name}照面后抽身退走。`);
  }

  if ((session.status === 'lost' || session.status === 'fled') && session.opts && session.opts.isRegionBoss && session.opts.regionId) {
    setRegionBossCooldown(state, session.opts.regionId, 3);
    rewards.bossCooldownDays = 3;
    addLog(session, `首领气焰正盛，整顿3日后可再次挑战。`, 'system', { kind: 'boss_cd' });
  }

  if (kind === 'tribulation' && session.status === 'won') {
    session.tribulationCleared = true;
    addLog(session, '劫雷散了，天光落回原处。', 'system', { kind: 'tribulation' });
    addChronicle(state, '战斗', `${player.name}扛过了劫雷，雷云慢慢散开。`);
  }

  if (session.status === 'won' && session.caseId) {
    const cleared = recordCaseCombatWin(state, session.caseId, enemy.id, session.caseStepIdx);
    rewards.caseCleared = Boolean(cleared);
    if (cleared) {
      const adv = advanceActiveCase(state);
      if (adv && adv.ok && !adv.needCombat) {
        rewards.caseAdvance = adv;
        addLog(
          session,
          adv.readyToClose
            ? `黑山案卷线索已齐，可回案头落印结案！`
            : `黑山案卷自动推进：${adv.clue || '已记下这一笔实证'}。`,
          'system',
          { kind: 'case' },
        );
      } else {
        addLog(session, '这一战的动静传回案头，案卷上又多了一笔实证。', 'system', { kind: 'case' });
      }
    }
  }

  syncPlayerToState(session, state);
  session.rewards = rewards;
  session.result = rewards;
  session.enemy.status = enemy.status;
  emit(session, { type: 'settle', status: session.status, rewards });
  return session;
}

function endRound(session) {
  for (const slot of ACTIVE_SLOTS) {
    if ((Number(session.cooldowns[slot]) || 0) > 0) {
      session.cooldowns[slot] -= 1;
    }
  }
  session.turn += 1;
}

function finishCombatTurn(session, state) {
  endRound(session);
  syncPlayerToState(session, state);
  settleCombat(session, state);
  return session;
}

export function stepCombatTurn(session, state, manualAction = null) {
  if (!session || !state || session.status !== 'running') return session;

  const player = session.player;
  const enemy = session.enemy;
  const gt = session.gearTraits || {};
  if (Number(gt.turnHpPct) > 0 && player.hp > 0 && player.hp < player.hpMax) {
    const h = Math.max(1, Math.round(player.hpMax * Number(gt.turnHpPct)));
    player.hp = Math.min(player.hpMax, player.hp + h);
  }
  if (Number(gt.turnMp) > 0 && player.mp < player.mpMax) {
    player.mp = Math.min(player.mpMax, player.mp + Math.round(Number(gt.turnMp)));
  }
  if (Number(gt.turnShieldPct) > 0 && player.hp > 0) {
    const sh = Math.max(1, Math.round(player.hpMax * Number(gt.turnShieldPct)));
    player.status.shield = (Number(player.status.shield) || 0) + sh;
  }

  if ((Number(player.status.stun) || 0) > 0) {
    player.status.stun = Math.max(0, player.status.stun - 1);
    addLog(session, `${player.name}被控住，这一回合没能出手。`, 'enemy', { kind: 'stun' });
  } else if (manualAction && manualAction.type === 'defend') {
    const sh = Math.max(8, Math.round(player.hpMax * 0.22));
    const mpAdd = Math.round(player.mpMax * 0.15);
    player.status.shield = (Number(player.status.shield) || 0) + sh;
    player.status.defend = 1;
    player.mp = Math.min(player.mpMax, player.mp + mpAdd);
    addLog(session, `${player.name}凝神防御，架起${sh}点护盾并回气${mpAdd}灵力（本回合减伤三成半）。`, 'player', { kind: 'defend' });
  } else if (manualAction && manualAction.type === 'focus') {
    const mpAdd = Math.round(player.mpMax * 0.25);
    player.mp = Math.min(player.mpMax, player.mp + mpAdd);
    player.status.focus = 1;
    addLog(session, `${player.name}蓄势聚气，回灵${mpAdd}点，下一击威势+45%且暴击+20%。`, 'player', { kind: 'focus' });
  } else if (manualAction && manualAction.type === 'flee') {
    let chance = 0.5 + (player.spd - enemy.spd) * 0.025;
    if (session.kind === 'boss') chance *= 0.55;
    if (session.kind === 'tribulation') chance = 0;
    if (session.kind === 'spar') chance = 0.85;
    chance = Math.max(0.05, Math.min(0.92, chance));
    if (Math.random() < chance) {
      session.status = 'fled';
      addLog(session, `${player.name}看准空档，抽身退走。`, 'player', { kind: 'flee' });
      syncPlayerToState(session, state);
      return finishCombatTurn(session, state);
    }
    addLog(session, `${player.name}抽身没成，被${enemy.name}缠在原地。`, 'system', { kind: 'flee' });
  } else if (manualAction && manualAction.type === 'item') {
    if (!useCombatItem(session, state, manualAction.itemId)) {
      const fallback = pickAutoSkill(session, state);
      executePlayerSkill(session, state, fallback.slot, fallback.skill);
    }
  } else {
    let chosen = null;
    if (manualAction && manualAction.type === 'skill') {
      chosen = validateManualSkill(session, state, manualAction);
      if (!chosen) chosen = pickAutoSkill(session, state);
    } else {
      chosen = pickAutoSkill(session, state);
    }
    executePlayerSkill(session, state, chosen.slot, chosen.skill);
  }

  if (enemy.hp <= 0) return finishCombatTurn(session, state);

  paperSoldiersAct(session);
  if (enemy.hp <= 0) return finishCombatTurn(session, state);

  tickEnemyDots(session);
  if (enemy.hp <= 0) return finishCombatTurn(session, state);

  enemyAct(session);
  if (player.hp <= 0) return finishCombatTurn(session, state);

  tickPlayerDots(session);
  if (player.hp <= 0) return finishCombatTurn(session, state);

  endRound(session);
  syncPlayerToState(session, state);
  emit(session, { type: 'turn', status: session.status });
  return session;
}

export { settleCombat };
