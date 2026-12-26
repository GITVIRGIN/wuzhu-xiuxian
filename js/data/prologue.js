export const PROLOGUE_SCENARIOS = {
  liaodong_deserter: {
    originId: 'liaodong_deserter',
    guideNpcId: 'zhao_leigong',
    guidePortrait: 'assets/portraits/npc-tiansoldier.webp',
    guideAvatar: 'assets/avatars/npc-tiansoldier.webp',
    beats: [
      {
        index: 0,
        title: '塌庙里的热玉',
        scene: 'assets/scenes/scene-ruin.webp',
        paragraphs: [
          '关外的风从塌了半边的庙墙灌进来，吹得火堆里的枯枝噼啪乱跳。你缩在供桌后头烤手，指尖刚暖过来，就摸到砖缝里一块裂开的玉简，烫得人差点缩手。',
          '玉简上只剩半截弯弯的纹路，贴着掌心时，胸口跟着发闷，像有人在里头轻轻叩门。院外响起纸甲摩擦的窸窣声，点卯的吆喝隔着土墙传进来，一声比一声近。',
          '庙门被靴尖踢开，赵雷公拎着酒葫芦晃进来，身上带着雨水和雷火烧过的焦味。他扫了眼你手里的裂玉，嗤地笑了一声，从怀里摸出半张烧焦的旧图，拍在供桌上。',
        ],
        choices: [
          {
            id: 'liaodong_feed_fire',
            label: '先把旧图凑到火边看清',
            sub: '稳住呼吸，体+4，得回血丹一枚',
            resultText: '你把焦图摊在膝盖上，借着火光一笔一笔认那些弯线。赵雷公没催，只把酒葫芦往桌上一顿，溅出几滴冷酒，火苗晃了晃。',
            effects: {
              rootBonus: { body: 4 },
              hp: 6,
              items: [{ id: 'huixue_dan', qty: 1 }],
              affinity: { npcId: 'zhao_leigong', delta: 3 },
            },
          },
          {
            id: 'liaodong_grab_jade',
            label: '攥紧玉简，先探那股热意',
            sub: '借野气冲脉，雷根+4，债印+1',
            resultText: '玉简贴紧虎口，热流顺着胳膊往上窜，麻得你牙关发紧。赵雷公眯眼看了看，没拦，只把酒葫芦往怀里收了收。',
            effects: {
              rootBonus: { thunder: 4 },
              atk: 2,
              debt: 1,
              affinity: { npcId: 'zhao_leigong', delta: 1 },
            },
          },
        ],
      },
      {
        index: 1,
        title: '半张吐纳图',
        scene: 'assets/scenes/scene-cave.webp',
        paragraphs: [
          '火堆矮下去，赵雷公把焦图转了个方向，拿沾酒的手指在上头点了三下。“别急着吸满，先让这口气沉到肚脐底下，再慢慢松出去。”他说得含糊，酒气喷在纸面上，字迹却像活过来一样清楚。',
          '你照着他说的坐直，肩膀酸得发僵，第一口气只走到胸口就散了。赵雷公也不恼，拿筷子头敲了敲你的锁骨，叫你重新来。',
          '第三次吐息时，丹田里终于有了一点暖意，像冻土底下醒了一小团火。庙外的点卯声远了，风从破窗钻进来，把焦图边角吹得簌簌发响。',
        ],
        choices: [
          {
            id: 'liaodong_steady_breath',
            label: '按他的法子慢慢数息',
            sub: '得稳妥吐纳，体+4，灵力+6',
            resultText: '你把呼吸压得又细又长，直到小腹里那点热意不再乱窜。赵雷公这才挪开筷子，含糊地嗯了一声。',
            effects: {
              rootBonus: { body: 4 },
              hp: 8,
              mp: 6,
              karma: 2,
              affinity: { npcId: 'zhao_leigong', delta: 3 },
            },
          },
          {
            id: 'liaodong_wild_breath',
            label: '借玉简野气强冲一遭',
            sub: '借野气多伤脉，攻+4，债印+1',
            resultText: '热流猛地撞开胸口，你咬住牙，鼻腔里泛起铁锈味。赵雷公把酒葫芦重重搁下，骂了半句，到底还是伸手按住你的后心。',
            effects: {
              rootBonus: { thunder: 2, body: 2 },
              atk: 4,
              debt: 1,
              affinity: { npcId: 'zhao_leigong', delta: 1 },
            },
          },
        ],
      },
      {
        index: 2,
        title: '纸甲点卯',
        scene: 'assets/scenes/scene-tribulation.webp',
        paragraphs: [
          '院外的点卯声忽然齐了，纸甲片子相碰，刷刷地像下了一场干雨。赵雷公掀开门缝看了一眼，回头把酒葫芦塞给你，叫你抿一口，别在过关的时候咳出来。',
          '酒辣得喉咙发紧，丹田里那团暖意却顺势沉了下去。裂玉简贴在胸口微微发烫，纸上那几道焦痕一节一节亮起，像有人沿着你的骨头敲过去。',
          '赵雷公伸出一根指头，在你眉心前虚虚一按：“记住，往后不管遇见什么，先把自己这口气守住。”话音落地，供桌上的残烛忽然爆了个灯花。',
        ],
        choices: [
          {
            id: 'liaodong_body_way',
            label: '守住丹田，把热意沉进筋骨',
            sub: '得《崩拳》，挂词条「纸卒披坚」',
            resultText: '你把那口热气按进肩背，骨头缝里闷闷作响。赵雷公咧嘴笑了笑，把半截烧焦的吐纳图塞进你怀里，说往后别再拿命去试。',
            effects: {
              rootBonus: { body: 3 },
              hp: 10,
              skillId: 'body_beng',
              affixId: 'zhizu_pijian',
              affinity: { npcId: 'zhao_leigong', delta: 4 },
            },
          },
          {
            id: 'liaodong_thunder_way',
            label: '引残玉里的热流绕上指尖',
            sub: '得《掌心雷》，挂词条「惊雷伏脉」',
            resultText: '指尖噼啪一响，供桌上的灰被震得跳起来。赵雷公愣了愣，随即笑得咳嗽，说这脾气倒像从前雷部里那几个不服管的。',
            effects: {
              rootBonus: { thunder: 3 },
              atk: 2,
              skillId: 'thunder_palm',
              affixId: 'jingzhe_fumai',
              affinity: { npcId: 'zhao_leigong', delta: 4 },
            },
          },
        ],
      },
    ],
  },
  failed_scholar: {
    originId: 'failed_scholar',
    guideNpcId: 'shen_qingshuang',
    guidePortrait: 'assets/portraits/npc-kunlun.webp',
    guideAvatar: 'assets/avatars/npc-kunlun.webp',
    beats: [
      {
        index: 0,
        title: '浅滩上的灯花',
        scene: 'assets/scenes/scene-market.webp',
        paragraphs: [
          '归船在运河浅滩上搁了底，雨丝斜斜扫进船篷。你把落第的卷子塞回包袱，手指碰到夹层里一块硬邦邦的残玉简，边角沾着擦不掉的暗红批注。',
          '船家撑着篙骂水浅，船身跟着晃了一下。岸堤上有人停住脚步，青布衣角被河风吹得贴在腿侧，是个背剑的女子，正低头看你摊在膝头的玉简。',
          '“别硬背，”她抬手点了点玉简上的暗红小字，声音不高，“顺着凉意往下咽。”',
        ],
        choices: [
          {
            id: 'scholar_trace_annotations',
            label: '照着暗红批注往下摸',
            sub: '记下残字，符根+3，得碎《玄箓》残页',
            resultText: '你把玉简凑到灯下，暗红批注像晒干的旧墨，越看越清楚。岸上的人等了一会儿，没催。',
            effects: {
              rootBonus: { talisman: 3 },
              mp: 6,
              items: [{ id: 'xuanlu_shard', qty: 1 }],
              affinity: { npcId: 'shen_qingshuang', delta: 3 },
            },
          },
          {
            id: 'scholar_hide_sleeve',
            label: '先把玉简收进袖里',
            sub: '稳妥藏物，剑根+2，铜钱+15',
            resultText: '你把玉简贴着袖口藏好，抬头时那女子已经移开目光，只留一句：“想通了再找我。”',
            effects: {
              rootBonus: { sword: 2 },
              money: 15,
              affinity: { npcId: 'shen_qingshuang', delta: 1 },
            },
          },
        ],
      },
      {
        index: 1,
        title: '舱底的凉气',
        scene: 'assets/scenes/scene-cave.webp',
        paragraphs: [
          '你钻进船尾低矮的暗舱，雨声隔着船板闷下来，膝盖刚伸直就碰到舱梁。玉简贴在掌心，里头的凉意顺着腕子往上爬，走到喉口时停了一停。',
          '沈清霜的话在耳边响了一遍。你试着不背那些拗口的句子，只把凉意当作一口深井，慢慢往下咽。凉气滑过胸口，原先堵着的烦闷竟松开半寸。',
          '舱板缝里传来船家拖篙的响声，潮湿的桐油味混着河泥味。你睁开眼，掌心里的玉简暗了半圈，嘴角也不由自主地松下来。',
        ],
        choices: [
          {
            id: 'scholar_swallow_gentle',
            label: '顺着凉意，缓缓咽下',
            sub: '得静息养脉，灵根+2，灵力+10',
            resultText: '凉意沉进丹田时，你耳边嗡了一声，随后只剩雨点敲船篷的轻响。沈清霜隔着船板敲了两下，叫你别贪多。',
            effects: {
              rootBonus: { water: 2, talisman: 2 },
              mp: 10,
              karma: 2,
              affinity: { npcId: 'shen_qingshuang', delta: 3 },
            },
          },
          {
            id: 'scholar_force_memorize',
            label: '硬背残句，催快凉气',
            sub: '强催伤神，攻+3，债印+1',
            resultText: '拗口的残句挤在舌尖，凉气猛地窜进喉口，呛得你咳出眼泪。沈清霜没有笑，只把一枚回灵丹从板缝递进来。',
            effects: {
              rootBonus: { sword: 2, thunder: 2 },
              atk: 3,
              debt: 1,
              items: [{ id: 'huiling_dan', qty: 1 }],
              affinity: { npcId: 'shen_qingshuang', delta: 1 },
            },
          },
        ],
      },
      {
        index: 2,
        title: '灯尽见剑',
        scene: 'assets/scenes/scene-tribulation.webp',
        paragraphs: [
          '灯油快见底时，残玉简上的暗红批注忽然连成一线。你还没想明白那些字的意思，丹田里那点凉气已经自己转了一圈，沿着脊背往上走。',
          '岸上传来剑鞘轻轻碰石的声响。沈清霜不知何时下了堤，站在船头，雨水顺着她的发梢滴在甲板上。“压住心口，别让气散出去。”她说。',
          '你咬紧牙关，把那口凉气收归丹田。残玉简发出一声极轻的脆响，裂口里透出一点清光，照亮了脚边半张湿透的落第卷子。',
        ],
        choices: [
          {
            id: 'scholar_sword_way',
            label: '借那点清光稳住剑意',
            sub: '得《撩草剑》，挂词条「余烬咬刃」',
            resultText: '你在船板上并指一划，指尖带出半寸冷光。沈清霜看了片刻，说这一下尚可，往后别把剑当救命稻草，要当自己走的路。',
            effects: {
              rootBonus: { sword: 3 },
              atk: 2,
              skillId: 'sword_tanhua',
              affixId: 'yujin_yaoren',
              affinity: { npcId: 'shen_qingshuang', delta: 4 },
            },
          },
          {
            id: 'scholar_talisman_way',
            label: '用朱砂残笔照批注画符',
            sub: '得《桃木拍鬼符》，挂词条「省气归元」',
            resultText: '你咬破指尖，照着暗红批注在船板上补了半笔。符纸无风自卷，拍在舱壁上，潮气退开一圈。沈清霜把剑鞘往回收了收，让你记住这道符的笔画。',
            effects: {
              rootBonus: { talisman: 3 },
              mp: 10,
              skillId: 'talisman_smash',
              affixId: 'shengqi_guiyuan',
              affinity: { npcId: 'shen_qingshuang', delta: 4 },
            },
          },
        ],
      },
    ],
  },
  jiangnan_merchant: {
    originId: 'jiangnan_merchant',
    guideNpcId: 'shopkeeper',
    guidePortrait: 'assets/portraits/npc-shopkeeper.webp',
    guideAvatar: 'assets/avatars/npc-shopkeeper.webp',
    beats: [
      {
        index: 0,
        title: '雨夜旧当铺',
        scene: 'assets/scenes/scene-auction.webp',
        paragraphs: [
          '苏州的雨下到半夜还没停，檐水顺着瓦当滴进石槽，一声接一声。小当铺只亮着柜台上一盏油灯，缺了两指的掌柜先点起三支柏木香，呛人的青烟在梁下盘成一团。',
          '他没急着看你带来的货，只把一卷沾满河泥的旧水契从柜下推过来，纸角在灯下泛着暗黄。河泥已经干裂，缝里却渗着水珠，像刚从泽底捞上来。',
          '掌柜笑眯眯地拨了拨算盘，又停下手：“这东西压在你手里，早晚烫穿袍子。不如学着把里头的水气引出来，也算给自己留条退路。”',
        ],
        choices: [
          {
            id: 'merchant_ask_origin',
            label: '先问这卷水契的来路',
            sub: '摸清门道，水根+4，铜钱+20',
            resultText: '掌柜把香灰轻轻弹进铜碟，说水契是从沉印泽一条翻船上收来的，原主至今没敢来赎。他说话绕来绕去，眼睛却一直落在你袖口。',
            effects: {
              rootBonus: { water: 4 },
              money: 20,
              affinity: { npcId: 'shopkeeper', delta: 3 },
            },
          },
          {
            id: 'merchant_smell_smoke',
            label: '凑近闻那三支柏木香',
            sub: '静下心火，符根+3，灵力+8',
            resultText: '柏木烟辣得人眼泪发酸，你忍着没咳。掌柜把香灰敲平，笑意收了半分：“能站稳，才配碰水里的东西。”',
            effects: {
              rootBonus: { talisman: 3 },
              mp: 8,
              affinity: { npcId: 'shopkeeper', delta: 2 },
            },
          },
        ],
      },
      {
        index: 1,
        title: '水气过手',
        scene: 'assets/scenes/scene-cave.webp',
        paragraphs: [
          '掌柜把柜台下的油布掀开，让你把手按在水契上。纸面冰凉，河泥的腥气顺着指缝往上钻，墙角的油灯被门缝风压得歪了一下。',
          '“别跟它较劲，”他伸出一根断指，在契面轻轻一划，“水往低处走，气也一样。你松半口气，它自己会从腕子里浮上来。”',
          '你照着做，腕子内侧渐渐鼓起一条青线，像有尾小鱼在皮下摆尾。掌柜把香灰抹在那条青线上，灰一沾水就沉了下去。',
        ],
        choices: [
          {
            id: 'merchant_follow_water',
            label: '松手，任水气自己浮上来',
            sub: '水脉得养，水根+4，得回灵丹',
            resultText: '青线慢慢退回腕里，掌心留下一层薄薄的水光。掌柜把三枚铜钱推到你手边，说头一回能这样，已经省了他半炉香。',
            effects: {
              rootBonus: { water: 4 },
              mp: 10,
              items: [{ id: 'huiling_dan', qty: 1 }],
              affinity: { npcId: 'shopkeeper', delta: 3 },
            },
          },
          {
            id: 'merchant_force_drag',
            label: '咬牙把水气往心口拖',
            sub: '强行引气，攻+3，债印+1',
            resultText: '水气猛地倒灌，呛得你伏在柜台上直咳。掌柜叹口气，把香炉往你面前挪了挪，叫你先闻两口再说话。',
            effects: {
              rootBonus: { water: 2, talisman: 2 },
              atk: 3,
              debt: 1,
              affinity: { npcId: 'shopkeeper', delta: 1 },
            },
          },
        ],
      },
      {
        index: 2,
        title: '三印潮生',
        scene: 'assets/scenes/scene-tribulation.webp',
        paragraphs: [
          '雨声忽然密了，铺子后头传来河水拍岸的闷响。掌柜把水契翻到背面，露出三枚浅浅的水印，印角都被河泥糊住，只剩中间一点亮光。',
          '“看好了，头一枚印是借，第二枚是还，第三枚落在你自己名下。”他捏住你的手腕，按着次序往契面上点，“点完就收手，别贪。”',
          '第三指点下去时，体内哗啦响起潮退的声响。旧水契化作一卷湿纸贴在掌心，满屋柏木烟轰地往门口涌去。',
        ],
        choices: [
          {
            id: 'merchant_water_way',
            label: '把潮意收进掌心的水针',
            sub: '得《水针渡穴》，挂词条「阴湿入骨」',
            resultText: '掌心凝出一点冰凉的水光，落在柜面上，竟把木纹润湿了一小片。掌柜眯着眼笑，说这东西带出去，沉印泽的船帮自会认门。',
            effects: {
              rootBonus: { water: 3 },
              mp: 10,
              skillId: 'water_needle',
              affixId: 'yinshi_rugu',
              affinity: { npcId: 'shopkeeper', delta: 4 },
            },
          },
          {
            id: 'merchant_talisman_way',
            label: '把三枚水印临在符纸上',
            sub: '得《桃木拍鬼符》，挂词条「镜面返照」',
            resultText: '你照着水印画了半张歪符，朱砂走到最后一笔时自己顿住。掌柜把符纸夹进铜板下压平，说歪有歪的用处，至少不会被人一眼认出来。',
            effects: {
              rootBonus: { talisman: 3 },
              mp: 8,
              skillId: 'talisman_smash',
              affixId: 'jingmian_fanzhao',
              affinity: { npcId: 'shopkeeper', delta: 4 },
            },
          },
        ],
      },
    ],
  },
  heishan_watch: {
    originId: 'heishan_watch',
    guideNpcId: 'lu_qinglu',
    guidePortrait: 'assets/portraits/npc-heishan.webp',
    guideAvatar: 'assets/avatars/npc-heishan.webp',
    beats: [
      {
        index: 0,
        title: '凌晨的破酒馆',
        scene: 'assets/scenes/scene-ruin.webp',
        paragraphs: [
          '北地黑山的凌晨，风从破酒馆门缝里钻进来，吹得柜上的油灯东倒西歪。还没打烊的炉子上温着半壶浊酒，桌角堆着没收拾的粗瓷碗，碗底凝着冷油。',
          '门缝底下忽然塞进来一张发黄的残页，纸边卷着泥，像是从山道上被风一路赶来的。你伸手去捡，对面先有人拿指节敲了敲桌面。',
          '陆青箓端着半凉的粗茶坐在案后，袖口沾着墨，蓝布簿子压在茶碗旁。他把碟子往你面前一推：“天上不管了。往后走夜路，总得自己留一口护身气。”',
        ],
        choices: [
          {
            id: 'watch_read_page',
            label: '把残页凑到灯下辨认',
            sub: '认清残字，幽根+4，得蓝布见证残页',
            resultText: '残页上只有半行旧字，笔画被人用指甲刮过。陆青箓等你看完，才把茶碗挪开，露出底下压着的另一张薄纸。',
            effects: {
              rootBonus: { ghost: 4 },
              mp: 8,
              items: [{ id: 'jianzheng_page', qty: 1 }],
              affinity: { npcId: 'lu_qinglu', delta: 3 },
            },
          },
          {
            id: 'watch_pour_tea',
            label: '先给他添半碗热茶',
            sub: '换来一句实话，幽符双根+2，铜钱+15',
            resultText: '你提起炉上的粗壶，给他续了半碗。陆青箓低头看了眼茶沫，没道谢，只把残页往你这边推近了些。',
            effects: {
              rootBonus: { ghost: 2, talisman: 2 },
              money: 15,
              affinity: { npcId: 'lu_qinglu', delta: 3 },
            },
          },
        ],
      },
      {
        index: 1,
        title: '灯影守夜',
        scene: 'assets/scenes/scene-cave.webp',
        paragraphs: [
          '陆青箓领你进了酒馆后头的储物间，门一关，酒气和风声都淡了。墙角供着一盏旧灯，灯下压着几张写过名字的草纸，墨迹被潮气晕开。',
          '“守夜不是瞪着眼熬，”他翻过一张纸，让你把掌心贴上去，“听见门外有脚步，先把气沉到脚底，再慢慢提上来。人站稳了，纸差才懒得进门。”',
          '草纸上传来的凉意贴着掌心走，起初像冰水，后来慢慢有了暖意。门外铁链拖过石阶，响了两声，又远去了。',
        ],
        choices: [
          {
            id: 'watch_ground_breath',
            label: '把气沉到脚底，再缓缓提起',
            sub: '守夜稳息，体幽双根+3，灵力+8',
            resultText: '脚底板像生了根，门外的铁链声没再停步。陆青箓把茶碗放下，轻轻嗯了一声，提笔在蓝布簿角记了个小字。',
            effects: {
              rootBonus: { ghost: 3, body: 3 },
              mp: 8,
              karma: 2,
              affinity: { npcId: 'lu_qinglu', delta: 3 },
            },
          },
          {
            id: 'watch_follow_chain',
            label: '推门去看铁链拖去了哪',
            sub: '胆大探路，身法+3，攻+2，债印+1',
            resultText: '门一开，冷风灌得灯苗几乎熄灭。你顺着石阶追出两步，只看见转角一点纸灰打旋，链声已经拐进了山道深处。',
            effects: {
              rootBonus: { ghost: 2, sword: 2 },
              atk: 2,
              debt: 1,
              affinity: { npcId: 'lu_qinglu', delta: 1 },
            },
          },
        ],
      },
      {
        index: 2,
        title: '留一口护身气',
        scene: 'assets/scenes/scene-tribulation.webp',
        paragraphs: [
          '陆青箓拨亮案上火头，从蓝布簿里抽出一页空白纸递给你，纸面粗粝，摸得出草梗。',
          '“往上画你不敢画，往下写你不敢写，那就先护住自己。”他说完，把灯往你面前推了推，火苗在纸边投下一圈暖黄。',
          '最后一笔收住，案头火苗呼地窜高半寸，门外寒气倒退了半步。',
        ],
        choices: [
          {
            id: 'watch_ghost_way',
            label: '把灯影收进掌心的凉意',
            sub: '得《冷手扣脉》，挂词条「镜面返照」',
            resultText: '收手时，掌心留下一块铜钱大小的凉印。陆青箓把那页纸夹进簿里，说往后遇见不肯讲理的，先让它打回来。',
            effects: {
              rootBonus: { ghost: 3 },
              mp: 10,
              skillId: 'ghost_touch',
              affixId: 'jingmian_fanzhao',
              affinity: { npcId: 'lu_qinglu', delta: 4 },
            },
          },
          {
            id: 'watch_talisman_way',
            label: '把灯下纹路临成一张镇符',
            sub: '得《桃木拍鬼符》，挂词条「省气归元」',
            resultText: '符成时，灯花轻轻爆了一下。陆青箓把符纸翻过来看了看背面，指节敲敲桌沿：“线条还生，不过够你走出黑山了。”',
            effects: {
              rootBonus: { talisman: 3 },
              mp: 8,
              skillId: 'talisman_smash',
              affixId: 'shengqi_guiyuan',
              affinity: { npcId: 'lu_qinglu', delta: 4 },
            },
          },
        ],
      },
    ],
  },
};
