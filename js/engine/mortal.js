import { ROOTS, REGIONS, SECTS, INNATE_FATES } from '../data/world.js';
import { SKILLS, getItemById, getSkillById } from '../data/items-skills.js';
import { MORTAL_JOBS, NOBLE_INTRO_DATA } from '../data/mortal-journey.js';
import {
  computeDerivedStats,
  clampPlayerVitals,
  addChronicle,
  addItem,
  removeItem,
  getItemQty,
  syncPlayerPortrait,
  learnSkill,
  grantSectRankManuals,
  rollSkillAffix,
  randInt,
  pickRandom,
  ensureV2State,
} from './state.js';
import { consumeDays } from './world-sim.js';

const RANK_LABELS = ['外门弟子', '内门弟子', '真传弟子'];

const ROOT_STARTER_SKILL = {
  sword: 'sword_tanhua',
  thunder: 'thunder_palm',
  water: 'water_needle',
  ghost: 'ghost_touch',
  body: 'body_beng',
  talisman: 'talisman_smash',
};

const SECT_STARTER_SKILL = {
  kunlun: 'sword_tanhua',
  longgong: 'water_needle',
  qintian: 'thunder_palm',
  heishan: 'ghost_touch',
};

const TRUE_DISCIPLE_ARTIFACTS = {
  kunlun: ['chijin_sword', 'leiyin_broken'],
  longgong: ['shuiqi_scroll'],
  qintian: ['leiyin_broken'],
  heishan: ['jianzheng_book'],
};

const JOB_CLUE_DATA = {
  yongning: {
    sectId: 'kunlun',
    text: '收工领钱时，替昆仑采买的灰衣杂役凑过来压低嗓门：“山上剑炉缺烧火打铁的壮丁，我看你手脚利索，拿着这块木牌去山脚找执事吧。”',
  },
  heishan: {
    sectId: 'heishan',
    text: '扫完青石阶，抄簿生扔给你一块蓝布木牌，背面烙着见证盟的小印：“想混口安生饭，夜里过来帮着磨墨抄名。”',
  },
  liaodong: {
    sectId: 'kunlun',
    text: '关口赶车的脚夫分了你半块干饼，顺手塞来一块杂役木牌：“昆仑下山派正缺跑腿的，往西过了断柱坡就是。”',
  },
  chenyin: {
    sectId: 'longgong',
    text: '码头卸完最后一船粮，领头的水手抹了把汗，把一块木牌拍进你掌心：“龙宫外门缺摇橹的，明早去找船头报个名。”',
  },
  kunlun: {
    sectId: 'kunlun',
    text: '剑炉边的老杂役敲了敲烟袋，扔过来一块磨亮的木牌：“山门塌了也得烧火做饭，拿着它去外门执事那儿画个押。”',
  },
};

const STUDY_MANUALS = {
  yinqi_broken_page: {
    name: '无名引气残页',
    steadyTitle: '残页引气',
    steadyStory: '残页被虫蛀了半边，你就着破屋里的菜油灯，把认得的几行口诀连蒙带猜磕了下来。连坐五天憋得胸口发胀，第六天鸡叫头遍，丹田猛地一热，热流撞开经脉直冲天灵。你张嘴吐出半口腥浊气，起身顺手往桌面一拍，那张烂木桌咔嚓裂了道寸长的缝。',
    failStory: '你照着残页上认得的几行硬坐了六天，气刚聚到心口就散架，两条腿麻得差点跪进灶灰里。纸角被手汗浸得发卷，看来缺字那几行还得再琢磨。',
    boldStory: '你等不及慢慢熬了。残页摊在膝头，照着最冲的那几行口诀硬拔，寒气横冲进经脉，肋骨像被人拿铁尺狠撬了一下。你咬破舌尖死死压住，嘴角淌着血，丹田里倒真炸开一团滚烫真气。纸脚小字写得直白：这是旧雷部的截流野路子，借了势，往后连本带利往身上找。',
  },
  market_yinqi_book: {
    name: '发黄吐纳旧册',
    steadyTitle: '旧册引气',
    steadyStory: '旧册潮得发硬，前头几页全霉成了疙瘩。你从还能认字的中段往后啃，照着经脉图连坐六天，喉咙里泛起铁锈味。第七天清早收功起身，真气顺着脊梁直落丹田，抬脚跨出门槛时，身子轻得像卸掉半副铁甲。',
    failStory: '照着旧册打坐六天，气每次冲到喉头就岔了道。潮纸上的霉味熏得人脑仁发疼，只好先拍腿收功，改日换个法子再试。',
  },
};

const MARTIAL_STORY = '三场硬架打下来，身上添了几块紫印，拳脚反倒越打越顺手。刚站稳架势准备打第四回，丹田里自己轰地热了起来。你顺手沉腰攥拳，把那口乱窜的蛮气死死按进小腹，指节噼啪脆响，浑身力道翻了倍——从今往后，你这双拳头不再只靠血肉硬扛。';

const ROOT_GUIDE_TEXT = {
  sword: (name) => `${name}把连鞘长剑拍进你怀里，让你照着剑脊运力：“剑修不兴憋死气，吸一口，顶开肩井，出鞘有多快气就走多快！”你跟着狠练了半宿，掌心震得发麻，丹田里轰地窜起一道利落剑气。`,
  thunder: (name) => `${name}抄起酒葫芦灌了一口，两指重重戳在你胸口：“听雷得顺着性子来！憋着劲儿硬压，早晚劈自己脸上。”话音刚落他掌心噼啪炸了粒电火花，震得你浑身一激灵，那口乱窜的热气顺着脊梁直落丹田。`,
  water: (name) => `${name}拎起水瓢往青石上哗啦一泼：“硬撞石头只会溅一脸，学水往缝里钻！”你蹲在边上比划了半天，喘气刚顺下来，小腹里便攒起一团活泛的凉意，通体舒坦。`,
  ghost: (name) => `${name}拿蘸墨的笔杆敲了敲你的脑门：“心里毛躁，气就跟着乱跑。夜里凉快，把杂念摁死，一口一口往肚子里收。”你咬牙坐了两个时辰，后背凉飕飕的，随即丹田砰地一暖，第一口阴气真就攥住了。`,
  body: (name) => `${name}一脚踢弯你的膝窝：“腿肚子直哆嗦还想引气？扎稳半个时辰马步再说！”等你咬牙熬完浑身冒汗，一记闷拳砸在木桩上，震得掌骨生疼，小腹里热流炸开，总算进了门。`,
  talisman: (name) => `${name}啪地甩了张朱砂黄纸贴在你胸口：“符是死的，气是活的，照着朱砂走向匀着呼吸！”纸面越贴越烫，胸口那团堵了半月的闷气哗啦松开，顺顺当当滑进丹田。`,
};

const OMEN_STAGE_NAMES = ['凡胎未觉', '异兆初显', '气感萌动', '破壳在即'];

const OMEN_STAGE_COPY = {
  1: {
    title: '异兆初显',
    text: '这几天赶路扛活时，你偶尔觉得掌心莫名发烫，闭眼就能听见远处漏刻似的滴答声。街边老一辈说，这是身上挂了点旧年碎灵气，离“开窍”不远了。',
  },
  2: {
    title: '气感萌动',
    text: '夜里醒来时，胸口憋着的一口热气自己顺着骨头缝滑了半圈，脚心发麻，耳朵尖得连屋檐滴水都数得清。你心里有数：差一张引气口诀、一块山门牌子，或者前辈指点两句。',
  },
  3: {
    title: '破壳在即',
    text: '丹田头一回滚烫发胀，像灶膛里埋着一块没灭的炭火，浑身凡骨都在跟着发抖。这层窗户纸已经薄得一捅就破——先吃饱肚子，再定下心神最后冲一回，就能真正引气入道！',
  },
};

const OMEN_TARGET_BY_REGION = {
  liaodong: { regionId: 'liaodong', siteId: 'liaodong_temple', hint: '关外破庙里常窝着醉酒老兵赵雷公，递口酒兴许能换来半页残诀。' },
  yongning: { regionId: 'yongning', siteId: 'yongning_market', hint: '永宁坊市茶摊的断指掌柜识货，替他搭把手或逛旧书摊都有机会摸到吐纳门路。' },
  chenyin: { regionId: 'chenyin', siteId: 'chenyin_dock', hint: '沉印泽船帮码头天亮前有鬼市旧摊，偶有水里捞上来的发黄旧册。' },
  heishan: { regionId: 'heishan', siteId: 'heishan_desk', hint: '黑山见证盟青石案后坐着陆青箓，多跑几趟混到好感二十五就能开口请教。' },
};

function ensureMortalState(state) {
  ensureV2State(state);
  const player = state.player;
  if (!player.mortalState || typeof player.mortalState !== 'object' || Array.isArray(player.mortalState)) {
    player.mortalState = {
      wins: 0,
      jobsDone: 0,
      studyCount: 0,
      omenStage: 0,
      omenProgress: 0,
      omenLogs: [],
      omenTarget: OMEN_TARGET_BY_REGION[player.regionId] || OMEN_TARGET_BY_REGION.yongning,
      recommendedSectId: null,
      ascensionPath: null,
      pendingAscension: null,
    };
  }
  const ms = player.mortalState;
  if (typeof ms.omenStage !== 'number' || !Number.isFinite(ms.omenStage)) ms.omenStage = 0;
  if (typeof ms.omenProgress !== 'number' || !Number.isFinite(ms.omenProgress)) ms.omenProgress = 0;
  if (!Array.isArray(ms.omenLogs)) ms.omenLogs = [];
  if (!ms.omenTarget || typeof ms.omenTarget !== 'object') {
    ms.omenTarget = OMEN_TARGET_BY_REGION[player.regionId] || OMEN_TARGET_BY_REGION.yongning;
  }
  return ms;
}

export function getMortalOmenStatus(state) {
  const player = state && state.player ? state.player : {};
  if (player.isMortal !== true) {
    return { isMortal: false, stage: 3, stageName: '已入道', progress: 100, logs: [], target: null, nextHint: '' };
  }
  const ms = ensureMortalState(state);
  const stage = Math.max(0, Math.min(3, Math.floor(Number(ms.omenStage) || 0)));
  const progress = Math.max(0, Math.min(100, Math.floor(Number(ms.omenProgress) || 0)));
  const hasToken = getItemQty(state, 'sect_recommend_token') > 0;
  const hasManual = getItemQty(state, 'yinqi_broken_page') > 0 || getItemQty(state, 'market_yinqi_book') > 0;
  let nextHint = (ms.omenTarget && ms.omenTarget.hint) || OMEN_TARGET_BY_REGION.yongning.hint;
  if (hasToken) {
    nextHint = '怀里的引荐牌背印微微发烫，回「落脚处」凭牌子即可敲开山门。';
  } else if (hasManual && (Number(ms.studyCount) || 0) >= 1) {
    nextHint = '气感已动，凡壳松开了一线。先吃足干粮或热饭，再去「落脚处」静坐破关。';
  } else if (hasManual) {
    nextHint = '行囊里已有吐纳纸页，去「落脚处」先初参一遍感应灵气。';
  } else if ((Number(ms.wins) || 0) >= 2) {
    nextHint = '再赢最后一场硬架，憋在筋骨里的蛮气就要炸开成真气了。';
  }
  return {
    isMortal: true,
    stage,
    stageName: OMEN_STAGE_NAMES[stage] || OMEN_STAGE_NAMES[0],
    progress,
    logs: ms.omenLogs.slice(),
    target: ms.omenTarget,
    nextHint,
    studyCount: Number(ms.studyCount) || 0,
    wins: Number(ms.wins) || 0,
  };
}

export function advanceMortalOmen(state, delta = 0, source = 'explore', customCopy = null) {
  if (!state || !state.player || state.player.isMortal !== true) return null;
  const ms = ensureMortalState(state);
  const add = Math.max(0, Math.round(Number(delta) || 0));
  if (add > 0) {
    ms.omenProgress = Math.min(100, (Number(ms.omenProgress) || 0) + add);
  }
  let targetStage = ms.omenStage;
  if (ms.omenProgress >= 85) targetStage = Math.max(targetStage, 3);
  else if (ms.omenProgress >= 50) targetStage = Math.max(targetStage, 2);
  else if (ms.omenProgress >= 20) targetStage = Math.max(targetStage, 1);

  if (customCopy && typeof customCopy.forceStage === 'number') {
    targetStage = Math.max(targetStage, Math.min(3, Math.floor(customCopy.forceStage)));
    if (targetStage === 1) ms.omenProgress = Math.max(ms.omenProgress, 25);
    if (targetStage === 2) ms.omenProgress = Math.max(ms.omenProgress, 55);
    if (targetStage === 3) ms.omenProgress = Math.max(ms.omenProgress, 88);
  }

  if (targetStage <= ms.omenStage) return null;
  ms.omenStage = targetStage;
  const copy = OMEN_STAGE_COPY[targetStage] || OMEN_STAGE_COPY[1];
  const title = (customCopy && customCopy.title) || copy.title;
  const text = (customCopy && customCopy.text) || copy.text;
  const status = getMortalOmenStatus(state);
  const nextHint = (customCopy && customCopy.nextHint) || status.nextHint;
  const entry = { stage: targetStage, title, text, source };
  ms.omenLogs.unshift(entry);
  if (ms.omenLogs.length > 10) ms.omenLogs.length = 10;
  addChronicle(state, '我', `【${title}】${text}`);
  return {
    triggered: true,
    stage: targetStage,
    stageName: OMEN_STAGE_NAMES[targetStage],
    title,
    text,
    nextHint,
    progress: ms.omenProgress,
  };
}

function getRootStats(player) {
  const roots = (player && player.roots) || {};
  let total = 0;
  let maxRootId = ROOTS[0].id;
  let maxRootValue = 0;
  for (const root of ROOTS) {
    const value = Math.max(0, Number(roots[root.id]) || 0);
    total += value;
    if (value > maxRootValue) {
      maxRootValue = value;
      maxRootId = root.id;
    }
  }
  return { total, maxRootId, maxRootValue };
}

function pickCultivationSkill(explicitId, preferredRoot, roots) {
  if (explicitId) {
    const skill = getSkillById(explicitId);
    if (skill && !skill.isMortalSkill && Number(skill.realmMin || 0) <= 0) return skill;
  }
  const rootOrder = [];
  if (preferredRoot) rootOrder.push(preferredRoot);
  const sorted = ROOTS
    .map((root) => ({ id: root.id, value: Number(roots && roots[root.id]) || 0 }))
    .sort((a, b) => b.value - a.value);
  for (const entry of sorted) {
    if (!rootOrder.includes(entry.id)) rootOrder.push(entry.id);
  }
  for (const rootId of rootOrder) {
    const mapped = getSkillById(ROOT_STARTER_SKILL[rootId] || '');
    if (mapped && !mapped.isMortalSkill && Number(mapped.realmMin || 0) <= 0) return mapped;
    const candidate = SKILLS.find(
      (skill) => !skill.isMortalSkill
        && skill.slot === 'attack'
        && skill.root === rootId
        && Number(skill.realmMin || 0) <= 0,
    );
    if (candidate) return candidate;
  }
  return SKILLS.find(
    (skill) => !skill.isMortalSkill && skill.slot === 'attack' && Number(skill.realmMin || 0) <= 0,
  ) || getSkillById('sword_tanhua') || SKILLS[0];
}

function pickSecondSkill(state, firstSkill, rootFocus) {
  const player = state.player;
  const learned = new Set(Array.isArray(player.learnedSkills) ? player.learnedSkills : []);
  const used = new Set(learned);
  if (firstSkill) used.add(firstSkill.id);
  const roots = player.roots || {};
  const rootOrder = [];
  if (rootFocus) rootOrder.push(rootFocus);
  const sorted = ROOTS
    .map((root) => ({ id: root.id, value: Number(roots[root.id]) || 0 }))
    .sort((a, b) => b.value - a.value);
  for (const entry of sorted) {
    if (!rootOrder.includes(entry.id)) rootOrder.push(entry.id);
  }
  for (const rootId of rootOrder) {
    const candidate = SKILLS.find(
      (skill) => !skill.isMortalSkill
        && skill.slot === 'attack'
        && skill.root === rootId
        && Number(skill.realmMin || 0) <= 0
        && !used.has(skill.id),
    );
    if (candidate) return candidate;
  }
  return SKILLS.find(
    (skill) => !skill.isMortalSkill
      && skill.slot === 'attack'
      && Number(skill.realmMin || 0) <= 0
      && !used.has(skill.id),
  ) || null;
}

function getGuideManner() {
  return '';
}

export function evaluateNoblePlacement(state) {
  const player = state && state.player ? state.player : {};
  const fates = (Array.isArray(player.innateFates) ? player.innateFates : [])
    .map((id) => INNATE_FATES.find((fate) => fate.id === id))
    .filter(Boolean);
  const redFate = fates.find((fate) => fate.rarity === 'red');
  const highFate = fates.find((fate) => fate.rarity === 'orange' || fate.rarity === 'purple');
  const rootStats = getRootStats(player);

  let rank = 0;
  if (redFate || rootStats.total >= 44) rank = 2;
  else if (highFate || rootStats.maxRootValue >= 14) rank = 1;

  const rankLabel = RANK_LABELS[rank];
  let appraisalText = '';
  if (rank === 2) {
    if (redFate) {
      appraisalText = `执事拆开举荐信刚扫两眼，脸色就变了。他翻出命册对照半晌，当场拍案：“${redFate.name}这种命格还扔外门？传话内山，直接记进真传！”`;
    } else {
      appraisalText = '三块试灵石接连爆亮，晃得满屋执事都直起了腰。主事把举荐信压到案头那摞真传名册上，爽快拍板：“根骨齐整成这样，不必去外门磨洋工了，直接入真传！”';
    }
  } else if (rank === 1) {
    if (highFate) {
      appraisalText = '执事看完举荐信里的批语，上下打量了你两圈，朝门口一招手：“师侄，别往杂役院带了，领这位师弟直接走内门石阶！”';
    } else {
      appraisalText = '试灵石上猛地蹿起一道扎眼灵光。执事提笔在内门册子上画了个勾：“单灵根够出挑，先从内门弟子做起。”';
    }
  } else {
    appraisalText = '执事抖开举荐信看了一遍，照章把你的名字划进外门册：“骨相平常，先去外门抄经挑水，什么时候熬出名堂再往上爬。”';
  }

  return {
    rank,
    rankLabel,
    appraisalText,
    hasRed: Boolean(redFate),
    hasHigh: Boolean(highFate),
    rootTotal: rootStats.total,
    maxRoot: rootStats.maxRootValue,
  };
}

export function confirmNobleEntry(state, sectId) {
  if (!state || !state.player) return { ok: false, msg: '没有可用的角色存档。' };
  const player = state.player;
  ensureMortalState(state);
  const sect = SECTS.find((item) => item.id === sectId);
  if (!sect) return { ok: false, msg: '山门名册上没有这家宗门。' };

  const placement = evaluateNoblePlacement(state);
  if (!Array.isArray(player.learnedSkills)) player.learnedSkills = [];
  if (!player.equippedSkills || typeof player.equippedSkills !== 'object') {
    player.equippedSkills = { attack: null, heavy: null, movement: null, ultimate: null, passive: null };
  }

  const option = NOBLE_INTRO_DATA && Array.isArray(NOBLE_INTRO_DATA.sectOptions)
    ? NOBLE_INTRO_DATA.sectOptions.find((row) => row && row.sectId === sect.id)
    : null;
  const starterHint = option ? option.starterSkillId : null;
  const firstSkill = pickCultivationSkill(
    starterHint || SECT_STARTER_SKILL[sect.id] || null,
    sect.rootFocus,
    player.roots,
  );
  const granted = [];
  const learnAndTrack = (skill) => {
    if (!skill) return;
    const res = learnSkill(state, skill.id);
    if (res && res.ok && !granted.some((row) => row.id === skill.id)) granted.push(skill);
  };
  learnAndTrack(firstSkill);
  if (firstSkill && player.equippedSkills.attack !== firstSkill.id) {
    player.equippedSkills.attack = firstSkill.id;
  }
  if (placement.rank >= 1) {
    learnAndTrack(pickSecondSkill(state, firstSkill, sect.rootFocus));
  }

  let bonusItem = null;
  let bonusMoney = 0;
  if (placement.rank >= 2) {
    const pool = TRUE_DISCIPLE_ARTIFACTS[sect.id] || ['zhijia_armor'];
    const itemId = pickRandom(pool);
    const item = itemId ? getItemById(itemId) : null;
    if (itemId && addItem(state, itemId, 1)) {
      bonusItem = { id: itemId, name: item ? item.name : itemId };
    }
    bonusMoney = 100;
    player.money = (Number(player.money) || 0) + bonusMoney;
  }

  player.sectId = sect.id;
  player.sectRank = Math.max(0, Math.min(3, placement.rank));
  player.sectContrib = Number(player.sectContrib) || 0;
  player.activeMission = null;
  player.prologueDone = true;
  player.prologueBeat = Math.max(Number(player.prologueBeat) || 0, 3);
  player.isMortal = false;
  player.mortalState.ascensionPath = `世家举荐 · ${placement.rankLabel}`;
  player.mortalState.recommendedSectId = null;
  player.mortalState.pendingAscension = null;

  const sectManual = grantSectRankManuals(state);
  if (sectManual && !granted.some((row) => row.id === sectManual.id)) {
    granted.push(sectManual);
  }
  if (placement.rank >= 2) {
    const sectHeavyMap = {
      kunlun: 'sword_duanzhang',
      heishan: 'ghost_claw',
      longgong: 'water_bind',
      qintian: 'thunder_whip',
    };
    const heavySkill = getSkillById(sectHeavyMap[sect.id] || '');
    if (heavySkill) {
      const hr = learnSkill(state, heavySkill.id, { bypassRealmMin: true });
      if (hr && hr.ok && !granted.some((row) => row.id === heavySkill.id)) granted.push(heavySkill);
    }
  }

  // 按入门评定分配居所，不无端白送满配洞府
  if (placement.rank >= 2) {
    state.cave.owned = true;
    state.cave.source = 'sect';
    state.cave.name = '真传洞府';
    state.cave.arrayLevel = 1;
    state.cave.plotsUnlocked = 1;
    state.cave.hasFurnace = true;
  } else if (placement.rank === 1) {
    state.cave.owned = true;
    state.cave.source = 'sect';
    state.cave.name = '山门洞府';
    state.cave.arrayLevel = 0;
    state.cave.plotsUnlocked = 1;
    state.cave.hasFurnace = false;
  } else {
    state.cave.owned = false;
    state.cave.source = 'none';
    state.cave.name = '';
    state.cave.arrayLevel = 0;
    state.cave.plotsUnlocked = 0;
    state.cave.hasFurnace = false;
  }

  const derived = computeDerivedStats(state);
  player.hp = derived.hpMax;
  player.mp = derived.mpMax;
  clampPlayerVitals(state);

  const rankRow = (sect.ranks || []).find((row) => Number(row.rank) === player.sectRank)
    || (sect.ranks || [])[0];
  const rankName = rankRow ? rankRow.name : placement.rankLabel;
  addChronicle(
    state,
    '天下',
    `${player.name}持祖上举荐信走进${sect.name}，执事验过根骨，定为${placement.rankLabel}${rankName ? `（${rankName}）` : ''}。`,
  );

  return {
    ok: true,
    placement,
    rank: placement.rank,
    rankLabel: placement.rankLabel,
    rankName,
    appraisalText: placement.appraisalText,
    sectId: sect.id,
    sectName: sect.name,
    sectRank: player.sectRank,
    learnedSkills: granted.map((skill) => skill.id),
    bonusItem,
    bonusMoney,
    msg: `${placement.appraisalText} 自此拜入${sect.name}，位列${placement.rankLabel}${rankName ? `·${rankName}` : ''}。`,
  };
}

export function getAvailableMortalJobs(state) {
  const player = state && state.player ? state.player : {};
  return MORTAL_JOBS.filter(
    (job) => Array.isArray(job.regionIds) && job.regionIds.includes(player.regionId),
  );
}

export function doMortalJob(state, jobId) {
  if (!state || !state.player) return { ok: false, msg: '没有可用的角色存档。' };
  const player = state.player;
  const mortalState = ensureMortalState(state);
  if (player.isMortal !== true) {
    return { ok: false, msg: '已经引气入道，不必再做这些粗活。' };
  }
  const job = MORTAL_JOBS.find((row) => row && row.id === jobId);
  if (!job) return { ok: false, msg: '找不到这桩活计。' };
  if (!Array.isArray(job.regionIds) || !job.regionIds.includes(player.regionId)) {
    return { ok: false, msg: `${job.name}不在这边招人，先换个地方。` };
  }

  const days = Math.max(1, Number(job.days) || 1);
  const { rolledMonth, monthEvents, survivalNote } = consumeDays(state, days);
  // 打零工管一顿热饭
  player.satiety = Math.min(100, (Number(player.satiety) || 0) + 25);
  const hpCost = Math.max(0, Number(job.hpCost) || 0);
  if (hpCost > 0) player.hp = Math.max(1, (Number(player.hp) || 1) - hpCost);
  const payMin = Math.max(1, Number(job.payMin) || 1);
  const payMax = Math.max(payMin, Number(job.payMax) || payMin);
  const pay = randInt(payMin, payMax);
  player.money = (Number(player.money) || 0) + pay;
  mortalState.jobsDone = (Number(mortalState.jobsDone) || 0) + 1;

  const jobLogs = Array.isArray(job.logs) && job.logs.length > 0
    ? job.logs
    : [`你干了${days}天${job.name}。`];
  let text = `${pickRandom(jobLogs)} 管了顿热饭，到手${pay}文。`;
  if (survivalNote) text += ` ${survivalNote}`;

  let clue = null;
  let omenTriggered = advanceMortalOmen(state, 28, 'job');
  const clueChance = Math.max(0, Math.min(1, Number(job.clueChance) || 0));
  if (Math.random() < clueChance) {
    const clueData = JOB_CLUE_DATA[player.regionId] || JOB_CLUE_DATA.yongning;
    if (getItemQty(state, 'sect_recommend_token') <= 0) {
      addItem(state, 'sect_recommend_token', 1);
      mortalState.recommendedSectId = clueData.sectId;
      clue = { type: 'token', sectId: clueData.sectId, text: clueData.text };
      text += ` ${clueData.text}`;
      omenTriggered = advanceMortalOmen(state, 30, 'token', {
        forceStage: 2,
        title: '木牌烙印生热',
        text: '刚把杂役引荐牌揣进怀里，牌背的山门小印贴着胸口烫了一下，连疲乏都散了半分。',
        nextHint: '怀里已有引荐牌，回「落脚处」凭牌子就能敲开山门。',
      }) || omenTriggered;
    } else if (Math.random() < 0.5) {
      const extra = randInt(10, 18);
      player.money += extra;
      clue = {
        type: 'money',
        amount: extra,
        text: `收工结钱时，管事的见你手里已有引荐牌，又多塞了${extra}文，说是跑腿的赏钱。`,
      };
      text += ` ${clue.text}`;
    } else {
      if (!player.roots || typeof player.roots !== 'object') player.roots = {};
      player.roots.body = Math.max(0, (Number(player.roots.body) || 0) + 1);
      clue = {
        type: 'root',
        rootId: 'body',
        delta: 1,
        text: '你手里已经揣着一块引荐牌。带工的老手看你还肯出力，教了几手搬重物不伤腰的门道，筋骨也扎实了些。',
      };
      text += ` ${clue.text}`;
    }
  }

  const region = REGIONS.find((item) => item.id === player.regionId);
  const regionName = region ? region.name : '落脚处';
  addChronicle(state, '我', `${player.name}在${regionName}干了${days}天${job.name}。${text}`);
  clampPlayerVitals(state);

  return {
    ok: true,
    job,
    jobId: job.id,
    days,
    pay,
    hpCost,
    clue,
    msg: text,
    rolledMonth,
    monthEvents,
    omenTriggered,
  };
}

export function ascendFromMortal(state, opts = {}) {
  if (!state || !state.player) return { ok: false, ascended: false, msg: '没有可用的角色存档。' };
  const player = state.player;
  const mortalState = ensureMortalState(state);
  if (player.isMortal !== true) {
    return { ok: false, ascended: false, msg: '已经引气入道，不必再走这一遭。' };
  }
  const options = opts && typeof opts === 'object' ? opts : {};
  const pathTitle = options.pathTitle || '引气入道';
  const bonusRoots = options.bonusRoots && typeof options.bonusRoots === 'object'
    ? options.bonusRoots
    : {};

  player.isMortal = false;
  player.realmIdx = 0;
  player.stageIdx = 0;
  player.exp = 0;
  syncPlayerPortrait(player);

  if (!player.roots || typeof player.roots !== 'object') player.roots = {};
  for (const [rootId, delta] of Object.entries(bonusRoots)) {
    const add = Number(delta) || 0;
    if (!add) continue;
    player.roots[rootId] = Math.max(0, (Number(player.roots[rootId]) || 0) + add);
  }
  const debtDelta = Number(options.debtDelta) || 0;
  if (debtDelta) player.debt = Math.max(0, (Number(player.debt) || 0) + debtDelta);

  if (!player.statsBase || typeof player.statsBase !== 'object') player.statsBase = {};
  if (!Number.isFinite(Number(player.statsBase.hpMax)) || Number(player.statsBase.hpMax) <= 0) {
    player.statsBase.hpMax = 120;
  }
  if (!Number.isFinite(Number(player.statsBase.mpMax))) player.statsBase.mpMax = 60;
  if (!Number.isFinite(Number(player.statsBase.atk)) || Number(player.statsBase.atk) <= 0) {
    player.statsBase.atk = 14;
  }

  let sect = null;
  if (options.sectId) {
    sect = SECTS.find((item) => item.id === options.sectId) || null;
    if (sect) {
      player.sectId = sect.id;
      player.sectRank = Math.max(0, Math.min(3, Math.floor(Number(options.sectRank) || 0)));
      player.sectContrib = Number(player.sectContrib) || 0;
      player.activeMission = null;
    }
  } else if (player.sectId) {
    sect = SECTS.find((item) => item.id === player.sectId) || null;
  }

  const skill = pickCultivationSkill(
    options.skillId,
    sect ? sect.rootFocus : null,
    player.roots,
  );
  if (!Array.isArray(player.learnedSkills)) player.learnedSkills = [];
  if (!player.learnedSkills.includes(skill.id)) player.learnedSkills.push(skill.id);

  if (!player.skillAffixes || typeof player.skillAffixes !== 'object') player.skillAffixes = {};
  const affixIds = [];
  const firstAffix = rollSkillAffix(skill);
  if (firstAffix) affixIds.push(firstAffix.id);
  if (options.extraAffix) {
    const secondAffix = rollSkillAffix(skill, affixIds);
    if (secondAffix) affixIds.push(secondAffix.id);
  }
  if (affixIds.length > 0) player.skillAffixes[skill.id] = affixIds;
  else if (!Array.isArray(player.skillAffixes[skill.id])) player.skillAffixes[skill.id] = [];

  if (!player.equippedSkills || typeof player.equippedSkills !== 'object') {
    player.equippedSkills = { attack: null, heavy: null, movement: null, ultimate: null, passive: null };
  }
  player.equippedSkills.attack = skill.id;

  const derived = computeDerivedStats(state);
  player.hp = derived.hpMax;
  player.mp = derived.mpMax;
  clampPlayerVitals(state);

  mortalState.ascensionPath = pathTitle;
  mortalState.pendingAscension = null;
  mortalState.recommendedSectId = null;

  const region = REGIONS.find((item) => item.id === player.regionId);
  const regionName = region ? region.name : '永宁州城';
  const sectName = sect ? sect.name : '';
  const storyText = options.storyText
    || `${player.name}在${regionName}坐定，把第一口气沉进丹田，自此踏入炼气初期。`;
  addChronicle(
    state,
    '天下',
    `${player.name}在${regionName}走通「${pathTitle}」这条路，引气入道${sectName ? `，拜入${sectName}` : ''}，学的是${skill.name}。`,
  );
  addChronicle(
    state,
    '我',
    `${player.name}以「${pathTitle}」踏入炼气初期${sectName ? `，成了${sectName}的人` : ''}。`,
  );

  return {
    ok: true,
    ascended: true,
    pathId: options.pathId || pathTitle,
    pathTitle,
    storyText,
    skillId: skill.id,
    skillName: skill.name,
    sectId: sect ? sect.id : null,
    sectName,
    sectRank: sect ? player.sectRank : 0,
    mpMax: derived.mpMax,
    hpMax: derived.hpMax,
    msg: `${pathTitle}成了，${player.name}自此踏入炼气初期${sectName ? `，拜入${sectName}` : ''}。`,
  };
}

export function tryStudyManualToAscend(state, itemId, mode = 'steady') {
  if (!state || !state.player) return { ok: false, msg: '没有可用的角色存档。' };
  const player = state.player;
  const mortalState = ensureMortalState(state);
  if (player.isMortal !== true) {
    return { ok: false, msg: '已经引气入道，不必再翻这本旧册。' };
  }
  const manual = STUDY_MANUALS[itemId];
  if (!manual) return { ok: false, msg: '这件东西上没写吐纳的法子。' };
  if (getItemQty(state, itemId) <= 0) {
    return { ok: false, msg: `背包里没有${manual.name}。` };
  }
  const studyMode = mode === 'bold' ? 'bold' : 'steady';
  if (studyMode === 'bold' && itemId !== 'yinqi_broken_page') {
    return { ok: false, msg: '这本旧册虽全，上头没有残页那几行硬引的写法，急不来。' };
  }

  if (studyMode === 'bold') {
    const { rolledMonth, monthEvents } = consumeDays(state, 6);
    mortalState.studyCount = (Number(mortalState.studyCount) || 0) + 1;
    if (!player.statsBase || typeof player.statsBase !== 'object') player.statsBase = {};
    player.statsBase.atk = Math.max(1, (Number(player.statsBase.atk) || 14) + 3);
    const asc = ascendFromMortal(state, {
      pathId: 'manual_bold',
      pathTitle: '硬读残页',
      storyText: manual.boldStory,
      debtDelta: 1,
      extraAffix: true,
    });
    return { ...asc, mode: studyMode, rolledMonth, monthEvents };
  }

  const prevCount = Number(mortalState.studyCount) || 0;
  // 首次稳妥研读：先触发气感萌动 / 破壳在即预兆，不直接白送入道
  if (prevCount === 0) {
    const { rolledMonth, monthEvents, survivalNote } = consumeDays(state, 3);
    mortalState.studyCount = 1;
    const omen = advanceMortalOmen(state, 45, 'manual', {
      forceStage: 3,
      title: '气感萌动 · 破壳在即',
      text: `你就着${manual.name}硬啃了三天，字虽然缺了一半，丹田却头一回轰地发烫，凡胎那层窗户纸已经松开一道缝。${survivalNote ? `（${survivalNote}）` : ''}`,
      nextHint: '先吃足干粮或热饭（饱腹≥35），再回「落脚处」定下心神冲关，就能正式引气入道。',
    }) || {
      triggered: true,
      stage: 3,
      stageName: OMEN_STAGE_NAMES[3],
      title: '气感萌动 · 破壳在即',
      text: `你就着${manual.name}硬啃了三天，丹田头一回发烫，凡胎那层窗户纸已经松开一道缝。`,
      nextHint: '先吃足干粮或热饭（饱腹≥35），再回「落脚处」定下心神冲关，就能正式引气入道。',
    };
    clampPlayerVitals(state);
    return {
      ok: true,
      ascended: false,
      omenOnly: true,
      omenTriggered: omen,
      mode: studyMode,
      attempt: 1,
      studyCount: 1,
      msg: `${omen.title}！先吃饱肚子，再来静坐破关就能踏入炼气初期。`,
      rolledMonth,
      monthEvents,
    };
  }

  // 第二次稳妥研读：需要足够饱腹/口粮支撑
  const curSat = player.satiety !== undefined ? Number(player.satiety) : 85;
  const hasFoodBackup = getItemQty(state, 'ration_biscuit') > 0
    || getItemQty(state, 'ration_meat') > 0
    || getItemQty(state, 'bigu_pill') > 0;
  if (curSat < 35 && !hasFoodBackup) {
    return {
      ok: false,
      hungry: true,
      msg: `肚子空得直叫（饱腹${Math.round(curSat)}/100），这会儿硬冲气血吃不消。先去吃口热饭或备点干粮，再来引气破关。`,
    };
  }

  const { rolledMonth, monthEvents } = consumeDays(state, 6);
  const attempt = prevCount + 1;
  mortalState.studyCount = attempt;
  const asc = ascendFromMortal(state, {
    pathId: itemId === 'market_yinqi_book' ? 'manual_book' : 'manual_page',
    pathTitle: manual.steadyTitle,
    storyText: manual.steadyStory,
  });
  return { ...asc, mode: studyMode, attempt, rolledMonth, monthEvents };
}

export function useRecommendTokenToAscend(state) {
  if (!state || !state.player) return { ok: false, msg: '没有可用的角色存档。' };
  const player = state.player;
  const mortalState = ensureMortalState(state);
  if (player.isMortal !== true) {
    return { ok: false, msg: '已经引气入道，引荐牌用不上了。' };
  }
  if (getItemQty(state, 'sect_recommend_token') <= 0) {
    return { ok: false, msg: '身上没有宗门杂役引荐牌。' };
  }
  const wanted = mortalState.recommendedSectId || 'kunlun';
  const sect = SECTS.find((item) => item.id === wanted)
    || SECTS.find((item) => item.id === 'kunlun')
    || SECTS[0];
  if (!sect) return { ok: false, msg: '引荐牌上的山门印认不出来。' };

  removeItem(state, 'sect_recommend_token', 1);
  const skillId = SECT_STARTER_SKILL[sect.id] || ROOT_STARTER_SKILL[sect.rootFocus] || null;
  const storyText = `你把杂役木牌拍在${sect.name}的值守案上。守山师兄翻看烙印，嗤笑一声：“算你小子撞大运。”转身领你去偏殿领了青布衫和入门薄册。当晚同屋几个外门杂役打着呼噜，你靠在墙角连啃三遍口诀，丹田轰然一热，这口真气总算攥进了自己手里。`;
  const asc = ascendFromMortal(state, {
    pathId: 'recommend_token',
    pathTitle: '持牌入宗',
    storyText,
    sectId: sect.id,
    sectRank: 0,
    skillId,
  });
  return { ...asc, recommendSectId: sect.id };
}

export function askNpcForCultivationGuide(state, npcId) {
  if (!state || !state.player) return { ok: false, msg: '没有可用的角色存档。' };
  const player = state.player;
  ensureMortalState(state);
  if (player.isMortal !== true) {
    return { ok: false, msg: '已经引气入道，不必再请教这个。' };
  }
  const npc = Array.isArray(state.npcs)
    ? state.npcs.find((row) => row && row.id === npcId)
    : null;
  if (!npc || npc.alive === false) return { ok: false, msg: '名录里找不到这个人。' };
  if (npc.isMortal === true) return { ok: false, msg: `${npc.name}自己都没引气入道，教不了你。` };
  const affinity = Number(npc.affinity) || 0;
  if (affinity < 25) {
    return {
      ok: false,
      msg: `${npc.name}和你还没熟到这个份上，请教引气要好感不低于25。`,
      affinity,
      required: 25,
    };
  }
  const root = ROOT_GUIDE_TEXT[npc.root] ? npc.root : 'sword';
  const guideText = ROOT_GUIDE_TEXT[root](npc.name);
  const asc = ascendFromMortal(state, {
    pathId: 'npc_guide',
    pathTitle: '受人指点',
    storyText: guideText,
    skillId: ROOT_STARTER_SKILL[root] || null,
    bonusRoots: { [root]: 1 },
  });
  return {
    ...asc,
    guideText,
    lines: [guideText],
    npcId: npc.id,
    npcName: npc.name,
  };
}

export function checkMartialAscension(state) {
  if (!state || !state.player) return { ok: false, ascended: false, msg: '没有可用的角色存档。' };
  const player = state.player;
  const mortalState = ensureMortalState(state);
  if (player.isMortal !== true) {
    return { ok: false, ascended: false, msg: '已经引气入道。' };
  }
  mortalState.wins = (Number(mortalState.wins) || 0) + 1;
  const wins = mortalState.wins;
  if (wins < 3) {
    const omenTriggered = advanceMortalOmen(state, wins === 1 ? 30 : 40, 'martial', {
      forceStage: wins === 1 ? 1 : 3,
      title: wins === 1 ? '异兆初显 · 筋骨生热' : '破壳在即 · 蛮气将开',
      text: wins === 1
        ? '第一场硬架打完，双臂发酸，小腹却隐隐泛起一点暖意，力气比平素大了半截。'
        : '两场硬架下来，你收拳时指节噼啪作响，胸口憋着的热流直往丹田撞——再赢一场就能冲开凡壳！',
      nextHint: `再赢${3 - wins}场硬架，就能以武入道。`,
    });
    return {
      ok: true,
      ascended: false,
      wins,
      needed: 3,
      omenTriggered,
      msg: `野地里又撂倒一个，浑身冒汗，架子倒越打越顺。再赢${3 - wins}场，憋在胸口那股蛮气准能冲开。`,
    };
  }
  const asc = ascendFromMortal(state, {
    pathId: 'martial',
    pathTitle: '以武入道',
    storyText: MARTIAL_STORY,
    bonusRoots: { body: 4 },
    skillId: 'body_beng',
  });
  return { ...asc, wins, needed: 3 };
}

export function restAsMortal(state, days = 5) {
  if (!state || !state.player) return { ok: false, msg: '没有可用的角色存档。' };
  const player = state.player;
  ensureMortalState(state);
  if (player.isMortal !== true) {
    return { ok: false, msg: '已经引气入道，回气打个坐就行。' };
  }
  const count = Math.max(1, Math.floor(Number(days) || 5));
  const { rolledMonth, monthEvents } = consumeDays(state, count);
  const derived = computeDerivedStats(state);
  const before = Number(player.hp) || 0;
  const heal = Math.round(derived.hpMax * 0.6);
  player.hp = Math.min(derived.hpMax, before + heal);
  clampPlayerVitals(state);
  const msg = `你在落脚处躺了${count}天，脚底水泡全干了，气血回来${player.hp - before}点。`;
  addChronicle(state, '我', `${player.name}在落脚处歇了${count}天，缓过劲来。`);
  return {
    ok: true,
    msg,
    hp: player.hp,
    hpBefore: before,
    days: count,
    rolledMonth,
    monthEvents,
  };
}
