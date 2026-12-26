export const REGION_BOSS_MAP = {
  yongning: { enemyId: 'fake_seal_clerk', siteId: 'yongning_tower', matId: null, recommendedRealm: 0 },
  liaodong: { enemyId: 'tattered_centurion', siteId: 'liaodong_gate', matId: 'mat_liaodong_iron', recommendedRealm: 1 },
  chenyin: { enemyId: 'mud_judge', siteId: 'chenyin_temple', matId: 'mat_jiangnan_pearl', recommendedRealm: 2 },
  heishan: { enemyId: 'dossier_glutton', siteId: 'heishan_mine', matId: 'mat_heishan_wick', recommendedRealm: 3 },
  kunlun: { enemyId: 'runaway_thunder_puppet', siteId: 'kunlun_pillars', matId: 'mat_kunlun_jade', recommendedRealm: 4 },
  xuanan: { enemyId: 'eclipse_general_remnant', siteId: 'xuanan_riverbed', matId: 'mat_xuanan_ink', recommendedRealm: 5 },
  nantian: { enemyId: 'corrupted_silu_clerk', siteId: 'nantian_vault', matId: 'mat_nantian_seal', recommendedRealm: 6 },
  silu_ruin: { enemyId: 'runaway_destiny_core', siteId: 'silu_throne', matId: 'mat_silu_core', recommendedRealm: 8 },
};

export const MAIN_STORY_CHAPTERS = [
  {
    id: 'ch1_yongning',
    order: 1,
    title: '第一章 · 永宁失印',
    regionId: 'yongning',
    minRealm: 0,
    summary: '城角更楼的漏刻停了三天，假印书办借着乱局四处发伪牒，先替坊市掀开这层假皮。',
    steps: [
      {
        siteId: 'yongning_market',
        title: '香摊问风',
        text: '断指掌柜把三枚发黑的铜钱推到桌边：“这两日码头上有人兜售改命黄牒，印泥还带着湿井味。你要真想查，先去城角更楼抓那个刻私印的小吏。”',
        choices: [
          {
            label: '递上茶钱细问来历（-12文）',
            moneyCost: 12,
            reward: { exp: 90, reputation: 4, shards: 1, items: [{ id: 'incense', qty: 2 }] },
            log: '掌柜收了茶钱，顺手塞给你两捆柏木香，又报出假印书办每晚换班的时辰。',
          },
          {
            label: '记下线索直接动身',
            reward: { exp: 60, reputation: 2 },
            log: '你把线索记进心里，转身朝运河码头走去。',
          },
        ],
      },
      {
        siteId: 'yongning_dock',
        title: '运河查货',
        text: '跳板底下的暗舱里码着半箱潮透的伪牒，押船伙计见你亮出眼色，扑通跪在湿木板上直磕头，求你别报给城里巡丁。',
        choices: [
          {
            label: '烧掉伪牒放走苦力',
            reward: { exp: 120, karma: 4, reputation: 6 },
            log: '火光舔净假印，伙计千恩万谢，替你指明了更楼后门。',
          },
          {
            label: '扣下铜钱充作盘缠',
            reward: { exp: 90, money: 95, debt: 1 },
            log: '你拎走货舱里的碎银，肩头阴气跟着沉了一线。',
          },
        ],
      },
      {
        siteId: 'yongning_tower',
        title: '更楼擒吏',
        text: '假印书办躲在钟架后面，怀里紧抱着半块失灵的漏刻铜牌，见退路被堵，反手甩出一叠湿符扑面打来。',
        combatEnemyId: 'fake_seal_clerk',
        victoryReward: {
          exp: 220,
          money: 120,
          shards: 2,
          reputation: 10,
          items: [{ id: 'qingfeng_blade', qty: 1 }],
        },
        victoryText: '假印书办瘫在钟架下供出实话：伪牒模板是从辽东纸甲关流下来的。下一站去纸甲关追查源头。',
      },
    ],
  },
  {
    id: 'ch2_liaodong',
    order: 2,
    title: '第二章 · 纸甲空饷',
    regionId: 'liaodong',
    minRealm: 1,
    summary: '边关军籍里多出三千个早已死透的名字，讨饷草人每逢初一就排着队冲关墙。',
    steps: [
      {
        siteId: 'liaodong_tavern',
        title: '酒棚听兵',
        text: '赵雷公灌完半葫芦烈酒，指着关墙缺口冷笑：“当年监军卷了真银跑路，塞给弟兄们浸油纸甲。如今欠着三百两阴饷没结算，那位百户死都不肯闭眼。”',
        choices: [
          {
            label: '替赵雷公添满酒葫芦（-25文）',
            moneyCost: 25,
            reward: { exp: 260, roots: { body: 2 }, shards: 1 },
            log: '赵雷公拍着你肩膀传了两手硬扛军阵的发力诀窍。',
          },
          {
            label: '只抄下军籍欠条',
            reward: { exp: 180, reputation: 4 },
            log: '你记住百户当年点卯的口令，准备去关外破庙对证。',
          },
        ],
      },
      {
        siteId: 'liaodong_temple',
        title: '破庙点卯',
        text: '破庙神案后压着半卷浸血的空饷草人册，刚揭开红纸，外头风雪里便响起整齐的脚步声，十余具草人卒盯着你手中的名册不放。',
        choices: [
          {
            label: '念出阵亡真名送走执念',
            reward: { exp: 380, karma: 6, shards: 2 },
            log: '草人卒齐刷刷抱拳散成碎草，地上留下一枚冷铁徽记。',
          },
          {
            label: '扯下军符炼进囊中',
            reward: { exp: 280, money: 180, debt: 1, items: [{ id: 'mat_liaodong_iron', qty: 1 }] },
            log: '兵符里透出寒髓铁气，你顺手收进了背囊。',
          },
        ],
      },
      {
        siteId: 'liaodong_gate',
        title: '关墙断军',
        text: '残编百户拄着卷刃长刀立在缺口正中，背后排着三列纸甲残卒。他嗓音沙哑：“交出真饷，还是留下人头抵数？”',
        combatEnemyId: 'tattered_centurion',
        victoryReward: {
          exp: 680,
          money: 260,
          shards: 3,
          reputation: 14,
          items: [{ id: 'mat_liaodong_iron', qty: 2 }, { id: 'hansui_spear', qty: 1 }],
        },
        victoryText: '百户卸下残甲化作一捧雪灰，留下一段指向江南沉印泽的水契暗码。凭纸甲寒髓可在丹炉炼制结丹符丸。',
      },
    ],
  },
  {
    id: 'ch3_chenyin',
    order: 3,
    title: '第三章 · 沉印水契',
    regionId: 'chenyin',
    minRealm: 2,
    summary: '前朝三押海贸契沉进泽底，泥胎判官夜夜升堂强征过往船帮的寿数。',
    steps: [
      {
        siteId: 'chenyin_dock',
        title: '码头问契',
        text: '水契帮老舵主压低嗓门：“西汊底下锁着三百条人命的假契约。前几日有人潜下去摸出半块龙涎珠，当夜就被泥胎判官追上了岸。”',
        choices: [
          {
            label: '包下乌篷船探路（-60文）',
            moneyCost: 60,
            reward: { exp: 650, roots: { water: 2 }, items: [{ id: 'triple_contract', qty: 1 }] },
            log: '老舵主驾船绕开暗礁，顺道送了你一张能压水气的旧契。',
          },
          {
            label: '沿芦苇荡步行摸索',
            reward: { exp: 480, reputation: 5 },
            log: '泥泞难行，你还是摸到了西汊水闸的暗记。',
          },
        ],
      },
      {
        siteId: 'chenyin_west',
        title: '西汊解索',
        text: '浅滩水草里拴着一串浸泡发白的麻绳，每根绳头都系着船夫的生辰木牌。水下泛起腥气，两道湿影缓缓浮了上来。',
        choices: [
          {
            label: '挥刃斩断生辰锁链',
            reward: { exp: 820, karma: 6, shards: 3 },
            log: '木牌散开漂向泽外，浑水里露出一截通往水底破庙的石阶。',
          },
          {
            label: '翻检木牌里的私货',
            reward: { exp: 640, money: 280, items: [{ id: 'mat_jiangnan_pearl', qty: 1 }], debt: 1 },
            log: '你在最沉的木匣里摸出半颗龙涎珠，脚踝也凉了半截。',
          },
        ],
      },
      {
        siteId: 'chenyin_temple',
        title: '水庙翻案',
        text: '夜潮倒灌石阶，泥胎判官拍响惊堂木，满殿水面浮起密密麻麻的欠契字影：“签字画押，还是当场沉底？”',
        combatEnemyId: 'mud_judge',
        victoryReward: {
          exp: 1500,
          money: 420,
          shards: 4,
          reputation: 18,
          items: [{ id: 'mat_jiangnan_pearl', qty: 2 }, { id: 'longlin_jia', qty: 1 }],
        },
        victoryText: '泥胎裂成数块碎泥，沉底旧契一并化作水沫。案底压着黑山见证盟的求援急笺。',
      },
    ],
  },
  {
    id: 'ch4_heishan',
    order: 4,
    title: '第四章 · 黑山焚册',
    regionId: 'heishan',
    minRealm: 3,
    summary: '见证盟的废矿洞里窜出啃噬姓名的怪物，活人死人的名册全被嚼成糊状。',
    steps: [
      {
        siteId: 'heishan_desk',
        title: '青石受托',
        text: '陆青箓神色难得紧绷：“矿洞深处那头卷宗食客最近连见证簿都敢啃。再不管它，半个北地活人都要变成无名野鬼。”',
        choices: [
          {
            label: '接过核印朱笔协助抄录',
            reward: { exp: 1400, roots: { talisman: 2, ghost: 1 }, shards: 3 },
            log: '你补齐二十页残页，陆青箓点头教你识破错录诡术的门道。',
          },
          {
            label: '直接提兵赴山口探查',
            reward: { exp: 1050, reputation: 8 },
            log: '你在山口迎风站定，很快就盯住了拖链而行的纸差。',
          },
        ],
      },
      {
        siteId: 'heishan_pass',
        title: '山口截差',
        text: '两名黑山纸差押着一车冒黑烟的废名册往矿洞赶，见到你拦路，抖出铁链喊道：“上头吩咐把这批错户全烧了，挡路的连名一起销！”',
        choices: [
          {
            label: '硬抢名册护住活人名字',
            reward: { exp: 1750, karma: 8, items: [{ id: 'jianzheng_page', qty: 2 }] },
            log: '你夺下最关键的两页活人见证残页，逼得纸差慌张逃入洞中。',
          },
          {
            label: '假意让路暗中下印追踪',
            reward: { exp: 1450, shards: 4, items: [{ id: 'mat_heishan_wick', qty: 1 }] },
            log: '你顺藤摸瓜找到矿洞暗仓，拾得一截幽冥火芯。',
          },
        ],
      },
      {
        siteId: 'heishan_mine',
        title: '矿洞斩魅',
        text: '卷宗食客盘在十丈高的废纸堆顶上，满嘴碎纸咯咯作响，张口便朝你喷出一团发臭的墨雾。',
        combatEnemyId: 'dossier_glutton',
        victoryReward: {
          exp: 2900,
          money: 620,
          shards: 6,
          reputation: 24,
          items: [{ id: 'mat_heishan_wick', qty: 2 }, { id: 'heishan_lamp', qty: 1 }],
        },
        victoryText: '矿洞深处滚出一封焦黑信函，署名昆仑下山派：山门雷傀失控，请速往增援。',
      },
    ],
  },
  {
    id: 'ch5_kunlun',
    order: 5,
    title: '第五章 · 昆仑雷炉',
    regionId: 'kunlun',
    minRealm: 4,
    summary: '昆仑旧山门雷纹紊乱，剑炉随时可能炸裂，必须抢在炉火熄灭前稳住断柱石阶。',
    steps: [
      {
        siteId: 'kunlun_forge',
        title: '剑炉领命',
        text: '沈清霜抹掉脸上的炉灰：“山门旧阵少了截雷玉稳压，雷傀已经顺着断柱爬下来两批了。再拖下去，这口祖师剑炉保不住。”',
        choices: [
          {
            label: '替剑炉添炭引火（-200文）',
            moneyCost: 200,
            reward: { exp: 2800, roots: { sword: 2, thunder: 2 }, shards: 4 },
            log: '炉火重燃青光，沈清霜顺手送了你一道护体剑意。',
          },
          {
            label: '请缨先上雷击焦林清障',
            reward: { exp: 2400, reputation: 12 },
            log: '焦林里雷屑四溅，你凭眼力避开了暗藏的电弧裂坑。',
          },
        ],
      },
      {
        siteId: 'kunlun_forest',
        title: '焦林拾玉',
        text: '三棵被劈裂的古松根下压着半块雷纹石碑，碑缝里嵌着青翠欲滴的截雷玉，四周电丝乱窜。',
        choices: [
          {
            label: '耗灵力稳稳剥离玉髓',
            reward: { exp: 3200, shards: 5, items: [{ id: 'mat_kunlun_jade', qty: 1 }] },
            log: '你稳住气机震断杂电，完整取下了截雷玉。',
          },
          {
            label: '顺手拓下焦碑里的剑纹',
            reward: { exp: 3600, skillId: 'sword_chijin' },
            log: '你强记碑面残招，竟然悟通了《赤烬燎原》的运剑路数。',
          },
        ],
      },
      {
        siteId: 'kunlun_pillars',
        title: '断柱镇傀',
        text: '失控雷傀立在倒塌的山门碑前，胸口雷核嗡嗡发烫，铁臂扬起便是一记裂石重雷。',
        combatEnemyId: 'runaway_thunder_puppet',
        victoryReward: {
          exp: 5200,
          money: 950,
          shards: 8,
          reputation: 30,
          items: [{ id: 'mat_kunlun_jade', qty: 2 }, { id: 'kunlun_mirror', qty: 1 }],
        },
        victoryText: '雷傀轰然散架，掉出的铁牌刻着玄黯古道的驿站坐标。真正的旧天庭防线就在那条塌方驿道尽头。',
      },
    ],
  },
  {
    id: 'ch6_xuanan',
    order: 6,
    title: '第六章 · 玄黯断戟',
    regionId: 'xuanan',
    minRealm: 5,
    summary: '玄黯古道里封存着天庭撤编前最后一支守驿旧部，镇将骸罗的残影堵死了通往南天门的驿路。',
    steps: [
      {
        siteId: 'xuanan_post',
        title: '旧驿寻书',
        text: '破驿筐里躺着半卷未寄出的急报：“七月朔日，天门闭锁，下界诸司就地解散。若有人强叩南天门，先验骨血再问来历。”',
        choices: [
          {
            label: '修补破驿供后人避雷',
            reward: { exp: 6500, karma: 10, shards: 6 },
            log: '驿亭刚支稳，墙角便浮现一道暗记，指出干涸河床的生门。',
          },
          {
            label: '剥开急报夹层搜出秘宝',
            reward: { exp: 5800, items: [{ id: 'mat_xuanan_ink', qty: 1 }], shards: 4 },
            log: '夹层里裹着一小锭乌黑虚空墨，凉得指节发木。',
          },
        ],
      },
      {
        siteId: 'xuanan_stele',
        title: '断碑校雷',
        text: '报错雷灵绕着断碑打转，不断朝空中劈出残缺古篆。碑基压着一套玄黯星纹氅的残片，拿不拿全看胆量。',
        choices: [
          {
            label: '以身试雷强解碑文',
            reward: { exp: 8200, roots: { thunder: 3 }, items: [{ id: 'xuanan_mantle', qty: 1 }] },
            log: '雷弧劈焦了半截袖口，你却完整捞起了《玄黯星纹氅》。',
          },
          {
            label: '绕过电弧记录南天门暗道',
            reward: { exp: 7200, shards: 8, reputation: 20 },
            log: '你记清了南天门外三千白玉阶的避雷方位。',
          },
        ],
      },
      {
        siteId: 'xuanan_riverbed',
        title: '河床破将',
        text: '蚀月镇将骸罗的残影横戟拦住河床，锈甲摩擦声震得碎石跳动：“来者无牌，擅越界者死！”',
        combatEnemyId: 'eclipse_general_remnant',
        victoryReward: {
          exp: 11500,
          money: 1600,
          shards: 10,
          reputation: 38,
          items: [{ id: 'mat_xuanan_ink', qty: 2 }, { id: 'zixiao_sword', qty: 1 }],
        },
        victoryText: '残影跪地化作黑烟，断戟旁露出直通南天门废阶的石阶裂缝。',
      },
    ],
  },
  {
    id: 'ch7_nantian',
    order: 7,
    title: '第七章 · 南天叩阙',
    regionId: 'nantian',
    minRealm: 6,
    summary: '白玉阶上失业天兵摆摊度日，散箓废库里仍有乱码司箓官在死守旧册，必须夺下破界印才能踏入司箓废庭。',
    steps: [
      {
        siteId: 'nantian_camp',
        title: '兵营问路',
        text: '蹲在棚子下的老天兵抠着锈甲：“上头连俸禄都欠了三年，谁还真替他们挡门？你要找破界印，得去散箓废库找那位死脑筋的司箓官。”',
        choices: [
          {
            label: '赏两壶好酒套出库门机关（-500文）',
            moneyCost: 500,
            reward: { exp: 16000, shards: 8, items: [{ id: 'ningyuan_dan', qty: 2 }] },
            log: '老天兵痛快喝干酒，顺手塞给你两颗私藏的凝元宝丹。',
          },
          {
            label: '直接强闯封门铜阙',
            reward: { exp: 13500, reputation: 28 },
            log: '你记下铜阙封条的薄弱处，直奔正门。',
          },
        ],
      },
      {
        siteId: 'nantian_gate',
        title: '铜阙撕封',
        text: '封门铜阙上的黑封条层层叠叠，灵力稍近便炸出赤红雷光。',
        choices: [
          {
            label: '以功法硬撼震开一道缝隙',
            reward: { exp: 19000, shards: 10, items: [{ id: 'mat_nantian_seal', qty: 1 }] },
            log: '封条碎开半幅，掉下一枚温热的破界印角。',
          },
          {
            label: '用碎箓补正乱码暗锁',
            shardCost: 4,
            reward: { exp: 22000, skillId: 'cultivate_nantian_jue' },
            log: '锁舌咔嗒弹开，门缝后赫然藏着《南天残箓真解》！',
          },
        ],
      },
      {
        siteId: 'nantian_vault',
        title: '废库夺印',
        text: '乱码司箓官抓着朱笔立在玉简山前，满目赤红：“名字不在册上者，一律当场删去！”',
        combatEnemyId: 'corrupted_silu_clerk',
        victoryReward: {
          exp: 28000,
          money: 2800,
          shards: 14,
          reputation: 48,
          items: [{ id: 'mat_nantian_seal', qty: 2 }, { id: 'silu_jade_tablet', qty: 1 }],
        },
        victoryText: '司箓官手中的朱笔断作两截，废库后墙塌出一道通往人间的深邃阶梯——直抵司箓废庭。',
      },
    ],
  },
  {
    id: 'ch8_silu',
    order: 8,
    title: '第八章 · 司箓终局',
    regionId: 'silu_ruin',
    minRealm: 7,
    summary: '九重天撤编砸进人间的核心残墟，清场大阵还在胡乱运转，无主空座前必须做一个了断。',
    steps: [
      {
        siteId: 'silu_hall',
        title: '玉简殿试',
        text: '碎裂的玉简铺满大殿，每踩一步都溅起微弱金粉。墙上刻着旧天庭最后一笔批注：“若无人继位，则清场重来。”',
        choices: [
          {
            label: '焚毁旧批注以稳道心',
            reward: { exp: 42000, shards: 15, reputation: 40 },
            log: '道心通透无碍，体表隐隐浮现不惧清场雷纹的微光。',
          },
          {
            label: '收拢可用残箓补强兵刃',
            reward: { exp: 36000, items: [{ id: 'taiyi_ring', qty: 1 }] },
            log: '你在灰堆里拼出一枚完整的《太乙玄箓戒》。',
          },
        ],
      },
      {
        siteId: 'silu_core',
        title: '阵眼拆雷',
        text: '清场大阵眼发出刺耳轰鸣，电弧沿着青铜沟槽汇聚向无主空座。',
        choices: [
          {
            label: '硬拆阵眼断其蓄雷',
            reward: { exp: 52000, items: [{ id: 'mat_silu_core', qty: 1 }, { id: 'dengxian_robe', qty: 1 }] },
            log: '阵眼停转，你从中心拾得一块司箓真源核和一件素金羽化衣。',
          },
          {
            label: '引出散灵助己突破瓶颈',
            reward: { exp: 65000, shards: 20 },
            log: '汹涌灵流冲入百骸，修为暴涨一大截。',
          },
        ],
      },
      {
        siteId: 'silu_throne',
        title: '空座决断',
        text: '失控天命核悬在空交椅上方轰然转动，将三百年的错案冤名一并砸向你！打碎它，这方天地才算真正交回活人手中。',
        combatEnemyId: 'runaway_destiny_core',
        victoryReward: {
          exp: 90000,
          money: 6000,
          shards: 24,
          reputation: 100,
          items: [{ id: 'mat_silu_core', qty: 2 }, { id: 'wuzhu_seal', qty: 1 }],
        },
        victoryText: '天命核彻底裂开，空座再无雷纹护守。待你踏至登仙圆满，便可在洞府开启「无主纪终章」，亲手定下世间结局。',
      },
    ],
  },
];
