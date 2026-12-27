import { MAIN_STORY_CHAPTERS, REGION_BOSS_MAP } from '../data/storyline.js';
import { REGIONS, getRegionSite } from '../data/world.js';
import { ENEMIES } from '../data/enemies.js';
import { getItemById, getSkillById } from '../data/items-skills.js';
import {
  ensureV2State,
  addChronicle,
  addItem,
  removeItem,
  learnSkill,
  clampPlayerVitals,
} from './state.js';

function applyStoryReward(state, reward) {
  if (!reward || typeof reward !== 'object') return [];
  const player = state.player;
  const gained = [];
  if (reward.exp) {
    player.exp = (Number(player.exp) || 0) + Number(reward.exp);
    gained.push(`修为+${reward.exp}`);
  }
  if (reward.money) {
    player.money = (Number(player.money) || 0) + Number(reward.money);
    gained.push(`灵钱+${reward.money}文`);
  }
  if (reward.shards) {
    player.shards = (Number(player.shards) || 0) + Number(reward.shards);
    gained.push(`碎箓+${reward.shards}片`);
  }
  if (reward.reputation) {
    player.reputation = (Number(player.reputation) || 0) + Number(reward.reputation);
    gained.push(`声望+${reward.reputation}`);
  }
  if (reward.karma) {
    player.karma = Math.max(0, (Number(player.karma) || 0) + Number(reward.karma));
    gained.push(`香火缘+${reward.karma}`);
  }
  if (reward.debt) {
    player.debt = Math.max(0, (Number(player.debt) || 0) + Number(reward.debt));
    gained.push(`债印+${reward.debt}`);
  }
  if (reward.roots && typeof reward.roots === 'object') {
    if (!player.roots || typeof player.roots !== 'object') player.roots = {};
    for (const [rootId, delta] of Object.entries(reward.roots)) {
      player.roots[rootId] = Math.max(0, (Number(player.roots[rootId]) || 0) + Number(delta || 0));
      gained.push(`灵根提升`);
    }
  }
  if (Array.isArray(reward.items)) {
    for (const row of reward.items) {
      if (!row || !row.id) continue;
      const qty = Math.max(1, Number(row.qty) || 1);
      if (addItem(state, row.id, qty)) {
        const it = getItemById(row.id);
        gained.push(`${it ? it.name : row.id}×${qty}`);
      }
    }
  }
  if (reward.skillId) {
    const sk = getSkillById(reward.skillId);
    const lr = learnSkill(state, reward.skillId);
    if (lr && lr.ok) gained.push(`功法：${sk ? sk.name : reward.skillId}`);
  }
  clampPlayerVitals(state);
  return gained;
}

export function getMainStoryStatus(state) {
  if (!state || !state.player) return null;
  ensureV2State(state);
  const story = state.story || { chapterIdx: 0, stepIdx: 0, completedChapters: [] };
  const total = MAIN_STORY_CHAPTERS.length;
  const idx = Math.max(0, Number(story.chapterIdx) || 0);
  if (idx >= total) {
    return {
      allDone: true,
      completedCount: story.completedChapters.length,
      totalChapters: total,
      chapter: null,
      step: null,
    };
  }
  const chapter = MAIN_STORY_CHAPTERS[idx];
  const stepIdx = Math.max(0, Math.min(chapter.steps.length - 1, Number(story.stepIdx) || 0));
  const step = chapter.steps[stepIdx];
  const targetRegion = REGIONS.find((r) => r.id === chapter.regionId) || REGIONS[0];
  const targetSite = getRegionSite(chapter.regionId, step.siteId);
  const inTargetRegion = state.player.regionId === chapter.regionId;
  const inTargetSite = inTargetRegion && state.player.siteId === step.siteId;
  const realmLocked = Number(state.player.realmIdx || 0) < Number(chapter.minRealm || 0);

  return {
    allDone: false,
    completedCount: story.completedChapters.length,
    totalChapters: total,
    chapterIdx: idx,
    stepIdx,
    chapter,
    step,
    targetRegion,
    targetSite,
    inTargetRegion,
    inTargetSite,
    realmLocked,
    minRealm: Number(chapter.minRealm || 0),
    isCombatStep: Boolean(step.combatEnemyId),
  };
}

export function advanceMainStoryStep(state, choiceIdx = 0) {
  const status = getMainStoryStatus(state);
  if (!status || status.allDone) {
    return { ok: false, msg: '八州主线已全部走完。' };
  }
  if (state.player.isMortal === true) {
    return { ok: false, msg: '尚未引气入道，先完成初踏仙途再来追查主线。' };
  }
  if (status.realmLocked) {
    return { ok: false, msg: `当前境界不足以涉足「${status.chapter.title}」，请先提升修为与武备。` };
  }
  if (!status.inTargetSite) {
    return {
      ok: false,
      msg: `需前往【${status.targetRegion.shortName} · ${status.targetSite ? status.targetSite.name : ''}】才能推进此步。`,
    };
  }

  const { chapter, step, chapterIdx, stepIdx } = status;
  if (step.combatEnemyId) {
    const baseEnemy = ENEMIES.find((e) => e.id === step.combatEnemyId);
    if (!baseEnemy) return { ok: false, msg: '首领数据缺失。' };
    return {
      ok: true,
      needCombat: true,
      enemy: { ...baseEnemy },
      combatOpts: {
        kind: 'boss',
        isRegionBoss: true,
        regionId: chapter.regionId,
        storyMeta: { chapterId: chapter.id, chapterIdx, stepIdx },
      },
      msg: `迎战主线首领【${baseEnemy.name}】！`,
    };
  }

  const options = Array.isArray(step.choices) ? step.choices : [];
  const chosen = options[Number(choiceIdx)] || options[0];
  if (!chosen) return { ok: false, msg: '选项不存在。' };

  if (chosen.moneyCost && (Number(state.player.money) || 0) < Number(chosen.moneyCost)) {
    return { ok: false, msg: `此项需花费${chosen.moneyCost}文，灵钱不够。` };
  }
  if (chosen.shardCost && (Number(state.player.shards) || 0) < Number(chosen.shardCost)) {
    return { ok: false, msg: `此项需消耗${chosen.shardCost}片碎箓，手上不够。` };
  }
  if (chosen.moneyCost) state.player.money -= Number(chosen.moneyCost);
  if (chosen.shardCost) state.player.shards -= Number(chosen.shardCost);

  const gained = applyStoryReward(state, chosen.reward);
  state.story.stepIdx = stepIdx + 1;
  addChronicle(state, '主线', `${chapter.title} · ${step.title}：${chosen.log}`);
  return {
    ok: true,
    msg: `${chosen.log}${gained.length ? `（${gained.join('、')}）` : ''}`,
    gained,
    chapter,
    step,
  };
}

export function onStoryCombatWin(state, storyMeta) {
  if (!state || !storyMeta || !storyMeta.chapterId) return null;
  ensureV2State(state);
  const chapter = MAIN_STORY_CHAPTERS.find((c) => c.id === storyMeta.chapterId);
  if (!chapter) return null;
  const step = chapter.steps[Number(storyMeta.stepIdx)] || chapter.steps[chapter.steps.length - 1];
  const gained = applyStoryReward(state, step.victoryReward);
  if (!state.story.completedChapters.includes(chapter.id)) {
    state.story.completedChapters.push(chapter.id);
  }
  if (Number(state.story.chapterIdx) === Number(storyMeta.chapterIdx)) {
    state.story.chapterIdx = Number(storyMeta.chapterIdx) + 1;
    state.story.stepIdx = 0;
  }
  addChronicle(state, '主线', `完成「${chapter.title}」：${step.victoryText}`);
  return {
    chapterTitle: chapter.title,
    text: step.victoryText,
    gained,
  };
}

export const REGION_BOSS_COOLDOWN_DAYS = 30;

export function setRegionBossCooldown(state, regionId, days = REGION_BOSS_COOLDOWN_DAYS) {
  if (!state || !regionId) return 0;
  if (!state.world || typeof state.world !== 'object') state.world = {};
  if (!state.world.regionBossCooldowns || typeof state.world.regionBossCooldowns !== 'object' || Array.isArray(state.world.regionBossCooldowns)) {
    state.world.regionBossCooldowns = {};
  }
  const nowDays = Math.max(0, Number(state.clock && state.clock.totalDays) || 0);
  const readyDay = nowDays + Math.max(0, Math.round(Number(days) || 0));
  state.world.regionBossCooldowns[regionId] = readyDay;
  return readyDay;
}

export function getRegionBossInfo(state, regionId) {
  const cfg = REGION_BOSS_MAP[regionId];
  if (!cfg) return null;
  const enemy = ENEMIES.find((e) => e.id === cfg.enemyId);
  if (!enemy) return null;
  const mat = cfg.matId ? getItemById(cfg.matId) : null;
  const defeated = Array.isArray(state && state.world && state.world.bossesDefeated)
    && state.world.bossesDefeated.includes(enemy.id);
  const nowDays = Math.max(0, Number(state && state.clock && state.clock.totalDays) || 0);
  const cdMap = (state && state.world && state.world.regionBossCooldowns) || {};
  const readyDay = Math.max(0, Number(cdMap[regionId]) || 0);
  const cooldownDaysLeft = Math.max(0, Math.ceil(readyDay - nowDays));
  return {
    regionId,
    siteId: cfg.siteId,
    enemy,
    matId: cfg.matId,
    matName: mat ? mat.name : '',
    recommendedRealm: cfg.recommendedRealm,
    defeated,
    cooldownDaysLeft,
    onCooldown: cooldownDaysLeft > 0,
    cooldownTotalDays: REGION_BOSS_COOLDOWN_DAYS,
  };
}
