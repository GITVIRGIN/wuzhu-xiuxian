import { WORLD_CRISES, SECRET_REALM_TEMPLATES } from '../data/crises.js';
import { REGIONS, REALMS } from '../data/world.js';
import { ENEMIES } from '../data/enemies.js';
import { getItemById, getSkillById } from '../data/items-skills.js';
import {
  ensureV2State,
  addChronicle,
  addItem,
  removeItem,
  getItemQty,
  learnSkill,
  clampPlayerVitals,
  pickRandom,
} from './state.js';

function makeScaledRival(state, title = '寻仇散修') {
  const rIdx = Math.max(0, Math.min(REALMS.length - 1, Number(state.player.realmIdx) || 0));
  const realm = REALMS[rIdx] || REALMS[0];
  return {
    id: `crisis_rival_${rIdx}`,
    name: title,
    regionIds: [state.player.regionId],
    realmIdx: rIdx,
    isBoss: false,
    portrait: 'assets/portraits/npc-tiansoldier.webp',
    avatar: 'assets/avatars/npc-tiansoldier.webp',
    hp: Math.round(realm.hpBase * (1.25 + rIdx * 0.08)),
    atk: Math.round(realm.atkBase * (1.15 + rIdx * 0.06)),
    def: Math.round(realm.defBase * 1.1),
    spd: Math.round(realm.spdBase * 1.05),
    expReward: Math.round(120 * Math.pow(1.9, rIdx)),
    moneyReward: Math.round(80 * Math.pow(1.5, rIdx)),
    shardChance: 0.65,
    dropTable: [{ itemId: 'xuanlu_shard', chance: 0.65, qty: 1 + Math.floor(rIdx / 3) }],
    skills: [
      { name: '疾剑追刺', mult: 1.25 },
      { name: '重劈裂甲', mult: 1.45, bleed: 2 },
    ],
    intro: `${title}冷哼一声亮出法器，丝毫不打算留手。`,
    defeatLine: `${title}闷哼退开数步，丢下随身物事狼狈遁走。`,
  };
}

export function spawnSecretRealm(state) {
  if (!state || !state.world || !state.player) return null;
  const rIdx = Math.max(0, Number(state.player.realmIdx) || 0);
  let pool = SECRET_REALM_TEMPLATES.filter((t) => (
    rIdx >= 5 ? true : !['sr_broken_archive'].includes(t.id)
  ));
  if (pool.length === 0) pool = SECRET_REALM_TEMPLATES;
  const tpl = pickRandom(pool);
  const regionId = pickRandom(tpl.regionIds) || 'yongning';
  const curMonth = Number(state.clock && state.clock.totalMonths) || 0;
  const sr = {
    id: tpl.id,
    name: tpl.name,
    regionId,
    desc: tpl.desc,
    enemyId: tpl.enemyId,
    expireMonth: curMonth + 2,
    cleared: false,
  };
  state.world.secretRealm = sr;
  const reg = REGIONS.find((r) => r.id === regionId);
  addChronicle(state, '秘境', `限时秘境「${sr.name}」在${reg ? reg.name : regionId}裂开缝隙，仅存两个月！`);
  return sr;
}

export function getActiveSecretRealm(state) {
  if (!state || !state.world || !state.world.secretRealm) return null;
  const sr = state.world.secretRealm;
  const curMonth = Number(state.clock && state.clock.totalMonths) || 0;
  if (sr.cleared || curMonth > Number(sr.expireMonth || 0)) {
    state.world.secretRealm = null;
    return null;
  }
  const region = REGIONS.find((r) => r.id === sr.regionId);
  return {
    ...sr,
    regionName: region ? region.name : sr.regionId,
    monthsLeft: Math.max(0, Number(sr.expireMonth) - curMonth),
  };
}

export function maybeTriggerWorldCrisis(state, source = 'month') {
  if (!state || !state.player || !state.world) return null;
  ensureV2State(state);
  if (state.player.isMortal === true) return null;
  if (state.world.activeCrisis) return null;
  if ((Number(state.world.crisisCooldown) || 0) > 0) return null;

  const chanceMap = { month: 0.3, meditate: 0.2, travel: 0.16 };
  const chance = chanceMap[source] || 0.2;
  if (Math.random() >= chance) return null;

  const rIdx = Number(state.player.realmIdx) || 0;
  const pool = WORLD_CRISES.filter((c) => {
    if (rIdx < Number(c.minRealm || 0)) return false;
    if (c.requireSect && !state.player.sectId) return false;
    if (c.id === 'crisis_secret_realm_open' && getActiveSecretRealm(state)) return false;
    return true;
  });
  if (pool.length === 0) return null;
  const picked = pickRandom(pool);
  state.world.activeCrisis = {
    ...picked,
    triggeredBy: source,
  };
  return state.world.activeCrisis;
}

export function resolveWorldCrisis(state, choiceIdx) {
  if (!state || !state.world || !state.world.activeCrisis) {
    return { ok: false, msg: '眼下没有突发劫波。' };
  }
  ensureV2State(state);
  const crisis = state.world.activeCrisis;
  const opt = Array.isArray(crisis.choices) ? crisis.choices[Number(choiceIdx)] : null;
  if (!opt) return { ok: false, msg: '没有这个应对选项。' };

  const player = state.player;
  const rIdx = Math.max(0, Number(player.realmIdx) || 0);

  if (opt.incenseCost && getItemQty(state, 'incense') >= opt.incenseCost) {
    removeItem(state, 'incense', opt.incenseCost);
  } else if (opt.moneyCostFallback) {
    if ((Number(player.money) || 0) < opt.moneyCostFallback) {
      return { ok: false, msg: `既无${opt.incenseCost}捆柏木香，灵钱也不够${opt.moneyCostFallback}文。` };
    }
    player.money -= opt.moneyCostFallback;
  }

  if (opt.moneyScale) {
    const cost = Math.round(opt.moneyScale * (1 + rIdx * 0.55));
    if ((Number(player.money) || 0) < cost) {
      return { ok: false, msg: `灵钱不够${cost}文，换个法子应对吧。` };
    }
    player.money -= cost;
  }

  if (opt.shardCost) {
    if ((Number(player.shards) || 0) < opt.shardCost) {
      return { ok: false, msg: `碎箓不够${opt.shardCost}片，换个法子应对吧。` };
    }
    player.shards -= opt.shardCost;
  }

  if (opt.hpPctCost) {
    const loss = Math.max(10, Math.round((Number(player.hp) || 100) * opt.hpPctCost));
    player.hp = Math.max(1, (Number(player.hp) || 100) - loss);
  }

  const eff = opt.effects || {};
  if (opt.shardGain) player.shards = (Number(player.shards) || 0) + opt.shardGain;
  if (eff.shardGain) player.shards = (Number(player.shards) || 0) + eff.shardGain;
  if (eff.exp) player.exp = (Number(player.exp) || 0) + eff.exp;
  if (eff.expMulGain) player.exp = (Number(player.exp) || 0) + Math.round(eff.expMulGain * (20 + rIdx * 40));
  if (eff.money) player.money = Math.max(0, (Number(player.money) || 0) + eff.money);
  if (eff.debt) player.debt = Math.max(0, (Number(player.debt) || 0) + eff.debt);
  if (eff.karma) player.karma = Math.max(0, (Number(player.karma) || 0) + eff.karma);
  if (eff.reputation) player.reputation = (Number(player.reputation) || 0) + eff.reputation;
  if (eff.contrib && player.sectId) {
    player.sectContrib = Math.max(0, (Number(player.sectContrib) || 0) + eff.contrib);
  }

  let secretRealm = null;
  if (opt.spawnSecretRealm) secretRealm = spawnSecretRealm(state);

  state.world.activeCrisis = null;
  state.world.crisisCooldown = 2;
  clampPlayerVitals(state);
  addChronicle(state, '劫波', `【${crisis.title}】${opt.log}`);

  if (opt.combatEnemyId || opt.scaleEnemy) {
    const enemy = opt.combatEnemyId
      ? { ...(ENEMIES.find((e) => e.id === opt.combatEnemyId) || makeScaledRival(state)) }
      : makeScaledRival(state, crisis.title);
    return {
      ok: true,
      needCombat: true,
      enemy,
      combatOpts: { kind: 'wild', crisisId: crisis.id },
      msg: opt.log,
    };
  }

  return { ok: true, msg: opt.log, secretRealm };
}

export function enterSecretRealm(state) {
  const sr = getActiveSecretRealm(state);
  if (!sr) return { ok: false, msg: '眼下没有开启的秘境。' };
  if (state.player.regionId !== sr.regionId) {
    return { ok: false, msg: `需先前往【${sr.regionName}】才能进入「${sr.name}」。` };
  }
  const enemy = ENEMIES.find((e) => e.id === sr.enemyId) || makeScaledRival(state, '守阁傀儡');
  return {
    ok: true,
    needCombat: true,
    enemy: { ...enemy, name: `${sr.name}守卫 · ${enemy.name}` },
    combatOpts: { kind: 'boss', secretRealmId: sr.id },
    msg: `踏入「${sr.name}」，守卫现身拦路！`,
  };
}

export function onSecretRealmWin(state, srId) {
  const tpl = SECRET_REALM_TEMPLATES.find((t) => t.id === srId);
  if (!tpl || !state || !state.player) return null;
  if (state.world && state.world.secretRealm && state.world.secretRealm.id === srId) {
    state.world.secretRealm.cleared = true;
    state.world.secretRealm = null;
  }
  const gained = [];
  const itemPick = pickRandom(tpl.bonusItems || []);
  if (itemPick && addItem(state, itemPick, 1)) {
    const it = getItemById(itemPick);
    gained.push(it ? it.name : itemPick);
  }
  const skillPick = pickRandom(tpl.bonusSkills || []);
  if (skillPick && !(state.player.learnedSkills || []).includes(skillPick)) {
    const sk = getSkillById(skillPick);
    const res = learnSkill(state, skillPick);
    if (res && res.ok) gained.push(`功法：${sk ? sk.name : skillPick}`);
  }
  const shardBonus = 3 + Math.floor((Number(state.player.realmIdx) || 0) / 2);
  state.player.shards = (Number(state.player.shards) || 0) + shardBonus;
  gained.push(`碎箓+${shardBonus}片`);
  addChronicle(state, '秘境', `闯通「${tpl.name}」，带出重宝：${gained.join('、')}。`);
  return { realmName: tpl.name, gained };
}
