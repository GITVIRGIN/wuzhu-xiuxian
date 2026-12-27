import { SECTS, ROOTS, INNATE_FATES, REALMS } from '../data/world.js';
import { getItemById, getSkillById } from '../data/items-skills.js';
import {
  addChronicle,
  addItem,
  clampPlayerVitals,
  computeInnateFateSynergies,
  ensureV2State,
  grantSectRankManuals,
  learnSkill,
} from './state.js';

export const SECT_MATCH_LINEAGES = {
  kunlun: ['sword'],
  heishan: ['ghost'],
  longgong: ['water'],
  qintian: ['thunder', 'talisman'],
};

const SECT_HONOR_TITLES = {
  kunlun: '真传圣子 · 剑炉首座',
  heishan: '真传圣子 · 见证首座',
  longgong: '真传圣子 · 水契少主',
  qintian: '真传圣子 · 监正亲传',
};

const SECT_TIER_GEAR = {
  kunlun: { 1: 'qingfeng_blade', 2: 'chijin_sword', 3: 'kunlun_feijian' },
  heishan: { 1: 'jianzheng_book', 2: 'heishan_lamp', 3: 'xuanan_mantle' },
  longgong: { 1: 'shuiqi_scroll', 2: 'longlin_jia', 3: 'donghai_trident' },
  qintian: { 1: 'leimu_staff_blue', 2: 'leiyin_broken', 3: 'zixiao_sword' },
};

const SECT_TIER_SKILLS = {
  kunlun: {
    1: ['sword_yangqi', 'sword_duanzhang'],
    2: ['kunlun_zhenchuan_jue', 'sword_canyun_heavy'],
    3: ['kunlun_zhenchuan_jue', 'sword_chijin'],
  },
  heishan: {
    1: ['ghost_breath', 'ghost_claw'],
    2: ['heishan_zhenchuan_jue', 'ghost_yinfeng_step'],
    3: ['heishan_zhenchuan_jue', 'ghost_roster'],
  },
  longgong: {
    1: ['water_jingshui', 'water_bind'],
    2: ['longgong_zhenchuan_jue', 'water_huixi'],
    3: ['longgong_zhenchuan_jue', 'water_yanzhang'],
  },
  qintian: {
    1: ['thunder_whip'],
    2: ['thunder_yanmai', 'thunder_shunlei_step'],
    3: ['thunder_yanmai', 'thunder_ledger'],
  },
};

const SECT_TIER_RESOURCES = {
  0: { money: 0, shards: 0, itemId: null, itemQty: 0, contrib: 0, affinity: 0, stipendMul: 1 },
  1: { money: 80, shards: 0, itemId: 'juqi_san', itemQty: 1, contrib: 25, affinity: 8, stipendMul: 1.05 },
  2: { money: 200, shards: 2, itemId: 'juqi_san', itemQty: 2, contrib: 60, affinity: 15, stipendMul: 1.15 },
  3: { money: 400, shards: 4, itemId: 'peiyuan_dan', itemQty: 2, contrib: 120, affinity: 25, stipendMul: 1.35 },
};

const RANK_CLASS_LABELS = ['外门弟子', '内门弟子', '真传弟子', '真传圣子'];

export const SECT_TALENT_TIERS = [
  {
    rank: 3,
    tierCode: 'jiashang',
    tierLabel: '绝世天骄（甲上）',
    shortLabel: '绝世天骄',
    stipendMul: 1.35,
    condSummary: '契合超级联动（如绝世剑灵根）/ 三红逆天命 / 主修灵根≥40 / 达炼虚境',
    perksSummary: '直授本门最高位与圣子名号、月俸×1.35、紫品心法+本门绝技、橙品镇派法宝、宗门圣子洞府（聚灵阵Lv2+双灵圃+丹炉）、400文+4碎箓+培元丹×2+120贡献、掌门好感+25',
  },
  {
    rank: 2,
    tierCode: 'jia',
    tierLabel: '上等奇才（甲等）',
    shortLabel: '上等奇才',
    stipendMul: 1.15,
    condSummary: '非本门超级联动 / 契合三联动 / 任一红气运 / 主修灵根≥24 / 总灵根≥50 / 达元婴境',
    perksSummary: '直授内山/执事高位、月俸×1.15、紫品心法+本门重击/身法、紫品兵甲法宝、宗门真传洞府（聚灵阵Lv1+灵圃+丹炉）、200文+2碎箓+聚气散×2+60贡献、掌门好感+15',
  },
  {
    rank: 1,
    tierCode: 'yi',
    tierLabel: '中上良才（乙等）',
    shortLabel: '中上良才',
    stipendMul: 1.05,
    condSummary: '契合双联动 / 橙紫气运 / 主修灵根≥12 / 任一灵根≥16 / 达金丹境',
    perksSummary: '直授内门/执剑职位、月俸×1.05、本门二阶功法、蓝品入门器物、80文+聚气散×1+25贡献、掌门好感+8',
  },
  {
    rank: 0,
    tierCode: 'bing',
    tierLabel: '寻常弟子（丙等）',
    shortLabel: '寻常弟子',
    stipendMul: 1,
    condSummary: '其余拜入门墙的普通弟子',
    perksSummary: '由外门起步、获传入门心法《青云引气诀》；日后修为精进或灵根达标，可随时参与「宗门测灵考核」破格晋升',
  },
];

const SECT_APPRAISAL_COPY = {
  kunlun: {
    3: (reason, rankName) => `试剑碑才挨上你掌心半寸，整面青石就炸出清亮剑鸣，连山后三口老剑炉都跟着嗡嗡作响。沈清霜亲自拎剑下阶，扫了一眼名册上的“${reason}”，当场把外门竹牌折成两截：“这等剑骨还丢去扫石阶，传出去昆仑让人笑话十年。即日起破格入【${rankName}】，赐真传圣子印，开剑炉上座！”`,
    2: (reason, rankName) => `石碑上白光窜起三丈高，把阶下几个看门弟子晃得直揉眼。值守执事倒吸一口凉气，把测灵帖拍在案头：“${reason}，是块难得的好剑胚！不必去外山打杂了，直接记入【${rankName}】，拨一座真传洞府供你磨剑。”`,
    1: (reason, rankName) => `测灵碑亮起一道利落的青锋纹路。执事上下打量了你一番，提笔划掉试剑客的草签：“${reason}，底子够利落。先跳过外山杂务，直接入【${rankName}】听差。”`,
    0: (rankName) => `测灵石温吞吞泛了点微光。执事合上名册，递过一块青木牌：“眼下根骨还算平常，先从【${rankName}】做起。剑修不看一时高下，往后练出名堂再来复测。”`,
  },
  heishan: {
    3: (reason, rankName) => `黑山案头的青铜引魂灯轰地蹿起尺高冷焰，蓝布簿自己哗啦翻到头一页。陆青箓放下朱笔起身拱手，目光落在你的测灵结果“${reason}”上：“这等压得住百鬼的命格，丢在抄簿房太糟践了。即日起直授【${rankName}】，加封见证首座，案后给你留一张椅子。”`,
    2: (reason, rankName) => `测灵阴玉一接触指尖便结出厚厚霜纹。执事愣了半晌，连忙差人去后堂取紫檀木牌：“${reason}，活人死人都能在你面前站稳脚跟。免去抄簿苦差，直接授【${rankName}】，配真传洞府！”`,
    1: (reason, rankName) => `引魂灯火苗稳稳朝你偏了半寸。核印管事点了点头：“${reason}，眼神定，八字硬，正合适替见证盟做事。直接补入【${rankName}】吧。”`,
    0: (rankName) => `引魂灯只轻轻晃了晃。管事推给你一本空白蓝布册：“凡事从识字核印学起，先当【${rankName}】。等哪天练出本事，随时来青石案复测。”`,
  },
  longgong: {
    3: (reason, rankName) => `测灵贝壳才浸入缸水，满堂水盆就齐刷刷翻起细浪，门外沉印泽里隐约响起一声长鸣。帮中老舵主当场拍响铜锣：“${reason}，这是几百年才撞见一回的弄潮奇才！还押什么小船？直接授【${rankName}】，尊水契少主，拨水府双圃洞天！”`,
    2: (reason, rankName) => `试水玉柱里涌出一道湛蓝潮纹，久久不散。船帮执事咧嘴一笑，把旧草签扔进炭盆：“${reason}，水路上的硬底子！跳过押契小活，直接抬进【${rankName}】，拨真传洞府。”`,
    1: (reason, rankName) => `水柱泛起两圈匀称涟漪。执事记下名字：“${reason}，水性通透，不亏这碗饭。免了试水差事，直接授【${rankName}】。”`,
    0: (rankName) => `水柱只起了点细碎波纹。执事递过麻绳腰牌：“先从【${rankName}】跑船熟手吧。日后修为上去，随时回码头重测。”`,
  },
  qintian: {
    3: (reason, rankName) => `更楼里的铜漏刻骤然多敲了三响，屋梁旧雷符齐齐发烫发亮。残部监正顾不上拂灰，捧着测灵玉版的手微微发抖：“${reason}！天门封了这么多年，总算又盼来个镇得住雷纹的苗子。即日起直授【${rankName}】，赐监正亲传之位，开上等静室洞府！”`,
    2: (reason, rankName) => `试灵铜盘上噼啪连跳三道紫电，把案边毛笔都引得直立起来。校书官连连称奇：“${reason}，极难得的雷符骨相！不必做外勤小吏了，直接升入【${rankName}】，拨真传洞府。”`,
    1: (reason, rankName) => `铜盘上跳出一粒清亮电花。吏员抬头看了你一眼，麻利换了份红纸帖：“${reason}，是个敏锐好苗子。先跳过听风跑腿，直接任【${rankName}】。”`,
    0: (rankName) => `铜盘上只闪了点微弱静电。吏员盖好戳子递给你：“先从【${rankName}】记时听风做起。等修为灵根涨上来，再来更楼重测。”`,
  },
};

function getSect(sectId) {
  return SECTS.find((s) => s.id === sectId) || null;
}

function getRootName(rootId) {
  const row = ROOTS.find((r) => r.id === rootId);
  return row ? row.name : rootId;
}

function getRootTotals(player) {
  const roots = (player && player.roots) || {};
  let total = 0;
  let maxRootVal = 0;
  let maxRootId = ROOTS[0].id;
  for (const r of ROOTS) {
    const val = Math.max(0, Number(roots[r.id]) || 0);
    total += val;
    if (val > maxRootVal) {
      maxRootVal = val;
      maxRootId = r.id;
    }
  }
  return { total, maxRootVal, maxRootId };
}

export function getSectStipendMultiplier(state, sectId) {
  const player = (state && state.player) || {};
  if (!player.sectId || (sectId && player.sectId !== sectId)) return 1;
  const tier = Math.max(0, Math.min(3, Number(player.sectTalentTier) || 0));
  return (SECT_TIER_RESOURCES[tier] && SECT_TIER_RESOURCES[tier].stipendMul) || 1;
}

export function evaluateSectTalent(state, sectId) {
  const player = (state && state.player) || {};
  const sect = getSect(sectId || player.sectId) || SECTS[0];
  const focusRoot = sect.rootFocus || 'sword';
  const focusRootVal = Math.max(0, Number((player.roots || {})[focusRoot]) || 0);
  const { total: totalRoots, maxRootVal, maxRootId } = getRootTotals(player);
  const realmIdx = Math.max(0, Number(player.realmIdx) || 0);

  const fates = (Array.isArray(player.innateFates) ? player.innateFates : [])
    .map((id) => INNATE_FATES.find((f) => f.id === id))
    .filter(Boolean);
  const redFate = fates.find((f) => f.rarity === 'red') || null;
  const highFate = fates.find((f) => f.rarity === 'orange' || f.rarity === 'purple') || null;

  const synData = computeInnateFateSynergies(state);
  const activeSyns = (synData && Array.isArray(synData.activeList)) ? synData.activeList : [];
  const matchLineages = SECT_MATCH_LINEAGES[sect.id] || [];

  const matchedSupreme = activeSyns.find((s) => s.tier === 'supreme' && matchLineages.includes(s.lineage)) || null;
  const anySupreme = activeSyns.find((s) => s.tier === 'supreme') || null;
  const tripleRed = activeSyns.find((s) => s.id === 'rarity_triple_red') || null;
  const matchedTier3 = activeSyns.find((s) => s.tier === 'tier3' && matchLineages.includes(s.lineage)) || null;
  const matchedTier2 = activeSyns.find((s) => s.tier === 'tier2' && matchLineages.includes(s.lineage)) || null;

  let rank = 0;
  let reason = '';
  if (matchedSupreme) {
    rank = 3;
    reason = matchedSupreme.name;
  } else if (tripleRed) {
    rank = 3;
    reason = tripleRed.name;
  } else if (focusRootVal >= 40) {
    rank = 3;
    reason = `${getRootName(focusRoot)}灵根${focusRootVal}点`;
  } else if (realmIdx >= 6) {
    rank = 3;
    reason = `已达${REALMS[realmIdx] ? REALMS[realmIdx].name : '高境'}修为`;
  } else if (anySupreme) {
    rank = 2;
    reason = `${anySupreme.name}（跨系奇才）`;
  } else if (matchedTier3) {
    rank = 2;
    reason = matchedTier3.name;
  } else if (redFate) {
    rank = 2;
    reason = `红品气运「${redFate.name}」`;
  } else if (focusRootVal >= 24) {
    rank = 2;
    reason = `${getRootName(focusRoot)}灵根${focusRootVal}点`;
  } else if (totalRoots >= 50) {
    rank = 2;
    reason = `六灵根总值${totalRoots}`;
  } else if (realmIdx >= 4) {
    rank = 2;
    reason = `已达${REALMS[realmIdx] ? REALMS[realmIdx].name : '元婴'}修为`;
  } else if (matchedTier2) {
    rank = 1;
    reason = matchedTier2.name;
  } else if (highFate) {
    rank = 1;
    reason = `气运「${highFate.name}」`;
  } else if (focusRootVal >= 12) {
    rank = 1;
    reason = `${getRootName(focusRoot)}灵根${focusRootVal}点`;
  } else if (maxRootVal >= 16) {
    rank = 1;
    reason = `${getRootName(maxRootId)}灵根${maxRootVal}点`;
  } else if (realmIdx >= 2) {
    rank = 1;
    reason = `已达${REALMS[realmIdx] ? REALMS[realmIdx].name : '金丹'}修为`;
  }

  const tierMeta = SECT_TALENT_TIERS.find((t) => t.rank === rank) || SECT_TALENT_TIERS[3];
  const rankRow = (sect.ranks || []).find((r) => Number(r.rank) === rank) || (sect.ranks || [])[0];
  const rankName = rankRow ? rankRow.name : RANK_CLASS_LABELS[rank];
  const rankLabel = RANK_CLASS_LABELS[rank] || '外门弟子';
  const honorTitle = rank >= 3 ? (SECT_HONOR_TITLES[sect.id] || '真传圣子') : '';
  const copyGroup = SECT_APPRAISAL_COPY[sect.id] || SECT_APPRAISAL_COPY.kunlun;
  const appraisalText = rank > 0
    ? copyGroup[rank](reason, rankName)
    : copyGroup[0](rankName);
  const resPlan = SECT_TIER_RESOURCES[rank] || SECT_TIER_RESOURCES[0];
  const gearId = (SECT_TIER_GEAR[sect.id] || {})[rank] || null;
  const gearItem = gearId ? getItemById(gearId) : null;
  const skillIds = (SECT_TIER_SKILLS[sect.id] || {})[rank] || [];
  const skillNames = skillIds
    .map((sid) => getSkillById(sid))
    .filter(Boolean)
    .map((s) => s.name);

  let cavePlan = '无（由外门起步）';
  if (rank === 3) cavePlan = '宗门圣子洞府（聚灵阵Lv2 · 双灵圃 · 丹炉）';
  else if (rank === 2) cavePlan = '宗门真传洞府（聚灵阵Lv1 · 灵圃 · 丹炉）';

  return {
    sectId: sect.id,
    sectName: sect.name,
    rank,
    rankName,
    rankLabel,
    honorTitle,
    tierCode: tierMeta.tierCode,
    tierLabel: tierMeta.tierLabel,
    shortLabel: tierMeta.shortLabel,
    stipendMul: resPlan.stipendMul,
    reason,
    appraisalText,
    focusRoot,
    focusRootVal,
    totalRoots,
    maxRootVal,
    hasRed: Boolean(redFate),
    hasHigh: Boolean(highFate),
    matchedSynergyName: (matchedSupreme || matchedTier3 || matchedTier2 || anySupreme || tripleRed || {}).name || '',
    cavePlan,
    rewardPreview: {
      gearId,
      gearName: gearItem ? gearItem.name : '',
      skillIds,
      skillNames,
      money: resPlan.money,
      shards: resPlan.shards,
      itemId: resPlan.itemId,
      itemName: resPlan.itemId ? ((getItemById(resPlan.itemId) || {}).name || resPlan.itemId) : '',
      itemQty: resPlan.itemQty,
      contrib: resPlan.contrib,
      affinity: resPlan.affinity,
    },
  };
}

function adjustSectLeaderAffinity(state, sect, delta) {
  if (!sect || !delta || !Array.isArray(state.npcs)) return null;
  const leader = state.npcs.find((n) => n && n.id === sect.leaderNpcId);
  if (!leader) return null;
  leader.affinity = Math.max(0, Math.min(100, (Number(leader.affinity) || 0) + delta));
  return leader;
}

function upgradeCaveForTier(state, rank, mode, sect) {
  if (!state.cave || typeof state.cave !== 'object') {
    state.cave = { owned: false, source: 'none', name: '', regionId: null, arrayLevel: 0, plotsUnlocked: 0, hasFurnace: false, plots: [] };
  }
  const c = state.cave;
  const sectRegionId = (sect && sect.regionId) || (state.player && state.player.regionId) || 'yongning';
  let upgraded = false;
  if (rank >= 3) {
    if (!c.owned || (Number(c.arrayLevel) || 0) < 2 || (Number(c.plotsUnlocked) || 0) < 2 || !c.hasFurnace) {
      upgraded = true;
    }
    c.owned = true;
    c.source = 'sect';
    c.name = '宗门圣子洞府';
    c.regionId = sectRegionId;
    c.arrayLevel = Math.max(Number(c.arrayLevel) || 0, 2);
    c.plotsUnlocked = Math.max(Number(c.plotsUnlocked) || 0, 2);
    c.hasFurnace = true;
  } else if (rank === 2) {
    if (!c.owned || (Number(c.arrayLevel) || 0) < 1 || (Number(c.plotsUnlocked) || 0) < 1 || !c.hasFurnace) {
      upgraded = true;
    }
    c.owned = true;
    c.source = 'sect';
    c.regionId = sectRegionId;
    if (!c.name || c.name === '山门洞府' || c.name === '粗陋石洞') {
      c.name = '宗门真传洞府';
    }
    c.arrayLevel = Math.max(Number(c.arrayLevel) || 0, 1);
    c.plotsUnlocked = Math.max(Number(c.plotsUnlocked) || 0, 1);
    c.hasFurnace = true;
  } else if (rank === 1 && mode === 'noble') {
    if (!c.owned) upgraded = true;
    c.owned = true;
    c.source = 'sect';
    c.regionId = sectRegionId;
    if (!c.name) c.name = '山门洞府';
    c.arrayLevel = Math.max(Number(c.arrayLevel) || 0, 0);
    c.plotsUnlocked = Math.max(Number(c.plotsUnlocked) || 0, 1);
  }
  return upgraded;
}

export function applySectTalentPlacement(state, sectId, opts = {}) {
  const player = state && state.player;
  const sect = getSect(sectId || (player && player.sectId));
  if (!player || !sect) return { ok: false, msg: '没有找到对应的宗门。' };
  ensureV2State(state);
  if (!player.sectTierClaimed || typeof player.sectTierClaimed !== 'object') {
    player.sectTierClaimed = {};
  }

  const mode = opts.mode || 'join';
  const ev = evaluateSectTalent(state, sect.id);
  const prevRank = player.sectId === sect.id ? (Number(player.sectRank) || 0) : 0;
  const prevTier = player.sectId === sect.id ? (Number(player.sectTalentTier) || 0) : 0;
  const claimedTier = player.sectTierClaimed[sect.id] !== undefined
    ? Number(player.sectTierClaimed[sect.id])
    : -1;

  player.sectId = sect.id;
  player.sectRank = Math.max(prevRank, ev.rank);
  player.sectTalentTier = Math.max(prevTier, ev.rank);
  if (ev.rank >= 3) {
    player.sectHonorTitle = ev.honorTitle;
  }
  if (mode === 'join' && player.sectId !== sectId) {
    player.activeMission = null;
  }

  const grantedSkills = [];
  const grantedItems = [];
  let grantedMoney = 0;
  let grantedShards = 0;
  let grantedContrib = 0;
  let affinityDelta = 0;
  let leaderName = '';
  let caveUpgraded = false;
  let bonusItem = null;
  let isRepeatClaim = false;

  // 心法随职位发放（始终补齐未学部分，不重复送资源）
  const baseManual = grantSectRankManuals(state);
  if (baseManual) grantedSkills.push(baseManual.name);

  if (ev.rank > claimedTier) {
    const skillIds = (SECT_TIER_SKILLS[sect.id] || {})[ev.rank] || [];
    for (const sid of skillIds) {
      const sk = getSkillById(sid);
      if (!sk) continue;
      const had = Array.isArray(player.learnedSkills) && player.learnedSkills.includes(sid);
      const res = learnSkill(state, sid, { bypassRealmMin: true });
      if (res && res.ok) {
        if (!had) grantedSkills.push(sk.name);
        if (sk.slot === 'passive') {
          const curId = player.equippedSkills.passive;
          const curSk = curId ? getSkillById(curId) : null;
          const curMax = curSk && curSk.realmMax !== undefined ? Number(curSk.realmMax) : -1;
          const nextMax = sk.realmMax !== undefined ? Number(sk.realmMax) : 9;
          if (!curSk || curMax < nextMax) {
            player.equippedSkills.passive = sid;
          }
        }
      }
    }

    const gearId = (SECT_TIER_GEAR[sect.id] || {})[ev.rank] || null;
    if (gearId) {
      const gearItem = getItemById(gearId);
      if (gearItem && addItem(state, gearId, 1)) {
        grantedItems.push({ id: gearId, name: gearItem.name, qty: 1 });
        bonusItem = { id: gearId, name: gearItem.name };
      }
    }

    const resPlan = SECT_TIER_RESOURCES[ev.rank] || SECT_TIER_RESOURCES[0];
    if (resPlan.money > 0) {
      player.money = (Number(player.money) || 0) + resPlan.money;
      grantedMoney = resPlan.money;
    }
    if (resPlan.shards > 0) {
      player.shards = (Number(player.shards) || 0) + resPlan.shards;
      grantedShards = resPlan.shards;
    }
    if (resPlan.itemId && resPlan.itemQty > 0) {
      const it = getItemById(resPlan.itemId);
      if (it && addItem(state, resPlan.itemId, resPlan.itemQty)) {
        grantedItems.push({ id: resPlan.itemId, name: it.name, qty: resPlan.itemQty });
      }
    }
    if (resPlan.contrib > 0) {
      player.sectContrib = (Number(player.sectContrib) || 0) + resPlan.contrib;
      grantedContrib = resPlan.contrib;
    }
    if (resPlan.affinity > 0) {
      const leader = adjustSectLeaderAffinity(state, sect, resPlan.affinity);
      if (leader) {
        affinityDelta = resPlan.affinity;
        leaderName = leader.name;
      }
    }
    caveUpgraded = upgradeCaveForTier(state, ev.rank, mode, sect);
    if (player.sectRank >= 1 && !player.caveRecallLearned) {
      player.caveRecallLearned = true;
      grantedSkills.push('归府缩地术');
    }
    player.sectTierClaimed[sect.id] = ev.rank;
  } else {
    isRepeatClaim = ev.rank > 0;
  }

  clampPlayerVitals(state);

  const rewardParts = [];
  if (grantedSkills.length) rewardParts.push(`传功：${grantedSkills.join('、')}`);
  if (grantedItems.length) rewardParts.push(`器物丹药：${grantedItems.map((x) => `${x.name}${x.qty > 1 ? `×${x.qty}` : ''}`).join('、')}`);
  if (grantedMoney > 0) rewardParts.push(`灵钱+${grantedMoney}文`);
  if (grantedShards > 0) rewardParts.push(`碎箓+${grantedShards}片`);
  if (grantedContrib > 0) rewardParts.push(`贡献+${grantedContrib}`);
  if (caveUpgraded) rewardParts.push(`洞府：${state.cave.name}`);
  if (affinityDelta > 0 && leaderName) rewardParts.push(`${leaderName}好感+${affinityDelta}`);

  if (!opts.skipChronicle) {
    const verb = mode === 'exam' ? '通过宗门测灵考核，晋升为' : '拜入';
    const honorStr = ev.honorTitle ? `（${ev.honorTitle}）` : '';
    addChronicle(
      state,
      '宗门',
      `${player.name}在${sect.name}测灵得评「${ev.shortLabel}」，${verb}${sect.name}·${ev.rankName}${honorStr}${rewardParts.length ? `，${rewardParts.join('；')}` : ''}。`,
    );
  }

  const titleLine = mode === 'exam'
    ? `宗门测灵考核 · ${ev.tierLabel}`
    : `山门测灵大典 · ${ev.tierLabel}`;
  const msg = isRepeatClaim
    ? `重返${sect.name}，测灵得评「${ev.shortLabel}」，恢复【${ev.rankName}】之位（同档入门赏赐此前已领）。`
    : `${sect.name}测灵定为「${ev.shortLabel}」，授【${ev.rankName}】${ev.honorTitle ? ` · ${ev.honorTitle}` : ''}${rewardParts.length ? `（${rewardParts.join('、')}）` : ''}。`;

  return {
    ok: true,
    mode,
    sect,
    title: titleLine,
    appraisal: ev,
    rank: player.sectRank,
    rankName: ev.rankName,
    rankLabel: ev.rankLabel,
    honorTitle: ev.honorTitle,
    appraisalText: ev.appraisalText,
    grantedSkills,
    grantedItems,
    bonusItem,
    bonusMoney: grantedMoney,
    grantedMoney,
    grantedShards,
    grantedContrib,
    affinityDelta,
    leaderName,
    caveUpgraded,
    caveName: caveUpgraded ? state.cave.name : '',
    isRepeatClaim,
    rewardParts,
    msg,
  };
}

export function takeSectTalentExam(state) {
  const player = state && state.player;
  if (!player) return { ok: false, msg: '没有可用的角色存档。' };
  if (player.isMortal === true) return { ok: false, msg: '凡胎尚未引气，先寻机缘踏入修行路。' };
  if (!player.sectId) return { ok: false, msg: '还没拜入宗门，没法参加测灵考核。' };
  const sect = getSect(player.sectId);
  if (!sect) return { ok: false, msg: '宗门名册对不上号。' };
  ensureV2State(state);
  const ev = evaluateSectTalent(state, sect.id);
  const curRank = Number(player.sectRank) || 0;
  const claimedTier = player.sectTierClaimed && player.sectTierClaimed[sect.id] !== undefined
    ? Number(player.sectTierClaimed[sect.id])
    : -1;
  if (ev.rank <= curRank && ev.rank <= claimedTier) {
    return {
      ok: false,
      appraisal: ev,
      msg: `测灵石复验毕，眼下评为「${ev.shortLabel}」，暂维持【${ev.rankName}】之位；等灵根、气运或境界再上一层再来复测。`,
    };
  }
  return applySectTalentPlacement(state, sect.id, { mode: 'exam' });
}

export function canTakeSectTalentExam(state) {
  const player = state && state.player;
  if (!player || player.isMortal === true || !player.sectId) return { canUpgrade: false, appraisal: null };
  const ev = evaluateSectTalent(state, player.sectId);
  const curRank = Number(player.sectRank) || 0;
  const claimedTier = player.sectTierClaimed && player.sectTierClaimed[player.sectId] !== undefined
    ? Number(player.sectTierClaimed[player.sectId])
    : -1;
  return {
    canUpgrade: ev.rank > curRank || (ev.rank > claimedTier && ev.rank > 0),
    appraisal: ev,
  };
}
