import { REGIONS, SECTS, getRegionSite } from '../data/world.js';
import { getItemById, getSkillById } from '../data/items-skills.js';
import {
  CAVE_ARRAY_LEVELS,
  getSeedById,
  getRecipeById,
} from '../data/affixes.js';
import {
  ensureV2State,
  clampPlayerVitals,
  addChronicle,
  addItem,
  removeItem,
  getItemQty,
  rollSkillAffix,
} from './state.js';
import { consumeDays } from './world-sim.js';

export const PLOT_UNLOCK_COSTS = [40, 80, 140];
export const FURNACE_COST = 90;

const UNBUILT_ARRAY = {
  level: 0,
  name: '未布阵',
  expMul: 1,
  monthlyRegenBonus: 0,
  rareAffixBonus: 0,
  desc: '洞里光秃秃的还没埋灵石阵基，打坐只能靠自己硬吸灵气。',
};

function findArrayLevel(level) {
  const num = Number(level) || 0;
  if (num <= 0) return UNBUILT_ARRAY;
  return CAVE_ARRAY_LEVELS.find((row) => row.level === num) || UNBUILT_ARRAY;
}

function getRegionObj(regionId) {
  return REGIONS.find((r) => r.id === regionId) || REGIONS[0];
}

function getSafeSiteForRegion(regionId) {
  const reg = getRegionObj(regionId);
  if (!reg || !Array.isArray(reg.sites) || reg.sites.length === 0) return null;
  return reg.sites.find((s) => s && s.isSafe) || reg.sites[0];
}

export function isPlayerAtCave(state) {
  ensureV2State(state);
  const cave = state.cave || {};
  const player = state.player || {};
  const owned = Boolean(cave.owned);
  const curReg = getRegionObj(player.regionId);
  if (!owned) {
    return {
      owned: false,
      atCave: true,
      caveRegionId: null,
      caveRegionName: '',
      currentRegionId: curReg ? curReg.id : (player.regionId || 'yongning'),
      currentRegionName: curReg ? curReg.name : '',
    };
  }
  const caveRegionId = cave.regionId || (player.regionId || 'yongning');
  const caveReg = getRegionObj(caveRegionId);
  return {
    owned: true,
    atCave: player.regionId === caveRegionId,
    caveRegionId,
    caveRegionName: caveReg ? caveReg.name : caveRegionId,
    currentRegionId: curReg ? curReg.id : (player.regionId || 'yongning'),
    currentRegionName: curReg ? curReg.name : '',
  };
}

function guardAtCave(state) {
  const loc = isPlayerAtCave(state);
  if (loc.owned && !loc.atCave) {
    return {
      ok: false,
      awayFromCave: true,
      msg: `洞府远在【${loc.caveRegionName}】，须先赶回或传送回洞府再行操持。`,
    };
  }
  return null;
}

export function getCaveRecallCost(state) {
  const realmIdx = Math.max(0, Number(state && state.player && state.player.realmIdx) || 0);
  if (realmIdx <= 1) return 25;
  if (realmIdx <= 3) return 20;
  if (realmIdx <= 5) return 15;
  return 10;
}

export function teleportToCaveByTalisman(state) {
  ensureV2State(state);
  const player = state.player;
  const loc = isPlayerAtCave(state);
  if (!loc.owned || !loc.caveRegionId) return { ok: false, msg: '名下还没有洞府，用不上归府符。' };
  if (loc.atCave) return { ok: false, msg: `人已经在【${loc.caveRegionName}】洞府附近了。` };
  if (getItemQty(state, 'cave_return_talisman') < 1) {
    return { ok: false, msg: '背囊里没有「缩地归府符」，可在坊市购买或宗门藏经阁兑换。' };
  }
  removeItem(state, 'cave_return_talisman', 1);
  player.regionId = loc.caveRegionId;
  const site = getSafeSiteForRegion(loc.caveRegionId) || getRegionSite(loc.caveRegionId);
  if (site) player.siteId = site.id;
  const msg = `捏碎「缩地归府符」，瞬息挪回【${loc.caveRegionName}】的${state.cave.name || '自家洞府'}。`;
  addChronicle(state, '洞府', `${player.name}${msg}`);
  return { ok: true, method: 'talisman', regionId: loc.caveRegionId, msg };
}

export function teleportToCaveByArt(state) {
  ensureV2State(state);
  const player = state.player;
  const loc = isPlayerAtCave(state);
  if (!loc.owned || !loc.caveRegionId) return { ok: false, msg: '名下还没有洞府，无处可归。' };
  if (player.caveRecallLearned !== true) {
    return { ok: false, msg: '尚未习得「归府缩地术」，可晋升宗门内门、藏经阁兑换秘卷或金丹期在洞府参悟。' };
  }
  if (loc.atCave) return { ok: false, msg: `人已经在【${loc.caveRegionName}】洞府附近了。` };
  const mpCost = getCaveRecallCost(state);
  if ((Number(player.mp) || 0) < mpCost) {
    return { ok: false, needMp: true, mpCost, msg: `施展「归府缩地术」需${mpCost}点灵力，当前仅${Math.floor(Number(player.mp) || 0)}点。` };
  }
  player.mp = Math.max(0, (Number(player.mp) || 0) - mpCost);
  clampPlayerVitals(state);
  player.regionId = loc.caveRegionId;
  const site = getSafeSiteForRegion(loc.caveRegionId) || getRegionSite(loc.caveRegionId);
  if (site) player.siteId = site.id;
  const msg = `催动「归府缩地术」（耗${mpCost}灵力），瞬息回到【${loc.caveRegionName}】的${state.cave.name || '自家洞府'}。`;
  addChronicle(state, '洞府', `${player.name}${msg}`);
  return { ok: true, method: 'art', mpCost, regionId: loc.caveRegionId, msg };
}

export function comprehendCaveRecallArt(state) {
  ensureV2State(state);
  const player = state.player;
  if (player.caveRecallLearned === true) return { ok: false, msg: '已经习得「归府缩地术」。' };
  const guard = guardAtCave(state);
  if (guard) return guard;
  if (!state.cave.owned) return { ok: false, msg: '先置办自家洞府，再定下缩地印记。' };
  if ((Number(player.realmIdx) || 0) < 2) return { ok: false, msg: '自行参悟缩地印记需金丹初期修为；更早想学可升至宗门内门或在藏经阁兑换秘卷。' };
  if ((Number(player.shards) || 0) < 1) return { ok: false, msg: '参悟缩地印记需1片碎箓。' };
  player.shards -= 1;
  player.caveRecallLearned = true;
  const msg = `在${state.cave.name || '洞府'}立下灵印，耗1片碎箓悟出「归府缩地术」，此后可耗灵力跨州瞬回洞府。`;
  addChronicle(state, '洞府', `${player.name}${msg}`);
  return { ok: true, msg };
}

export function getCaveArrayInfo(state) {
  ensureV2State(state);
  const cave = state.cave;
  const player = state.player || {};
  const owned = Boolean(cave.owned);
  const loc = isPlayerAtCave(state);
  const current = owned ? findArrayLevel(cave.arrayLevel) : UNBUILT_ARRAY;
  const next = owned
    ? (current.level <= 0
      ? CAVE_ARRAY_LEVELS[0]
      : (CAVE_ARRAY_LEVELS.find((row) => row.level === current.level + 1) || null))
    : null;
  const caveName = owned
    ? (cave.name || '荒山石洞')
    : (player.isMortal === true ? '城郊破屋' : (player.sectId ? '外门厢房' : '城郊破屋'));
  const plotsUnlocked = owned ? Math.max(0, Math.min(3, Number(cave.plotsUnlocked) || 0)) : 0;
  const nextPlotCost = plotsUnlocked < 3 ? PLOT_UNLOCK_COSTS[plotsUnlocked] : 0;
  return {
    owned,
    caveName,
    regionId: loc.caveRegionId,
    regionName: loc.caveRegionName,
    atCave: loc.atCave,
    source: cave.source || 'none',
    plotsUnlocked,
    hasFurnace: owned && Boolean(cave.hasFurnace),
    nextPlotCost,
    furnaceCost: FURNACE_COST,
    level: current.level,
    name: current.name,
    expMul: current.expMul,
    monthlyRegenBonus: current.monthlyRegenBonus,
    rareAffixBonus: current.rareAffixBonus,
    desc: current.desc,
    maxLevel: CAVE_ARRAY_LEVELS.length,
    isMax: owned && !next,
    nextLevel: next ? next.level : null,
    nextName: next ? next.name : null,
    nextCostMoney: next ? next.costMoney : 0,
    nextCostShards: next ? next.costShards : 0,
    nextExpMul: next ? next.expMul : null,
    nextMonthlyRegenBonus: next ? next.monthlyRegenBonus : null,
    nextRareAffixBonus: next ? next.rareAffixBonus : null,
    nextDesc: next ? next.desc : '',
    next: next
      ? {
        level: next.level,
        name: next.name,
        costMoney: next.costMoney,
        costShards: next.costShards,
        expMul: next.expMul,
        monthlyRegenBonus: next.monthlyRegenBonus,
        rareAffixBonus: next.rareAffixBonus,
        desc: next.desc,
      }
      : null,
    plots: cave.plots,
    alchemyCount: cave.alchemyCount,
    comprehendCount: cave.comprehendCount,
  };
}

export function getCaveAcquireOptions(state) {
  ensureV2State(state);
  const player = state.player || {};
  const money = Number(player.money) || 0;
  const shards = Number(player.shards) || 0;
  const hasSect = Boolean(player.sectId);
  const sectRank = Number(player.sectRank) || 0;
  const sectContrib = Number(player.sectContrib) || 0;
  const isMortal = player.isMortal === true;
  const realmIdx = Number(player.realmIdx) || 0;
  const curReg = getRegionObj(player.regionId);
  const sectObj = hasSect ? SECTS.find((s) => s.id === player.sectId) : null;
  const sectReg = sectObj ? getRegionObj(sectObj.regionId) : null;

  return [
    {
      id: 'buy',
      name: '盘下荒山石洞',
      costText: '180文 · 碎箓1片',
      available: !isMortal && money >= 180 && shards >= 1,
      desc: `在当前【${curReg.name}】买处清净山洞，得个毛坯石洞。聚灵阵、药田和丹炉都要自己慢慢置办。`,
      reason: isMortal
        ? '先引气入道再买洞府。'
        : (money < 180 ? `钱袋还差${180 - money}文。` : (shards < 1 ? '还缺1片碎箓立契。' : '')),
    },
    {
      id: 'sect',
      name: '向宗门申领洞府',
      costText: sectRank >= 1 ? '内门免费申领' : '需内门身份 或 40宗门贡献',
      available: !isMortal && hasSect && (sectRank >= 1 || sectContrib >= 40),
      desc: `在宗门驻地${sectReg ? `【${sectReg.name}】` : ''}登记一间山门洞府，自带一块已经翻松的药田。`,
      reason: !hasSect
        ? '还没拜入宗门。'
        : ((sectRank < 1 && sectContrib < 40) ? `外门申领需40点贡献（现有${sectContrib}点），或晋升内门。` : ''),
    },
    {
      id: 'claim',
      name: '筑基清场占无主旧洞',
      costText: '需筑基期 · 碎箓2片 · 3天',
      available: !isMortal && realmIdx >= 1 && shards >= 2,
      desc: `抹掉当前【${curReg.name}】荒山旧洞里残余的禁制，直接搬进去占下一处，带一块荒药田。`,
      reason: realmIdx < 1
        ? '境界不到筑基，破不开旧洞残禁。'
        : (shards < 2 ? `还缺${2 - shards}片碎箓破禁。` : ''),
    },
  ];
}

export function acquireCave(state, method) {
  ensureV2State(state);
  const player = state.player;
  if (state.cave.owned) return { ok: false, msg: '名下已经有洞府了。' };
  const opts = getCaveAcquireOptions(state);
  const opt = opts.find((row) => row.id === method);
  if (!opt) return { ok: false, msg: '没有这种置办洞府的法子。' };
  if (!opt.available) return { ok: false, msg: opt.reason || '条件还不够。' };

  if (method === 'buy') {
    player.money -= 180;
    player.shards -= 1;
    state.cave.owned = true;
    state.cave.source = 'bought';
    state.cave.name = '荒山石洞';
    state.cave.regionId = player.regionId || 'yongning';
    state.cave.arrayLevel = 0;
    state.cave.plotsUnlocked = 0;
    state.cave.hasFurnace = false;
    const regName = getRegionObj(state.cave.regionId).name;
    addChronicle(state, '洞府', `${player.name}花了180文和1片碎箓，在【${regName}】盘下一处毛坯荒山石洞。`);
    return {
      ok: true,
      msg: `立契交钱，【${regName}】这处荒山石洞归你了。里头光秃秃的，聚灵阵、药田和丹炉都得慢慢添置。`,
      info: getCaveArrayInfo(state),
    };
  }
  if (method === 'sect') {
    if ((Number(player.sectRank) || 0) < 1) {
      player.sectContrib = Math.max(0, (Number(player.sectContrib) || 0) - 40);
    }
    const sectObj = SECTS.find((s) => s.id === player.sectId);
    state.cave.owned = true;
    state.cave.source = 'sect';
    state.cave.name = '山门洞府';
    state.cave.regionId = (sectObj && sectObj.regionId) || player.regionId || 'yongning';
    state.cave.arrayLevel = 0;
    state.cave.plotsUnlocked = 1;
    state.cave.hasFurnace = false;
    const regName = getRegionObj(state.cave.regionId).name;
    addChronicle(state, '洞府', `${player.name}在【${regName}】宗门登记领下一处山门洞府，带一块开好的药田。`);
    return {
      ok: true,
      msg: `执事发了【${regName}】山门洞府钥匙，里头有一块翻松的药田，阵法和丹炉还得自己置办。`,
      info: getCaveArrayInfo(state),
    };
  }
  player.shards -= 2;
  consumeDays(state, 3);
  state.cave.owned = true;
  state.cave.source = 'claimed';
  state.cave.name = '无主旧洞';
  state.cave.regionId = player.regionId || 'yongning';
  state.cave.arrayLevel = 0;
  state.cave.plotsUnlocked = 1;
  state.cave.hasFurnace = false;
  const regName = getRegionObj(state.cave.regionId).name;
  addChronicle(state, '洞府', `${player.name}花了三天抹掉【${regName}】荒山禁制，占下一处无主旧洞。`);
  return {
    ok: true,
    msg: `残禁总算撬开了，【${regName}】这座无主旧洞往后归你使。扫出满地碎石后，腾出一块勉强能种草的药田。`,
    info: getCaveArrayInfo(state),
  };
}

export function unlockCavePlot(state) {
  ensureV2State(state);
  if (!state.cave.owned) return { ok: false, msg: '还没置办洞府，没地可开。' };
  const guard = guardAtCave(state);
  if (guard) return guard;
  const cur = Math.max(0, Math.min(3, Number(state.cave.plotsUnlocked) || 0));
  if (cur >= 3) return { ok: false, msg: '三块药田全都开垦好了。' };
  const cost = PLOT_UNLOCK_COSTS[cur];
  const player = state.player;
  if ((Number(player.money) || 0) < cost) {
    return { ok: false, msg: `开垦第${cur + 1}块药田要${cost}文，钱袋不够。` };
  }
  player.money -= cost;
  state.cave.plotsUnlocked = cur + 1;
  addChronicle(state, '洞府', `${player.name}花${cost}文开垦了洞府第${cur + 1}块药田。`);
  return {
    ok: true,
    msg: `清出碎石浇透水，第${cur + 1}块药田开好了。`,
    plotsUnlocked: state.cave.plotsUnlocked,
    info: getCaveArrayInfo(state),
  };
}

export function buyCaveFurnace(state) {
  ensureV2State(state);
  if (!state.cave.owned) return { ok: false, msg: '先得有座洞府，不然丹炉没地方搁。' };
  const guard = guardAtCave(state);
  if (guard) return guard;
  if (state.cave.hasFurnace) return { ok: false, msg: '洞里已经支起丹炉了。' };
  const player = state.player;
  if ((Number(player.money) || 0) < FURNACE_COST) {
    return { ok: false, msg: `买座粗铜旧丹炉要${FURNACE_COST}文，钱袋不够。` };
  }
  player.money -= FURNACE_COST;
  state.cave.hasFurnace = true;
  addChronicle(state, '洞府', `${player.name}花${FURNACE_COST}文在洞府支起一座粗铜旧丹炉。`);
  return {
    ok: true,
    msg: '花90文搬回座粗铜旧丹炉，擦掉灰摆稳了，往后能自己开炉炼丹。',
    info: getCaveArrayInfo(state),
  };
}

export function upgradeCaveArray(state) {
  ensureV2State(state);
  if (!state.cave.owned) {
    return { ok: false, msg: '还没置办洞府，没处埋阵基。' };
  }
  const guard = guardAtCave(state);
  if (guard) return guard;
  const info = getCaveArrayInfo(state);
  if (!info.next) {
    return { ok: false, msg: '聚灵阵已经布到洞天聚灵阵，再往上没路了。', info };
  }
  const player = state.player;
  const money = Number(player.money) || 0;
  const shards = Number(player.shards) || 0;
  if (shards < info.nextCostShards) {
    return {
      ok: false,
      msg: `把聚灵阵推到${info.nextName}，还缺${info.nextCostShards - shards}片碎箓。`,
      info,
    };
  }
  if (money < info.nextCostMoney) {
    return {
      ok: false,
      msg: `布${info.nextName}要${info.nextCostMoney}文，钱袋还差${info.nextCostMoney - money}文。`,
      info,
    };
  }
  player.money = money - info.nextCostMoney;
  player.shards = shards - info.nextCostShards;
  state.cave.arrayLevel = info.next.level;
  const nextInfo = getCaveArrayInfo(state);
  addChronicle(
    state,
    '洞府',
    `${player.name}花${info.nextCostMoney}文、${info.nextCostShards}片碎箓，把洞府聚灵阵换成了${info.nextName}。`,
  );
  return {
    ok: true,
    msg: `石阵重新埋好，${info.nextName}成了。洞里的灵气比先前聚得紧。`,
    level: state.cave.arrayLevel,
    info: nextInfo,
  };
}

export function plantHerb(state, plotIdx, seedId) {
  ensureV2State(state);
  if (!state.cave.owned) return { ok: false, msg: '还没置办洞府，没药田可种。' };
  const guard = guardAtCave(state);
  if (guard) return guard;
  const idx = Math.floor(Number(plotIdx));
  if (!(idx >= 0 && idx < 3)) return { ok: false, msg: '药圃最多只有三块地。' };
  if (idx >= (Number(state.cave.plotsUnlocked) || 0)) {
    return { ok: false, msg: `第${idx + 1}块还是荒石地，得先开垦出来。` };
  }
  if (state.cave.plots[idx]) return { ok: false, msg: '这块地已经种着东西了。' };
  const seed = getSeedById(seedId);
  if (!seed) return { ok: false, msg: '没有这种种子。' };
  if (getItemQty(state, seed.id) <= 0) return { ok: false, msg: `背包里没有${seed.name}。` };
  if (!removeItem(state, seed.id, 1)) return { ok: false, msg: `背包里没有${seed.name}。` };
  const plantedDay = Number(state.clock && state.clock.totalDays) || 0;
  const plot = {
    seedId: seed.id,
    plantedDay,
    growDays: seed.growDays,
    remainingDays: seed.growDays,
  };
  state.cave.plots[idx] = plot;
  return {
    ok: true,
    msg: `把${seed.name}按进第${idx + 1}块药田，土浇透了，得等${seed.growDays}天。`,
    plot,
    plotIdx: idx,
  };
}

export function tickCavePlots(state, days) {
  if (!state || !state.player) return [];
  ensureV2State(state);
  const total = Math.max(0, Math.floor(Number(days) || 0));
  if (total <= 0) return [];
  const matured = [];
  state.cave.plots.forEach((plot, idx) => {
    if (!plot || !plot.seedId) return;
    const prev = Number(plot.remainingDays) || 0;
    if (prev <= 0) return;
    plot.remainingDays = Math.max(0, prev - total);
    if (plot.remainingDays === 0) {
      const seed = getSeedById(plot.seedId);
      const seedName = seed ? seed.name : '灵草';
      matured.push({
        plotIdx: idx,
        seedId: plot.seedId,
        seedName,
        msg: `第${idx + 1}块药田的${seedName}熟透了，叶尖挂着一层水珠。`,
      });
    }
  });
  return matured;
}

export function harvestPlot(state, plotIdx) {
  ensureV2State(state);
  const guard = guardAtCave(state);
  if (guard) return guard;
  const idx = Math.floor(Number(plotIdx));
  if (!(idx >= 0 && idx < 3)) return { ok: false, msg: '药圃只有三块地。' };
  const plot = state.cave.plots[idx];
  if (!plot) return { ok: false, msg: '这块地还空着。' };
  const seed = getSeedById(plot.seedId);
  if (!seed) {
    state.cave.plots[idx] = null;
    return { ok: false, msg: '地里的种子认不出来了，只能清掉。' };
  }
  const remain = Math.max(0, Number(plot.remainingDays) || 0);
  if (remain > 0) {
    return { ok: false, msg: `${seed.name}还差${Math.ceil(remain)}天，别急着拔。` };
  }
  let qty = Math.max(1, Number(seed.yieldQty) || 1);
  let bonus = false;
  if (Number(state.cave.arrayLevel) >= 3 && Math.random() < 0.35) {
    qty += 1;
    bonus = true;
  }
  addItem(state, seed.yieldItemId, qty);
  state.cave.plots[idx] = null;
  const item = getItemById(seed.yieldItemId);
  const itemName = item ? item.name : seed.name;
  const msg = bonus
    ? `聚灵阵把地气养得足，这一茬多收了一株：${itemName}×${qty}。`
    : `收下${itemName}×${qty}，第${idx + 1}块地重新翻松了。`;
  return {
    ok: true,
    msg,
    itemId: seed.yieldItemId,
    itemName,
    qty,
    bonus,
    plotIdx: idx,
  };
}

export function brewRecipe(state, recipeId, mode = 'gentle') {
  ensureV2State(state);
  if (!state.cave.owned) return { ok: false, msg: '先得有座洞府，不然丹炉没地方搁。' };
  const guard = guardAtCave(state);
  if (guard) return guard;
  if (!state.cave.hasFurnace) return { ok: false, msg: '洞里还没置办丹炉，开不了炉。' };
  const recipe = getRecipeById(recipeId);
  if (!recipe) return { ok: false, msg: '丹方架上没有这一张。' };
  const brewMode = mode === 'fierce' ? 'fierce' : 'gentle';
  const player = state.player;
  const cave = state.cave;
  const arrayLevel = Number(cave.arrayLevel) || 1;

  if ((Number(player.money) || 0) < Number(recipe.costMoney || 0)) {
    return { ok: false, msg: `开这一炉要${recipe.costMoney}文炭火钱，钱袋不够。` };
  }
  for (const ing of recipe.ingredients || []) {
    const need = Math.max(1, Number(ing.qty) || 1);
    const have = getItemQty(state, ing.id);
    if (have < need) {
      const item = getItemById(ing.id);
      return { ok: false, msg: `还缺${need - have}份${item ? item.name : ing.id}。` };
    }
  }
  const shardCost = brewMode === 'fierce' ? Math.max(0, Number(recipe.fierceBonusShards) || 0) : 0;
  if (shardCost > 0 && (Number(player.shards) || 0) < shardCost) {
    return { ok: false, msg: `猛火添箓要${shardCost}片碎箓，手上不够。` };
  }

  for (const ing of recipe.ingredients || []) {
    removeItem(state, ing.id, Math.max(1, Number(ing.qty) || 1));
  }
  player.money = Math.max(0, (Number(player.money) || 0) - Number(recipe.costMoney || 0));
  if (shardCost > 0) player.shards = Math.max(0, (Number(player.shards) || 0) - shardCost);

  let rate = Number(recipe.baseSuccess || 0.7) + arrayLevel * 0.04;
  if (brewMode === 'fierce') rate -= 0.08;
  rate = Math.max(0.05, Math.min(0.96, rate));

  cave.alchemyCount = (Number(cave.alchemyCount) || 0) + 1;
  const success = Math.random() < rate;
  const outItem = getItemById(recipe.outItemId);
  const outName = outItem ? outItem.name : recipe.name;
  let qty = 0;
  let double = false;

  if (success) {
    qty = Math.max(1, Number(recipe.outQty) || 1);
    if (brewMode === 'fierce' && Math.random() < 0.55) {
      qty *= 2;
      double = true;
    }
    addItem(state, recipe.outItemId, qty);
  } else {
    addItem(state, 'herb_qinglu', 1);
  }

  const timeResult = consumeDays(state, 2) || {};
  const matured = Array.isArray(timeResult.matured) ? timeResult.matured : [];
  const rolledMonth = Number(timeResult.rolledMonth) || 0;
  const monthEvents = Array.isArray(timeResult.monthEvents) ? timeResult.monthEvents : [];

  let msg = '';
  if (success) {
    msg = double
      ? `猛火催得急，炉盖一掀，药香扑了满屋：${outName}成了双份，共${qty}份。`
      : `${brewMode === 'fierce' ? '猛火' : '文火'}守了两天，开炉见${outName}×${qty}。`;
    addChronicle(state, '洞府', `${player.name}在洞府开炉，炼出${outName}×${qty}。`);
  } else {
    msg = brewMode === 'fierce'
      ? '火候窜得太猛，炉里只余一撮焦灰，刮下半份青露草渣回用。'
      : '火候没压住，药性散了大半，好在还剩一点青露草渣能回用。';
  }

  return {
    ok: true,
    success,
    double,
    mode: brewMode,
    msg,
    itemId: recipe.outItemId,
    itemName: outName,
    qty,
    rate,
    days: 2,
    rolledMonth,
    monthEvents,
    matured,
  };
}

export function comprehendSkill(state, skillId, lockedAffixId = null, payMode = 'shards') {
  ensureV2State(state);
  const guard = guardAtCave(state);
  if (guard) return guard;
  const player = state.player;
  const skill = getSkillById(skillId);
  if (!skill) return { ok: false, msg: '没有这门功法。' };
  if (!Array.isArray(player.learnedSkills) || !player.learnedSkills.includes(skillId)) {
    return { ok: false, msg: `还没学会${skill.name}，无从参悟。` };
  }
  if (!player.skillAffixes || typeof player.skillAffixes !== 'object') player.skillAffixes = {};
  const current = Array.isArray(player.skillAffixes[skillId]) ? player.skillAffixes[skillId].slice() : [];
  const lockId = lockedAffixId || null;
  if (lockId && !current.includes(lockId)) {
    return { ok: false, msg: '要锁的那条词条已经不在功法上了。' };
  }

  const useMoney = payMode === 'money';
  const costMoney = useMoney ? (lockId ? 120 : 60) : 0;
  const costShards = useMoney ? 0 : (lockId ? 2 : 1);
  if (useMoney && (Number(player.money) || 0) < costMoney) {
    return { ok: false, msg: `参悟一页要${costMoney}文，钱袋不够。` };
  }
  if (!useMoney && (Number(player.shards) || 0) < costShards) {
    return { ok: false, msg: `参悟一页要${costShards}片碎箓，手上不够。` };
  }

  const arrayInfo = getCaveArrayInfo(state);
  const rareBonus = Number(arrayInfo.rareAffixBonus) || 0;

  let nextList = current.slice(0, 3);
  let kept = [];
  let replaced = null;
  if (lockId) {
    kept = [lockId];
    const others = nextList.filter((id) => id !== lockId);
    if (others.length > 0) {
      replaced = others[0];
      nextList = nextList.filter((id) => id !== replaced);
    }
  } else if (nextList.length >= 3) {
    replaced = nextList[0];
    nextList = nextList.slice(1);
  }

  const excludeIds = Array.from(new Set([...current, ...kept]));
  const affix = rollSkillAffix(skill, excludeIds, rareBonus);
  if (!affix) {
    return { ok: false, msg: '这门功法上的词条已经排满，暂时参不出新变化。' };
  }
  nextList = [...nextList, affix.id].slice(0, 3);

  if (useMoney) player.money = Math.max(0, (Number(player.money) || 0) - costMoney);
  else player.shards = Math.max(0, (Number(player.shards) || 0) - costShards);
  player.skillAffixes[skillId] = nextList;
  state.cave.comprehendCount = (Number(state.cave.comprehendCount) || 0) + 1;

  const payText = useMoney ? `${costMoney}文` : `${costShards}片碎箓`;
  const lockedKept = Boolean(lockId && nextList.includes(lockId));
  const msg = `${player.name}对着${skill.name}的册页参悟半日，花了${payText}，摹出一式新变化「${affix.name}」。`;
  addChronicle(
    state,
    '洞府',
    `${player.name}花${payText}参悟${skill.name}，摹出词条「${affix.name}」。`,
  );

  return {
    ok: true,
    msg,
    added: affix,
    addedAffix: affix,
    affixes: nextList,
    affixIds: nextList,
    lockedKept,
    lockedAffixId: lockId,
    replaced,
    costMoney,
    costShards,
  };
}
