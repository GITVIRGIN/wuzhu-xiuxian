import { SKILLS, ITEMS, getItemById, getSkillById } from '../data/items-skills.js';
import {
  ensureV2State,
  addChronicle,
  addItem,
  getDateLabel,
  learnSkill,
  rollSkillAffix,
  randInt,
  pickRandom,
} from './state.js';
import { buildNpcEnemy } from './npc-social.js';

let auctionSeq = 0;

const HAMMER_LABELS = ['起拍', '一锤', '二锤', '落槌'];

const SIGNATURE_BIDDER_IDS = [
  'shopkeeper',
  'zhao_leigong',
  'hu_jiuniang',
  'lu_qinglu',
  'shen_qingshuang',
];

const NERVE_BY_ID = {
  shopkeeper: 0.46,
  zhao_leigong: 0.78,
  hu_jiuniang: 0.62,
  lu_qinglu: 0.38,
  shen_qingshuang: 0.55,
};

const ROOT_NERVE = {
  sword: 0.68,
  thunder: 0.74,
  water: 0.5,
  ghost: 0.4,
  body: 0.66,
  talisman: 0.44,
};

const BIDDER_LINES = {
  shopkeeper: {
    follow: [
      '苏州断指掌柜拨了下算盘，慢悠悠开口：“小本买卖也得跟一手，这可是压箱底的货。”',
      '掌柜眯眼把香灰敲平：“再加这个数，我还转得开。”',
    ],
    giveup: [
      '掌柜把扇子一合，笑道：“过了过了，再添就要折本咯。”',
    ],
    stiffen: [
      '掌柜笑意收了半分，把算盘往里一推：“行，那就再走一手。”',
    ],
    shaken: [
      '掌柜拨算盘的手慢了半拍，笑容有点发僵：“这位客官，好大的气性。”',
    ],
    mock: [
      '掌柜摇着扇子笑：“嗓门大，钱袋未必沉呐。”',
    ],
  },
  zhao_leigong: {
    follow: [
      '赵雷公把酒葫芦往桌上一顿：“嘿，这价我得接，酒钱先欠着！”',
      '赵雷公捋起袖子：“再加一口，我这把老骨头还跟得起。”',
    ],
    giveup: [
      '赵雷公啧了一声，灌了口酒：“行，你有种，这一回我不争了。”',
    ],
    stiffen: [
      '赵雷公把葫芦一搁，嗓门沉下来：“你当我吓大的？我再加一口。”',
    ],
    shaken: [
      '赵雷公把酒葫芦攥紧了些，喉咙动了一下，没再接话。',
    ],
    mock: [
      '赵雷公笑得直咳嗽：“年轻人，抬价也得看兜里深浅。”',
    ],
  },
  hu_jiuniang: {
    follow: [
      '胡九娘合起折扇，眼角一弯：“再加一点，我陪你再走一遭。”',
      '胡九娘扇骨轻敲掌心：“这价，我出得起。”',
    ],
    giveup: [
      '胡九娘扇子一摆，笑意没散：“过了我的缘分，让给你。”',
    ],
    stiffen: [
      '胡九娘收起笑，折扇慢慢打开：“想唬我？那你可挑错人了。”',
    ],
    shaken: [
      '胡九娘收了笑，折扇停在半开处，眼神在台上台下打转。',
    ],
    mock: [
      '胡九娘掩口笑：“这位小哥，装得倒像常来拍场的。”',
    ],
  },
  lu_qinglu: {
    follow: [
      '陆青箓翻了一页簿子：“这个数，还写得进去。”',
      '陆青箓把笔尖在纸上顿了顿：“添一口，不算出格。”',
    ],
    giveup: [
      '陆青箓合上簿子，摇了摇头：“再添，就记不下喽。”',
    ],
    stiffen: [
      '陆青箓把指节按在纸页边，慢声道：“那我就添到你想不到的数。”',
    ],
    shaken: [
      '陆青箓捏着笔杆顿了顿，墨滴悬在纸面上没落下去。',
    ],
    mock: [
      '陆青箓头也不抬：“价喊得响，未必真敢落槌。”',
    ],
  },
  shen_qingshuang: {
    follow: [
      '沈清霜看了一眼台上：“我跟。”',
      '沈清霜声音不高：“再添一手。”',
    ],
    giveup: [
      '沈清霜收回目光：“到此为止。”',
    ],
    stiffen: [
      '沈清霜手按剑鞘，声音不高：“价钱随你抬，我接得住。”',
    ],
    shaken: [
      '沈清霜眉梢微动，按在剑鞘上的手松了半分。',
    ],
    mock: [
      '沈清霜淡淡道：“场上讲价，不讲脸色。”',
    ],
  },
};

const ROOT_LINES = {
  sword: {
    follow: ['{name}按了按剑柄：“这一口我还接得住。”'],
    giveup: ['{name}把剑穗一收：“罢了，让给你。”'],
    stiffen: ['{name}手按剑鞘：“那就再添一口。”'],
    shaken: ['{name}按剑的手顿了顿，脸色沉了几分。'],
    mock: ['{name}冷眼瞥来：“嘴上加价，手里也得有货。”'],
  },
  thunder: {
    follow: ['{name}掌心噼啪一响：“跟！”'],
    giveup: ['{name}把手收回袖里：“不跟了，算你狠。”'],
    stiffen: ['{name}眉一挑：“你越抬，我越要接。”'],
    shaken: ['{name}掌心电光闪了一下，又暗下去。'],
    mock: ['{name}嗤笑：“拍场不是唱戏，光吆喝没用。”'],
  },
  water: {
    follow: ['{name}把折扇一开一合：“这个价，顺水推舟。”'],
    giveup: ['{name}摇头：“水涨船高，我不搭这条船了。”'],
    stiffen: ['{name}眼神一沉：“再添一手，看谁先松口。”'],
    shaken: ['{name}折扇遮了半张脸，笑意淡了。'],
    mock: ['{name}轻笑：“动静大，未必出得起。”'],
  },
  ghost: {
    follow: ['{name}低声说了句：“添一口。”'],
    giveup: ['{name}把袖口拢紧：“不争了。”'],
    stiffen: ['{name}抬眼：“那我也添一口。”'],
    shaken: ['{name}低头把袖口拢好，没再出声。'],
    mock: ['{name}慢悠悠道：“死人钱好花，活人价难跟。”'],
  },
  body: {
    follow: ['{name}把袖子往上撸了撸：“我出这个数！”'],
    giveup: ['{name}挠了挠后脑：“得，兜里见底了。”'],
    stiffen: ['{name}把桌角一拍：“加就加！”'],
    shaken: ['{name}肩膀绷了一下，慢慢靠回椅背。'],
    mock: ['{name}咧嘴笑：“嗓门大就一定能拍走？”'],
  },
  talisman: {
    follow: ['{name}掐了掐指节：“跟一手。”'],
    giveup: ['{name}叹口气：“这回不跟了。”'],
    stiffen: ['{name}把符纸往袖里一塞：“那我添一口。”'],
    shaken: ['{name}指节在桌上敲了两下，停住了。'],
    mock: ['{name}笑道：“虚张声势谁不会。”'],
  },
};

const GENERIC_LINES = {
  follow: ['后排有人举了举木牌：“添一口。”'],
  giveup: ['那人把手一摆：“不争了。”'],
  stiffen: ['那人把木牌往桌上一拍：“再添一手，看谁先眨眼。”'],
  shaken: ['那人脸上的笑挂了片刻，把举到一半的牌子放低了。'],
  mock: ['边上有旁人低声笑：“拍场里，嗓门可抵不了银子。”'],
};

function addAuctionLog(session, text, extra = {}) {
  const line = String(text || '');
  if (!line) return null;
  if (!Array.isArray(session.log)) session.log = [];
  if (!Array.isArray(session.logEntries)) session.logEntries = [];
  session.log.push(line);
  const entry = { text: line, ...extra };
  session.logEntries.push(entry);
  return entry;
}

function fillLine(line, bidder) {
  return String(line || '').replace(/\{name\}/g, bidder ? bidder.name : '');
}

function pickBidderLine(bidder, key) {
  const byId = bidder && BIDDER_LINES[bidder.id] ? BIDDER_LINES[bidder.id][key] : null;
  if (Array.isArray(byId) && byId.length > 0) return fillLine(pickRandom(byId), bidder);
  const byRoot = bidder && ROOT_LINES[bidder.root] ? ROOT_LINES[bidder.root][key] : null;
  if (Array.isArray(byRoot) && byRoot.length > 0) return fillLine(pickRandom(byRoot), bidder);
  const generic = GENERIC_LINES[key] || [];
  return fillLine(pickRandom(generic) || '', bidder);
}

function shuffle(list) {
  const copy = Array.isArray(list) ? list.slice() : [];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function makeItemLot(item, qty, kind, priceScale) {
  const scale = kind === 'semi_annual' ? 1.1 : 0.95;
  const basePrice = Math.max(10, Math.round((Number(item.price) || 10) * qty * scale * priceScale));
  return {
    kind: 'item',
    itemId: item.id,
    skillId: null,
    name: qty > 1 ? `${item.name}×${qty}` : item.name,
    qty,
    rarity: item.rarity,
    icon: item.icon,
    basePrice,
    desc: item.desc,
    category: item.category,
    affixId: null,
    affix: null,
  };
}

function buildLots(state, session, kind) {
  const player = state.player;
  const realmIdx = Number(player.realmIdx) || 0;
  const learned = Array.isArray(player.learnedSkills) ? player.learnedSkills : [];
  const count = randInt(3, 4);
  const priceScale = kind === 'semi_annual' ? 1.0 : 0.82;
  const budget = (kind === 'semi_annual' ? 560 : 280) + realmIdx * 280;
  const rgbPrice = { green: 10, blue: 45, purple: 130, orange: 260, red: 420 };

  const allUnlearned = SKILLS.filter(
    (skill) => !skill.isMortalSkill && !learned.includes(skill.id) && Number(skill.realmMin || 0) <= realmIdx + 1,
  );
  const allowRed = kind === 'semi_annual' && realmIdx >= 4 && Math.random() < 0.18;
  const skillPool = kind === 'semi_annual'
    ? allUnlearned.filter((s) => (allowRed ? ['purple', 'orange', 'red'].includes(s.rarity) : ['purple', 'orange'].includes(s.rarity)))
    : allUnlearned.filter((s) => (Math.random() < 0.15 ? ['blue', 'purple', 'orange'].includes(s.rarity) : ['blue', 'purple'].includes(s.rarity)));
  const finalSkillPool = skillPool.length > 0 ? skillPool : allUnlearned.filter((s) => s.rarity !== 'red');
  const artifactList = ITEMS.filter((item) => item.category === 'artifact');
  const artifactPool = kind === 'semi_annual'
    ? artifactList.filter((it) => (allowRed ? ['purple', 'orange', 'red'].includes(it.rarity) : ['purple', 'orange'].includes(it.rarity)))
    : artifactList.filter((it) => ['blue', 'purple'].includes(it.rarity));
  const artifacts = artifactPool.length > 0 ? artifactPool : artifactList.filter((it) => it.rarity !== 'red');
  const pillList = ITEMS.filter((item) => item.category === 'breakthrough');
  const pillPool = pillList.filter((item) => Number(item.price || 0) <= budget + 400);
  const pills = pillPool.length > 0 ? pillPool : pillList.slice(0, 2);

  const candidates = [];
  const usedItems = new Set();
  const usedSkills = new Set();

  const pushSkill = () => {
    const avail = finalSkillPool.filter((skill) => !usedSkills.has(skill.id));
    if (avail.length === 0) return false;
    const skill = pickRandom(avail);
    usedSkills.add(skill.id);
    const affix = rollSkillAffix(skill);
    const redFloor = skill.rarity === 'red' ? 1800 : 50;
    const basePrice = Math.max(
      redFloor,
      Math.round((45 + Number(skill.realmMin || 0) * 45 + (rgbPrice[skill.rarity] || 20)) * priceScale),
    );
    candidates.push({
      kind: 'skill',
      skillId: skill.id,
      itemId: null,
      name: `${skill.name}秘籍`,
      qty: 1,
      rarity: skill.rarity,
      icon: skill.icon,
      basePrice,
      desc: skill.desc,
      category: 'skill',
      affixId: affix ? affix.id : null,
      affix: affix
        ? { id: affix.id, name: affix.name, rarity: affix.rarity, tag: affix.tag, desc: affix.desc }
        : null,
      buildTag: skill.buildTag,
      slot: skill.slot,
      root: skill.root,
    });
    return true;
  };

  const pushArtifact = () => {
    const avail = artifacts.filter((item) => !usedItems.has(item.id));
    if (avail.length === 0) return false;
    const item = pickRandom(avail);
    usedItems.add(item.id);
    candidates.push(makeItemLot(item, 1, kind, priceScale));
    return true;
  };

  const pushPill = () => {
    const avail = pills.filter((item) => !usedItems.has(item.id));
    if (avail.length === 0) return false;
    const item = pickRandom(avail);
    usedItems.add(item.id);
    candidates.push(makeItemLot(item, 1, kind, priceScale));
    return true;
  };

  const pushShard = () => {
    if (usedItems.has('xuanlu_shard')) return false;
    const item = getItemById('xuanlu_shard');
    if (!item) return false;
    usedItems.add('xuanlu_shard');
    const qty = randInt(1, kind === 'semi_annual' ? 3 : 2);
    candidates.push(makeItemLot(item, qty, kind, priceScale));
    return true;
  };

  if (skillPool.length > 0) pushSkill();
  pushArtifact();
  if (count >= 4 || Math.random() < 0.75) pushPill();
  if (candidates.length < count) pushShard();

  let guard = 0;
  while (candidates.length < count && guard < 24) {
    guard += 1;
    const roll = Math.random();
    let added = false;
    if (roll < 0.35) added = pushSkill();
    else if (roll < 0.7) added = pushArtifact();
    else if (roll < 0.9) added = pushPill();
    else added = pushShard();
    if (!added) added = pushShard() || pushPill() || pushArtifact() || pushSkill();
    if (!added) break;
  }

  const picked = shuffle(candidates).slice(0, Math.max(1, count));
  return picked.map((lot, idx) => ({ ...lot, id: `${session.id}_lot_${idx + 1}` }));
}

function buildBidders(state) {
  const alive = (state.npcs || []).filter((npc) => npc && npc.alive !== false);
  if (alive.length === 0) return [];
  const count = Math.min(alive.length, randInt(3, 4));
  const chosen = [];
  for (const id of SIGNATURE_BIDDER_IDS) {
    if (chosen.length >= count) break;
    const npc = alive.find((row) => row.id === id);
    if (npc) chosen.push(npc);
  }
  const rest = alive.filter((npc) => !chosen.includes(npc));
  while (chosen.length < count && rest.length > 0) {
    const idx = Math.floor(Math.random() * rest.length);
    chosen.push(rest.splice(idx, 1)[0]);
  }
  return chosen.map((npc) => {
    const baseNerve = NERVE_BY_ID[npc.id] !== undefined
      ? NERVE_BY_ID[npc.id]
      : (ROOT_NERVE[npc.root] !== undefined ? ROOT_NERVE[npc.root] : 0.5);
    const nerve = Math.max(
      0.2,
      Math.min(0.9, Math.round((baseNerve + (Math.random() - 0.5) * 0.16) * 100) / 100),
    );
    return {
      id: npc.id,
      npcId: npc.id,
      name: npc.name,
      title: npc.title || '',
      portrait: npc.portrait,
      avatar: npc.avatar,
      root: npc.root,
      gender: npc.gender,
      personality: npc.personality || '',
      nerve,
      wealth: Math.max(20, Number(npc.money) || 0),
      active: true,
      daunted: false,
      maxBid: 0,
      scoutReveal: null,
      lastLine: '',
    };
  });
}

function computeMaxBid(bidder, lot, session) {
  const base = Math.max(1, Number(lot.basePrice) || 1);
  if (bidder.wealth < base) return Math.max(0, Math.floor(bidder.wealth));
  const wealthFactor = Math.max(0.5, Math.min(2.4, bidder.wealth / 300));
  const kindMul = session.kind === 'semi_annual' ? 1.15 : 0.95;
  let cap = Math.round(base * (0.85 + bidder.nerve * 1.15 * wealthFactor) * kindMul);
  if (bidder.daunted) cap = Math.round(cap * 0.82);
  return Math.min(Math.floor(bidder.wealth), Math.max(base, cap));
}

function setupLot(session, state) {
  const lot = session.lots[session.lotIdx];
  if (!lot) return;
  session.currentBid = Math.max(1, Number(lot.basePrice) || 1);
  session.highestBidder = null;
  session.hammerStage = 0;
  session.status = 'bidding';
  session.bluffUsed = false;
  session.scoutedBidderIds = [];
  session.winner = null;
  session.pendingPursue = null;

  for (const bidder of session.bidders) {
    bidder.active = true;
    bidder.daunted = false;
    bidder.scoutReveal = null;
    bidder.lastLine = '';
    bidder.maxBid = computeMaxBid(bidder, lot, session);
  }

  const aliveBidders = session.bidders.filter((bidder) => bidder.active);
  if (aliveBidders.length > 0 && aliveBidders.every((bidder) => bidder.maxBid <= session.currentBid)) {
    const richest = aliveBidders.slice().sort((a, b) => b.wealth - a.wealth)[0];
    if (richest && richest.wealth > session.currentBid) {
      richest.maxBid = Math.min(richest.wealth, Math.round(session.currentBid * 1.25));
      richest.active = true;
    }
  }

  addAuctionLog(
    session,
    `第${session.lotIdx + 1}件「${lot.name}」搬上台来，底价${session.currentBid}文，诸位请开价。`,
    { type: 'lot', lotId: lot.id, hammerStage: 0, bid: session.currentBid },
  );
}

export function canOpenAuction(state, kind = 'night_market') {
  if (!state || !state.player) return { ok: false, msg: '没有可用的角色存档。' };
  ensureV2State(state);
  const auctionKind = kind === 'semi_annual' ? 'semi_annual' : 'night_market';
  const player = state.player;
  if (player.regionId !== 'yongning') {
    return { ok: false, msg: '拍场设在永宁州城，先赶回去再说。', kind: auctionKind };
  }
  const month = Number(state.clock && state.clock.totalMonths) || 0;
  if (auctionKind === 'semi_annual') {
    if (!(state.world && state.world.auctionOpen)) {
      return { ok: false, msg: '半年大拍还没开张，三月、九月才开棚。', kind: auctionKind };
    }
    if (state.auction.lastGrandMonth === month) {
      return { ok: false, msg: '这一场半年大拍已经进去过了，下一场等秋后再来。', kind: auctionKind };
    }
    return { ok: true, msg: '半年大拍开棚了，堂子里人声鼎沸。', kind: auctionKind };
  }
  if (state.auction.lastNightMonth === month) {
    return { ok: false, msg: '这个月的黑市夜拍已经散了，下个月再来蹲。', kind: auctionKind };
  }
  return { ok: true, msg: '今夜黑市有拍，棚子里刚点起两盏暗灯。', kind: auctionKind };
}

export function createAuctionSession(state, kind = 'night_market') {
  ensureV2State(state);
  const auctionKind = kind === 'semi_annual' ? 'semi_annual' : 'night_market';
  if (!canOpenAuction(state, auctionKind).ok) return null;

  auctionSeq += 1;
  const session = {
    id: `auction_${Date.now()}_${auctionSeq}`,
    kind: auctionKind,
    title: auctionKind === 'semi_annual' ? '永宁半年大拍' : '永宁黑市夜拍',
    lotIdx: 0,
    lots: [],
    bidders: [],
    currentBid: 0,
    highestBidder: null,
    hammerStage: 0,
    status: 'bidding',
    log: [],
    scoutedBidderIds: [],
    bluffUsed: false,
    pendingPursue: null,
    winner: null,
    results: [],
    logEntries: [],
    onEvent: null,
  };

  session.lots = buildLots(state, session, auctionKind);
  session.bidders = buildBidders(state);
  const month = Number(state.clock && state.clock.totalMonths) || 0;
  if (auctionKind === 'semi_annual') state.auction.lastGrandMonth = month;
  else state.auction.lastNightMonth = month;

  const intro = auctionKind === 'semi_annual'
    ? '半年大拍开棚，堂子里挤得转不开身，拍师把惊堂木往案上一拍。'
    : '夜里这场黑市拍不点灯笼，来的人都压低了斗笠，拍师咳了一声，示意开锣。';
  addAuctionLog(session, intro, { type: 'intro' });
  if (session.bidders.length > 0) {
    addAuctionLog(
      session,
      `台下坐着${session.bidders.map((bidder) => bidder.name).join('、')}，各自揣着心思。`,
      { type: 'seats' },
    );
  }
  setupLot(session, state);
  return session;
}

function awardLotToPlayer(state, lot, price) {
  const player = state.player;
  if (price > 0) player.money = Math.max(0, (Number(player.money) || 0) - price);
  let note = '';
  if (lot.kind === 'skill') {
    const skill = getSkillById(lot.skillId);
    if (skill) {
      const learned = learnSkill(state, lot.skillId);
      if (learned && learned.ok) {
        if (lot.affixId) {
          if (!player.skillAffixes || typeof player.skillAffixes !== 'object') {
            player.skillAffixes = {};
          }
          player.skillAffixes[lot.skillId] = [lot.affixId];
        }
        note = `秘籍当场翻开，${skill.name}算是入了门。`;
      }
    }
  } else if (lot.itemId) {
    addItem(state, lot.itemId, Math.max(1, Number(lot.qty) || 1));
  }
  return note;
}

function hammerToPlayer(session, state) {
  const lot = session.lots[session.lotIdx];
  const player = state.player;
  const price = Number(session.currentBid) || 1;
  const note = awardLotToPlayer(state, lot, price);

  session.hammerStage = 3;
  session.status = 'sold';
  session.highestBidder = 'player';
  session.pendingPursue = null;
  session.winner = {
    kind: 'player',
    id: 'player',
    npcId: null,
    name: player.name,
    price,
    lotId: lot.id,
    lotName: lot.name,
    lotKind: lot.kind,
    itemId: lot.itemId || null,
    skillId: lot.skillId || null,
    lot,
  };
  const result = {
    lotId: lot.id,
    lotName: lot.name,
    lotKind: lot.kind,
    winner: 'player',
    winnerId: 'player',
    winnerName: player.name,
    price,
  };
  session.results.push(result);
  addAuctionLog(
    session,
    `落槌！「${lot.name}」归了${player.name}，成交价${price}文${note ? `。${note}` : '。'}`,
    { type: 'sold', winner: 'player', price, hammerStage: 3 },
  );
  addChronicle(state, '我', `${player.name}在${session.title}花${price}文拍下${lot.name}。`);
  return result;
}

function awardLotToNpc(state, bidder, lot, price) {
  const npc = Array.isArray(state.npcs) ? state.npcs.find((row) => row && row.id === bidder.id) : null;
  if (!npc) return;
  const pay = Math.min(Math.max(0, Number(npc.money) || 0), price);
  npc.money = Math.max(0, (Number(npc.money) || 0) - pay);
  bidder.wealth = npc.money;
  if (lot.kind === 'item' && lot.itemId) {
    if (!Array.isArray(npc.inventory)) npc.inventory = [];
    const qty = Math.max(1, Number(lot.qty) || 1);
    const entry = npc.inventory.find((row) => row && row.id === lot.itemId);
    if (entry) entry.qty = (Number(entry.qty) || 0) + qty;
    else npc.inventory.push({ id: lot.itemId, qty });
  }
}

function hammerToNpc(session, state, bidder) {
  const lot = session.lots[session.lotIdx];
  const price = Number(session.currentBid) || 1;
  awardLotToNpc(state, bidder, lot, price);

  session.hammerStage = 3;
  session.status = 'sold';
  session.highestBidder = bidder.id;
  session.winner = {
    kind: 'npc',
    id: bidder.id,
    npcId: bidder.id,
    name: bidder.name,
    price,
    lotId: lot.id,
    lotName: lot.name,
    lotKind: lot.kind,
    itemId: lot.itemId || null,
    skillId: lot.skillId || null,
    lot,
  };
  session.pendingPursue = {
    npcId: bidder.id,
    bidderId: bidder.id,
    npcName: bidder.name,
    name: bidder.name,
    price,
    lotId: lot.id,
    lotName: lot.name,
    lotKind: lot.kind,
    lot,
    lotIndex: session.lotIdx,
    options: [
      { id: 'negotiate', label: '散场尾随求让' },
      { id: 'ambush', label: '城外截胡' },
      { id: 'give_up', label: '算了' },
    ],
  };
  const result = {
    lotId: lot.id,
    lotName: lot.name,
    lotKind: lot.kind,
    winner: 'npc',
    winnerId: bidder.id,
    winnerName: bidder.name,
    price,
  };
  session.results.push(result);
  addAuctionLog(
    session,
    `落槌！「${lot.name}」归了${bidder.name}，成交价${price}文。`,
    { type: 'sold', winner: 'npc', winnerId: bidder.id, price, hammerStage: 3 },
  );
  addChronicle(state, '天下', `${bidder.name}在${session.title}花${price}文拍走${lot.name}。`);
  return result;
}

function runNpcBidReactions(session) {
  const playerBidAmount = Number(session.currentBid) || 1;
  for (const bidder of session.bidders) {
    if (!bidder.active) continue;
    if (bidder.maxBid < playerBidAmount) {
      bidder.active = false;
      const line = pickBidderLine(bidder, 'giveup');
      bidder.lastLine = line;
      addAuctionLog(session, line, { type: 'giveup', npcId: bidder.id });
    }
  }

  const able = session.bidders.filter(
    (bidder) => bidder.active && bidder.maxBid >= Math.max(playerBidAmount + 1, Math.round(playerBidAmount * 1.02)),
  );
  if (able.length === 0) return { outbid: null };

  able.sort((a, b) => {
    const wa = (a.maxBid - playerBidAmount) * a.nerve;
    const wb = (b.maxBid - playerBidAmount) * b.nerve;
    return wb - wa;
  });
  const top = able[0];
  const headroom = top.maxBid - playerBidAmount;
  const willCounter = Math.random() < Math.min(
    0.92,
    0.45 + top.nerve * 0.45 + Math.min(0.2, headroom / Math.max(1, playerBidAmount)),
  );
  if (!willCounter) return { outbid: null };

  const stepPct = 0.04 + top.nerve * 0.08;
  let counter = Math.round(playerBidAmount * (1 + stepPct));
  if (counter <= playerBidAmount) counter = playerBidAmount + 1;
  counter = Math.min(top.maxBid, counter);
  if (counter <= playerBidAmount) return { outbid: null };

  session.currentBid = counter;
  session.highestBidder = top.id;
  const line = pickBidderLine(top, 'follow');
  top.lastLine = line;
  addAuctionLog(session, `${line} 台上改口：${top.name}出${counter}文。`, {
    type: 'bid',
    npcId: top.id,
    bid: counter,
    hammerStage: 0,
  });
  return {
    outbid: {
      id: top.id,
      name: top.name,
      bid: counter,
      line,
    },
  };
}

export function playerBid(session, state, incrementPct = 10) {
  if (!session || !state) return { ok: false, msg: '拍场还没摆开。' };
  ensureV2State(state);
  if (session.status !== 'bidding') return { ok: false, msg: '这一件已经落槌了。', session };
  if (session.pendingPursue) return { ok: false, msg: '先把上一手的事了结。', session };

  const lot = session.lots[session.lotIdx];
  if (!lot) return { ok: false, msg: '拍台上已经空了。', session };
  const pct = Number(incrementPct) === 25 ? 25 : 10;
  const current = Number(session.currentBid) || Number(lot.basePrice) || 1;
  const nextBid = Math.max(current + 1, Math.round(current * (1 + pct / 100)));
  const player = state.player;
  const money = Number(player.money) || 0;
  if (money < nextBid) {
    return {
      ok: false,
      msg: `这一口要${nextBid}文，钱袋里只有${money}文。`,
      need: nextBid,
      session,
    };
  }

  session.currentBid = nextBid;
  session.highestBidder = 'player';
  addAuctionLog(session, `${player.name}报出${nextBid}文，声音在棚子里落得很实。`, {
    type: 'bid',
    bidder: 'player',
    bid: nextBid,
  });

  const reaction = runNpcBidReactions(session);
  if (reaction.outbid) {
    session.hammerStage = 0;
    const outbidBy = reaction.outbid;
    return {
      ok: true,
      bid: nextBid,
      outbid: true,
      outbidBy,
      hammerStage: 0,
      sold: false,
      highestBidder: outbidBy.id,
      msg: `${outbidBy.name}把价抬到${outbidBy.bid}文，压过了你。`,
      session,
    };
  }

  const allFolded = session.bidders.every((bidder) => !bidder.active);
  if (allFolded) {
    addAuctionLog(session, '满场皆已收牌，无人再争。', {
      type: 'hammer',
      hammerStage: 3,
      bid: nextBid,
    });
    const result = hammerToPlayer(session, state);
    return {
      ok: true,
      bid: nextBid,
      sold: true,
      hammerStage: 3,
      hammerLabel: HAMMER_LABELS[3],
      winner: session.winner,
      result,
      msg: `落槌，${lot.name}归了你。`,
      session,
    };
  }

  const nextStage = Math.min(3, (Number(session.hammerStage) || 0) + 1);
  session.hammerStage = nextStage;
  if (nextStage >= 3) {
    const result = hammerToPlayer(session, state);
    return {
      ok: true,
      bid: nextBid,
      sold: true,
      hammerStage: 3,
      hammerLabel: HAMMER_LABELS[3],
      winner: session.winner,
      result,
      msg: `落槌，${lot.name}归了你。`,
      session,
    };
  }

  addAuctionLog(session, `拍师举起木槌：${HAMMER_LABELS[nextStage]}，${nextBid}文一次。`, {
    type: 'hammer',
    hammerStage: nextStage,
    bid: nextBid,
  });
  return {
    ok: true,
    bid: nextBid,
    sold: false,
    hammerStage: nextStage,
    hammerLabel: HAMMER_LABELS[nextStage],
    msg: `你加到${nextBid}文，拍师喊了${HAMMER_LABELS[nextStage]}。`,
    session,
  };
}

export function holdPlayerBid(session, state) {
  if (!session || !state) return { ok: false, msg: '拍场还没摆开。' };
  ensureV2State(state);
  if (session.status !== 'bidding') return { ok: false, msg: '这一件已经落槌了。', session };
  if (session.pendingPursue) return { ok: false, msg: '先把上一手的事了结。', session };
  if (session.highestBidder !== 'player') {
    return { ok: false, msg: '眼下不是你领跑，得先举牌出价。', session };
  }

  const lot = session.lots[session.lotIdx];
  if (!lot) return { ok: false, msg: '拍台上已经空了。', session };

  const active = session.bidders.filter((b) => b.active);
  if (active.length === 0) {
    addAuctionLog(session, '台下无人再举牌，拍师连敲三槌，定案成交。', {
      type: 'hammer',
      hammerStage: 3,
      bid: session.currentBid,
    });
    const result = hammerToPlayer(session, state);
    return {
      ok: true,
      sold: true,
      hammerStage: 3,
      hammerLabel: HAMMER_LABELS[3],
      winner: session.winner,
      result,
      msg: `无人再争，${lot.name}落槌归你。`,
      session,
    };
  }

  const reaction = runNpcBidReactions(session);
  if (reaction.outbid) {
    session.hammerStage = 0;
    return {
      ok: true,
      outbid: true,
      outbidBy: reaction.outbid,
      hammerStage: 0,
      sold: false,
      highestBidder: reaction.outbid.id,
      msg: `${reaction.outbid.name}半路插了一口，把价抬到${reaction.outbid.bid}文。`,
      session,
    };
  }

  const allFolded = session.bidders.every((b) => !b.active);
  const nextStage = allFolded ? 3 : Math.min(3, (Number(session.hammerStage) || 0) + 1);
  session.hammerStage = nextStage;
  if (nextStage >= 3) {
    if (allFolded) {
      addAuctionLog(session, '余下几人也都收了牌，无人再争。', {
        type: 'hammer',
        hammerStage: 3,
        bid: session.currentBid,
      });
    }
    const result = hammerToPlayer(session, state);
    return {
      ok: true,
      sold: true,
      hammerStage: 3,
      hammerLabel: HAMMER_LABELS[3],
      winner: session.winner,
      result,
      msg: `落槌，${lot.name}归了你。`,
      session,
    };
  }

  addAuctionLog(
    session,
    `拍师举起木槌：${HAMMER_LABELS[nextStage]}，${session.currentBid}文${nextStage === 2 ? '两次' : '一次'}，还有无人加价？`,
    { type: 'hammer', hammerStage: nextStage, bid: session.currentBid },
  );
  return {
    ok: true,
    sold: false,
    hammerStage: nextStage,
    hammerLabel: HAMMER_LABELS[nextStage],
    msg: `你稳坐未动，拍师喊了${HAMMER_LABELS[nextStage]}。`,
    session,
  };
}

export function playerBluff(session, state) {
  if (!session || !state) return { ok: false, msg: '拍场还没摆开。' };
  ensureV2State(state);
  if (session.status !== 'bidding') return { ok: false, msg: '这一件已经落槌了。', session };
  if (session.bluffUsed) {
    return { ok: false, msg: '同一件拍品，虚张声势只使得一回。', session };
  }
  session.bluffUsed = true;

  const player = state.player;
  const active = session.bidders.filter((bidder) => bidder.active);
  if (active.length === 0) {
    addAuctionLog(session, `${player.name}清了清嗓子，场中没人接他的眼色。`, { type: 'bluff' });
    return { ok: true, success: false, backfired: false, msg: '场里已经没人跟你争了，这一嗓子白喊。', session };
  }

  let target = active.find((bidder) => bidder.id === session.highestBidder) || null;
  if (!target) target = active.slice().sort((a, b) => b.maxBid - a.maxBid)[0];

  const reputation = Number(player.reputation) || 0;
  const realm = Number(player.realmIdx) || 0;
  const pressure = 0.5 + Math.min(0.25, reputation * 0.008) + Math.min(0.12, realm * 0.03);
  const chance = Math.max(0.15, Math.min(0.88, pressure - target.nerve * 0.42));
  let success = Math.random() < chance;

  if (!success && target.maxBid <= session.currentBid) {
    const alt = active.find((bidder) => bidder.id !== target.id && bidder.maxBid > session.currentBid);
    if (alt) target = alt;
    else success = true;
  }

  if (success) {
    const wasLeader = session.highestBidder === target.id;
    target.daunted = true;
    if (wasLeader) {
      target.maxBid = Math.max(session.currentBid, Math.round(target.maxBid * 0.82));
      target.nerve = Math.max(0.12, Math.round((target.nerve - 0.16) * 100) / 100);
      const line = pickBidderLine(target, 'shaken');
      target.lastLine = line;
      addAuctionLog(session, `${player.name}虚抬一手，${line}`, {
        type: 'bluff',
        result: 'shaken',
        npcId: target.id,
      });
      return {
        ok: true,
        success: true,
        backfired: false,
        targetId: target.id,
        targetName: target.name,
        msg: `${target.name}眼神飘了一下，底气泄了一截。`,
        session,
      };
    }
    target.active = false;
    const line = pickBidderLine(target, 'giveup');
    target.lastLine = line;
    addAuctionLog(session, `${player.name}虚抬一手，${line}`, {
      type: 'bluff',
      result: 'scared',
      npcId: target.id,
    });
    return {
      ok: true,
      success: true,
      backfired: false,
      targetId: target.id,
      targetName: target.name,
      msg: `${target.name}被你这份架势压住，把牌子收了回去。`,
      session,
    };
  }

  const stiffenLine = pickBidderLine(target, 'stiffen');
  target.lastLine = stiffenLine;
  const stepPct = 0.05 + target.nerve * 0.05;
  let newBid = Math.max(session.currentBid + 1, Math.round(session.currentBid * (1 + stepPct)));
  newBid = Math.min(target.maxBid, newBid);
  if (newBid <= session.currentBid) newBid = session.currentBid + 1;
  session.currentBid = newBid;
  session.highestBidder = target.id;
  session.hammerStage = 0;
  target.nerve = Math.min(0.9, Math.round((target.nerve + 0.05) * 100) / 100);
  const mocker = active.find((bidder) => bidder.id !== target.id && bidder.active);
  const mockLine = pickBidderLine(mocker || target, 'mock');
  addAuctionLog(session, `${stiffenLine} 台上改口：${target.name}出${newBid}文。`, {
    type: 'bluff',
    result: 'backfire',
    npcId: target.id,
    bid: newBid,
  });
  addAuctionLog(session, mockLine, { type: 'mock', npcId: mocker ? mocker.id : null });
  return {
    ok: true,
    success: false,
    backfired: true,
    targetId: target.id,
    targetName: target.name,
    newBid,
    mockLine,
    msg: `${target.name}不吃这一套，反倒把价抬到${newBid}文。${mocker ? ` ${mocker.name}在旁边看了笑话。` : ''}`,
    session,
  };
}

export function playerScout(session, state) {
  if (!session || !state) return { ok: false, msg: '拍场还没摆开。' };
  ensureV2State(state);
  if (session.status !== 'bidding') return { ok: false, msg: '这一件已经落槌了。', session };
  const player = state.player;
  if ((Number(player.mp) || 0) < 8) {
    return { ok: false, msg: '探底要凝神细看，灵力不足8点。', session };
  }
  const active = session.bidders.filter((bidder) => bidder.active);
  if (active.length === 0) {
    return { ok: false, msg: '场里没人跟你争，用不着探谁的底。', session };
  }
  let target = active.find((bidder) => bidder.id === session.highestBidder) || null;
  if (!target) target = active.slice().sort((a, b) => b.maxBid - a.maxBid)[0];
  if (session.scoutedBidderIds.includes(target.id)) {
    return { ok: false, msg: `${target.name}的底细你已经瞧过一回了。`, session, bidderId: target.id };
  }

  player.mp = Math.max(0, (Number(player.mp) || 0) - 8);
  const ratio = target.maxBid / Math.max(1, session.currentBid);
  let range = '低';
  let desc = '眼皮垂着，手里那块牌子捏了又松，底价差不多到顶了。';
  if (ratio >= 1.7) {
    range = '裕';
    desc = '腰杆挺得直，牌子还没放下来，后头余地宽裕。';
  } else if (ratio >= 1.25) {
    range = '紧';
    desc = '指头扣着牌子，神色还算稳，可加价的余地已经不宽。';
  }
  target.scoutReveal = { range, label: range, desc };
  session.scoutedBidderIds.push(target.id);
  addAuctionLog(session, `${player.name}不动声色地打量了${target.name}一眼。`, {
    type: 'scout',
    npcId: target.id,
    range,
  });
  return {
    ok: true,
    msg: `你借着端茶的工夫瞄过去：${target.name}${desc}`,
    bidderId: target.id,
    targetId: target.id,
    target,
    range,
    label: range,
    desc,
    maxBid: target.maxBid,
    session,
  };
}

export function passCurrentLot(session, state) {
  if (!session || !state) return { ok: false, msg: '拍场还没摆开。' };
  ensureV2State(state);
  if (session.status !== 'bidding') return { ok: false, msg: '这一件已经落槌了。', session };
  if (session.highestBidder === 'player') {
    return {
      ok: false,
      msg: '台上正喊着你领跑，落槌前别自己拆自己的台。',
      session,
    };
  }
  const lot = session.lots[session.lotIdx];
  if (!lot) return { ok: false, msg: '拍台上已经空了。', session };

  const active = session.bidders.filter((bidder) => bidder.active);
  let bidder = session.highestBidder
    ? session.bidders.find((row) => row.id === session.highestBidder)
    : null;
  if (!bidder || !bidder.active) {
    const able = active
      .filter((row) => row.maxBid >= session.currentBid)
      .sort((a, b) => b.maxBid - a.maxBid);
    bidder = able[0] || null;
  }

  if (!bidder) {
    session.hammerStage = 3;
    session.status = 'sold';
    session.winner = null;
    session.pendingPursue = null;
    const result = {
      lotId: lot.id,
      lotName: lot.name,
      lotKind: lot.kind,
      winner: 'none',
      winnerId: null,
      winnerName: '',
      price: session.currentBid,
      passed: true,
    };
    session.results.push(result);
    addAuctionLog(session, `三声落槌，没人应价，「${lot.name}」收了回去，流拍。`, {
      type: 'sold',
      winner: 'none',
      hammerStage: 3,
    });
    return {
      ok: true,
      flow: true,
      winner: null,
      pendingPursue: null,
      result,
      msg: `没人接价，「${lot.name}」流拍了。`,
      session,
    };
  }

  session.currentBid = Math.max(Number(session.currentBid) || 1, Number(lot.basePrice) || 1);
  const result = hammerToNpc(session, state, bidder);
  return {
    ok: true,
    flow: false,
    winner: session.winner,
    pendingPursue: session.pendingPursue,
    result,
    msg: `你收了牌子，「${lot.name}」被${bidder.name}以${session.currentBid}文拍走。`,
    session,
  };
}

export function advanceAuctionLot(session, state) {
  if (!session || !state) return { ok: false, msg: '拍场还没摆开。' };
  ensureV2State(state);
  if (session.status !== 'sold') {
    return { ok: false, msg: '这一件还没落槌，急不得。', session };
  }
  if (session.pendingPursue) {
    session.pendingPursue = null;
  }
  session.lotIdx += 1;
  if (session.lotIdx >= session.lots.length) {
    session.status = 'closed';
    const entry = {
      id: session.id,
      kind: session.kind,
      title: session.title,
      dateLabel: getDateLabel(state.clock),
      totalLots: session.lots.length,
      results: Array.isArray(session.results) ? session.results.map((row) => ({ ...row })) : [],
    };
    state.auction.history.push(entry);
    if (state.auction.history.length > 30) state.auction.history.shift();
    addAuctionLog(session, '拍师落了最后一槌，棚子里的灯一盏盏吹灭，今夜的拍散了。', { type: 'closed' });
    return { ok: true, closed: true, history: entry, msg: '这一场拍会散了。', session };
  }
  setupLot(session, state);
  return {
    ok: true,
    closed: false,
    lot: session.lots[session.lotIdx],
    msg: `下一件「${session.lots[session.lotIdx].name}」搬上台来。`,
    session,
  };
}

export function pursueWinner(session, state, mode = 'give_up') {
  if (!session || !state) return { ok: false, msg: '拍场还没摆开。' };
  ensureV2State(state);
  const pending = session.pendingPursue;
  if (!pending) return { ok: false, msg: '眼下没有要追的拍品。', session };

  const player = state.player;
  const npc = Array.isArray(state.npcs)
    ? state.npcs.find((row) => row && row.id === pending.npcId && row.alive !== false)
    : null;
  const entry = Array.isArray(session.results)
    ? session.results.find((row) => row.lotId === pending.lotId)
    : null;

  if (mode === 'ambush') {
    if (!npc) {
      session.pendingPursue = null;
      return { ok: false, msg: '那人已经不在场中了。', session };
    }
    const enemy = buildNpcEnemy(npc);
    if (!enemy) {
      session.pendingPursue = null;
      return { ok: false, msg: '那人已经不在场中了。', session };
    }
    session.pendingPursue = null;
    if (entry) entry.pursuit = 'ambush';
    addAuctionLog(session, `${player.name}压了压斗笠，顺着${npc.name}出城的路跟了上去。`, {
      type: 'pursue',
      mode: 'ambush',
      npcId: npc.id,
    });
    return {
      ok: true,
      msg: `${npc.name}揣着东西出了城，你抄近道堵在城外。`,
      combatEnemy: enemy,
      enemy,
      combatOpts: { kind: 'kill_npc', npcId: npc.id, auctionLotId: pending.lotId },
      npcId: npc.id,
      pending,
      session,
    };
  }

  if (mode === 'negotiate') {
    if (!npc) {
      session.pendingPursue = null;
      return { ok: false, msg: '那人已经不在场中了。', session };
    }
    const affinity = Number(npc.affinity) || 0;
    const extraRate = Math.max(0, 1.14 - Math.min(0.14, affinity * 0.002));
    const offer = Math.max(pending.price + 1, Math.ceil(pending.price * extraRate));
    if ((Number(player.money) || 0) < offer) {
      return {
        ok: false,
        msg: `凑个整要带上${offer}文，钱袋还差些。`,
        offer,
        session,
      };
    }
    let chance = 0.3 + affinity * 0.007;
    if (['结义', '道侣', '师徒'].includes(npc.relation)) chance += 0.18;
    else if (npc.relation === '好友') chance += 0.12;
    if (npc.relation === '仇敌') chance = 0.05;
    chance = Math.max(0.05, Math.min(0.92, chance));
    const success = Math.random() < chance;
    session.pendingPursue = null;

    if (success) {
      player.money = Math.max(0, (Number(player.money) || 0) - offer);
      const lot = session.lots.find((row) => row.id === pending.lotId) || pending.lot;
      const note = awardLotToPlayer(state, lot, 0);
      if (entry) {
        entry.pursuit = 'negotiate';
        entry.winner = 'player';
        entry.winnerId = 'player';
        entry.winnerName = player.name;
        entry.price = offer;
        entry.via = 'negotiate';
      } else {
        session.results.push({
          lotId: pending.lotId,
          lotName: pending.lotName,
          lotKind: pending.lotKind,
          winner: 'player',
          winnerId: 'player',
          winnerName: player.name,
          price: offer,
          via: 'negotiate',
        });
      }
      session.winner = {
        kind: 'player',
        id: 'player',
        npcId: null,
        name: player.name,
        price: offer,
        lotId: pending.lotId,
        lotName: pending.lotName,
        lotKind: pending.lotKind,
        lot,
        via: 'negotiate',
      };
      npc.affinity = Math.max(0, Math.min(100, affinity + 1));
      addAuctionLog(
        session,
        `${npc.name}把${pending.lotName}推到${player.name}面前，收了${offer}文。`,
        { type: 'pursue', mode: 'negotiate', success: true, npcId: npc.id },
      );
      addChronicle(
        state,
        '我',
        `${player.name}散场后追上${npc.name}，好说歹说用${offer}文把${pending.lotName}让了过来。`,
      );
      return {
        ok: true,
        success: true,
        msg: `${npc.name}掂了掂钱袋，把${pending.lotName}让给了你，收下${offer}文。${note ? ` ${note}` : ''}`,
        pricePaid: offer,
        offer,
        lot,
        session,
      };
    }

    npc.affinity = Math.max(0, affinity - 4);
    if (entry) entry.pursuit = 'negotiate_failed';
    addAuctionLog(session, `${npc.name}把${pending.lotName}往怀里一收：“这东西我自己留着。”`, {
      type: 'pursue',
      mode: 'negotiate',
      success: false,
      npcId: npc.id,
    });
    addChronicle(
      state,
      '我',
      `${player.name}散场后想从${npc.name}手里求让${pending.lotName}，碰了个软钉子，交情淡了几分。`,
    );
    return {
      ok: true,
      success: false,
      msg: `${npc.name}不肯松手，还嫌你开价不够，好感掉了4点。`,
      affinityDelta: -4,
      offer,
      session,
    };
  }

  session.pendingPursue = null;
  if (entry) entry.pursuit = 'give_up';
  addAuctionLog(session, `${player.name}站在棚子外头看了两眼，转身走了。`, {
    type: 'pursue',
    mode: 'give_up',
  });
  return {
    ok: true,
    success: false,
    msg: `算了，${pending.lotName}就当与它没缘分。`,
    session,
  };
}
