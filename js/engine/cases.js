import { HEISHAN_CASES, getCaseById } from '../data/cases.js';
import { ENEMIES } from '../data/enemies.js';
import { REGIONS } from '../data/world.js';
import {
  ensureV2State,
  addChronicle,
  addItem,
  getDateLabel,
  computeDerivedStats,
  clampPlayerVitals,
} from './state.js';

function cloneData(data) {
  return JSON.parse(JSON.stringify(data));
}

function getRegionName(regionId) {
  const region = REGIONS.find((row) => row.id === regionId);
  return region ? region.name : regionId;
}

function ensureProgress(state, caseId) {
  const cases = state.cases;
  if (!cases.progress[caseId] || typeof cases.progress[caseId] !== 'object') {
    cases.progress[caseId] = { stepIdx: 0, awaitingClose: false };
  }
  const progress = cases.progress[caseId];
  if (typeof progress.stepIdx !== 'number' || !Number.isFinite(progress.stepIdx)) progress.stepIdx = 0;
  progress.stepIdx = Math.max(0, Math.floor(progress.stepIdx));
  if (typeof progress.awaitingClose !== 'boolean') progress.awaitingClose = Boolean(progress.awaitingClose);
  return progress;
}

export function getAvailableCases(state) {
  if (!state || !state.player) return [];
  ensureV2State(state);
  const cases = state.cases;
  const completed = new Set(cases.completed || []);
  const completedCount = completed.size;

  return HEISHAN_CASES.map((caseData) => {
    const totalSteps = Array.isArray(caseData.steps) ? caseData.steps.length : 0;
    const need = Math.max(0, Number(caseData.unlockAfterCompleted) || 0);
    const unlocked = completedCount >= need;
    let status = 'available';
    if (completed.has(caseData.id)) status = 'completed';
    else if (cases.activeId === caseData.id) status = 'active';
    else if (!unlocked) status = 'locked';

    const progress = cases.progress[caseData.id] || { stepIdx: 0, awaitingClose: false };
    return {
      ...caseData,
      status,
      isActive: status === 'active',
      isCompleted: status === 'completed',
      isLocked: status === 'locked',
      unlocked,
      progress,
      stepIdx: Math.min(totalSteps, Math.max(0, Number(progress.stepIdx) || 0)),
      totalSteps,
      unlockRemaining: Math.max(0, need - completedCount),
      minRealm: Number(caseData.minRealm) || 0,
    };
  });
}

export function acceptCase(state, caseId) {
  if (!state || !state.player) return { ok: false, msg: '没有可用的角色存档。' };
  ensureV2State(state);
  const caseData = getCaseById(caseId);
  if (!caseData) return { ok: false, msg: '案卷架上没有这一桩。' };
  const cases = state.cases;
  if (cases.completed.includes(caseId)) {
    return { ok: false, msg: `「${caseData.shortTitle}」已经结了，这本卷宗合上了。` };
  }
  const completedCount = new Set(cases.completed || []).size;
  const need = Math.max(0, Number(caseData.unlockAfterCompleted) || 0);
  if (completedCount < need) {
    return {
      ok: false,
      msg: `手上还差${need - completedCount}桩结案，「${caseData.shortTitle}」这卷才翻得开。`,
      unlockRemaining: need - completedCount,
    };
  }

  const prev = cases.activeId;
  cases.activeId = caseId;
  const progress = ensureProgress(state, caseId);
  let msg = `接下了「${caseData.shortTitle}」，把它压在案头。`;
  if (prev && prev !== caseId) {
    const prevData = getCaseById(prev);
    msg = `案头换成了「${caseData.shortTitle}」，${prevData ? `「${prevData.shortTitle}」先收进抽屉，` : ''}已查出的线索都留着。`;
  } else if (prev === caseId) {
    msg = `「${caseData.shortTitle}」本来就压在案头。`;
  }
  if (prev !== caseId) {
    addChronicle(state, '案卷', `${state.player.name}翻开黑山案卷「${caseData.title}」。`);
  }
  return { ok: true, msg, caseId, caseData, progress };
}

export function getActiveCaseStep(state) {
  if (!state || !state.player) return null;
  ensureV2State(state);
  const cases = state.cases;
  if (!cases.activeId) return null;
  const caseData = getCaseById(cases.activeId);
  if (!caseData) return null;
  const progress = ensureProgress(state, cases.activeId);
  const steps = Array.isArray(caseData.steps) ? caseData.steps : [];
  const readyToClose = Boolean(progress.awaitingClose) || progress.stepIdx >= steps.length;
  const step = readyToClose ? null : (steps[progress.stepIdx] || null);
  return { caseData, progress, step, readyToClose };
}

export function advanceActiveCase(state) {
  if (!state || !state.player) return { ok: false, msg: '没有可用的角色存档。' };
  ensureV2State(state);
  const cases = state.cases;
  if (!cases.activeId) {
    return { ok: false, msg: '手上没有在办的案卷，先去宗门案卷架上接一桩。' };
  }
  const caseData = getCaseById(cases.activeId);
  if (!caseData) return { ok: false, msg: '这桩案卷的卷宗受潮糊了字。' };
  const progress = ensureProgress(state, cases.activeId);
  const steps = Array.isArray(caseData.steps) ? caseData.steps : [];

  if (progress.awaitingClose || progress.stepIdx >= steps.length) {
    return {
      ok: false,
      readyToClose: true,
      msg: `「${caseData.shortTitle}」已经查到末了一步，该去落印结案。`,
      caseData,
      progress,
    };
  }

  const step = steps[progress.stepIdx];
  const player = state.player;
  if (player.regionId !== step.regionId) {
    const regionName = getRegionName(step.regionId);
    return {
      ok: false,
      needRegion: step.regionId,
      msg: `这一步得先赶到${regionName}，人不在那边。`,
      step,
      caseData,
      progress,
    };
  }

  const costMoney = Math.max(0, Number(step.costMoney) || 0);
  if ((Number(player.money) || 0) < costMoney) {
    return {
      ok: false,
      msg: `这一步跑下来要${costMoney}文打点，钱袋不够。`,
      step,
      caseData,
      progress,
    };
  }

  if (step.combatEnemyId && progress.combatWonStep !== step.idx) {
    const template = ENEMIES.find((enemy) => enemy && enemy.id === step.combatEnemyId);
    if (!template) {
      return { ok: false, msg: '这一战的对手不在名册里，案卷像是写漏了。', step, caseData, progress };
    }
    const enemy = cloneData(template);
    enemy.caseId = caseData.id;
    enemy.caseStepIdx = step.idx;
    return {
      ok: true,
      needCombat: true,
      enemy,
      step,
      caseId: caseData.id,
      caseStepIdx: step.idx,
      combatOpts: { kind: 'case', caseId: caseData.id, caseStepIdx: step.idx },
      msg: step.narrative || `该动手了。`,
      caseData,
      progress,
    };
  }

  if (costMoney > 0) player.money = Math.max(0, (Number(player.money) || 0) - costMoney);
  const derived = computeDerivedStats(state);
  const reward = {
    exp: Math.max(0, Math.round((Number(step.rewardExp) || 0) * (Number(derived.expMul) || 1))),
    money: Math.max(0, Number(step.rewardMoney) || 0),
    shards: Math.max(0, Number(step.rewardShards) || 0),
    items: [],
  };
  if (reward.exp) player.exp = (Number(player.exp) || 0) + reward.exp;
  if (reward.money) player.money = (Number(player.money) || 0) + reward.money;
  if (reward.shards) player.shards = (Number(player.shards) || 0) + reward.shards;
  for (const entry of step.rewardItems || []) {
    if (!entry || !entry.id) continue;
    const qty = Math.max(1, Number(entry.qty) || 1);
    if (addItem(state, entry.id, qty)) reward.items.push({ id: entry.id, qty });
  }

  if (!Array.isArray(cases.testimonyLog)) cases.testimonyLog = [];
  cases.testimonyLog.push({
    caseId: caseData.id,
    caseTitle: caseData.shortTitle || caseData.title,
    stepIdx: step.idx,
    regionId: step.regionId,
    clue: step.clueEntry || '',
    dateLabel: getDateLabel(state.clock),
  });
  if (cases.testimonyLog.length > 80) cases.testimonyLog.shift();

  progress.stepIdx += 1;
  const finished = progress.stepIdx >= steps.length;
  if (finished) progress.awaitingClose = true;
  clampPlayerVitals(state);
  addChronicle(
    state,
    '案卷',
    `「${caseData.shortTitle}」查清一步：${step.clueEntry || step.buttonLabel}`,
  );

  const nextStep = finished ? null : steps[progress.stepIdx];
  const msg = finished
    ? `「${caseData.shortTitle}」查到末了一步，只等落印结案。`
    : `${step.clueEntry || ''} 案头记下这一笔，下一步该往${getRegionName(nextStep.regionId)}去了。`;
  return {
    ok: true,
    needCombat: false,
    caseId: caseData.id,
    caseData,
    step,
    clue: step.clueEntry || '',
    reward,
    progress,
    stepIdx: progress.stepIdx,
    readyToClose: finished,
    done: finished,
    msg,
  };
}

export function recordCaseCombatWin(state, caseId, enemyId = null, stepIdx = null) {
  if (!state || !state.player || !caseId) return false;
  ensureV2State(state);
  const cases = state.cases;
  if (cases.activeId !== caseId) return false;
  const caseData = getCaseById(caseId);
  if (!caseData) return false;
  const progress = ensureProgress(state, caseId);
  const steps = Array.isArray(caseData.steps) ? caseData.steps : [];
  const idx = stepIdx !== null && stepIdx !== undefined ? Number(stepIdx) : progress.stepIdx;
  const step = steps[idx];
  if (!step) return false;
  if (enemyId && step.combatEnemyId && step.combatEnemyId !== enemyId) return false;
  progress.combatWonStep = idx;
  return true;
}

export function closeActiveCase(state, choiceMode = 'public_close') {
  if (!state || !state.player) return { ok: false, msg: '没有可用的角色存档。' };
  ensureV2State(state);
  const cases = state.cases;
  if (!cases.activeId) return { ok: false, msg: '手上没有在办的案卷。' };
  const caseData = getCaseById(cases.activeId);
  if (!caseData) return { ok: false, msg: '这桩案卷的卷宗受潮糊了字。' };
  const progress = ensureProgress(state, cases.activeId);
  const steps = Array.isArray(caseData.steps) ? caseData.steps : [];
  if (!progress.awaitingClose && progress.stepIdx < steps.length) {
    return { ok: false, msg: '案子还没查到末了一步，落印也压不住事。', progress, caseData };
  }

  const mode = choiceMode === 'shadow_close' ? 'shadow_close' : 'public_close';
  const closure = caseData.closures ? caseData.closures[mode] : null;
  if (!closure) return { ok: false, msg: '这一桩没有这种结法。', caseData, progress };

  const player = state.player;
  const reward = {
    reputation: Number(closure.rewardReputation) || 0,
    money: Number(closure.rewardMoney) || 0,
    shards: Number(closure.rewardShards) || 0,
    items: [],
    debtDelta: Number(closure.debtDelta) || 0,
  };
  if (reward.reputation) player.reputation = (Number(player.reputation) || 0) + reward.reputation;
  if (reward.money) player.money = (Number(player.money) || 0) + reward.money;
  if (reward.shards) player.shards = (Number(player.shards) || 0) + reward.shards;
  if (reward.debtDelta) player.debt = Math.max(0, (Number(player.debt) || 0) + reward.debtDelta);
  for (const entry of closure.rewardItems || []) {
    if (!entry || !entry.id) continue;
    const qty = Math.max(1, Number(entry.qty) || 1);
    if (addItem(state, entry.id, qty)) reward.items.push({ id: entry.id, qty });
  }

  if (!Array.isArray(cases.completed)) cases.completed = [];
  if (!cases.completed.includes(caseData.id)) cases.completed.push(caseData.id);
  progress.awaitingClose = false;
  progress.closed = true;
  progress.closedMode = mode;
  progress.stepIdx = steps.length;
  cases.activeId = null;
  clampPlayerVitals(state);
  addChronicle(state, '案卷', closure.outcomeText || `「${caseData.title}」结了案。`);

  return {
    ok: true,
    caseId: caseData.id,
    choiceMode: mode,
    label: closure.label,
    outcomeText: closure.outcomeText || '',
    reward,
    msg: closure.outcomeText || `「${caseData.title}」结了案。`,
    completed: cases.completed.slice(),
  };
}
