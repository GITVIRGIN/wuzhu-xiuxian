export const ADVENTURE_EVENTS = [
  {
    id: 'ev_three_incense',
    title: '三支贱柏木香',
    regionIds: ['yongning'],
    minRealm: 0,
    weight: 10,
    text: '你经过永宁街口时，断指老头正拿两枚铜钱压着被风吹翘的符纸，见你凑过来问价，先抽了三支粗柏木香往香炉里插：“别急着讲价钱，等这股烟飘顺了再说，不然咱俩做不成买卖。”旁边几个熟客早就捂着鼻子躲开半步，看样子他卖的香冲得很。',
    choices: [
      {
        label: '买三支点上',
        costMoney: 9,
        outcomes: [
          {
            chance: 1,
            log: '香头红起来，老头多塞给你两捆，说烟火起了，鬼差也肯停脚。',
            effects: { items: [{ id: 'incense', qty: 2 }], karma: 2, exp: 6 },
          },
        ],
      },
      {
        label: '替他看一会儿摊',
        outcomes: [
          {
            chance: 0.7,
            log: '你帮着压住纸角，老头顺手讲了两句永宁坊市的旧规矩。',
            effects: { exp: 10, karma: 2 },
          },
          {
            chance: 0.3,
            log: '风把一捆香吹散，你追了半条街，捡回来时老头已经收了摊。',
            effects: { exp: 4, hp: -2 },
          },
        ],
      },
      {
        label: '摇摇头走开',
        outcomes: [
          {
            chance: 1,
            log: '身后香灰落了一地，老头自顾自拨起算盘招呼下家。',
            effects: {},
          },
        ],
      },
    ],
  },
  {
    id: 'ev_wrong_seal',
    title: '朱砂错印',
    regionIds: ['yongning'],
    minRealm: 0,
    weight: 9,
    text: '你在永宁坊市逛旧书摊，顺手扒拉开一摞受潮的话本，最底下压着几张盖歪了朱砂印的黄纸符。摊主靠在矮凳上嗑瓜子，见你捏起来端详，抬了下巴说：“别费劲找整齐的了，那是书办房印废了流出来的错印货，当废纸卖，十文一张。你要是有眼力挑出能使的算你捡漏，挑不出来可别回来扯皮。”',
    choices: [
      {
        label: '花十文挑一张',
        costMoney: 10,
        outcomes: [
          {
            chance: 0.65,
            log: '符上的错字歪得古怪，指头按上去有热意。',
            effects: { exp: 12, shards: 1 },
          },
          {
            chance: 0.35,
            log: '朱砂一蹭就掉，纸背还是湿的，十文钱打了水漂。',
            effects: { exp: 2 },
          },
        ],
      },
      {
        label: '用灵根试印',
        requireRoot: 'talisman',
        outcomes: [
          {
            chance: 1,
            log: '符纸在你手里立起半寸，摊主咂嘴，把没盖错的几张也推了过来。',
            effects: { exp: 18, items: [{ id: 'jianzheng_page', qty: 1 }] },
          },
        ],
      },
      {
        label: '把朱砂买回去',
        costMoney: 25,
        outcomes: [
          {
            chance: 1,
            log: '一小包朱砂入手发沉，回去够画不少次符。',
            effects: { items: [{ id: 'cuoyin_zhusha', qty: 1 }] },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_scale_ghost',
    title: '秤盘底下的手',
    regionIds: ['yongning'],
    minRealm: 0,
    weight: 8,
    text: '米铺门口突然围了半条街的人，几个伙计全退到了门槛外面，指着铺面里的案台直叫唤。你挤进去一看，那杆大铜秤没人碰却晃得叮当响，铜盘底下还伸出半截泡得发白的纸手，正摸索着去够旁边的钱盒。',
    choices: [
      {
        label: '掀秤盘',
        outcomes: [
          {
            chance: 0.65,
            log: '纸鬼从秤底钻出来，抓起秤砣就往你脸上砸。',
            effects: { combatEnemyId: 'steal_scale_ghost', exp: 4 },
          },
          {
            chance: 0.35,
            log: '秤盘翻过来，底下只有一摊水，纸鬼早跑了，柜上掉了两枚铜钱。',
            effects: { money: 12, exp: 6 },
          },
        ],
      },
      {
        label: '拿一把香压秤',
        costItems: [{ id: 'incense', qty: 1 }],
        outcomes: [
          {
            chance: 1,
            log: '香插在秤盘边，纸手缩了回去，伙计塞给你一包碎米当谢礼。',
            effects: { exp: 8, hp: 10, karma: 2 },
          },
        ],
      },
      {
        label: '不管闲事',
        outcomes: [
          {
            chance: 1,
            log: '你绕开米铺，身后传来秤砣落地的闷响。',
            effects: {},
          },
        ],
      },
    ],
  },
  {
    id: 'ev_abacus',
    title: '缺珠算盘',
    regionIds: ['yongning'],
    minRealm: 0,
    weight: 8,
    text: '你在旧货摊上翻找趁手物件，摸到一把少了两颗算珠的老木算盘，框子磨得油亮顺手。摊主看你拿起来爱不释手，赶紧报了价说这是前些年从州衙户房里流出出来的旧东西，三十五文不二价，嫌贵就放下别耽误生意。',
    choices: [
      {
        label: '买下算盘',
        costMoney: 35,
        outcomes: [
          {
            chance: 1,
            log: '算盘少两颗珠子，拨起来倒更顺手，木框缝里还夹着半张发黄的旧票据。',
            effects: { items: [{ id: 'old_abacus', qty: 1 }], exp: 8 },
          },
        ],
      },
      {
        label: '帮摊主核对旧票',
        outcomes: [
          {
            chance: 0.75,
            log: '你帮着把几张缺角的旧票据拼拢，摊主塞给你十二文辛苦钱。',
            effects: { money: 12, exp: 12, karma: 2 },
          },
          {
            chance: 0.25,
            log: '数着数着越理越乱，摊主嫌你手慢，一把抢回算盘。',
            effects: { exp: 4 },
          },
        ],
      },
      {
        label: '翻翻摊上的杂物',
        outcomes: [
          {
            chance: 0.5,
            log: '你在旧书底下翻出半截芦哨，吹了两声，摊主只当没听见。',
            effects: { items: [{ id: 'reed_whistle', qty: 1 }] },
          },
          {
            chance: 0.5,
            log: '杂物堆里全是烂木头，翻了半天只沾一手灰。',
            effects: { exp: 2 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_roster_stall',
    title: '空饷草人册',
    regionIds: ['yongning'],
    minRealm: 0,
    weight: 7,
    text: '你拐进巷子抄近道，撞见个穿破吏服的中年汉子缩在墙根底下，怀里紧紧抱着几本发黄册子。见你经过，他左右瞟了两眼，小声招手叫住你：“道友要不要空饷草人册？五十文一本，带着上黑山可比现金好使多了。”',
    choices: [
      {
        label: '花五十文买一本',
        costMoney: 50,
        outcomes: [
          {
            chance: 1,
            log: '册页翻开，全是死人的名字。纸缝里夹着一层旧饷银的铜臭。',
            effects: { items: [{ id: 'empty_roster', qty: 1 }], debt: 1, exp: 10 },
          },
        ],
      },
      {
        label: '扭他去见差役',
        outcomes: [
          {
            chance: 0.55,
            log: '旧吏挣扎着撒出一把朱砂，路过的假印书办也凑上来堵你。',
            effects: { combatEnemyId: 'fake_seal_clerk', karma: 2 },
          },
          {
            chance: 0.45,
            log: '册子被风吹散，旧吏趁乱钻进巷子，你捡到一页没抄完的名单。',
            effects: { items: [{ id: 'jianzheng_page', qty: 1 }], karma: 3, exp: 8 },
          },
        ],
      },
      {
        label: '当没看见',
        outcomes: [
          {
            chance: 1,
            log: '你走开时，他在背后嘟囔：“这年头，死人的饷比活人的好领。”',
            effects: {},
          },
        ],
      },
    ],
  },
  {
    id: 'ev_noodle_stall',
    title: '香摊旁的阳春面',
    regionIds: ['yongning'],
    minRealm: 0,
    weight: 9,
    text: '断指掌柜刚收了香摊，顺手在后头支起小锅煮面，葱花拌着热油香味飘出老远。他拿筷子敲了敲粗瓷碗沿，朝你招手喊道：“还有最后一碗阳春面，六文钱，趁热吃饱了晚上走夜路腿脚才利索，凉了可不好咽。”',
    choices: [
      {
        label: '吃一碗面',
        costMoney: 6,
        outcomes: [
          {
            chance: 1,
            log: '面汤烫嘴，吃下去人暖了。掌柜边收碗边说：“香别断，断了旧债就找上门。”',
            effects: { hp: 20, mp: 8, affinityDeltaRandom: 4 },
          },
        ],
      },
      {
        label: '帮着劈柴换面',
        outcomes: [
          {
            chance: 0.8,
            log: '你劈完半垛柴，掌柜多卧了一个蛋，还塞给你一把香。',
            effects: { hp: 18, items: [{ id: 'incense', qty: 1 }], affinityDeltaRandom: 3, exp: 6 },
          },
          {
            chance: 0.2,
            log: '斧头卡在柴里，掌柜笑着把面端走：“力气活不适合你。”',
            effects: { hp: 6, exp: 4 },
          },
        ],
      },
      {
        label: '问问铺面行情',
        outcomes: [
          {
            chance: 1,
            log: '掌柜说坊市里朱砂涨了价，错印货反倒好卖，让你多留个心眼。',
            effects: { exp: 10, money: 6 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_rainy_ledger',
    title: '雨夜湿簿册',
    regionIds: ['yongning', 'heishan'],
    minRealm: 0,
    weight: 8,
    text: '刚停过一场急雨，巷口的废纸堆全泡烂塌了下来，你在泥水里踢到一本吸饱了水的硬皮旧簿。捡起来勉强翻开两页，纸页黏成厚厚一坨，字缝里还能辨出几行欠数和一个盖斜了的红手印。',
    choices: [
      {
        label: '把湿簿揭下来带走',
        outcomes: [
          {
            chance: 0.65,
            log: '你揭下最完整的一页，字迹还认得清。',
            effects: { items: [{ id: 'jianzheng_page', qty: 1 }], exp: 8 },
          },
          {
            chance: 0.35,
            log: '纸一碰就烂，只剩半张欠条粘在手上。',
            effects: { exp: 4, debt: 1 },
          },
        ],
      },
      {
        label: '交给纸铺掌柜',
        outcomes: [
          {
            chance: 1,
            log: '掌柜收下湿册，痛快数给你二十文，说这本旧簿他认得。',
            effects: { money: 20, exp: 6, karma: 2 },
          },
        ],
      },
      {
        label: '翻到最后一页',
        requireRoot: 'ghost',
        outcomes: [
          {
            chance: 1,
            log: '最后一行写着你的名字，墨迹还没干透。你记下几笔旧数，背上发沉。',
            effects: { exp: 18, shards: 1, debt: 1 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_soldier_wine',
    title: '裂铜腰牌换酒',
    regionIds: ['liaodong'],
    minRealm: 1,
    weight: 9,
    text: '你进关口酒棚避风时，看见墙角坐着个穿旧天兵甲衣的老汉，腰上拴着块裂成两半的铜牌，手里空酒葫芦晃得哐哐响。见你走过来，他把葫芦往桌上一磕，瞪眼道：“想拼桌就得掏酒钱，要是兜里比脸还干净，那就安生坐着听我骂两句雷部那帮王八蛋。”',
    choices: [
      {
        label: '请他喝一碗',
        costMoney: 8,
        outcomes: [
          {
            chance: 1,
            log: '老头喝得眯起眼，把雷纹怎么走、裂铜牌怎么认，都讲给你听。',
            effects: { exp: 16, affinityDeltaRandom: 5, items: [{ id: 'copper_waist_token', qty: 1 }] },
          },
        ],
      },
      {
        label: '陪他骂雷部',
        outcomes: [
          {
            chance: 0.7,
            log: '你顺着他的话骂了两句，老头拍桌大笑，把葫芦推过来让你喝一口。',
            effects: { exp: 8, hp: 10, affinityDeltaRandom: 3 },
          },
          {
            chance: 0.3,
            log: '你骂得不够痛快，老头摆手：“算了，酒留着我自己喝。”',
            effects: { exp: 3 },
          },
        ],
      },
      {
        label: '问他纸甲关的旧事',
        outcomes: [
          {
            chance: 1,
            log: '他说纸甲关欠了三个月的饷，草人卒夜里出来讨钱，见着生人先拦路。',
            effects: { exp: 10 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_paper_armor_shop',
    title: '桐油纸甲摊',
    regionIds: ['liaodong'],
    minRealm: 1,
    weight: 9,
    text: '你走到关墙底下时，刺鼻的桐油味扑面而来，几个摊主把浸了油的纸甲挂满一排竹竿，正扯着嗓子夸自己的货能扛刀砍箭。不过你往摊子后头扫了一眼，脚边堆着好几件被捅破了大洞的废甲，显然没他们吹得那么结实。',
    choices: [
      {
        label: '买一张兵符',
        costMoney: 18,
        outcomes: [
          {
            chance: 1,
            log: '兵符拿到手，油腻腻的，边角还抄着半个营号。',
            effects: { items: [{ id: 'zhijia_token', qty: 1 }], exp: 6 },
          },
        ],
      },
      {
        label: '挑一件护身符',
        costMoney: 70,
        outcomes: [
          {
            chance: 0.8,
            log: '你从旧甲堆里翻出一张还算完整的护身符，摊主肉疼地收了钱。',
            effects: { items: [{ id: 'zhijia_armor', qty: 1 }], exp: 12 },
          },
          {
            chance: 0.2,
            log: '护身符里头塞的是烂草，回去才发现上了当。',
            effects: { exp: 6 },
          },
        ],
      },
      {
        label: '帮摊主试甲',
        outcomes: [
          {
            chance: 0.65,
            log: '你穿上纸甲挨了摊主两下木刀，甲没破，只留下两道白印。',
            effects: { exp: 10, hp: -4, items: [{ id: 'zhijia_token', qty: 1 }] },
          },
          {
            chance: 0.35,
            log: '第二刀下去纸甲就裂了，摊主赶紧把甲收回去，不给工钱。',
            effects: { hp: -8, exp: 4 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_straw_pay',
    title: '草人讨饷',
    regionIds: ['liaodong'],
    minRealm: 1,
    weight: 9,
    text: '你刚走到关口窄道，迎面就被三个稻草扎的兵卒拦住了，他们手里捧着刻着旧营号的破瓷碗，领头的甲缝里还哗啦啦往外漏干稻草。那个草人晃着脑袋朝你喊：“营里欠了咱三个月粮饷，你今儿要过这道关，就得先凑点钱填碗底，不然咱哥仨就在这儿站着不走了。”',
    choices: [
      {
        label: '给它们凑点铜钱',
        costMoney: 12,
        outcomes: [
          {
            chance: 1,
            log: '铜钱落进破碗，草人卒齐齐作揖，散开一条路，碗底留了半张没写全的册页。',
            effects: { karma: 4, exp: 8, items: [{ id: 'empty_roster', qty: 1 }] },
          },
        ],
      },
      {
        label: '把碗踢翻',
        outcomes: [
          {
            chance: 1,
            log: '草人卒愣了一瞬，随后齐齐举起讨饷棍。',
            effects: { combatEnemyId: 'pay_demand_straw', exp: 4 },
          },
        ],
      },
      {
        label: '绕后看一眼破碗',
        requireRoot: 'talisman',
        outcomes: [
          {
            chance: 1,
            log: '碗底符纹已经被雨水泡花，你照着残纹描了一遍，草人卒自己散了。',
            effects: { exp: 16, items: [{ id: 'incense', qty: 2 }], karma: 2 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_centurion_roster',
    title: '残旗与旧编册',
    regionIds: ['liaodong'],
    minRealm: 1,
    weight: 8,
    text: '你爬上关外土坡查探动静，看见半面破旗斜插在黄土里，旗杆底下还靠着一具手里攥着断刀的旧纸甲。纸甲脚背压着半本残缺编册，北风吹过来，书页哗啦啦直翻，像是刚才还有人翻看。',
    choices: [
      {
        label: '拔刀应战',
        outcomes: [
          {
            chance: 1,
            log: '纸甲听见脚步声，抬头站了起来，断刀横在编册前面。',
            effects: { combatEnemyId: 'tattered_centurion', exp: 6 },
          },
        ],
      },
      {
        label: '用兵符叫停它',
        costItems: [{ id: 'zhijia_token', qty: 1 }],
        outcomes: [
          {
            chance: 1,
            log: '兵符一亮，纸甲慢慢跪下去。编册归了你，旗杆上还挂着半块干粮。',
            effects: { items: [{ id: 'empty_roster', qty: 1 }], exp: 20, hp: 10 },
          },
        ],
      },
      {
        label: '远远记下旗号',
        outcomes: [
          {
            chance: 1,
            log: '你认出旗号属于辽东旧营，回去能换几句口风。',
            effects: { exp: 10 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_border_paper_ash',
    title: '关口纸灰',
    regionIds: ['liaodong'],
    minRealm: 1,
    weight: 7,
    text: '走过关口时，路边堆着昨夜烧完的一大摊黑纸灰，风一刮灰烬满天乱飘，呛得你赶紧拿袖子捂住脸。你眯眼仔细一瞧，没烧透的碎纸边角居然还留着清晰的旧官印，不像寻常祭祀烧的黄钱。',
    choices: [
      {
        label: '蹲下翻灰',
        outcomes: [
          {
            chance: 0.6,
            log: '你从灰堆里找出几片没烧透的残页，字迹还能辨认。',
            effects: { items: [{ id: 'xuanlu_shard', qty: 1 }], exp: 10 },
          },
          {
            chance: 0.4,
            log: '灰里埋着火星，指尖被烫了一下，只翻出半页废纸。',
            effects: { hp: -6, exp: 4 },
          },
        ],
      },
      {
        label: '把灰扫进沟里',
        outcomes: [
          {
            chance: 1,
            log: '灰扫开后露出底下压着的一枚铜钱，还有半截没烧完的香。',
            effects: { money: 8, items: [{ id: 'incense', qty: 1 }], karma: 2 },
          },
        ],
      },
      {
        label: '等灰凉了再翻',
        outcomes: [
          {
            chance: 1,
            log: '风把灰吹散，露出几行刻在地上的旧字，像是拿炭随手记的数目。',
            effects: { exp: 12, shards: 1 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_frozen_road',
    title: '冻路上的脚夫',
    regionIds: ['liaodong', 'heishan'],
    minRealm: 1,
    weight: 8,
    text: '你赶着山道拐过弯，看见前面沟里摔进个脚夫，沉甸甸的货担正压在他右腿上，整个人冻得牙齿打颤。听见你的脚步声，他使劲朝这边伸出一只手：“好汉行行好，拉我一把！担子里装的都是上好的伤药，只要能把我挪出来，我分你一半。”',
    choices: [
      {
        label: '下去抬货担',
        outcomes: [
          {
            chance: 0.75,
            log: '你把货担挪开，脚夫爬上来，抖着手塞给你两包药。',
            effects: { items: [{ id: 'huixue_dan', qty: 2 }], karma: 3, exp: 8 },
          },
          {
            chance: 0.2,
            log: '货担太沉，你脚下一滑也摔进沟里，好在脚夫自己爬了出来。',
            effects: { hp: -10, exp: 6, karma: 1 },
          },
          {
            chance: 0.05,
            log: '货担底下窜出纸甲游魂，脚夫吓得丢了担子就跑。',
            effects: { combatEnemyId: 'paper_armor_wraith', exp: 4 },
          },
        ],
      },
      {
        label: '先问货里有什么',
        outcomes: [
          {
            chance: 1,
            log: '脚夫说担里是给关兵送的伤药，你帮他把货担推回路上，他记下了你的名字。',
            effects: { exp: 8, karma: 2 },
          },
        ],
      },
      {
        label: '绕路走开',
        outcomes: [
          {
            chance: 1,
            log: '身后的求救声越来越远，山风灌进领口。',
            effects: {},
          },
        ],
      },
    ],
  },
  {
    id: 'ev_fox_fan_pawn',
    title: '当铺里的竹骨折扇',
    regionIds: ['chenyin'],
    minRealm: 2,
    weight: 9,
    text: '你进当铺闲逛，一眼瞄见柜台角落搁着把竹骨折扇，扇面画着半只眼神活泛的狐狸，扇骨夹层里还鼓鼓囊囊塞着两张旧契纸。掌柜边打哈欠边说，这扇子是个姓胡的女人前天来当的，押了银子就走，到今儿还没见人回来赎。',
    choices: [
      {
        label: '出钱赎扇',
        costMoney: 30,
        outcomes: [
          {
            chance: 1,
            log: '你拿了扇子刚出门，芦荡边有人摇着另一柄折扇笑：“扇骨里的契归你，人情归我。”',
            effects: { items: [{ id: 'triple_contract', qty: 1 }], exp: 12, affinityDeltaRandom: 6 },
          },
        ],
      },
      {
        label: '只买夹在里面的契',
        costMoney: 20,
        outcomes: [
          {
            chance: 0.8,
            log: '掌柜抽出其中一张旧契，纸边还带着水汽。',
            effects: { items: [{ id: 'triple_contract', qty: 1 }], exp: 8 },
          },
          {
            chance: 0.2,
            log: '掌柜翻遍扇骨，只找出一张空白当票。',
            effects: { exp: 4 },
          },
        ],
      },
      {
        label: '打听寄当的人',
        outcomes: [
          {
            chance: 1,
            log: '掌柜说那女子常在水边出没，手里总摇着竹骨折扇，给钱就办事。',
            effects: { exp: 8, money: 4 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_water_contract_booth',
    title: '船帮水契摊',
    regionIds: ['chenyin'],
    minRealm: 2,
    weight: 9,
    text: '刚踏上沉印泽码头，卖水契的摊主就把一叠三联纸契和印泥盒往你面前一推，满脸赔笑地说：“道友是不是要下泽找货？来盖份三押海贸契吧，三枚水印齐齐整整，三十文一张，这地界龙宫水鬼认的就是这个。”',
    choices: [
      {
        label: '盖一份三押契',
        costMoney: 30,
        outcomes: [
          {
            chance: 1,
            log: '三枚水印盖齐，契纸立刻洇出潮气，摊主说这契在泽里递得出去。',
            effects: { items: [{ id: 'triple_contract', qty: 1 }], exp: 8 },
          },
        ],
      },
      {
        label: '帮着验印',
        requireRoot: 'water',
        outcomes: [
          {
            chance: 0.7,
            log: '你一眼看出第三枚印浅了半分，摊主心虚，倒贴你一张真契和几枚铜钱。',
            effects: { items: [{ id: 'triple_contract', qty: 1 }], money: 15, exp: 16 },
          },
          {
            chance: 0.3,
            log: '你验得太慢，摊主收起印泥换了地方。',
            effects: { exp: 4 },
          },
        ],
      },
      {
        label: '问问水里的行情',
        outcomes: [
          {
            chance: 1,
            log: '摊主说泽底旧印最近翻身，沉印尸和债鬼都往浅水挤，下泽要多带香。',
            effects: { exp: 10 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_river_seal',
    title: '水面翻印',
    regionIds: ['chenyin'],
    minRealm: 2,
    weight: 8,
    text: '你正站在泽边等船，水面突然咕嘟翻起一团浑水，浮出一枚倒扣着的黑铜旧印，印底水色发黑，好像有东西拽着它在往岸边蹭。旁边的船夫吓得把长篙横在胸前，直喊你往后退：“别碰那玩意儿！它盖过死人名，活人沾上了准惹一身湿印子。”',
    choices: [
      {
        label: '下水摸印',
        outcomes: [
          {
            chance: 0.6,
            log: '你刚碰到印钮，水底伸出青黑的手。',
            effects: { combatEnemyId: 'river_seal_corpse', exp: 6 },
          },
          {
            chance: 0.4,
            log: '印是空的，底下压着几片残页，你捡起来时手指冻得发木。',
            effects: { items: [{ id: 'xuanlu_shard', qty: 1 }], hp: -8, exp: 12 },
          },
        ],
      },
      {
        label: '让船夫撒网',
        costMoney: 10,
        outcomes: [
          {
            chance: 0.7,
            log: '网拉上来，印没捞着，倒捞起一只旧钱袋和半截水草。',
            effects: { money: 26, exp: 8 },
          },
          {
            chance: 0.3,
            log: '网被水下东西扯破，船夫骂骂咧咧要你赔。',
            effects: { money: -8, exp: 4 },
          },
        ],
      },
      {
        label: '点香绕过去',
        costItems: [{ id: 'incense', qty: 1 }],
        outcomes: [
          {
            chance: 1,
            log: '香灰落到水面，浮印慢慢沉回去。船夫松口气，少收了你渡钱。',
            effects: { exp: 8, karma: 2, money: 6 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_mud_judge_shrine',
    title: '破庙里的泥胎判官',
    regionIds: ['chenyin'],
    minRealm: 2,
    weight: 6,
    text: '你涉水摸进沉印泽边那座半塌破庙，里面那尊泥胎判官金粉早剥落得斑斑驳驳，供案上倒是整齐码着一摞湿答答的旧卷宗。你才刚迈过门槛半步，案上那块惊堂木居然没等风吹就啪地自己拍响了。',
    choices: [
      {
        label: '上前翻案卷',
        outcomes: [
          {
            chance: 0.5,
            log: '泥胎判官睁开眼，判笔朝你眉心点来。',
            effects: { combatEnemyId: 'mud_judge', exp: 6 },
          },
          {
            chance: 0.5,
            log: '案卷底下压着几片碎箓，你抽出来时，泥胎没有动。',
            effects: { items: [{ id: 'xuanlu_shard', qty: 2 }], exp: 20 },
          },
        ],
      },
      {
        label: '供上香火退出去',
        costItems: [{ id: 'incense', qty: 2 }],
        outcomes: [
          {
            chance: 1,
            log: '香烟绕过泥胎的肩头，惊堂木落回原处，案下滚出半张旧契。',
            effects: { items: [{ id: 'triple_contract', qty: 1 }], karma: 3, exp: 14 },
          },
        ],
      },
      {
        label: '合上门离开',
        outcomes: [
          {
            chance: 1,
            log: '庙门合拢前，你看见案卷最上面一页写着“欠”字。',
            effects: {},
          },
        ],
      },
    ],
  },
  {
    id: 'ev_reed_ferry',
    title: '芦荡渡钱',
    regionIds: ['chenyin'],
    minRealm: 2,
    weight: 8,
    text: '你在芦荡渡口等了片刻，一个船娘摇着乌篷船慢悠悠靠了岸，船头竹篮里还堆着半篮刚摘的带泥菱角。她把跳板搭稳，开口先算价钱：“白天渡过泽十文一位，要是拖到天黑才走，可得加五文灯油钱，你看走不走？”',
    choices: [
      {
        label: '付渡钱过泽',
        costMoney: 10,
        outcomes: [
          {
            chance: 0.8,
            log: '船到泽心，船娘指给你看水下旧驿的方向，少走了不少弯路。',
            effects: { exp: 14, mp: 8 },
          },
          {
            chance: 0.2,
            log: '船底刮到沉木，船娘多要了五文修船钱。',
            effects: { exp: 6, money: -5 },
          },
        ],
      },
      {
        label: '帮她修船桨',
        outcomes: [
          {
            chance: 0.75,
            log: '你削了根新桨，船娘免了渡钱，还塞给你一包菱角当干粮。',
            effects: { hp: 15, karma: 2, exp: 8, affinityDeltaRandom: 4 },
          },
          {
            chance: 0.25,
            log: '桨削歪了，船娘叹了口气，还是载你过了泽。',
            effects: { exp: 4 },
          },
        ],
      },
      {
        label: '沿着泽边自己走',
        outcomes: [
          {
            chance: 0.6,
            log: '你沿芦荡摸了半个时辰，捡到几枚被水冲上岸的铜钱。',
            effects: { money: 15, exp: 6 },
          },
          {
            chance: 0.4,
            log: '脚下一滑踩进淤泥，鞋袜全湿，人也有点乏。',
            effects: { hp: -6, exp: 4 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_fish_market',
    title: '沉印泽早市',
    regionIds: ['chenyin'],
    minRealm: 2,
    weight: 8,
    text: '早市刚开张，码头边一排木盆里全是蹦跳的新鲜大鱼。一个卖鱼婆正忙着刮鱼鳞，见你盯着摊角瞧，扬手喊了一声：“大清早下网捞鱼，网兜里顺带拖出来一块硬邦邦的旧印子，我个老婆子也认不全上头的字，哪个识货的自己开价拿走。”',
    choices: [
      {
        label: '买那条最沉的鱼',
        costMoney: 8,
        outcomes: [
          {
            chance: 1,
            log: '鱼肚子里有块硬东西，剖开是半枚崩角的小印。',
            effects: { items: [{ id: 'copper_waist_token', qty: 1 }], exp: 8 },
          },
        ],
      },
      {
        label: '买两粒回灵丹',
        costMoney: 20,
        outcomes: [
          {
            chance: 1,
            log: '鱼婆从围裙里摸出两粒药丸，药味混着鱼腥。',
            effects: { items: [{ id: 'huiling_dan', qty: 2 }], exp: 4 },
          },
        ],
      },
      {
        label: '在鱼市听听闲话',
        outcomes: [
          {
            chance: 1,
            log: '船夫们说龙宫最近查契查得紧，没盖齐三印的船都在扣。',
            effects: { exp: 10 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_ledger_table',
    title: '半山青石案',
    regionIds: ['heishan'],
    minRealm: 1,
    weight: 10,
    text: '你爬到黑山半山腰时，陆青箓正蹲在青石案后头压着几张被风掀起来的蓝布簿页，案角摆着几捆贱柏木香。他扫了你一眼，慢腾腾地开口问：“过来找见证盟办事的吧？要是欠了阴司印子想销名就排好队，买香或者想蹭杯茶喝，自己往旁边矮凳坐。”',
    choices: [
      {
        label: '请他核旧债',
        requireDebtAtLeast: 1,
        costMoney: 10,
        outcomes: [
          {
            chance: 1,
            log: '陆青箓在蓝布簿上画掉一行，又让你按了手印，债印轻了一层。',
            effects: { debt: -1, exp: 10 },
          },
        ],
      },
      {
        label: '买一捆柏木香',
        costMoney: 8,
        outcomes: [
          {
            chance: 1,
            log: '这捆柏木香扎得紧，烟气冲鼻，拿来供案前正合适。',
            effects: { items: [{ id: 'incense', qty: 2 }], karma: 2 },
          },
        ],
      },
      {
        label: '帮着誊抄半页证词',
        outcomes: [
          {
            chance: 1,
            log: '你抄完一页名字，手腕发酸，陆青箓给了你一张蓝布残页当工钱。',
            effects: { items: [{ id: 'jianzheng_page', qty: 1 }], exp: 12 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_incense_debt',
    title: '香灰压债',
    regionIds: ['heishan'],
    minRealm: 2,
    weight: 9,
    text: '你沿山道往上走，路边那座旧香炉里堆了半尺厚的灰，旁边木牌上歪歪扭扭贴了张纸条，写着点三支贱柏木香就能压掉一层阴印。四下里连个看炉的小道童都看不见，石案边只孤零零放着只掉漆的旧木匣。',
    choices: [
      {
        label: '点三支香',
        costItems: [{ id: 'incense', qty: 3 }],
        outcomes: [
          {
            chance: 1,
            log: '香烟直上，木匣里滚出两枚铜钱，你肩上的债印淡了一层。',
            effects: { debt: -1, money: 10, karma: 2, exp: 8 },
          },
        ],
      },
      {
        label: '往木匣里塞二十文',
        costMoney: 20,
        outcomes: [
          {
            chance: 1,
            log: '铜钱落匣，香案上的灰自己塌了一角，心里倒踏实些。',
            effects: { exp: 6 },
          },
        ],
      },
      {
        label: '翻翻木匣',
        outcomes: [
          {
            chance: 0.5,
            log: '匣底刻着几行细小旧字，你记下两行，心里多了点底。',
            effects: { exp: 10 },
          },
          {
            chance: 0.5,
            log: '匣子底下窜出黑山纸差，说偷香案的钱要拿命抵。',
            effects: { combatEnemyId: 'heishan_paper_runner', exp: 4 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_dossier_glutton',
    title: '吃卷宗的客人',
    regionIds: ['heishan'],
    minRealm: 3,
    weight: 8,
    text: '你凑近黑山矿洞口时，堆成小山的废卷宗里传出咔嚓咔嚓嚼纸的声音。旁边守矿的老汉赶紧把你拽回来，压着嗓子说里头藏着个专啃卷宗的怪物，都已经蹲那儿吃了三个多月，连纸上写的活人名字都全吞进肚子里去了。',
    choices: [
      {
        label: '把食客揪出来',
        outcomes: [
          {
            chance: 1,
            log: '你踢开纸堆，卷宗食客满嘴碎纸地扑出来。',
            effects: { combatEnemyId: 'dossier_glutton', exp: 6 },
          },
        ],
      },
      {
        label: '丢几页废纸引开它',
        outcomes: [
          {
            chance: 0.7,
            log: '食客追着废纸滚进矿洞深处，你在它窝里翻出几张没啃烂的残页。',
            effects: { items: [{ id: 'jianzheng_page', qty: 2 }], exp: 14 },
          },
          {
            chance: 0.3,
            log: '它嫌废纸没味道，转头盯上你手里的东西。',
            effects: { combatEnemyId: 'dossier_glutton', exp: 4 },
          },
        ],
      },
      {
        label: '帮老汉把卷宗搬走',
        outcomes: [
          {
            chance: 1,
            log: '你搬完三摞卷宗，老汉给了你一捆香和几个铜板。',
            effects: { items: [{ id: 'incense', qty: 2 }], money: 12, karma: 2, exp: 10 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_night_watch_roster',
    title: '守夜点名',
    regionIds: ['heishan'],
    minRealm: 2,
    weight: 8,
    text: '半夜经过黑山山口时，守夜人正蹲在火盆旁边翻册子边点名，每念完一个名字，前头漆黑的林子里就冷不丁应一声。他正念到一半，看见你打这儿路过，抬头喊住了你：“哥们帮个忙，替我盯着册子看两眼，我去后头抱捆干柴来，别让火灭了。”',
    choices: [
      {
        label: '帮他念完名字',
        outcomes: [
          {
            chance: 0.7,
            log: '你照着花名册一字一句念下去，暗处回应的嗓音越来越稀，最后一声竟贴着脚边响起。你合上册子，手里多了一页沾灰的旧卷。',
            effects: { items: [{ id: 'jianzheng_page', qty: 1 }], exp: 16 },
          },
          {
            chance: 0.3,
            log: '念错一个名字，火盆里的火苗蹿起半尺，守夜人赶紧回来重念。',
            effects: { hp: -6, exp: 6 },
          },
        ],
      },
      {
        label: '帮他添柴',
        outcomes: [
          {
            chance: 1,
            log: '柴添进火盆，守夜人念完最后几个名字，递给你一把香灰。',
            effects: { items: [{ id: 'incense', qty: 2 }], exp: 8, karma: 2 },
          },
        ],
      },
      {
        label: '问问点名做什么',
        outcomes: [
          {
            chance: 1,
            log: '他说点一遍名，是防着死人的名字被活人拿去领饷。',
            effects: { exp: 8 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_black_market_paper',
    title: '山背面的纸货摊',
    regionIds: ['heishan'],
    minRealm: 2,
    weight: 8,
    text: '你绕到黑山背面才发现这儿躲着几个黑市纸摊，卖的全是空饷册、假兵符还有来路不明的残缺纸页。这些摊主精得很，从不开口吆喝招客，只要你眼神往哪件货上落，对方就默默伸出三根手指头比价钱。',
    choices: [
      {
        label: '买一页蓝布残页',
        costMoney: 25,
        outcomes: [
          {
            chance: 1,
            log: '残页上的字迹被水泡过，落款处还能认出黑山见证盟的印。',
            effects: { items: [{ id: 'jianzheng_page', qty: 1 }], exp: 6 },
          },
        ],
      },
      {
        label: '买半本空饷册',
        costMoney: 40,
        outcomes: [
          {
            chance: 1,
            log: '册子薄得透光，翻两页就掉出一把干草。',
            effects: { items: [{ id: 'empty_roster', qty: 1 }], debt: 1, exp: 8 },
          },
        ],
      },
      {
        label: '只看看不掏钱',
        outcomes: [
          {
            chance: 0.6,
            log: '摊主见你不掏钱，低头利索地收了货，你却顺眼记下了他那套排印格式。',
            effects: { exp: 8 },
          },
          {
            chance: 0.4,
            log: '摊主觉得你碍眼，叫来黑山纸差往外赶人。',
            effects: { combatEnemyId: 'heishan_paper_runner', exp: 4 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_cold_ledger',
    title: '矿洞冷簿',
    regionIds: ['heishan'],
    minRealm: 3,
    weight: 7,
    text: '你打着火折子摸进废弃矿洞最深处，借着光看见青石桌上摊着一本冻得硬邦邦的旧簿子。把火头凑近了稍微烤了一会儿，冰壳子居然融化开了，原本发白的纸面上慢慢浮现出好几个墨色清晰的人名。',
    choices: [
      {
        label: '把冷簿带走',
        outcomes: [
          {
            chance: 0.6,
            log: '你把冷簿裹进衣襟，冰水顺着袖口往下淌。簿上记着一笔没人认的饷银。',
            effects: { items: [{ id: 'xuanlu_shard', qty: 1 }], money: 20, exp: 16 },
          },
          {
            chance: 0.4,
            log: '簿子一离桌，洞壁上的旧印全亮起来，错录书吏从暗处扑出。',
            effects: { combatEnemyId: 'messy_ledger_scribe', exp: 6 },
          },
        ],
      },
      {
        label: '照着名字抄一份',
        outcomes: [
          {
            chance: 1,
            log: '你抄下三个名字，墨迹刚落到纸上就干了。陆青箓会认这种笔迹。',
            effects: { items: [{ id: 'jianzheng_page', qty: 2 }], exp: 14 },
          },
        ],
      },
      {
        label: '把冷簿留在原处',
        outcomes: [
          {
            chance: 1,
            log: '火折子熄灭，石桌上的墨迹慢慢冻住。你退出了矿洞。',
            effects: { exp: 4 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_kunlun_sword_test',
    title: '断柱试剑',
    regionIds: ['kunlun'],
    minRealm: 2,
    weight: 9,
    text: '你刚走到昆仑断柱前，就看见一排残破旧剑直直插在石缝里，沈清霜站在剑炉边擦拭袖口的炭灰。听见你上山的动静，她转过身朝那排剑努了努嘴：“别急着拜师学艺，先挑一把自己顺手的拔出来，连剑柄都握不稳，上去了也是送命。”',
    choices: [
      {
        label: '按剑抽出来',
        requireRoot: 'sword',
        outcomes: [
          {
            chance: 1,
            log: '剑身出鞘半寸便停住，沈清霜点了点头，指给你一处剑痕和半页残谱。',
            effects: { exp: 24, shards: 1, skillId: 'sword_duanzhang', affinityDeltaRandom: 5 },
          },
        ],
      },
      {
        label: '挑一把顺手的',
        outcomes: [
          {
            chance: 0.6,
            log: '你抽出一把轻剑，剑柄缠布早朽了。沈清霜说握得住就行，让你在炉边坐了半日。',
            effects: { exp: 14, hp: 10 },
          },
          {
            chance: 0.4,
            log: '剑锈在鞘里，你使了半天劲，剑没动，沈清霜转身去添柴。',
            effects: { exp: 4 },
          },
        ],
      },
      {
        label: '看看排剑就走',
        outcomes: [
          {
            chance: 1,
            log: '剑脊上细细密密刻着些逝者的名姓，你看了一遍，手里的剑沉了几分。',
            effects: { exp: 8 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_thunder_puppet',
    title: '断线雷傀',
    regionIds: ['kunlun'],
    minRealm: 3,
    weight: 8,
    text: '绕到剑炉后头的山道时，你差点撞上一具拖着断铁链乱逛的雷傀。它胸口那块铁牌滋啦滋啦直冒火花，显然早就不听人使唤了，没走几步就毫无章法地朝旁边山壁劈出一道歪雷。',
    choices: [
      {
        label: '上前制住它',
        outcomes: [
          {
            chance: 1,
            log: '你刚贴近，雷傀猛地转身，断线甩出一道雷弧。',
            effects: { combatEnemyId: 'runaway_thunder_puppet', exp: 6 },
          },
        ],
      },
      {
        label: '引开雷弧',
        requireRoot: 'thunder',
        outcomes: [
          {
            chance: 1,
            log: '你把雷弧引到空地上，雷傀追着电光走远，胸口铁牌掉下来一块给你。',
            effects: { exp: 24, items: [{ id: 'leiyin_broken', qty: 1 }] },
          },
        ],
      },
      {
        label: '绕道走',
        outcomes: [
          {
            chance: 0.75,
            log: '你贴着石壁绕过去，雷傀朝空处劈了一记，没发现你。',
            effects: { exp: 8 },
          },
          {
            chance: 0.25,
            log: '脚下碎石一响，雷傀转头追来。',
            effects: { combatEnemyId: 'runaway_thunder_puppet', exp: 4 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_stone_spirit',
    title: '断柱旁的守山石灵',
    regionIds: ['kunlun'],
    minRealm: 4,
    weight: 7,
    text: '经过断柱石阶时，路边那堆爬满青苔的旧石头突然稀里哗啦动了起来。半截早被风沙磨秃的铭文露了出来，整堆石头竟慢吞吞站起身子，抖落了满地碎雪和砂石，硬生生堵住了前头的路。',
    choices: [
      {
        label: '拔兵器应对',
        outcomes: [
          {
            chance: 1,
            log: '石灵抬起石臂，整条山道都跟着震了一下。',
            effects: { combatEnemyId: 'mountain_stone_spirit', exp: 6 },
          },
        ],
      },
      {
        label: '朝铭文行礼',
        requireRoot: 'sword',
        outcomes: [
          {
            chance: 1,
            log: '你行了个剑礼，石灵停住，从胸口石缝里掉出一块旧铜印和一片残箓。',
            effects: { items: [{ id: 'zhenyu_tongyin', qty: 1 }, { id: 'xuanlu_shard', qty: 1 }], exp: 30 },
          },
        ],
      },
      {
        label: '退到石阶外',
        outcomes: [
          {
            chance: 1,
            log: '你退出十步，石灵又坐回原处，成了路边一堆不起眼的石头。',
            effects: { exp: 6 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_broken_stele',
    title: '雷劈残碑',
    regionIds: ['kunlun'],
    minRealm: 3,
    weight: 8,
    text: '你在昆仑山门废墟里穿行，撞见半截被天雷劈裂的残碑，黑漆漆的焦痕密密麻麻爬满碑面。凑近盯着看了没一会儿，那些焦纹竟像活的符咒似的直晃人眼，看得你眼眶直发酸发涩。',
    choices: [
      {
        label: '按雷纹运功',
        requireRoot: 'thunder',
        outcomes: [
          {
            chance: 1,
            log: '焦纹顺着经脉走了一遭，你记住了一套养脉的法子。',
            effects: { exp: 26, skillId: 'thunder_yanmai' },
          },
        ],
      },
      {
        label: '拓下碑文',
        outcomes: [
          {
            chance: 0.8,
            log: '你用纸拓下残碑上的纹路，墨迹虽浅，回去能慢慢参。',
            effects: { exp: 16, items: [{ id: 'xuanlu_shard', qty: 1 }] },
          },
          {
            chance: 0.2,
            log: '纸刚贴上去就被残余雷劲烧穿，手心也麻了。',
            effects: { hp: -8, exp: 6 },
          },
        ],
      },
      {
        label: '不碰残碑',
        outcomes: [
          {
            chance: 1,
            log: '你绕开残碑，雷纹在身后暗了一下。',
            effects: { exp: 2 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_cloud_ledger',
    title: '云底残句',
    regionIds: ['kunlun', 'xuanan'],
    minRealm: 4,
    weight: 7,
    text: '你爬上山巅时头顶云层沉得吓人，裂开的云缝里竟晃晃悠悠掉下来一长串断开的金色旧字，瞧着像是天庭没写完的公文批注。山风一吹，那些碎字掉到青石板上，立马烫出了一排细小的黑焦印。',
    choices: [
      {
        label: '伸手接住旧字',
        outcomes: [
          {
            chance: 0.55,
            log: '旧字落在掌心，化成几片碎箓和一段残缺口诀。',
            effects: { items: [{ id: 'xuanlu_shard', qty: 2 }], exp: 30, mp: -10 },
          },
          {
            chance: 0.45,
            log: '云里的雷劲顺着指尖窜上来，整条胳膊麻了半天。',
            effects: { hp: -18, exp: 12 },
          },
        ],
      },
      {
        label: '点两支香挡一挡',
        costItems: [{ id: 'incense', qty: 2 }],
        outcomes: [
          {
            chance: 1,
            log: '香烟直直往上升，半空的字影绕开你飘向远山，云缝里漏出几行没写完的旧批语。',
            effects: { exp: 22, shards: 1 },
          },
        ],
      },
      {
        label: '退到石檐下',
        outcomes: [
          {
            chance: 1,
            log: '旧字在石檐外落了一地，烫出密密麻麻的焦痕。',
            effects: { exp: 8 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_eclipse_general',
    title: '塌墙后的镇将',
    regionIds: ['xuanan'],
    minRealm: 4,
    weight: 8,
    text: '你绕过旧驿那面快塌光的矮墙，正撞见一具穿破甲胄的镇将残影直挺挺立在阴影里，铁盔沿豁了个口子，断戟上还缠着风干发硬的红缨。它根本没正眼瞧你，只把戟尖往地面重重一顿，震得周围碎石块哗啦跳起半尺高。',
    choices: [
      {
        label: '拔兵器迎战',
        outcomes: [
          {
            chance: 1,
            log: '残影抬起断戟，驿道上的风都停了。',
            effects: { combatEnemyId: 'eclipse_general_remnant', exp: 8 },
          },
        ],
      },
      {
        label: '点香借路',
        costItems: [{ id: 'incense', qty: 2 }],
        outcomes: [
          {
            chance: 0.65,
            log: '香烟贴着甲片绕了一圈，残影把戟收回半边，让开了驿道。你从墙根摸到几片碎箓。',
            effects: { items: [{ id: 'xuanlu_shard', qty: 2 }], exp: 26 },
          },
          {
            chance: 0.35,
            log: '香烧到一半灭了，残影的断戟已经扫到面前。',
            effects: { combatEnemyId: 'eclipse_general_remnant', hp: -10, exp: 4 },
          },
        ],
      },
      {
        label: '退回驿道口',
        outcomes: [
          {
            chance: 1,
            log: '你退出塌墙范围，残影没有追出来，只是把戟尖重新顿在地上。',
            effects: { exp: 6 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_heaven_error_thunder',
    title: '报错雷云',
    regionIds: ['xuanan'],
    minRealm: 5,
    weight: 7,
    text: '走到古道尽头时，头顶黑云低得几乎擦着松树梢，云团里翻滚着乱七八糟的断字，雷声咔哒咔哒响，听着像把卡壳的老算盘。下一刻一道粗电光轰然砸在路正中，散开的火花里直接站起一只浑身缠电的雷灵。',
    choices: [
      {
        label: '迎着雷灵出手',
        outcomes: [
          {
            chance: 1,
            log: '雷灵身上的旧字纷纷裂开，电光沿着古道朝你扑来。',
            effects: { combatEnemyId: 'heaven_error_thunder', exp: 8 },
          },
        ],
      },
      {
        label: '借旧雷纹周旋',
        requireRoot: 'thunder',
        outcomes: [
          {
            chance: 0.6,
            log: '你按旧雷纹拨开两道电光，雷灵卡了一瞬，掉下一枚崩角雷印。',
            effects: { items: [{ id: 'leiyin_broken', qty: 1 }], exp: 40, mp: -15 },
          },
          {
            chance: 0.4,
            log: '雷纹没接稳，电光擦着肩膀落下，半边袖子烧没了。',
            effects: { combatEnemyId: 'heaven_error_thunder', hp: -12, exp: 4 },
          },
        ],
      },
      {
        label: '躲进塌驿石缝',
        outcomes: [
          {
            chance: 0.75,
            log: '雷灵在古道上来回走了两趟，没找到你，雷声慢慢低下去。',
            effects: { exp: 14, hp: -4 },
          },
          {
            chance: 0.25,
            log: '石缝里全是湿泥，雷劲顺着积水窜进来，把你逼了出去。',
            effects: { combatEnemyId: 'heaven_error_thunder', hp: -10, exp: 4 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_road_courier',
    title: '没人签收的旧信',
    regionIds: ['xuanan'],
    minRealm: 3,
    weight: 8,
    text: '碎石堆突然发出哗啦啦的纸摩擦声，从里头硬钻出个背着烂驿筐的纸卒，筐上封条盖着早发黑的旧朱砂印。它也不开口盘问你的来历，直接从筐里抽出一封发黄的旧信，死死递到了你面前。',
    choices: [
      {
        label: '接过旧信',
        outcomes: [
          {
            chance: 0.6,
            log: '纸卒把驿筐一倒，里面全是没签收的旧信。你挑了几页有用的，它自己钻回碎石。',
            effects: { items: [{ id: 'xuanlu_shard', qty: 1 }, { id: 'empty_roster', qty: 1 }], exp: 24 },
          },
          {
            chance: 0.4,
            log: '你手刚碰到封条，纸卒就抽出驿鞭，说逾期不签要拿人顶差。',
            effects: { combatEnemyId: 'road_paper_courier', exp: 4 },
          },
        ],
      },
      {
        label: '替它送一程',
        costItems: [{ id: 'incense', qty: 1 }],
        outcomes: [
          {
            chance: 1,
            log: '你把香插在驿筐上，纸卒朝你拱了拱手，自己退进塌方里，筐底留下两片残箓。',
            effects: { items: [{ id: 'xuanlu_shard', qty: 2 }], exp: 20, karma: 2 },
          },
        ],
      },
      {
        label: '不与死人打交道',
        outcomes: [
          {
            chance: 1,
            log: '你绕开碎石堆，身后的纸马蹄声跟了几步，又停下了。',
            effects: { exp: 4 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_collapsed_post',
    title: '塌方下的旧驿',
    regionIds: ['xuanan'],
    minRealm: 3,
    weight: 8,
    text: '你寻着旧驿废墟摸过去，半座房子早被山石埋在了底下，只剩两根朽木梁斜撑出个黑黝黝的窄洞。探头往里瞧，地上乱七八糟散着骨牌、碎纸片和发黑铜钱，最里头还压着一块看着沉甸甸的石板。',
    choices: [
      {
        label: '钻进去翻找',
        outcomes: [
          {
            chance: 0.6,
            log: '你挪开石板，底下压着几片碎箓和一小袋铜钱，纸页上的字还亮着微光。',
            effects: { items: [{ id: 'xuanlu_shard', qty: 1 }], money: 30, exp: 18 },
          },
          {
            chance: 0.4,
            log: '木梁受不住力，塌下一角，你护住脑袋退出来，胳膊擦破了皮。',
            effects: { hp: -14, exp: 8 },
          },
        ],
      },
      {
        label: '先撑住木梁再进',
        requireRoot: 'body',
        outcomes: [
          {
            chance: 1,
            log: '你顶住木梁，洞里稳住了。石板下压着一只旧木匣，里面躺着一颗具灵丹和两包蚀月盐。',
            effects: { items: [{ id: 'juling_dan', qty: 1 }, { id: 'moon_salt', qty: 2 }], exp: 30 },
          },
        ],
      },
      {
        label: '只捡洞口的铜钱',
        outcomes: [
          {
            chance: 1,
            log: '你在洞口捡了几枚发黑的铜钱，没敢往深处走。',
            effects: { money: 14, exp: 6 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_moon_salt',
    title: '石缝里的蚀月盐',
    regionIds: ['xuanan'],
    minRealm: 4,
    weight: 7,
    text: '你蹲在古道石缝边休息，发现石头缝里结着厚厚一层灰白色的盐霜，抠一点放嘴里又苦又回甜。旁边蹲着个挑拣骨头的老汉，瞧见你尝盐，开口提醒说这叫蚀月盐，专门拿来压旧雷劲的，往古道深处走离不了它。',
    choices: [
      {
        label: '刮一包带走',
        outcomes: [
          {
            chance: 0.7,
            log: '你刮下小半包盐霜，纸包刚扎紧，石缝里就渗出一点湿气。',
            effects: { items: [{ id: 'moon_salt', qty: 1 }], exp: 10 },
          },
          {
            chance: 0.3,
            log: '盐霜底下全是碎石，刮了半晌只沾一手苦味。',
            effects: { exp: 4 },
          },
        ],
      },
      {
        label: '拿二十文换他的',
        costMoney: 20,
        outcomes: [
          {
            chance: 1,
            log: '拾骨人接过铜钱，从怀里摸出一包扎好的盐霜，还告诉你前面塌方怎么绕。',
            effects: { items: [{ id: 'moon_salt', qty: 2 }], exp: 12 },
          },
        ],
      },
      {
        label: '问他为什么收这个',
        outcomes: [
          {
            chance: 1,
            log: '拾骨人说蚀月盐能压住旧雷劲，过古道的人愿意拿碎箓来换。',
            effects: { exp: 8, shards: 1 },
          },
        ],
      },
    ],
  },
  // === V17: 16 New Region-Specific Adventure Events (2 per region) ===
  {
    id: 'ev_yn_old_scholar_manual',
    title: '茶棚残页易酒',
    regionIds: ['yongning'],
    minRealm: 0,
    weight: 8,
    text: '城南茶棚角落坐着个落魄老道，面前摊着半卷磨毛边的《青云引气诀》，说是换两碗热面和半斤烧刀子便割爱。',
    choices: [
      { label: '爽快请他吃喝（-25文）', costMoney: 25, outcomes: [{ chance: 1, log: '老道吃得满头汗，拍着桌面把心法塞给你。', effects: { skillId: 'cultivate_qingyun', exp: 40 } }] },
      { label: '只问几句吐纳关窍', outcomes: [{ chance: 1, log: '老道随口点了两句换气法门，受用不少。', effects: { exp: 35, karma: 1 } }] },
    ],
  },
  {
    id: 'ev_yn_night_auction_tip',
    title: '黑市引路信',
    regionIds: ['yongning'],
    minRealm: 1,
    weight: 7,
    text: '巷口挑担小贩悄悄塞来一张折叠草纸，上面画着永宁半年大拍下期压轴货物的暗记，只要一点脚力钱。',
    choices: [
      { label: '给三十文收下线索', costMoney: 30, outcomes: [{ chance: 1, log: '草纸背面居然夹着一片碎《玄箓》残页！', effects: { shards: 2, exp: 60 } }] },
      { label: '摆手谢绝', outcomes: [{ chance: 1, log: '小贩叹口气挑担拐进了暗巷。', effects: { exp: 15 } }] },
    ],
  },
  {
    id: 'ev_ld_frozen_spear',
    title: '雪窝埋枪',
    regionIds: ['liaodong'],
    minRealm: 1,
    weight: 8,
    text: '关墙背风坡的冻雪里斜插着半截青铁长枪，枪缨早已冻硬，枪柄上刻着当年先锋营的编号。',
    choices: [
      { label: '费劲刨开雪堆取出', outcomes: [{ chance: 0.55, log: '好枪未锈，枪身沁着冷冽寒铁髓气！', effects: { items: [{ id: 'hansui_spear', qty: 1 }], exp: 120 } }, { chance: 0.45, log: '只挖出一块冷铁军髓，正好拿去炼丹。', effects: { items: [{ id: 'mat_liaodong_iron', qty: 1 }], exp: 90 } }] },
      { label: '插香祭奠阵亡卒子', outcomes: [{ chance: 1, log: '香烟稳稳向上飘起，你觉得筋骨舒展了些许。', effects: { karma: 4, exp: 110, shards: 1 } }] },
    ],
  },
  {
    id: 'ev_ld_deserter_cache',
    title: '逃卒暗窖',
    regionIds: ['liaodong'],
    minRealm: 1,
    weight: 7,
    text: '破庙石砖底下传出空响，撬开后是一个藏粮木箱，角落压着两颗发干的药丸和几块残铁。',
    choices: [
      { label: '取走物资（债印+1）', outcomes: [{ chance: 1, log: '你收起木箱里的干粮与丹药，只是心里总觉亏欠旧主。', effects: { items: [{ id: 'peiyuan_dan', qty: 1 }, { id: 'ration_meat', qty: 2 }], debt: 1, exp: 80 } }] },
      { label: '只留块干粮给后来人', outcomes: [{ chance: 1, log: '你在箱底摸到一片碎箓，悄然合回石砖。', effects: { shards: 2, karma: 3, exp: 95 } }] },
    ],
  },
  {
    id: 'ev_cy_pearl_clam',
    title: '泽底老蚌',
    regionIds: ['chenyin'],
    minRealm: 2,
    weight: 8,
    text: '退潮后的浅泥潭里露出一只车轮大的老蚌，壳缝微张，隐隐透出水蓝冷光。',
    choices: [
      { label: '强行撬壳取宝', outcomes: [{ chance: 0.5, log: '一颗圆润龙涎珠滚进掌心！', effects: { items: [{ id: 'mat_jiangnan_pearl', qty: 1 }], exp: 260 } }, { chance: 0.5, log: '壳口猛合夹伤手腕，却顺带摸到一块旧玉佩。', effects: { hp: -40, items: [{ id: 'longzhu_pendant', qty: 1 }], exp: 200 } }] },
      { label: '滴两滴回灵散引开蚌肉', costMoney: 40, outcomes: [{ chance: 1, log: '老蚌吐出龙涎珠后缓缓沉回泥底。', effects: { items: [{ id: 'mat_jiangnan_pearl', qty: 1 }], shards: 2, exp: 280 } }] },
    ],
  },
  {
    id: 'ev_cy_smuggler_boat',
    title: '夜渡黑船',
    regionIds: ['chenyin'],
    minRealm: 2,
    weight: 7,
    text: '无灯乌篷船贴着芦苇滑过来，船头老头低声问道：“上头查水契严，帮我带一卷旧货到对岸，酬劳好说。”',
    choices: [
      { label: '接下护送', outcomes: [{ chance: 0.75, log: '平安靠岸，老头大方塞给你一份水法玉佩与碎箓。', effects: { shards: 3, money: 180, exp: 320 } }, { chance: 0.25, log: '半途遭水鬼偷袭，你拼命护货却也添了彩。', effects: { hp: -65, shards: 4, exp: 360 } }] },
      { label: '不掺和浑水', outcomes: [{ chance: 1, log: '黑船悄无声息滑入雾中。', effects: { exp: 80 } }] },
    ],
  },
  {
    id: 'ev_hs_abandoned_lamp',
    title: '矿井冷灯',
    regionIds: ['heishan'],
    minRealm: 3,
    weight: 8,
    text: '塌方矿壁里嵌着一盏青铜旧灯，灯火幽绿却丝毫不烫手，近看竟有一缕精纯冷焰火芯在缓缓跳动。',
    choices: [
      { label: '谨慎收下火芯', outcomes: [{ chance: 1, log: '火芯入囊瞬间，周围阴雾散去大半。', effects: { items: [{ id: 'mat_heishan_wick', qty: 1 }], exp: 520, shards: 2 } }] },
      { label: '整盏连座撬走', outcomes: [{ chance: 0.55, log: '整盏古灯完好无损，正是《幽冥引魂灯》！', effects: { items: [{ id: 'heishan_lamp', qty: 1 }], exp: 680 } }, { chance: 0.45, log: '灯座炸裂震伤胸口，只保住了半截火芯。', effects: { hp: -120, items: [{ id: 'mat_heishan_wick', qty: 1 }], exp: 420 } }] },
    ],
  },
  {
    id: 'ev_hs_witness_inheritance',
    title: '残碑留印',
    regionIds: ['heishan'],
    minRealm: 3,
    weight: 7,
    text: '山道拐角立着一块半塌无字碑，背面刻满细小蓝布簿暗记，似是哪位先辈留下的护身诀窍。',
    choices: [
      { label: '静心参悟半日', outcomes: [{ chance: 1, log: '字迹入眼如电，你悟出《朱砂错印诀》的运转路数。', effects: { skillId: 'talisman_ledger', exp: 600 } }] },
      { label: '拓印一份拿去销债', outcomes: [{ chance: 1, log: '拓片拿回见证盟竟替你抹掉了两层旧债印。', effects: { debt: -2, reputation: 10, exp: 420 } }] },
    ],
  },
  {
    id: 'ev_kl_broken_mirror',
    title: '断柱铜镜',
    regionIds: ['kunlun'],
    minRealm: 4,
    weight: 8,
    text: '倾倒的昆仑山门石柱缝里卡着一面布满雷痕的铜镜，镜面虽蒙灰却映出清晰无比的人影。',
    choices: [
      { label: '以剑气震开石缝', outcomes: [{ chance: 0.55, log: '镜落掌心清鸣不止，竟是珍品《昆仑照雷镜》！', effects: { items: [{ id: 'kunlun_mirror', qty: 1 }], exp: 1100 } }, { chance: 0.45, log: '镜框震碎，却从夹缝掉出一块上等截雷玉。', effects: { items: [{ id: 'mat_kunlun_jade', qty: 1 }], exp: 860 } }] },
      { label: '耗两片碎箓稳妥启封', outcomes: [{ chance: 1, log: '碎箓稳住残阵，截雷玉与修为双双到手。', effects: { shards: 2, items: [{ id: 'mat_kunlun_jade', qty: 1 }], exp: 950 } }] },
    ],
  },
  {
    id: 'ev_kl_sword_echo',
    title: '剑炉余音',
    regionIds: ['kunlun'],
    minRealm: 4,
    weight: 7,
    text: '深夜剑炉发出低沉嗡鸣，炉灰中浮起一道若隐若现的古剑虚影，似在考验来者的剑心。',
    choices: [
      { label: '以掌接招试锋', outcomes: [{ chance: 1, log: '虚影赞许散开，留下一枚截雷玉和海量感悟。', effects: { items: [{ id: 'mat_kunlun_jade', qty: 1 }], exp: 1400, shards: 3 } }] },
      { label: '静观剑路', outcomes: [{ chance: 1, log: '你默记剑影起落，得《养剑诀》残意。', effects: { skillId: 'sword_yangqi', exp: 950 } }] },
    ],
  },
  {
    id: 'ev_xa_void_inkstone',
    title: '驿墙古砚',
    regionIds: ['xuanan'],
    minRealm: 5,
    weight: 8,
    text: '旧驿断墙里挖出一只干涸的石砚，砚池里凝着一锭漆黑如墨的晶石，散发出微弱虚空气息。',
    choices: [
      { label: '撬走墨锭', outcomes: [{ chance: 1, log: '顺利收下玄黯虚空墨，这可是炼制残箓悟道茶的稀罕主材。', effects: { items: [{ id: 'mat_xuanan_ink', qty: 1 }], exp: 2200, shards: 4 } }] },
      { label: '蘸墨补全墙上断符', outcomes: [{ chance: 1, log: '断符骤亮吐出一卷古剑诀与大片修为。', effects: { skillId: 'sword_nantiangate', exp: 2800 } }] },
    ],
  },
  {
    id: 'ev_xa_thunder_remnant',
    title: '雷谷拾剑',
    regionIds: ['xuanan'],
    minRealm: 5,
    weight: 7,
    text: '干河床边缘被雷劈出的焦坑里插着一柄嗡嗡轻颤的紫纹古剑，周围电弧跳动不止。',
    choices: [
      { label: '顶着电弧硬拔', outcomes: [{ chance: 0.6, log: '剑出焦坑紫光大作，收得《紫霄截雷剑》！', effects: { items: [{ id: 'zixiao_sword', qty: 1 }], exp: 2600 } }, { chance: 0.4, log: '电弧炸伤手臂，只刮下两片残箓与一块虚空墨。', effects: { hp: -220, shards: 4, items: [{ id: 'mat_xuanan_ink', qty: 1 }], exp: 2000 } }] },
      { label: '避开雷芒取走边角碎箓', outcomes: [{ chance: 1, log: '稳稳拾得五片碎箓。', effects: { shards: 5, exp: 1800 } }] },
    ],
  },
  {
    id: 'ev_nt_soldier_trade',
    title: '天兵私换',
    regionIds: ['nantian'],
    minRealm: 6,
    weight: 8,
    text: '褪色金甲的天兵蹲在阶角冲你勾手：“兄弟，我这儿刚顺出一块破界印角，别跟上头声张，换点散钱买酒喝。”',
    choices: [
      { label: '花六百文悄悄买下', costMoney: 600, outcomes: [{ chance: 1, log: '你收起南天破界印，炼制羽化露总算有了着落。', effects: { items: [{ id: 'mat_nantian_seal', qty: 1 }], exp: 4200 } }] },
      { label: '给一千文问他要旧药', costMoney: 1000, outcomes: [{ chance: 1, log: '天兵眉开眼笑塞来两颗凝元宝丹和三株天露玉芝。', effects: { items: [{ id: 'ningyuan_dan', qty: 2 }, { id: 'herb_tianlu', qty: 3 }], exp: 4800 } }] },
    ],
  },
  {
    id: 'ev_nt_archive_slip',
    title: '断阶玉简',
    regionIds: ['nantian'],
    minRealm: 6,
    weight: 7,
    text: '崩塌的白玉阶缝隙里卡着半枚闪着淡金微光的玉简，隐隐传出诵念真解的低吟。',
    choices: [
      { label: '以神识硬接真解', outcomes: [{ chance: 1, log: '脑海轰鸣片刻，竟参悟了《雷部天罚风暴》！', effects: { skillId: 'thunder_error_storm', exp: 5200 } }] },
      { label: '收走残箓稳妥修炼', outcomes: [{ chance: 1, log: '收得六片碎箓和大量修为。', effects: { shards: 6, exp: 4500 } }] },
    ],
  },
  {
    id: 'ev_sl_throne_echo',
    title: '空座遗响',
    regionIds: ['silu_ruin'],
    minRealm: 7,
    weight: 8,
    text: '靠近废庭深处时，空气里突然浮出数十道模糊残影，争执着谁该去接手那张空了三百年的交椅。',
    choices: [
      { label: '斥散虚影守住本心', outcomes: [{ chance: 1, log: '虚影烟消云散，留下一枚司箓真源核。', effects: { items: [{ id: 'mat_silu_core', qty: 1 }], exp: 9500, shards: 6 } }] },
      { label: '旁听旧争抢记密辛', outcomes: [{ chance: 1, log: '你记下天规破绽，悟通《无主点卯》。', effects: { skillId: 'ghost_empty_throne', exp: 11000 } }] },
    ],
  },
  {
    id: 'ev_sl_array_relic',
    title: '阵隙宝戒',
    regionIds: ['silu_ruin'],
    minRealm: 7,
    weight: 7,
    text: '清场大阵每次停顿的半息间，青铜沟槽里都会露出半截流转古篆的戒指。',
    choices: [
      { label: '抓准时机探手抢出', outcomes: [{ chance: 0.65, log: '成功夺得红品《太乙玄箓戒》！', effects: { items: [{ id: 'taiyi_ring', qty: 1 }], exp: 12000 } }, { chance: 0.35, log: '被电弧掀翻数丈，却也震落十片碎箓。', effects: { hp: -420, shards: 10, exp: 9000 } }] },
      { label: '退开观阵稳赚修为', outcomes: [{ chance: 1, log: '你摸清大阵运转节奏，修为与碎箓齐进。', effects: { shards: 8, exp: 10500 } }] },
    ],
  },
];

export const MONTHLY_RUMORS = [
  '{name}在{region}支起香摊，说三支贱柏木香能换一条真消息。',
  '{sect}放出风声：{realm}修士押一纸军令，月钱照旧，生死自理。',
  '北边脚夫说，{region}夜里纸甲响成一片，像有人巡营。',
  '{name}在{region}收朱砂错印货，价钱比市面高三成，来路不问。',
  '永宁坊间传，今年拍卖会的压轴货是一枚崩角雷印。',
  '{region}的河滩冲上来半截旧碑，碑文被雷劈过，字迹还发亮。',
  '黑山见证盟挪了地方，{sect}的人说旧簿子返了潮，得晒晒。',
  '{name}最近常往{region}跑，腰上挂一块裂铜腰牌，见人就问酒钱。',
  '{realm}修士过{region}，记得多带香。草人卒讨饷讨到关口了。',
  '运河粮价又涨了两文，{sect}在{region}贴出告示，叫门下别囤粮。',
  '有人看见{name}在{region}试剑，断柱旁的石灵睁了一只眼。',
  '{sect}新收了一页碎《玄箓》，字缺半边，{realm}修士围着抄了三天。',
  '{region}的破庙夜里传出惊堂木响，泥胎判官案上的香自己燃了。',
  '纸甲关的逃卒越聚越多，{name}说再欠饷，草人都要拆关墙了。',
  '沉印泽的水契涨到三十文一张，{sect}放了话，没盖齐三印的船一律扣。',
  '{name}在{region}丢了半截指节，换回一张看不出年月的旧契。',
  '永宁半年拍卖会要开了，{sect}的管事提前占了三排座。',
  '{region}的旧驿塌方里翻出一封没拆封的旧信，收信人竟写着{name}。',
  '南天门封门满一年，{realm}修士开始自己记历书，漏刻还走得准。',
  '{name}路过{region}，用两包伤药换走一本冻硬的矿洞旧簿。',
  '{sect}和{region}的船帮起了口角，为的是一张三押海贸契。',
  '黑山山脚多了个卖空饷册的，{realm}修士买回去，债印也跟着涨。',
  '{region}一带雷云压得低，{name}说天规报错的地方又多了一处。',
  '有人说{name}在{region}见到了旧驿卒，封条上还盖南天门印。',
  '永宁当铺收了一柄竹骨折扇，寄当的人至今没露面。',
];

export const AUCTION_LOTS = [
  {
    id: 'lot_01',
    kind: 'item',
    itemId: 'xuanlu_shard',
    name: '碎《玄箓》残页五片',
    qty: 5,
    rarity: 'purple',
    basePrice: 180,
    desc: '五片残页拼不出全文，缺口处还留着旧天庭的朱砂印。',
  },
  {
    id: 'lot_02',
    kind: 'item',
    itemId: 'huaying_wan',
    name: '化婴丸',
    qty: 1,
    rarity: 'orange',
    basePrice: 520,
    desc: '具灵冲元婴用的破境丹，蜡壳完好，药香压得住雷味。',
  },
  {
    id: 'lot_03',
    kind: 'item',
    itemId: 'juling_dan',
    name: '具灵丹',
    qty: 1,
    rarity: 'orange',
    basePrice: 360,
    desc: '金丹冲具灵用的破境丹，永宁一年也见不到几颗。',
  },
  {
    id: 'lot_04',
    kind: 'item',
    itemId: 'jiedan_fuwan',
    name: '结丹符丸两枚',
    qty: 2,
    rarity: 'purple',
    basePrice: 260,
    desc: '结晶冲金丹用的破境丹，丸外朱砂符皮还亮。',
  },
  {
    id: 'lot_05',
    kind: 'item',
    itemId: 'leiyin_broken',
    name: '雷部残印',
    qty: 1,
    rarity: 'purple',
    basePrice: 320,
    desc: '印角崩了一块，盖在符上仍有电光，旧雷部的东西。',
  },
  {
    id: 'lot_06',
    kind: 'item',
    itemId: 'chijin_sword',
    name: '赤烬重剑',
    qty: 1,
    rarity: 'orange',
    basePrice: 460,
    desc: '剑身沉，带热浪，剑格留着被火燎过的黑痕。',
  },
  {
    id: 'lot_07',
    kind: 'item',
    itemId: 'zhenyu_tongyin',
    name: '《镇狱铜印》',
    qty: 1,
    rarity: 'purple',
    basePrice: 340,
    desc: '铜印压手，印钮被摸得发亮，底下刻着旧狱名。',
  },
  {
    id: 'lot_08',
    kind: 'item',
    itemId: 'jianzheng_book',
    name: '蓝布《见证簿》',
    qty: 1,
    rarity: 'blue',
    basePrice: 220,
    desc: '蓝布封皮磨得起了毛，翻到哪一页，哪一桩旧事就难再赖掉。',
  },
  {
    id: 'lot_09',
    kind: 'skill',
    skillId: 'sword_chijin',
    name: '赤烬燎原秘籍',
    qty: 1,
    rarity: 'purple',
    basePrice: 280,
    desc: '昆仑剑修抄本，页边留着炉灰和练剑的指印。',
  },
  {
    id: 'lot_10',
    kind: 'skill',
    skillId: 'ghost_roster',
    name: '空饷纸兵阵秘籍',
    qty: 1,
    rarity: 'purple',
    basePrice: 300,
    desc: '黑山旧抄本，夹着两根干草，翻开有纸灰味。',
  },
];
