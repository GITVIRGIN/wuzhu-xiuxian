import {
  REALMS,
  REGIONS,
  SECTS,
  RANDOM_SURNAMES,
  RANDOM_GIVEN_MALE,
  RANDOM_GIVEN_FEMALE,
} from './world.js';
import { EXTRA_SIGNATURE_NPCS, EXTRA_SEED_CONFIGS } from './npcs-v21.js';

function npcPaths(key) {
  return {
    portrait: `assets/portraits/${key}.webp`,
    avatar: `assets/avatars/${key}.webp`,
  };
}

export const SIGNATURE_NPCS = [
  {
    id: 'shopkeeper',
    name: '苏州断指掌柜',
    title: '香摊掌柜',
    gender: 'male',
    isSignature: true,
    ...npcPaths('npc-shopkeeper'),
    sectId: null,
    regionId: 'yongning',
    realmIdx: 2,
    stageIdx: 0,
    root: 'talisman',
    personality: '算盘打得精，认香也认熟客，说话爱绕半句江南腔。',
    affinity: 12,
    relation: '相识',
    money: 3200,
    shards: 12,
    hpMax: 520,
    atk: 36,
    def: 24,
    spd: 17,
    alive: true,
    bio: '苏州人，早年押货丢了半截小指，后来在永宁街口支起香摊。柜下压着一叠朱砂错印货，谈买卖前先甩三支贱柏木香点着，烟冲得鬼差都打喷嚏，他倒乐呵呵地拨起算盘。',
    lines: {
      greet: [
        '来啦？先别急着开口，等这三支柏木香烧出烟，咱们再慢慢讲。',
        '香摊是小本买卖，熟客来了好说，生客也先坐一坐，别让风把烟吹散了。',
      ],
      chat: [
        '这柏木香不值几个钱，胜在烟冲，鬼差闻了也愿意停一停。',
        '错印的符纸么，盖歪了反而有人认。世上的事，有时候就差那半笔。',
        '断指？早些年押货冻掉的，不碍事，拨算盘珠子还利索。',
        '南天门关得突然，我这小摊倒一天没歇，街坊总得买把香不是？',
      ],
      sparWin: [
        '年轻人手快，我这把老骨头差点没接住。香钱给你抹个零头。',
        '赢了也别急着走，柜上还有半壶温茶，坐下喘口气。',
      ],
      sparLose: [
        '哎哟，有真东西。行，这摊上的香你挑一把，算我服软。',
        '输得不冤，回头我得多贴两贴膏药，省得下回连扇子都拿不稳。',
      ],
      giftLike: [
        '贱柏木香好，成把的更好，供在柜上正合适。',
        '这朱砂颜色正，盖错印也认得出，放柜下吧。',
      ],
      giftDislike: [
        '这东西占地方，柜台底下塞不下，你还是拿回去吧。',
        '铁器来路不明，我收了夜里睡不安稳，拿走拿走。',
      ],
      stealFail: [
        '手往柜台底下伸？先看看这香灰烫不烫。',
        '小指头还要不要啦？缩回去，咱们还能好好说话。',
      ],
    },
    inventory: [
      { id: 'incense', qty: 8 },
      { id: 'cuoyin_zhusha', qty: 4 },
      { id: 'huixue_dan', qty: 4 },
    ],
    debt: 0,
    exp: 820,
  },
  {
    id: 'zhao_leigong',
    name: '赵雷公',
    title: '失业雷部老天兵',
    gender: 'male',
    isSignature: true,
    ...npcPaths('npc-tiansoldier'),
    sectId: null,
    regionId: 'liaodong',
    realmIdx: 3,
    stageIdx: 1,
    root: 'thunder',
    personality: '嗓门粗，喝酒带苦笑，一提起雷部旧日子就像个退下来的老卒，话头收不住。',
    affinity: 6,
    relation: '陌生',
    money: 260,
    shards: 3,
    hpMax: 720,
    atk: 68,
    def: 34,
    spd: 21,
    alive: true,
    bio: '原在雷部司雷，天庭跑路那天腰牌磕裂，名册上早把他划掉了。如今窝在纸甲关替人补雷纹，提着一只破酒葫芦，给不起酒钱他就帮人劈两道雷，劈完还要骂两句如今打雷连历书都不翻。',
    lines: {
      greet: [
        '新来的？腰牌带了没有？没带也没事，先坐下，陪我润润嗓子。',
        '葫芦里还剩半口，说话就没那么干。你找我有事？',
      ],
      chat: [
        '早年在雷部当差，打雷前要翻历书、看云脚。如今倒好，给两文钱就劈，省事是省事，就是心里空落。',
        '这块裂铜腰牌，上头的人早不认了，我自己还留着，好歹知道从前在哪儿站过岗。',
        '纸甲关的草人比活人守时，每逢初一准来讨饷，喊得比真兵还齐。',
        '酒这东西，暖嗓子，不暖旧事。你别问了，再问我又得喝一口。',
      ],
      sparWin: [
        '行啊，手底下有几分火候。雷部老规矩，赢了喝一口，别嫌酒浊。',
        '这把骨头还没散，腰牌没白留。再来两招我也接得住。',
      ],
      sparLose: [
        '嘿，你这路数够硬。酒葫芦拿去摇两下，算我认栽。',
        '雷声还在，腿脚慢了。年轻人，下回动手前先看脚下。',
      ],
      giftLike: [
        '丹药好，能压住嗓子里那点焦味，你有心了。',
        '有酒味的东西都行，我不挑，闻着就舒坦。',
      ],
      giftDislike: [
        '符纸我自己会画，别塞给我，袖里装不下。',
        '这香太冲，呛得嗓子眼发紧，拿远些。',
      ],
      stealFail: [
        '摸我腰牌？这破铜卖不了几个钱，值钱的是里头记的雷纹。',
        '手收回去。真想学，我分你半口酒，别动歪心思。',
      ],
    },
    inventory: [
      { id: 'copper_waist_token', qty: 1 },
      { id: 'huixue_dan', qty: 2 },
      { id: 'huiling_dan', qty: 1 },
    ],
    debt: 0,
    exp: 1600,
  },
  {
    id: 'shen_qingshuang',
    name: '沈清霜',
    title: '昆仑下山派剑修',
    gender: 'female',
    isSignature: true,
    ...npcPaths('npc-kunlun'),
    sectId: 'kunlun',
    regionId: 'kunlun',
    realmIdx: 4,
    stageIdx: 1,
    root: 'sword',
    personality: '话少，出手利落，对人没有高冷架子，只是凡事多留一分谨慎。',
    affinity: 4,
    relation: '陌生',
    money: 480,
    shards: 6,
    hpMax: 1050,
    atk: 98,
    def: 46,
    spd: 27,
    alive: true,
    bio: '昆仑山门封档那天，别人抢着背经卷，她二话不说扛起剑炉就往山下走。如今守着断柱收徒，规矩就两条：不赖别人的，不背后出剑。',
    lines: {
      greet: [
        '把剑放稳，再说来意。',
        '山门塌了，这里不讲虚礼。你若是来问路，我知道的都会说。',
      ],
      chat: [
        '山上的经卷烂在雪里了，剑还在，人就还得往下走。',
        '下山不是逃。欠下的东西，带到哪里都得自己扛。',
        '你若借了别人的势，记得有一日要自己还。',
        '这断柱底下风硬，站久了腿会僵，活动开再练剑。',
      ],
      sparWin: [
        '剑路太散。慢半步，看清对手的空处再出。',
        '站住，再来一次。别闭眼，也别急着抢招。',
      ],
      sparLose: [
        '这一剑干净。昆仑记你的名字。',
        '我输了半招，剑炉今晚的柴我来劈。',
      ],
      giftLike: [
        '残页上的字有用，我收下。',
        '丹药带着吧，雪地里走一趟，用得着。',
      ],
      giftDislike: [
        '香太甜，剑炉不烧这个。',
        '小玩意你自己留着，路上别负太重。',
      ],
      stealFail: [
        '手离开剑鞘。昆仑不兴偷。',
        '再伸一次，断的是袖口。',
      ],
    },
    inventory: [
      { id: 'jianzheng_page', qty: 1 },
      { id: 'huixue_dan', qty: 2 },
      { id: 'huiling_dan', qty: 2 },
    ],
    debt: 0,
    exp: 3200,
  },
  {
    id: 'lu_qinglu',
    name: '陆青箓',
    title: '黑山见证盟掌簿人',
    gender: 'male',
    isSignature: true,
    ...npcPaths('npc-heishan'),
    sectId: 'heishan',
    regionId: 'heishan',
    realmIdx: 3,
    stageIdx: 2,
    root: 'ghost',
    personality: '瘦削书生，说话总慢半拍，翻书时指头常带墨，收香却数得清每一根。',
    affinity: 8,
    relation: '陌生',
    money: 760,
    shards: 4,
    hpMax: 690,
    atk: 58,
    def: 38,
    spd: 20,
    alive: true,
    bio: '黑山见证盟掌簿人，蓝布簿翻烂了三本。谁欠了阴债、谁替死人顶了名，他手指一沾墨就抖个门儿清。案角常摆一捆贱柏木香，收香也收活人的实话。',
    lines: {
      greet: [
        '名字，欠数，还是来烧香？先坐下，我这一页还没翻完。',
        '簿桌在这边，别踩着纸灰，风一吹就沾到页上了。',
      ],
      chat: [
        '簿子不会要人命，赖掉的东西才会。',
        '活人的债归活人自己还，死人只留一个名字在纸上。',
        '香烧完，灰别乱弹。落在簿面上，不好擦。',
        '你走路急，话也急。黑山的夜长，慢一点没坏处。',
      ],
      sparWin: [
        '打完了？先把气喘匀。你这路子太急，招还没看透就出手。',
        '赢了就坐下喝口茶，别急着走，外头山风正紧。',
      ],
      sparLose: [
        '我认。记你一份人情，不记债。',
        '手生疏了，回去得多翻两页旧簿。',
      ],
      giftLike: [
        '蓝布残页好，补簿子正缺。',
        '贱柏木香成捆收，放桌上就行。',
      ],
      giftDislike: [
        '这货来路不清，簿上不好落笔。',
        '拿走，簿桌不是杂货铺。',
      ],
      stealFail: [
        '眼睛在簿上，手在袖里，我都看见。',
        '偷见证盟的东西，得先想想自己的名字还在不在。',
      ],
    },
    inventory: [
      { id: 'jianzheng_page', qty: 4 },
      { id: 'incense', qty: 8 },
    ],
    debt: 0,
    exp: 1700,
  },
  {
    id: 'hu_jiuniang',
    name: '胡九娘',
    title: '野狐散修',
    gender: 'female',
    isSignature: true,
    ...npcPaths('npc-fox'),
    sectId: null,
    regionId: 'chenyin',
    realmIdx: 3,
    stageIdx: 1,
    root: 'water',
    personality: '笑意轻快，眼神总在掂量人情，谈价钱从不先开口，却也不说腻人的话。',
    affinity: 5,
    relation: '陌生',
    money: 940,
    shards: 7,
    hpMax: 640,
    atk: 62,
    def: 32,
    spd: 26,
    alive: true,
    bio: '沉印泽野狐散修，没人摸得清她窝在哪片芦荡。手里晃着一柄竹骨折扇，扇骨里夹满水契和借据，从不做亏本买卖；给得起价，她能把沉进泽底的旧事给你捞活过来。',
    lines: {
      greet: [
        '折扇一合，买卖就该开头了。你先说，带了多少？',
        '别站那么近，水汽重，回头沾湿了衣裳。',
      ],
      chat: [
        '龙宫的水契看着体面，水底下那行小字才要命。',
        '野狐没门没派，赖掉人情的人倒少。',
        '扇骨裂了一根，补补还能用，跟人一样，凑合着也能走远路。',
        '沉印泽的雾一起，船头船尾就两样光景，你别光看灯，要看水。',
      ],
      sparWin: [
        '行了行了，输了就别绷着脸，我请你吃菱角。',
        '狐狸爪子快，不怪你。下回记得先护住自己的袖口。',
      ],
      sparLose: [
        '哎，这回眼拙。你开价吧，我认。',
        '扇子都打歪了，算你狠。',
      ],
      giftLike: [
        '残页？有字的我都要，字越旧越好。',
        '水契好，印盖得齐，能换钱。',
      ],
      giftDislike: [
        '这药味重，熏得我头疼，快拿走。',
        '别拿香来，水边不兴这个，呛得鱼都不出水。',
      ],
      stealFail: [
        '扇子底下有手，眼睛也长着呢。',
        '偷狐狸的人，我还没见过得手的。',
      ],
    },
    inventory: [
      { id: 'xuanlu_shard', qty: 2 },
      { id: 'triple_contract', qty: 2 },
      { id: 'huiling_dan', qty: 2 },
    ],
    debt: 0,
    exp: 1650,
  },
];

const SEED_CONFIGS = [
  { id: 'npc-seed-01', gender: 'female', title: '龙宫大管事', sectId: 'longgong', regionId: 'chenyin', realmIdx: 3, stageIdx: 2, root: 'water', portraitKey: 'npc-seed-01' },
  { id: 'npc-seed-02', gender: 'male', title: '钦天监残部录事', sectId: 'qintian', regionId: 'yongning', realmIdx: 2, stageIdx: 2, root: 'thunder', portraitKey: 'npc-seed-02' },
  { id: 'npc-seed-03', gender: 'male', title: '守炉剑童', sectId: 'kunlun', regionId: 'kunlun', realmIdx: 3, stageIdx: 0, root: 'sword', portraitKey: 'npc-seed-03' },
  { id: 'npc-seed-04', gender: 'female', title: '黑山抄簿生', sectId: 'heishan', regionId: 'heishan', realmIdx: 2, stageIdx: 1, root: 'ghost', portraitKey: 'npc-seed-04' },
  { id: 'npc-seed-05', gender: 'male', title: '码头脚夫', sectId: null, regionId: 'yongning', realmIdx: 0, stageIdx: 2, root: 'body', portraitKey: 'npc-seed-05' },
  { id: 'npc-seed-06', gender: 'female', title: '香摊帮工', sectId: null, regionId: 'yongning', realmIdx: 0, stageIdx: 1, root: 'talisman', portraitKey: 'npc-seed-06' },
  { id: 'npc-seed-07', gender: 'male', title: '纸甲修补匠', sectId: null, regionId: 'liaodong', realmIdx: 1, stageIdx: 0, root: 'body', portraitKey: 'npc-seed-07' },
  { id: 'npc-seed-08', gender: 'female', title: '军中医婆', sectId: null, regionId: 'liaodong', realmIdx: 1, stageIdx: 2, root: 'thunder', portraitKey: 'npc-seed-08' },
  { id: 'npc-seed-09', gender: 'male', title: '收例船头', sectId: 'longgong', regionId: 'chenyin', realmIdx: 2, stageIdx: 0, root: 'water', portraitKey: 'npc-seed-09' },
  { id: 'npc-seed-10', gender: 'female', title: '芦荡摆渡人', sectId: 'longgong', regionId: 'chenyin', realmIdx: 1, stageIdx: 1, root: 'water', portraitKey: 'npc-seed-10' },
  { id: 'npc-seed-11', gender: 'male', title: '守夜更夫', sectId: 'heishan', regionId: 'heishan', realmIdx: 3, stageIdx: 0, root: 'talisman', portraitKey: 'npc-seed-11' },
  { id: 'npc-seed-12', gender: 'female', title: '断柱听剑人', sectId: 'kunlun', regionId: 'kunlun', realmIdx: 4, stageIdx: 0, root: 'sword', portraitKey: 'npc-seed-12' },
  { id: 'npc-seed-13', gender: 'male', title: '古道拾骨人', sectId: null, regionId: 'xuanan', realmIdx: 4, stageIdx: 1, root: 'ghost', portraitKey: 'npc-seed-13' },
  { id: 'npc-seed-14', gender: 'female', title: '更楼记时吏', sectId: 'qintian', regionId: 'yongning', realmIdx: 2, stageIdx: 1, root: 'talisman', portraitKey: 'npc-seed-14' },
  { id: 'npc-seed-15', gender: 'male', title: '避雷散修', sectId: null, regionId: 'xuanan', realmIdx: 4, stageIdx: 0, root: 'thunder', portraitKey: 'npc-seed-15' },
  ...EXTRA_SEED_CONFIGS,
];

const PERSONALITIES = [
  '初次见面有些拘谨，混熟了话就多起来。',
  '心里有杆秤，脸皮却薄，不愿让人为难。',
  '嘴上硬，心肠软，吃软不吃硬。',
  '爱占点小便宜，却不存害人的心。',
  '认死理，办事按老规矩来。',
  '腿脚勤快，也爱打听街面上的新鲜事。',
  '慢热，记仇，也记别人的好。',
  '直脾气，说话不会绕弯。',
];

const ROOT_CHAT = {
  sword: [
    '剑要常磨，旧事也要常翻，不然手生了，心也钝。',
    '手里这把剑不认人，只认路数。你出招前先站稳，别只顾着快。',
  ],
  thunder: [
    '雷雨天别站高处，旧雷部还欠着工钱呢。',
    '雷纹得顺着经脉冲，逆着来会麻手。疼过两回，你就记住了。',
  ],
  water: [
    '沉印泽的水看着平，底下全是暗契，脚踩下去才知道深浅。',
    '水法讲究借势，硬顶要吃大亏。对方力大，你就往旁边让半步。',
  ],
  ghost: [
    '走夜路别回头，纸灰粘了鞋就跺两下。',
    '旧名字喊三遍，活人千万别应。应了，麻烦就自己找上门。',
  ],
  body: [
    '筋骨是熬出来的，药只是帮衬。想少吃苦，先别偷懒。',
    '打架先站稳，花架子不顶饿。真到拼命时，一拳是一拳。',
  ],
  talisman: [
    '画符心要定，手一抖就盖错印。',
    '朱砂别贪便宜，假的盖在鬼脸上没用。买的时候闻一闻，腥里带涩的才真。',
  ],
};

const GIFT_LIKES = {
  sword: [
    '残页上的剑招有用，我收着，闲了慢慢看。',
    '伤药带着，雪地里走一趟，用得上。',
  ],
  thunder: [
    '回灵丹正合适，雷法耗得凶，没它撑不住。',
    '味道冲的香可以，雷纹怕潮。',
  ],
  water: [
    '水契和丹药都行，沉印泽用得上。',
    '残页有字就成，我留着对照水纹。',
  ],
  ghost: [
    '成捆的柏木香，放桌上吧。',
    '蓝布残页好，正好补簿子。',
  ],
  body: [
    '回血丹不嫌多，打熬筋骨费药。',
    '兵符有点意思，我收着。',
  ],
  talisman: [
    '朱砂和残页都行，画符缺料。',
    '香也可以，供符炉用。',
  ],
};

const SEED_ITEM_POOL = [
  'huixue_dan',
  'huiling_dan',
  'incense',
  'zhijia_token',
  'jianzheng_page',
  'xuanlu_shard',
  'triple_contract',
  'empty_roster',
];

function mulberry32(seed) {
  let t = seed >>> 0;
  return function next() {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

function buildSeedNpcs() {
  const rng = mulberry32(16440301);
  const usedNames = new Set([...SIGNATURE_NPCS, ...EXTRA_SIGNATURE_NPCS].map((npc) => npc.name));

  return SEED_CONFIGS.map((cfg) => {
    const givenPool = cfg.gender === 'female' ? RANDOM_GIVEN_FEMALE : RANDOM_GIVEN_MALE;
    let surname = pick(rng, RANDOM_SURNAMES);
    let given = pick(rng, givenPool);
    let guard = 0;
    while (usedNames.has(`${surname}${given}`) && guard < 30) {
      surname = pick(rng, RANDOM_SURNAMES);
      given = pick(rng, givenPool);
      guard += 1;
    }
    const name = `${surname}${given}`;
    usedNames.add(name);

    const base = REALMS[cfg.realmIdx];
    const region = REGIONS.find((item) => item.id === cfg.regionId);
    const sect = SECTS.find((item) => item.id === cfg.sectId);
    const personality = pick(rng, PERSONALITIES);
    const affinity = randInt(rng, 0, 18);
    const relation = affinity >= 10 ? '相识' : '陌生';
    const money = Math.round((60 + cfg.realmIdx * 110) * (0.65 + rng() * 0.9));
    const shards = randInt(rng, 0, cfg.realmIdx + 2);
    const hpMax = Math.round(base.hpBase * (0.9 + rng() * 0.22));
    const atk = Math.round(base.atkBase * (0.9 + rng() * 0.2));
    const def = Math.round(base.defBase * (0.9 + rng() * 0.2));
    const spd = Math.round(base.spdBase * (0.9 + rng() * 0.2));
    const debt = rng() < 0.28 ? randInt(rng, 1, 2) : 0;
    const exp = Math.round(base.expNeed[cfg.stageIdx] * (0.35 + rng() * 0.9)) + cfg.realmIdx * 120;

    const invCount = randInt(rng, 1, 3);
    const inventory = [];
    const usedItems = new Set();
    let invGuard = 0;
    while (inventory.length < invCount && invGuard < 30) {
      const itemId = pick(rng, SEED_ITEM_POOL);
      if (!usedItems.has(itemId)) {
        usedItems.add(itemId);
        inventory.push({ id: itemId, qty: randInt(rng, 1, 3) });
      }
      invGuard += 1;
    }

    const sectText = sect ? `挂着${sect.name}的名` : '没入宗门';
    const debtText = debt > 0 ? `身上背着${debt}层债印` : '身上还算干净，没欠下什么';
    const regionName = region ? region.name : cfg.regionId;
    const shortName = region ? region.shortName : cfg.regionId;
    const rootLines = ROOT_CHAT[cfg.root];
    const likeLines = GIFT_LIKES[cfg.root];

    return {
      id: cfg.id,
      name,
      title: cfg.title,
      gender: cfg.gender,
      isSignature: false,
      ...npcPaths(cfg.portraitKey),
      sectId: cfg.sectId,
      regionId: cfg.regionId,
      realmIdx: cfg.realmIdx,
      stageIdx: cfg.stageIdx,
      root: cfg.root,
      personality,
      affinity,
      relation,
      money,
      shards,
      hpMax,
      atk,
      def,
      spd,
      alive: true,
      bio: `${regionName}的${cfg.title}，${sectText}。${personality}${debtText}，平日里常在${shortName}一带走动。`,
      lines: {
        greet: [
          `我叫${name}，在这边做${cfg.title}。你要问路还是找人？慢慢说，我听着。`,
          pick(rng, ['路过的？先坐一会儿吧，别挡着风口。', '来找人还是问路？说清楚些，我才好帮你。']),
        ],
        chat: [
          rootLines[0],
          rootLines[1],
          '这年头，上头说封门就封门，留下的事还得活人自己收拾。',
        ],
        sparWin: [
          pick(rng, ['手底下还差点火候，回去多练几遍再来。', '承让了。今天到此为止，别伤了和气。']),
          '下回动手前先看看脚下，再盯着我的手。',
        ],
        sparLose: [
          pick(rng, ['你赢了，这顿我请，别跟我客气。', '输得不冤，回头咱们再比一场。']),
          '手快就是占便宜，这回我认。',
        ],
        giftLike: [likeLines[0], likeLines[1]],
        giftDislike: [
          pick(rng, ['这个我真用不上，你还是拿回去吧。', '别塞给我，屋里地方小，摆不下。']),
          '有这份钱，不如去换两副伤药实在。',
        ],
        stealFail: [
          `手往哪儿摸呢？${cfg.title}的东西也敢顺手拿。`,
          '再伸一次，可别怪我不留情面。',
        ],
      },
      inventory,
      debt,
      exp,
    };
  });
}

const SEED_NPCS = buildSeedNpcs();

function cloneNpc(npc) {
  return JSON.parse(JSON.stringify(npc));
}

export function createInitialNpcs() {
  return [...SIGNATURE_NPCS, ...EXTRA_SIGNATURE_NPCS, ...SEED_NPCS].map(cloneNpc);
}
