export const WORLD_CRISES = [
  {
    id: 'crisis_ghost_audit',
    title: '鬼差查户',
    minRealm: 0,
    tag: '突发劫波',
    text: '两名黑面鬼差突然堵住门前，手里抖开一卷泛黄的查户册：“上面丢了十几个旧名，报上你的来路，少废话。”',
    choices: [
      {
        label: '塞香火打点（-2支柏木香 或 -60文）',
        incenseCost: 2,
        moneyCostFallback: 60,
        log: '鬼差接过香火嗅了嗅，在册子上潦草画了个勾，转身离去。',
        effects: { exp: 60 },
      },
      {
        label: '亮出兵刃硬逼退',
        combatEnemyId: 'steal_scale_ghost',
        log: '鬼差冷笑一声，抬起勾魂铁索扑面打来！',
      },
      {
        label: '装傻认下挂名债印（债印+1）',
        log: '你硬着头皮按了手印，肩头多背了一层阴印。',
        effects: { debt: 1, money: 40 },
      },
    ],
  },
  {
    id: 'crisis_rival_challenge',
    title: '散修上门寻仇',
    minRealm: 1,
    tag: '突发劫波',
    text: '院外石阶被人一脚踹裂，一名眼生散修横剑立在门口：“听闻你近日风头很盛，可敢接我三招讨个说法？”',
    choices: [
      {
        label: '拔剑迎战立威',
        scaleEnemy: true,
        log: '你跨出门槛摆开架势，一场恶斗无可避免！',
      },
      {
        label: '赔上灵钱了结恩怨',
        moneyScale: 120,
        log: '对方掂了掂银袋哼了一声，收剑扬长而去。',
        effects: { reputation: -4 },
      },
      {
        label: '放狠话甩开（债印+1 · 声望-6）',
        log: '你在街坊议论里退进里屋，虽避开了皮肉之苦，名声却跌了一截。',
        effects: { debt: 1, reputation: -6 },
      },
    ],
  },
  {
    id: 'crisis_surge_backlash',
    title: '报错潮余波',
    minRealm: 2,
    tag: '天规异变',
    text: '头顶漏刻骤然倒转，一团杂乱电弧撞破屋檐直坠下来，周遭灵气乱成一锅沸粥。',
    choices: [
      {
        label: '强行炼化电弧（损两成气血，得碎箓）',
        hpPctCost: 0.2,
        shardGain: 3,
        log: '雷弧劈得浑身发麻，你却从中析出了三片碎《玄箓》残页！',
      },
      {
        label: '弃财避险',
        moneyScale: 150,
        log: '随身护符和盘缠烧掉大半，总算保住了性命。',
        effects: { exp: 120 },
      },
      {
        label: '借残箓护身（耗1片碎箓，修为大涨）',
        shardCost: 1,
        log: '碎箓替你吞掉大部分余波，灵台一片清明。',
        effects: { expMulGain: 12 },
      },
    ],
  },
  {
    id: 'crisis_sect_call',
    title: '同门急征令',
    minRealm: 1,
    requireSect: true,
    tag: '宗门急务',
    text: '一枚朱红飞符破空钉在窗框上，执事火急火燎传讯：“外山口妖氛大起，凡在册门人须速拨一笔军资或亲身御敌！”',
    choices: [
      {
        label: '捐出灵钱充作军资',
        moneyScale: 140,
        log: '你把盘缠交予信使，宗门当即记下了这份贡献。',
        effects: { contrib: 40, reputation: 8 },
      },
      {
        label: '领命外出击退前哨',
        scaleEnemy: true,
        log: '你提兵直奔山口前哨，正面撞上扑来的妖修！',
      },
      {
        label: '称病推脱（声望-10 · 贡献-15）',
        log: '信使冷冷看了你一眼收起飞符，门内众人对你颇有微词。',
        effects: { contrib: -15, reputation: -10 },
      },
    ],
  },
  {
    id: 'crisis_heaven_inspector',
    title: '巡天监查漏',
    minRealm: 3,
    tag: '天规压境',
    text: '高空裂开一道细缝，一尊金甲虚影垂下冰冷目光：“检测到未登记高阶修士，即刻验印缴税，抗令者雷罚伺候！”',
    choices: [
      {
        label: '献出碎箓糊弄过关（-2片碎箓）',
        shardCost: 2,
        log: '金甲虚影收走两片碎箓后缓缓闭合，勉强算你过了一关。',
        effects: { reputation: 6 },
      },
      {
        label: '以身硬抗雷威（损三成气血）',
        hpPctCost: 0.3,
        shardGain: 2,
        log: '你咬牙硬扛一记天雷，雷屑落地后竟然凝成两片碎箓。',
        effects: { reputation: 16 },
      },
      {
        label: '篡改虚影回执（债印+2）',
        log: '你强行抹掉自己一行字迹，天缝合上，肩头阴债却猛沉两层。',
        effects: { debt: 2, money: 220 },
      },
    ],
  },
  {
    id: 'crisis_market_famine',
    title: '坊市粮荒风波',
    minRealm: 0,
    tag: '人间动荡',
    text: '几州大旱叠上运河封闸，米价一夜翻了三倍，城里饥民聚在街口讨吃食。',
    choices: [
      {
        label: '散财施粥（声望+12 · 香火缘+6）',
        moneyScale: 80,
        log: '热粥分到流民手里，城中百姓念着你的好，香火缘暗涨。',
        effects: { reputation: 12, karma: 6 },
      },
      {
        label: '囤积干粮顺势转卖',
        log: '你借着乱市小赚一笔，只是城中风评跌了不少。',
        effects: { money: 160, reputation: -8, debt: 1 },
      },
      {
        label: '自顾紧缩用度',
        log: '你闭门省粮熬过了最乱的几天。',
        effects: { exp: 80 },
      },
    ],
  },
  {
    id: 'crisis_mentor_tribulation',
    title: '故人急难求助',
    minRealm: 2,
    tag: '江湖因果',
    text: '一只染灰的纸鹤踉跄落在肩头，传出旧友急促的求救声：“我在山外被仇家围堵，急需一颗丹药或灵钱救命！”',
    choices: [
      {
        label: '慷慨寄去灵钱救急',
        moneyScale: 160,
        log: '纸鹤振翅飞回远山，几日后旧友托人送来一块珍稀灵材与碎箓致谢。',
        effects: { shardGain: 2, reputation: 14, karma: 5 },
      },
      {
        label: '折半支援',
        moneyScale: 70,
        log: '聊胜于无，故人总算脱身，记下了你一份人情。',
        effects: { reputation: 6 },
      },
      {
        label: '装作未见',
        log: '纸鹤化作灰烬飘散，你保住了盘缠，心里总有点不是滋味。',
        effects: { reputation: -6 },
      },
    ],
  },
  {
    id: 'crisis_secret_realm_open',
    title: '限时秘境现世',
    minRealm: 1,
    tag: '奇遇天机',
    text: '天地间突然响起一声沉闷钟鸣，残破阵纹撕开一道仅能维持两个月的古秘境裂口，各路散修都在往那边赶！',
    choices: [
      {
        label: '记下方位即刻关注',
        spawnSecretRealm: true,
        log: '裂口位置已标在九州舆图上，两个月内赶去探索必有重宝。',
      },
      {
        label: '花灵钱请人先探外围',
        moneyScale: 100,
        spawnSecretRealm: true,
        log: '你提前摸清了外围暗哨，秘境已标在舆图上，顺手捡到一片残箓。',
        effects: { shardGain: 1 },
      },
    ],
  },
];

export const SECRET_REALM_TEMPLATES = [
  {
    id: 'sr_sword_tomb',
    name: '残锋剑冢',
    regionIds: ['kunlun', 'liaodong'],
    desc: '断剑插满山谷，剑气纵横，传闻藏着高阶剑器与剑典残篇。',
    enemyId: 'runaway_thunder_puppet',
    bonusItems: ['kunlun_feijian', 'zixiao_sword', 'qingfeng_blade'],
    bonusSkills: ['sword_chijin', 'sword_nantiangate', 'cultivate_taichu_jian'],
  },
  {
    id: 'sr_sunken_vault',
    name: '水底旧库',
    regionIds: ['chenyin', 'yongning'],
    desc: '退潮露出的前朝水府库房，积满潮气与前人封存的丹药玉佩。',
    enemyId: 'mud_judge',
    bonusItems: ['longzhu_pendant', 'longlin_jia', 'shuiqi_scroll'],
    bonusSkills: ['water_yanzhang', 'water_dragon_abyss'],
  },
  {
    id: 'sr_thunder_kiln',
    name: '落雷废炉',
    regionIds: ['heishan', 'xuanan'],
    desc: '雷部废弃的炼器旧炉，余火未灭，能挖出罕见的雷印与高阶丹方材料。',
    enemyId: 'heaven_error_thunder',
    bonusItems: ['kunlun_mirror', 'xuanan_mantle', 'leiyin_broken'],
    bonusSkills: ['thunder_ledger', 'thunder_error_storm'],
  },
  {
    id: 'sr_broken_archive',
    name: '散箓秘阁',
    regionIds: ['nantian', 'silu_ruin'],
    desc: '藏着旧天庭未销毁的孤本玉简，守阁傀儡战力极强，胜者可得绝世重宝。',
    enemyId: 'heaven_seal_warden',
    bonusItems: ['silu_jade_tablet', 'taiyi_ring', 'dengxian_robe'],
    bonusSkills: ['cultivate_nantian_jue', 'talisman_rewrite_fate', 'cultivate_xuanlu_benyuan'],
  },
];
