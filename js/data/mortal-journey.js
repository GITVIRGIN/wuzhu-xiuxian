export const MORTAL_EVENTS = [
  {
    id: 'ev_mortal_kunlun_porter',
    title: '替昆仑杂役扛货',
    regionIds: ['yongning'],
    weight: 7,
    text: '你挤到永宁坊市口时，正赶上一个穿灰布短打的汉子急得满头大汗，两车药包卡在水沟里死活推不动。他腰上挂着块烙有小剑炉的木牌，说是替昆仑山门采买的杂役，见你停步便喊：“搭把手赶在关城门前送到渡口，回头杂役房那边我替你美言几句！”旁边几个游手好闲的泼皮还故意拿脚踹车轮取乐。',
    choices: [
      {
        label: '帮他扛货，顺手挡开泼皮',
        outcomes: [
          {
            chance: 0.72,
            log: '你把药包扛上肩，来回跑了三趟。泼皮伸手来拽车绳，被你一肘顶开。汉子把车推上正道，从怀里摸出一块木牌塞给你，说持牌去昆仑山脚，报杂役房老陈的名字。',
            effects: {
              items: [{ id: 'sect_recommend_token', qty: 1 }],
              recommendedSectId: 'kunlun',
              karma: 2,
              exp: 8,
            },
          },
          {
            chance: 0.28,
            log: '货赶在关城门前送到了，泼皮也挨了你两下。汉子急着交差，只塞给你几文脚力钱，说引荐的事下回再提。',
            effects: { money: 14, hp: -4, exp: 4 },
          },
        ],
      },
      {
        label: '只搬货，不惹事',
        outcomes: [
          {
            chance: 1,
            log: '你闷头扛完药包，领了十几文脚力钱。汉子推车赶路时朝你点了点头，转头就把牌子的事抛在脑后了。',
            effects: { money: 16, hp: -5, exp: 3 },
          },
        ],
      },
      {
        label: '绕开走',
        outcomes: [
          {
            chance: 1,
            log: '你绕开堵路的药车，顺着墙根走了。身后传来车轮磕上石阶的响声，汉子还在骂那几个泼皮。',
            effects: {},
          },
        ],
      },
    ],
  },
  {
    id: 'ev_mortal_longgong_cable',
    title: '沉印泽断缆',
    regionIds: ['chenyin'],
    weight: 7,
    text: '沉印泽码头刚起大风，一条装满水契箱子的乌篷船断了半截缆绳，横着往石墩子上猛撞。龙宫外门水手扑上去想拽住绳头，反被拖得满地打滑。岸边挤满了看热闹的闲人，却没一个肯上前搭手。',
    choices: [
      {
        label: '抢上一步，帮他把缆绳挽住',
        outcomes: [
          {
            chance: 0.74,
            log: '你踩住缆尾，和水手一起把船拖回岸边。水手喘匀了气，从腰间解下一块木引荐牌，塞进你手里：“龙宫外门缺个跑腿的，拿这个去沉印泽船帮码头，找收例船头。”',
            effects: {
              items: [{ id: 'sect_recommend_token', qty: 1 }],
              recommendedSectId: 'longgong',
              karma: 2,
              exp: 8,
              hp: -3,
            },
          },
          {
            chance: 0.26,
            log: '缆绳勒进掌心，船总算靠了岸。水手忙着清点木箱，只丢给你几枚铜钱，说改日再谢。',
            effects: { money: 12, hp: -6, exp: 4 },
          },
        ],
      },
      {
        label: '帮岸上的人捡漂走的木箱',
        outcomes: [
          {
            chance: 0.65,
            log: '你捞回两只木箱，箱角磕裂，里头的水契没湿。水手朝你拱了拱手，岸上的货主给了你二十文。',
            effects: { money: 20, hp: -3, exp: 4 },
          },
          {
            chance: 0.35,
            log: '木箱漂得急，你追出半里地只捞回一只，裤脚全湿了。',
            effects: { money: 6, hp: -4, exp: 2 },
          },
        ],
      },
      {
        label: '站在岸上看',
        outcomes: [
          {
            chance: 1,
            log: '船撞上石墩，木箱散进水里。你看了会儿，转身走了。',
            effects: {},
          },
        ],
      },
    ],
  },
  {
    id: 'ev_mortal_kunlun_medicine',
    title: '山脚送药',
    regionIds: ['kunlun'],
    weight: 7,
    text: '你顺着昆仑山脚往里走，遇到个守山小道童背着药篓发愁。前头石阶塌了两级，篓里几包药材被雨淋湿了角，再加上昨夜山道上又有雷傀乱窜，他实在不敢一个人硬往上爬。',
    choices: [
      {
        label: '替他把药送过塌石坡',
        outcomes: [
          {
            chance: 0.7,
            log: '你背起药篓，领着小道童绕过塌石。剑炉旁的老杂役接过药包，听完来路，从袖里摸出一块引荐牌：“昆仑外门眼下缺人手，你拿这个去找执事。”',
            effects: {
              items: [{ id: 'sect_recommend_token', qty: 1 }],
              recommendedSectId: 'kunlun',
              karma: 3,
              exp: 8,
              hp: -3,
            },
          },
          {
            chance: 0.3,
            log: '药送到半路，山风把药包吹散一包。小道童急得直跺脚，你把剩下的拢好，替他送到剑炉。老杂役只给了几文辛苦钱。',
            effects: { money: 12, hp: -4, exp: 4 },
          },
        ],
      },
      {
        label: '帮他在原地晾药，再给他指条近路',
        outcomes: [
          {
            chance: 0.8,
            log: '你帮小道童把药摊在石头上晾干，又折了根树枝拄着下坡。他记下你的名字，说回去替你在执事面前提一句。',
            effects: { karma: 2, exp: 5 },
          },
          {
            chance: 0.2,
            log: '药还没晾干，山道那头传来石块滚落的响动。你拉着他躲到断柱后，等动静过去，药包又潮了一半。',
            effects: { hp: -2, exp: 2 },
          },
        ],
      },
      {
        label: '不接这桩麻烦',
        outcomes: [
          {
            chance: 1,
            log: '你摇摇头，绕过断柱往山下走。背后传来小道童急得吸鼻子的动静。',
            effects: {},
          },
        ],
      },
    ],
  },
  {
    id: 'ev_mortal_zhao_leigong',
    title: '破庙半口酒',
    regionIds: ['liaodong'],
    weight: 8,
    text: '外面雪粒子刮得破庙门板啪啪响，你缩进屋避风时，看见神像脚下生着堆小火。一个裹旧军袄的老汉歪靠在旁边晃酒葫芦，腰间拴着裂成两半的铜牌。拾柴的孩子叫他赵雷公，老汉见你进来，斜眼晃了晃葫芦底：“还剩半口，敢不敢喝？”',
    choices: [
      {
        label: '把怀里那半壶浊酒递过去',
        outcomes: [
          {
            chance: 1,
            log: '老汉喝了一口，长出一口气，从军袄内襟摸出半张油纸包着的残页，纸边焦黑，上头画着几道吐纳的路数。“雷部旧档里撕下来的，我留着没用，你拿去照着喘气，别贪快。”',
            effects: {
              items: [{ id: 'yinqi_broken_page', qty: 1 }],
              exp: 6,
              karma: 2,
              rootBonus: { thunder: 1 },
            },
          },
        ],
      },
      {
        label: '陪他坐着，听他说从前的雷部',
        outcomes: [
          {
            chance: 0.65,
            log: '老汉讲起旧年在雷部看云脚的日子，讲到后来嗓子哑了，把葫芦底最后一口酒倒给你，又塞过来半张油纸残页。',
            effects: {
              items: [{ id: 'yinqi_broken_page', qty: 1 }],
              exp: 8,
              karma: 2,
              rootBonus: { thunder: 1 },
            },
          },
          {
            chance: 0.35,
            log: '他讲着讲着睡着了，酒葫芦滚到火边。你替他添了两根柴，天快亮时他醒来，只朝你摆摆手。',
            effects: { exp: 4, karma: 1 },
          },
        ],
      },
      {
        label: '烤干衣裳就走',
        outcomes: [
          {
            chance: 1,
            log: '你烤干了袖口，起身出门。老汉在你身后嘟囔了一句，酒葫芦又晃了两下。',
            effects: {},
          },
        ],
      },
    ],
  },
  {
    id: 'ev_mortal_tea_stall',
    title: '茶摊半页诀',
    regionIds: ['yongning'],
    weight: 8,
    text: '你路过永宁街口歇脚时，破布棚底下茶摊正忙得翻天。断指掌柜一只手抡着铜壶倒茶，豁了口的壶嘴老往桌外漏水，旁边几张桌上空碗堆成摞，连擦桌收碗的帮手都没有。',
    choices: [
      {
        label: '先递碗水，再接铜壶添茶',
        outcomes: [
          {
            chance: 1,
            log: '你先给掌柜递了碗水，又提着铜壶把几张桌添满。掌柜歇下手，从围裙内兜摸出半页发黄的纸，折角处全是油渍，上头写着吐纳的口诀。“早年从一个游方道士手里得的，你拿去认认字，别让茶烟熏坏了。”',
            effects: {
              items: [{ id: 'yinqi_broken_page', qty: 1 }],
              karma: 1,
              exp: 6,
            },
          },
        ],
      },
      {
        label: '花两文买碗粗茶，坐着听他说话',
        costMoney: 2,
        outcomes: [
          {
            chance: 1,
            log: '掌柜给你舀了碗茶，说起当年有个道士拿半页旧诀抵茶钱，那纸还在柜下压着。',
            effects: { exp: 4 },
          },
        ],
      },
      {
        label: '不喝茶，赶路要紧',
        outcomes: [
          {
            chance: 1,
            log: '你摆摆手，顺着街沿走开。茶摊后头传来掌柜收碗的脆响。',
            effects: {},
          },
        ],
      },
    ],
  },
  {
    id: 'ev_mortal_lu_qinglu',
    title: '黑山夜雨听诀',
    regionIds: ['heishan'],
    weight: 8,
    text: '黑山的暴雨说来就来，你钻进矿洞口的破棚子避雨时，里头青石案后早已坐了个沾满墨点的瘦书生，正拿块蓝布严严实实盖着本旧簿。有人路过棚口叫他陆青箓，他只随口应了半声，扫见你在边上缩着发抖，便说：“想躲雨就老实蹲好，顺便学着匀匀呼吸，别光顾着往肚子底下硬憋气。”',
    choices: [
      {
        label: '照他说的盘腿坐下，听雨吐纳',
        outcomes: [
          {
            chance: 0.5,
            log: '你照着书生的法子坐了半夜。雨声慢慢退远，胸口那股憋闷忽然松开，一口凉气顺着脊背沉下去。天亮时，书生合上簿子，说你能引气了，往后到黑山见证盟来听差，从抄簿学徒做起。',
            effects: {
              ascendPath: {
                pathId: 'heishan_night_rain',
                pathTitle: '夜雨引气',
                storyText: '黑山夜雨敲在破棚上。你照着陆青箓说的法子坐了半夜，雨声渐渐退远，胸口松开，第一口凉气顺着脊背沉进丹田。天亮时，他把蓝布簿往你面前一推，让你留在黑山做抄簿学徒。',
                sectId: 'heishan',
                sectRank: 0,
                skillId: 'ghost_touch',
                bonusRoots: { ghost: 2 },
                debtDelta: 0,
              },
              karma: 2,
              exp: 12,
            },
          },
          {
            chance: 0.5,
            log: '你坐到后半夜，腿麻了，气没沉下去，倒把雨声听明白了些。陆青箓撕下半页旧纸给你，上头写着几行吐纳口诀，让你回去再琢磨。',
            effects: {
              items: [{ id: 'yinqi_broken_page', qty: 1 }],
              exp: 6,
            },
          },
        ],
      },
      {
        label: '只借棚角躲雨，不敢打扰',
        outcomes: [
          {
            chance: 0.6,
            log: '你老老实实蹲在棚角等雨停。书生临走收起簿子，案角竟落下半页带墨香的吐纳旧纸，你眼疾手快塞进了怀里。',
            effects: {
              items: [{ id: 'yinqi_broken_page', qty: 1 }],
              exp: 4,
            },
          },
          {
            chance: 0.4,
            log: '雨停后，书生收簿离开。你抖干衣裳继续赶路，只记得他那句“先听雨，再听自己的喘气”。',
            effects: { exp: 3 },
          },
        ],
      },
      {
        label: '冒雨赶路',
        outcomes: [
          {
            chance: 1,
            log: '你把衣领一竖，踩着泥水出了破棚。雨点砸在后颈上，山路比来时更难走。',
            effects: { hp: -3, exp: 2 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_mortal_liaodong_shard',
    title: '土沟里的裂玉简',
    regionIds: ['liaodong'],
    weight: 7,
    text: '雨后你绕过纸甲关外的土沟，看见雨水把沟壁冲塌了一块，泥里露出半截破陶罐。跳下去扒拉两下，竟摸出枚缺了角的裂玉简，抓在手里暖烘烘的，一点不像寻常冷石头。',
    choices: [
      {
        label: '揣进怀里，带回破庙细看',
        outcomes: [
          {
            chance: 0.7,
            log: '夜里就着火光，玉简上的裂纹里透出几行小字，念起来像吐纳的老法子。你把玉简拆开，里头夹着半张无名残页。',
            effects: {
              items: [{ id: 'yinqi_broken_page', qty: 1 }],
              exp: 6,
            },
          },
          {
            chance: 0.3,
            log: '玉简烫得厉害，你拿袖子裹着带回破庙。天亮时热气散了，简面只剩一道浅痕，好在夹层里的残页没坏。',
            effects: {
              items: [{ id: 'yinqi_broken_page', qty: 1 }],
              exp: 5,
            },
          },
        ],
      },
      {
        label: '拿回去卖给坊市收旧货的',
        outcomes: [
          {
            chance: 0.6,
            log: '收货的拿指甲刮了刮玉简，说裂得太狠，只肯给八文。你嫌贱，没卖，把玉简塞回怀里。',
            effects: { exp: 2 },
          },
          {
            chance: 0.4,
            log: '收货的翻看半天，最后数出十五文，把玉简收进柜里。走出门时，你总觉得袖口还留着热气。',
            effects: { money: 15, exp: 2 },
          },
        ],
      },
      {
        label: '原样埋回去',
        outcomes: [
          {
            chance: 1,
            log: '你把玉简塞回破陶罐，拿湿土盖严。沟边的草叶晃了晃，土里那点热气慢慢散了。',
            effects: {},
          },
        ],
      },
    ],
  },
  {
    id: 'ev_mortal_heishan_paper',
    title: '矿洞废纸堆',
    regionIds: ['heishan'],
    weight: 7,
    text: '你在塌了半边的黑山废矿洞口捡拾杂物，顺手拿树枝拨开堆在风口里的烂纸和断绳，底下竟压着只受潮发霉的旧木匣，匣盖已经裂开缝隙，里面塞着好几张被矿水浸黄的纸页。',
    choices: [
      {
        label: '把木匣撬开',
        outcomes: [
          {
            chance: 0.75,
            log: '匣底垫着油布，油布裹着半张无名残页，字迹缺了几行，还能认出吐纳的路数。你把残页收进怀里，木匣丢回原处。',
            effects: {
              items: [{ id: 'yinqi_broken_page', qty: 1 }],
              exp: 6,
            },
          },
          {
            chance: 0.25,
            log: '木匣一撬就散，湿纸粘成一团，只剩半页字还看得清。你小心揭下来，勉强能读。',
            effects: {
              items: [{ id: 'yinqi_broken_page', qty: 1 }],
              hp: -2,
              exp: 4,
            },
          },
        ],
      },
      {
        label: '只捡能卖钱的破铜烂铁',
        outcomes: [
          {
            chance: 1,
            log: '你翻出几截锈铁和一只缺耳铜壶，拿去山口换了十来文。至于废纸堆底下压着什么，你懒得再沾一手泥。',
            effects: { money: 12, exp: 2 },
          },
        ],
      },
      {
        label: '嫌晦气，走开',
        outcomes: [
          {
            chance: 1,
            log: '你甩掉手上的泥，绕开矿洞口。身后风一吹，废纸堆哗啦响了两声。',
            effects: {},
          },
        ],
      },
    ],
  },
  {
    id: 'ev_mortal_kunlun_charred',
    title: '雷击树下的焦纸',
    regionIds: ['kunlun'],
    weight: 7,
    text: '走过昆仑山脚时，一棵被野雷劈成焦黑的大树横在路边，四周散落不少木炭渣和碎纸。刚起风掀翻树根底下的灰堆，里头露出了半张边缘焦脆、画着经脉线条的旧纸图。',
    choices: [
      {
        label: '蹲下把焦纸揭出来',
        outcomes: [
          {
            chance: 0.7,
            log: '焦纸一碰就碎，你拿两根细枝慢慢挑开，里层居然还留着半张图，几道细线连成吐纳的走向。你夹进怀里，树根底下忽然落下一块焦皮。',
            effects: {
              items: [{ id: 'yinqi_broken_page', qty: 1 }],
              exp: 6,
              hp: -2,
            },
          },
          {
            chance: 0.3,
            log: '山风卷过，焦纸碎了大半。你只抢下半角，上头剩几个歪斜的字和半截吐纳图。',
            effects: {
              items: [{ id: 'yinqi_broken_page', qty: 1 }],
              exp: 4,
            },
          },
        ],
      },
      {
        label: '绕树走一圈，看看有没有别的遗落',
        outcomes: [
          {
            chance: 0.6,
            log: '树后石缝里卡着一只烧变形的铜扣，你抠出来换了五文钱。半张焦纸还贴在树根上，风一吹就卷走了。',
            effects: { money: 5, exp: 2 },
          },
          {
            chance: 0.4,
            log: '树根下除了灰还是灰，你踩了一脚焦木屑，转身下山。',
            effects: { exp: 1 },
          },
        ],
      },
      {
        label: '不碰雷劈过的东西',
        outcomes: [
          {
            chance: 1,
            log: '你朝焦树看了一眼，绕开山道走了。树梢晃了两下，掉下一截黑炭。',
            effects: {},
          },
        ],
      },
    ],
  },
  {
    id: 'ev_mortal_yongning_bookstall',
    title: '旧书摊里的假话本',
    regionIds: ['yongning'],
    weight: 7,
    text: '你在永宁墙根下的旧书摊闲翻话本，摊主正忙着用麻绳捆新印的《状元及第》《狐仙夜访》。你的手往最底下探去，居然摸出本缺了角的发黄吐纳旧册，书脊让潮气黏成一块，摊主平时准是拿它垫桌脚使的。',
    choices: [
      {
        label: '花一百六十文把旧册挑出来',
        costMoney: 160,
        outcomes: [
          {
            chance: 1,
            log: '摊主接过钱，还嫌你挑走了垫桌脚的货。你翻开旧册，前几页被水霉坏了，后头却画着完整的吐纳图，墨色沉，纸也老。',
            effects: {
              items: [{ id: 'market_yinqi_book', qty: 1 }],
              exp: 10,
            },
          },
        ],
      },
      {
        label: '先翻两页，试试真假',
        outcomes: [
          {
            chance: 0.7,
            log: '你顺着书脊翻开，字里行间没有说书人的油腔，全是吐纳的规矩。摊主见你看得认真，咬死一百八十文不松口。',
            effects: { exp: 4 },
          },
          {
            chance: 0.3,
            log: '书页粘得紧，一翻就撕了半张。摊主沉下脸，把书夺回去，按原样塞回话本底下。',
            effects: {},
          },
        ],
      },
      {
        label: '只买两本假话本解闷',
        costMoney: 10,
        outcomes: [
          {
            chance: 1,
            log: '你夹着两本新话本离开。走到街角才想起，那本黄册子还压在摊子最底下。',
            effects: { exp: 2 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_mortal_chenyin_ghost_market',
    title: '鬼市沾泥旧册',
    regionIds: ['chenyin'],
    weight: 7,
    text: '沉印泽的鬼市天不亮就准备散摊了，地上尽是烂草绳和泥点子。你在泽边碰见个披蓑衣的老头，正蹲在麻布边摆弄几本沾满淤泥的破书，旁人都嫌脏绕着走，没人凑上去问价。',
    choices: [
      {
        label: '花一百五十文把沾泥的旧册买下',
        costMoney: 150,
        outcomes: [
          {
            chance: 1,
            log: '老头拿草绳把书捆好，说是在泽底捞上来的。你回船头拿干布一擦，泥壳底下露出“吐纳”两个旧字，纸虽黄，字还清楚。',
            effects: {
              items: [{ id: 'market_yinqi_book', qty: 1 }],
              exp: 10,
            },
          },
        ],
      },
      {
        label: '帮老头把书挪到干石上，再按价买一本',
        costMoney: 150,
        outcomes: [
          {
            chance: 0.75,
            log: '你帮他把麻布挪到干石上，老头从怀里抽出一本沾泥旧册递来，说里头就这本还认得字。你擦开泥壳，果然是吐纳旧册。',
            effects: {
              items: [{ id: 'market_yinqi_book', qty: 1 }],
              exp: 10,
              karma: 1,
            },
          },
          {
            chance: 0.25,
            log: '书挪到干石上，老头却忘了哪本带字。你翻了好一会儿，才从最底下抽出一本沾泥旧册，封皮缺角，里头还能读。',
            effects: {
              items: [{ id: 'market_yinqi_book', qty: 1 }],
              exp: 8,
            },
          },
        ],
      },
      {
        label: '嫌泥脏，不碰',
        outcomes: [
          {
            chance: 1,
            log: '你把脚从泥里拔出来，绕开麻布。老头自顾自低头拿袖口蹭着书脊上的泥块。',
            effects: {},
          },
        ],
      },
    ],
  },
  {
    id: 'ev_mortal_dock_supper',
    title: '码头扛包换晚饭',
    regionIds: ['yongning', 'chenyin'],
    weight: 6,
    text: '天刚擦黑，码头上还留着两船粮包没人卸。粮行管事提着灯笼满场喊人：“卸完包管一顿饱饭，外加十二文工钱！”累趴在跳板边的几个脚夫都喘着粗气，没人肯先接活。',
    choices: [
      {
        label: '挽起袖子上去扛',
        outcomes: [
          {
            chance: 0.8,
            log: '你来回扛了二十来趟，肩膀火辣辣地疼。管事果然端来一碗热粥和半个咸菜，铜钱一文不少拍在掌心。',
            effects: { money: 12, hp: -5, exp: 4 },
          },
          {
            chance: 0.2,
            log: '跳板湿滑，你脚下一歪，半包粮撒进水里。管事扣了工钱，只给一碗薄粥。',
            effects: { money: 4, hp: -7, exp: 3 },
          },
        ],
      },
      {
        label: '帮着掌灯记数',
        outcomes: [
          {
            chance: 1,
            log: '你替管事提灯，把卸下的粮包逐个数清。活轻，工钱少些，好歹混了顿热饭。',
            effects: { money: 7, exp: 3 },
          },
        ],
      },
      {
        label: '回破庙啃干粮',
        outcomes: [
          {
            chance: 1,
            log: '你摸摸空口袋，转身往回走。码头上的号子声一直传到巷口。',
            effects: {},
          },
        ],
      },
    ],
  },
  {
    id: 'ev_mortal_snow_temple',
    title: '破庙雪夜分饼',
    regionIds: ['liaodong', 'heishan'],
    weight: 6,
    text: '大雪下到半夜，你和几个流民挤在破庙里烤手，怀里翻来翻去只剩最后一张干饼，一掰开还掉了半地渣。墙角裹草席的老乞丐睁开眼盯着你手里的饼，嘴唇都冻青了，喉咙咕噜咽了口唾沫。',
    choices: [
      {
        label: '掰一半饼递过去',
        outcomes: [
          {
            chance: 0.7,
            log: '老乞丐接过饼，掰碎了慢慢咽。第二天清早，他把自己占的干草堆让给你，还从草席底下摸出一块硬邦邦的姜塞过来。“含着，赶路暖胃。”',
            effects: { karma: 3, hp: 4, exp: 3 },
          },
          {
            chance: 0.3,
            log: '老乞丐吃完饼，朝你点了点头，天没亮就拄着棍走了。你在草堆里摸到半块别人落下的干粮。',
            effects: { karma: 2, hp: 2, exp: 2 },
          },
        ],
      },
      {
        label: '把饼收进怀里，自己啃两口',
        outcomes: [
          {
            chance: 1,
            log: '你背过身啃完半张饼，老乞丐闭上眼。雪粒子从破窗灌进来，庙里冷得厉害。',
            effects: { exp: 2 },
          },
        ],
      },
      {
        label: '生火把饼烤软，分着吃',
        outcomes: [
          {
            chance: 1,
            log: '你拣了几根潮柴，把饼架在火上烤软。老乞丐凑近火堆，话多了些，说起年轻时候在边军里见过会吐纳的异人。',
            effects: { karma: 2, rootBonus: { body: 1 }, exp: 4 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_mortal_teahouse_story',
    title: '茶馆龙门阵',
    regionIds: ['yongning', 'chenyin'],
    weight: 6,
    text: '你在茶馆里歇脚喝水，旁边方桌围着群老茶客吹牛扯闲篇。一个缺门牙的老头拍着桌子喊：“你们听说了没？昆仑山门今年又下山招人啦，只要敢过断柱那道坡，就有机会拜进仙门混口饭吃！”',
    choices: [
      {
        label: '添一碗茶，坐过去听个仔细',
        costMoney: 3,
        outcomes: [
          {
            chance: 1,
            log: '老头讲得起劲，说山门收人先看骨相，再看敢不敢走夜路。旁边有人插嘴，说沉印泽船帮也在收水手。你听了一晌，把几条门路记在心里。',
            effects: { exp: 6, karma: 1 },
          },
        ],
      },
      {
        label: '问他山门如今还收不收凡人',
        outcomes: [
          {
            chance: 0.7,
            log: '老头把你上下打量一遍，说凡胎想进门，先得有引荐牌，或者弄到半页引气的旧诀。说完又低头吹茶沫，不肯多讲。',
            effects: { exp: 5 },
          },
          {
            chance: 0.3,
            log: '老头摆摆手，说仙门的事离凡人远着呢，转头又讲起粮价。',
            effects: { exp: 2 },
          },
        ],
      },
      {
        label: '喝完茶赶路',
        outcomes: [
          {
            chance: 1,
            log: '你把碗底最后一口茶喝干，起身出了茶馆。身后老头还在讲山门的事，声音被门帘隔断了。',
            effects: {},
          },
        ],
      },
    ],
  },
  {
    id: 'ev_mortal_road_deserters',
    title: '官道避开溃兵',
    regionIds: ['liaodong', 'heishan', 'yongning'],
    weight: 6,
    text: '刚绕过官道拐角，前头就传来哗啦啦的铁器响动，几个穿破号衣的溃兵正蹲在土坡后头拿石头砸农户院门。你要想不被他们发现，正好可以猫着腰躲进道边堆满枯叶的排水沟里。',
    choices: [
      {
        label: '伏在沟里，等他们走远',
        outcomes: [
          {
            chance: 0.7,
            log: '你趴在沟底，等那伙人抢了半袋粮走远才爬起来。膝盖浸了泥水，好歹没被撞见。',
            effects: { exp: 3 },
          },
          {
            chance: 0.3,
            log: '一个掉队的溃兵发现沟里有动静，提着短刀逼过来。你从枯叶里摸起石块，先一步砸中他手腕。',
            effects: { combatEnemyId: 'bandit_deserter', exp: 4 },
          },
        ],
      },
      {
        label: '绕后坡多走半个时辰',
        outcomes: [
          {
            chance: 1,
            log: '你顺着后坡绕过去，鞋底磨穿了一只，赶到前头集市时天已经黑透。',
            effects: { hp: -3, exp: 4 },
          },
        ],
      },
      {
        label: '上前喝止',
        outcomes: [
          {
            chance: 1,
            log: '你刚直起腰，那几个溃兵就围了上来，领头的一脚踹开门板，回手抽出短刀。',
            effects: { combatEnemyId: 'bandit_deserter', karma: 2, exp: 3 },
          },
        ],
      },
    ],
  },
  {
    id: 'ev_mortal_water_town_oar',
    title: '替船老大摇橹',
    regionIds: ['chenyin'],
    weight: 6,
    text: '水乡河道又窄又弯，载满菱角的乌篷船摇到半路，船老大突然疼得直不起腰来。他赶紧把手里木橹朝你这边一推：“小哥会摇橹不？帮我摇到前头石桥，下船给你十文钱，再抓两把新鲜菱角。”',
    choices: [
      {
        label: '接过橹柄，稳稳摇到石桥',
        outcomes: [
          {
            chance: 0.75,
            log: '你攥住橹柄，顺着水势一推一收。船到石桥底下，船老大直起腰，数出十文，又往你兜里塞了两把菱角。',
            effects: { money: 10, hp: -3, exp: 3 },
          },
          {
            chance: 0.25,
            log: '河道里暗草缠住橹叶，你使劲一扯，船头在石墩上磕了一下。船老大骂了两句，只给五文。',
            effects: { money: 5, hp: -5, exp: 2 },
          },
        ],
      },
      {
        label: '替他在船头撑篙',
        outcomes: [
          {
            chance: 1,
            log: '你站到船头撑篙，避开河心的暗草。船老大省了力气，到岸后抓给你一把菱角，还说了几句水路上的规矩。',
            effects: { exp: 4, hp: -2 },
          },
        ],
      },
      {
        label: '怕水，不敢上船',
        outcomes: [
          {
            chance: 1,
            log: '你往岸上退了半步。船老大哼了一声，自己扶着腰去够橹柄。',
            effects: {},
          },
        ],
      },
    ],
  },
  {
    id: 'ev_mortal_porridge_shed',
    title: '城隍庙施粥',
    regionIds: ['yongning', 'liaodong'],
    weight: 5,
    text: '你路过城隍庙门口时，施粥的长队已经拐到了街角，米汤稀得几乎照见人影。大锅旁边看火的老妇人累得直扶腰，瞧见你在边上闲逛，赶忙招手：“小伙子过来帮忙添会儿柴，到饭点了给你留一碗最稠的！”',
    choices: [
      {
        label: '蹲在灶前添柴',
        outcomes: [
          {
            chance: 1,
            log: '你把柴劈细，守着灶口添了半日。粥熬到浓稠时，老妇人给你舀了满满一碗，还塞了两个杂面饼。',
            effects: { hp: 8, exp: 3, karma: 2 },
          },
        ],
      },
      {
        label: '帮忙维持队伍',
        outcomes: [
          {
            chance: 0.7,
            log: '你站在队伍边上吆喝，把插队的人劝回去。有个脚夫临走时朝你点了点头，把自己的半块炊饼掰给你。',
            effects: { hp: 4, karma: 2, exp: 3 },
          },
          {
            chance: 0.3,
            log: '两个插队的汉子不听劝，推搡起来，把半锅粥撞翻了。老妇人叹了口气，你帮着收拾了满地米汤。',
            effects: { hp: -2, karma: 1, exp: 2 },
          },
        ],
      },
      {
        label: '不凑这个热闹',
        outcomes: [
          {
            chance: 1,
            log: '你绕过庙门前的长队，顺着街沿走开。身后粥勺磕在锅沿上，一声接一声。',
            effects: {},
          },
        ],
      },
    ],
  },
];

export const MORTAL_JOBS = [
  {
    id: 'job_dock',
    name: '码头扛包',
    regionIds: ['yongning', 'chenyin'],
    days: 3,
    payMin: 28,
    payMax: 42,
    hpCost: 8,
    clueChance: 0.24,
    desc: '在码头替粮行扛麻包，一包一百来斤，从跳板这头挪到那头。管饭，也给现钱，夜里肩膀多半抬不起来。',
    logs: [
      '你扛了三天麻包，肩膀磨红，领工钱时多塞了半个炊饼。',
      '码头上人来船往，龙宫水手在跳板边清点货担，你听了一耳朵水契的规矩。',
    ],
  },
  {
    id: 'job_copy',
    name: '书肆抄卷',
    regionIds: ['yongning', 'heishan'],
    days: 4,
    payMin: 32,
    payMax: 48,
    hpCost: 4,
    clueChance: 0.28,
    desc: '书肆老板拿出一摞潮了的旧话本，让你照页誊清。墨要匀，字不能飞，坐得腰酸，好歹挣几文润笔。',
    logs: [
      '你伏在柜台边抄了四天，指节沾墨，老板挑不出错字，多给了两文。',
      '旧纸堆里夹着几页没头没尾的吐纳抄本，你越抄越觉得古怪，倒像山门里流出来的东西。',
    ],
  },
  {
    id: 'job_wall',
    name: '关口修栅',
    regionIds: ['liaodong', 'kunlun'],
    days: 4,
    payMin: 34,
    payMax: 52,
    hpCost: 10,
    clueChance: 0.22,
    desc: '关口缺人手，把崩开的木栅重新捆上。风里夹着碎纸，绳子勒进掌心，监工只认干完活的人。',
    logs: [
      '你扶柱捆绳，修完一段栅栏，监工数出铜钱，又往你手里塞了块干粮。',
      '栅栏根下压着半截烧焦的黄纸，风一吹，露出几个歪斜的旧字，倒像引气诀的路数。',
    ],
  },
  {
    id: 'job_tavern',
    name: '酒馆跑堂',
    regionIds: ['heishan', 'chenyin'],
    days: 3,
    payMin: 26,
    payMax: 40,
    hpCost: 6,
    clueChance: 0.25,
    desc: '酒馆里南来北往的脚夫、水客和逃兵挤在一处，你端酒、擦桌、听闲话，忙到打烊才歇脚。',
    logs: [
      '你在酒馆跑了三天堂，铜钱沉了口袋，脚底板也烫得发麻。',
      '邻桌醉汉拍着桌子讲山门收人的旧例，你添酒时悄悄记下两句。',
    ],
  },
];

export const NOBLE_INTRO_DATA = {
  title: '门第举荐 · 拜入山门',
  subtitle: '天庭刚封门跑路，各家山门也缺香火。一封烫蜡举荐信，够你少走十年弯路。',
  letterParagraphs: [
    '你出门赶路那早，叔父在祠堂把一封烫着火漆的举荐信塞进你包袱，又顺手扣了半匣旧玉简——全都是前朝留下的残货，有的磕了角，有的裂了缝，胜在还能充充门面。',
    '族里早年跟三处山门都有香火来往：昆仑的剑炉、沉印泽的水契、永宁城角的更楼。如今上头没人兜底，山门收人反倒更认实打实的老交情。叔父只交代一句：见了守山弟子，直接亮祖上名号。',
    '至于进门坐哪把交椅，全看你自己争不争气。资质平平，先在外门抄经挑水；根骨出挑，执事自然把你迎进内门，甚至真传的蒲团都替你留着。',
  ],
  sectOptions: [
    {
      sectId: 'kunlun',
      name: '昆仑下山派',
      note: '族里替昆仑供过几十年剑炉炭。山门塌了后，沈清霜把炉子搬到山脚，招人只看扛不扛事。拿着信去，省得先滚一道试剑坡。',
      leaderName: '沈清霜',
      leaderAvatar: 'assets/avatars/npc-kunlun.webp',
      starterSkillId: 'sword_tanhua',
    },
    {
      sectId: 'longgong',
      name: '龙宫水契帮',
      note: '祖上在沉印泽押过三趟海贸契，帮里长老还认这份旧香火面子。码头例钱、水路人情都有人照应，入门就能跟着收契跑船。',
      leaderName: '龙宫大管事',
      leaderAvatar: 'assets/avatars/npc-fox.webp',
      starterSkillId: 'water_needle',
    },
    {
      sectId: 'qintian',
      name: '钦天监残部',
      note: '族中早年替钦天监校过历书，永宁更楼里还留着熟人。天庭跑路后残部就窝在更楼里，信递进去就能跟着学听雷、辨时辰。',
      leaderName: '钦天监残部录事',
      leaderAvatar: 'assets/avatars/npc-tiansoldier.webp',
      starterSkillId: 'thunder_palm',
    },
  ],
};
