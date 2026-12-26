// V20: 218 new cultivation skills -> exact 4r/8o/12p/16b/20g per slot (300 total, excl. 4 mortal skills)
// Existing counts:
//   attack:   r:1 o:2 p:3 b:4 g:6  -> need r:+3 o:+6 p:+9 b:+12 g:+14 (+44)
//   heavy:    r:1 o:2 p:3 b:4 g:5  -> need r:+3 o:+6 p:+9 b:+12 g:+15 (+45)
//   movement: r:1 o:2 p:3 b:4 g:5  -> need r:+3 o:+6 p:+9 b:+12 g:+15 (+45)
//   ultimate: r:1 o:2 p:4 b:4 g:5  -> need r:+3 o:+6 p:+8 b:+12 g:+15 (+44)
//   passive:  r:2 o:3 p:4 b:5 g:6  -> need r:+2 o:+5 p:+8 b:+11 g:+14 (+40)

const ICON_BY_ROOT = {
  sword: 'assets/items/item-sword-chijin.webp',
  thunder: 'assets/items/item-leiyin.webp',
  water: 'assets/items/item-shuiqi.webp',
  ghost: 'assets/items/item-jianzhengbu.webp',
  body: 'assets/items/item-zhijia.webp',
  talisman: 'assets/items/item-xuanlu-shard.webp',
};

const TAGS = ['chijin', 'leizhuan', 'shuidu', 'fanzhang', 'zhijia'];
const ROOTS = ['sword', 'thunder', 'water', 'ghost', 'body', 'talisman'];

function s(id, name, slot, root, buildTag, rarity, realmMin, opts = {}, desc = '') {
  return {
    id,
    name,
    slot,
    root,
    buildTag,
    realmMin,
    rarity,
    icon: ICON_BY_ROOT[root] || 'assets/items/item-jianzhengbu.webp',
    mpCost: opts.mpCost !== undefined ? opts.mpCost : 0,
    cdTurns: opts.cdTurns !== undefined ? opts.cdTurns : 0,
    power: opts.power !== undefined ? opts.power : 0,
    ...opts.extra,
    desc,
  };
}

function passive(id, name, root, buildTag, rarity, realmMin, realmMax, expMul, passiveStats, desc, aptitudeReq = null) {
  const obj = {
    id,
    name,
    slot: 'passive',
    root,
    buildTag,
    realmMin,
    realmMax,
    expMul,
    rarity,
    icon: ICON_BY_ROOT[root] || 'assets/items/item-jianzhengbu.webp',
    mpCost: 0,
    cdTurns: 0,
    power: 0,
    passiveStats,
    desc,
  };
  if (aptitudeReq) obj.aptitudeReq = aptitudeReq;
  return obj;
}

// Helper for clean themed generation of mid/low tier manuals while keeping every single name, mechanic, and prose distinct
const ATTACK_EXTRA = [
  // Red +3
  s('atk_r_silu_finger', '司箓断章指', 'attack', 'talisman', 'fanzhang', 'red', 7, { mpCost: 14, power: 1.92, extra: { bleed: 1 } }, '照旧天规错页隔空一指，锋芒细如刻刀，直切破绽。'),
  s('atk_r_chijin_slash', '赤烬开山式', 'attack', 'sword', 'chijin', 'red', 7, { mpCost: 13, power: 2.02, extra: { bleed: 2 } }, '看似寻常一记平劈，余火裹着铁锈气把护盾撕开口子。'),
  s('atk_r_thunder_snap', '太乙紫霄弹', 'attack', 'thunder', 'leizhuan', 'red', 7, { mpCost: 15, power: 1.96, extra: { stun: 0 } }, '两指轻弹放出细小雷丸，撞上人便炸出串串电弧。'),
  // Orange +6
  s('atk_o_jianlu_qi', '剑炉吐锋', 'attack', 'sword', 'chijin', 'orange', 5, { mpCost: 10, power: 1.68, extra: { bleed: 1 } }, '剑尖吐出炽热炉气，连点三下叫对手难以招架。'),
  s('atk_o_shui_tide', '沧溟引针', 'attack', 'water', 'shuidu', 'orange', 5, { mpCost: 10, power: 1.62, extra: { poison: 1 } }, '海蓝水针随潮连发，湿冷寒毒顺着伤口悄悄往里渗。'),
  s('atk_o_ghost_page', '见证勾魂笔', 'attack', 'ghost', 'fanzhang', 'orange', 5, { mpCost: 11, power: 1.64 }, '虚空勾出一笔冷墨，专挑来招最松的半寸下手。'),
  s('atk_o_body_fist', '玄甲透骨拳', 'attack', 'body', 'zhijia', 'orange', 5, { mpCost: 9, power: 1.72 }, '沉肩坠肘砸出硬拳，劲道穿过外甲直震内腑。'),
  s('atk_o_lei_arc', '断阙雷丝', 'attack', 'thunder', 'leizhuan', 'orange', 5, { mpCost: 11, power: 1.66 }, '拆下南天旧雷丝顺手甩出，挨上就是半边手臂发麻。'),
  s('atk_o_fu_ink', '错印朱砂弹', 'attack', 'talisman', 'fanzhang', 'orange', 5, { mpCost: 10, power: 1.65 }, '弹出一粒凝实朱砂丸，落身印出歪斜红记。'),
  // Purple +9
  s('atk_p_1', '辽东折铁刺', 'attack', 'sword', 'chijin', 'purple', 3, { mpCost: 8, power: 1.48 }, '老兵战阵里磨出来的直刺，招式朴实却快狠。'),
  s('atk_p_2', '沉印冷波掌', 'attack', 'water', 'shuidu', 'purple', 3, { mpCost: 8, power: 1.44, extra: { poison: 1 } }, '掌风带着泽底黑泥味，贴胸一按让人发寒。'),
  s('atk_p_3', '雷纹弹指', 'attack', 'thunder', 'leizhuan', 'purple', 3, { mpCost: 9, power: 1.5 }, '指节攒起噼啪紫电，贴身弹出炸响闷雷。'),
  s('atk_p_4', '蓝布拍面印', 'attack', 'ghost', 'fanzhang', 'purple', 3, { mpCost: 8, power: 1.46 }, '袖底翻出青灰小印拍向对面门面，势沉力稳。'),
  s('atk_p_5', '纸卒推盾手', 'attack', 'body', 'zhijia', 'purple', 3, { mpCost: 7, power: 1.52 }, '模仿纸甲兵顶盾冲撞的狠劲，贴身撞得对手胸闷。'),
  s('atk_p_6', '司时挑剑', 'attack', 'sword', 'fanzhang', 'purple', 3, { mpCost: 8, power: 1.47 }, '掐准对手收招半息向上挑刺，极难防备。'),
  s('atk_p_7', '鬼市飞针', 'attack', 'talisman', 'shuidu', 'purple', 3, { mpCost: 8, power: 1.45, extra: { poison: 1 } }, '袖中甩出淬毒细银针，灯暗处几乎看不见影子。'),
  s('atk_p_8', '赤砂撩刀', 'attack', 'sword', 'chijin', 'purple', 3, { mpCost: 8, power: 1.49, extra: { bleed: 1 } }, '刀锋擦过地上赤砂斜撩而起，伤口又烫又疼。'),
  s('atk_p_9', '蚀月寒拳', 'attack', 'body', 'shuidu', 'purple', 3, { mpCost: 7, power: 1.5 }, '拳面裹着一层凉飕飕的白霜，击中后寒气渗入筋骨。'),
  // Blue +12
  s('atk_b_1', '清风直刺', 'attack', 'sword', 'chijin', 'blue', 1, { mpCost: 6, power: 1.32 }, '入门后勤练的直刺，顺风而出快半拍。'),
  s('atk_b_2', '碎石重拳', 'attack', 'body', 'zhijia', 'blue', 1, { mpCost: 5, power: 1.35 }, '拳锋稳扎稳打，砸中肩头震得人晃悠。'),
  s('atk_b_3', '急水甩袖', 'attack', 'water', 'shuidu', 'blue', 1, { mpCost: 6, power: 1.3 }, '水气藏在袖口猛甩出去，像一条冷鞭。'),
  s('atk_b_4', '小引雷掌', 'attack', 'thunder', 'leizhuan', 'blue', 1, { mpCost: 7, power: 1.34 }, '借微弱电光推掌，声势虽小也能麻住人。'),
  s('atk_b_5', '冷纸划锋', 'attack', 'talisman', 'zhijia', 'blue', 1, { mpCost: 6, power: 1.31 }, '浸油硬纸甩出去利如刀片，专削手指。'),
  s('atk_b_6', '夜巡阴掌', 'attack', 'ghost', 'fanzhang', 'blue', 1, { mpCost: 6, power: 1.32 }, '黑山巡夜人常用的防身推手，阴凉利落。'),
  s('atk_b_7', '云纹抹剑', 'attack', 'sword', 'fanzhang', 'blue', 1, { mpCost: 6, power: 1.33 }, '外门剑修常练的横抹式，进可攻退可守。'),
  s('atk_b_8', '铁砂拍胸', 'attack', 'body', 'chijin', 'blue', 1, { mpCost: 5, power: 1.34 }, '沾着粗铁砂的掌法，拍中后留下一片火辣。'),
  s('atk_b_9', '河帮勾叉', 'attack', 'water', 'shuidu', 'blue', 1, { mpCost: 6, power: 1.31 }, '运河水客顺手用的勾刺路数，专勾脚腕。'),
  s('atk_b_10', '铜铃震气', 'attack', 'talisman', 'leizhuan', 'blue', 1, { mpCost: 6, power: 1.32 }, '摇响小铜铃借声波压气，扰得对面眼花。'),
  s('atk_b_11', '断碑点肘', 'attack', 'body', 'zhijia', 'blue', 1, { mpCost: 5, power: 1.35 }, '短兵贴身顶肘，力道又沉又脆。'),
  s('atk_b_12', '青符飞刃', 'attack', 'talisman', 'chijin', 'blue', 1, { mpCost: 6, power: 1.33 }, '念两句咒甩出青符，落地前化作利光一斩。'),
  // Green +14
  s('atk_g_1', '平砍三式', 'attack', 'sword', 'chijin', 'green', 0, { mpCost: 3, power: 1.16 }, '街口武师教的基础砍劈，实在好使。'),
  s('atk_g_2', '庄稼汉直拳', 'attack', 'body', 'zhijia', 'green', 0, { mpCost: 2, power: 1.18 }, '没啥花样，全靠膀子力气往前送。'),
  s('atk_g_3', '泼水掌', 'attack', 'water', 'shuidu', 'green', 0, { mpCost: 3, power: 1.15 }, '掌心带点凉水雾气，贴脸一拍叫人睁不开眼。'),
  s('atk_g_4', '小火花符', 'attack', 'talisman', 'chijin', 'green', 0, { mpCost: 4, power: 1.18 }, '庙口两文钱一张的廉价火符，烧着胡子疼。'),
  s('atk_g_5', '敲木鱼槌', 'attack', 'body', 'fanzhang', 'green', 0, { mpCost: 3, power: 1.17 }, '抡圆了照肩头敲，声音沉闷挺管用。'),
  s('atk_g_6', '冷风摸手', 'attack', 'ghost', 'fanzhang', 'green', 0, { mpCost: 3, power: 1.16 }, '装模作样把手冰得凉凉的，拍人后颈吓一跳。'),
  s('atk_g_7', '扫帚横撩', 'attack', 'body', 'zhijia', 'green', 0, { mpCost: 2, power: 1.15 }, '杂役扫院子练出的顺手招式，扫灰兼赶狗。'),
  s('atk_g_8', '引电指', 'attack', 'thunder', 'leizhuan', 'green', 0, { mpCost: 4, power: 1.19 }, '磨出点静电扎人，冬天格外疼。'),
  s('atk_g_9', '划水叉', 'attack', 'water', 'shuidu', 'green', 0, { mpCost: 3, power: 1.16 }, '叉鱼顺带练出的直捅，水里岸上都能使。'),
  s('atk_g_10', '甩笔点墨', 'attack', 'talisman', 'fanzhang', 'green', 0, { mpCost: 3, power: 1.16 }, '落第书生生气时甩出的墨点，专沾眼皮。'),
  s('atk_g_11', '短匕划弧', 'attack', 'sword', 'chijin', 'green', 0, { mpCost: 3, power: 1.18 }, '近身一划快收，市井泼皮都爱用。'),
  s('atk_g_12', '竹片抽手', 'attack', 'talisman', 'zhijia', 'green', 0, { mpCost: 3, power: 1.15 }, '细竹片抽手背，清脆响亮火辣辣。'),
  s('atk_g_13', '闷雷磕掌', 'attack', 'thunder', 'leizhuan', 'green', 0, { mpCost: 4, power: 1.18 }, '双掌拍响攒点雷气，吓唬野狼很顶事。'),
  s('atk_g_14', '阴沟戳脚', 'attack', 'ghost', 'shuidu', 'green', 0, { mpCost: 3, power: 1.17 }, '专门往脚面子底下戳，冷不丁摔个跟头。'),
];

const HEAVY_EXTRA = [
  // Red +3
  s('hvy_r_tianlu_crush', '天箓镇山印', 'heavy', 'talisman', 'fanzhang', 'red', 7, { mpCost: 32, cdTurns: 3, power: 2.75, extra: { stun: 1 } }, '虚空凝成旧天庭大印当头压下，震得对面喘不过气停手一回合。'),
  s('hvy_r_chijin_cleave', '裂岳重锋斩', 'heavy', 'sword', 'chijin', 'red', 7, { mpCost: 30, cdTurns: 3, power: 2.85, extra: { bleed: 3 } }, '积蓄炉火狠狠劈落，刀口撕裂三回合仍往外冒热血。'),
  s('hvy_r_leibu_lance', '雷部断界矛', 'heavy', 'thunder', 'leizhuan', 'red', 7, { mpCost: 34, cdTurns: 3, power: 2.8, extra: { stun: 1 } }, '聚紫电成古矛直射而出，贯穿护盾直击要害。'),
  // Orange +6
  s('hvy_o_pojun_impale', '破军凿阵枪', 'heavy', 'body', 'zhijia', 'orange', 5, { mpCost: 22, cdTurns: 2, power: 2.4, extra: { bleed: 2 } }, '扛盾直冲一枪凿穿敌阵，伤势难以收口。'),
  s('hvy_o_shigu_fang', '蚀骨毒浪击', 'heavy', 'water', 'shuidu', 'orange', 5, { mpCost: 23, cdTurns: 2, power: 2.28, extra: { poison: 3 } }, '掀翻一滩墨绿毒水扑向对手，寒毒钻骨三回合。'),
  s('hvy_o_kunlun_fall', '昆仑落雪剑', 'heavy', 'sword', 'fanzhang', 'orange', 5, { mpCost: 22, cdTurns: 2, power: 2.38, extra: { bleed: 2 } }, '雪白剑光自天际斜切而下，凌厉肃杀。'),
  s('hvy_o_hailuo_palm', '骸罗月霜印', 'heavy', 'ghost', 'shuidu', 'orange', 5, { mpCost: 24, cdTurns: 2, power: 2.32, extra: { poison: 2 } }, '凝蚀月盐霜成印拍中胸口，浑身血液发冷变慢。'),
  s('hvy_o_wanjun_drop', '万钧落雷锤', 'heavy', 'thunder', 'leizhuan', 'orange', 5, { mpCost: 25, cdTurns: 3, power: 2.46, extra: { stun: 1 } }, '雷光化锤从头顶狠砸，震得人站不稳脚。'),
  s('hvy_o_xuanlu_strike', '残机重符压', 'heavy', 'talisman', 'fanzhang', 'orange', 5, { mpCost: 22, cdTurns: 2, power: 2.34, extra: { shield: 26 } }, '祭出厚重符板拍击，顺便借反作用力凝出薄盾。'),
  // Purple +9
  s('hvy_p_1', '镇岳抡戟', 'heavy', 'body', 'zhijia', 'purple', 3, { mpCost: 16, cdTurns: 2, power: 2.08 }, '沉重长戟划出半圆砸落，力道凶猛。'),
  s('hvy_p_2', '赤砂重劈', 'heavy', 'sword', 'chijin', 'purple', 3, { mpCost: 16, cdTurns: 2, power: 2.06, extra: { bleed: 2 } }, '剑身滚烫劈开皮肉，留下难以止住的血口。'),
  s('hvy_p_3', '沉泽泥掌', 'heavy', 'water', 'shuidu', 'purple', 3, { mpCost: 17, cdTurns: 2, power: 1.98, extra: { poison: 2 } }, '浊水夹着淤泥拍来，寒毒渗入两回合。'),
  s('hvy_p_4', '紫电鞭梢', 'heavy', 'thunder', 'leizhuan', 'purple', 3, { mpCost: 18, cdTurns: 3, power: 2.12, extra: { stun: 1 } }, '长鞭甩出噼啪响雷，抽中后令人短暂僵直。'),
  s('hvy_p_5', '蓝布压名', 'heavy', 'ghost', 'fanzhang', 'purple', 3, { mpCost: 16, cdTurns: 2, power: 2.0, extra: { shield: 20 } }, '猛拍见证旧簿震慑心神，顺带立起护身薄光。'),
  s('hvy_p_6', '纸卒合围', 'heavy', 'body', 'zhijia', 'purple', 3, { mpCost: 18, cdTurns: 3, power: 1.85, extra: { summonPaper: 1 } }, '顺手晃出一张草人，多唤一名纸甲兵并肩扑上。'),
  s('hvy_p_7', '司时断脉斩', 'heavy', 'sword', 'fanzhang', 'purple', 3, { mpCost: 16, cdTurns: 2, power: 2.05, extra: { bleed: 1 } }, '掐着对手喘气换息的瞬间斩下，精准凌厉。'),
  s('hvy_p_8', '错印烈符', 'heavy', 'talisman', 'chijin', 'purple', 3, { mpCost: 17, cdTurns: 2, power: 2.04, extra: { bleed: 2 } }, '甩出一叠盖歪的烈火朱砂符，爆裂火光扑面。'),
  s('hvy_p_9', '鬼市闷棍', 'heavy', 'ghost', 'shuidu', 'purple', 3, { mpCost: 15, cdTurns: 2, power: 2.02, extra: { poison: 1 } }, '从阴影里横抽出去，又狠又闷。'),
  // Blue +12
  s('hvy_b_1', '裂石斩', 'heavy', 'sword', 'chijin', 'blue', 1, { mpCost: 12, cdTurns: 2, power: 1.82 }, '蓄力双手重劈，石板都能切出缝。'),
  s('hvy_b_2', '崩山拳', 'heavy', 'body', 'zhijia', 'blue', 1, { mpCost: 11, cdTurns: 2, power: 1.84 }, '全身力气拧到拳头上轰出，闷响沉重。'),
  s('hvy_b_3', '翻江掌', 'heavy', 'water', 'shuidu', 'blue', 1, { mpCost: 12, cdTurns: 2, power: 1.76, extra: { poison: 1 } }, '聚起一团冷水狠拍，带点阴湿寒气。'),
  s('hvy_b_4', '轰雷手', 'heavy', 'thunder', 'leizhuan', 'blue', 1, { mpCost: 13, cdTurns: 2, power: 1.86 }, '双掌合击炸出一团电花，近身震得耳鸣。'),
  s('hvy_b_5', '重符镇邪', 'heavy', 'talisman', 'fanzhang', 'blue', 1, { mpCost: 12, cdTurns: 2, power: 1.78, extra: { shield: 12 } }, '贴出一张厚黄重符，反震之余还能护住胸口。'),
  s('hvy_b_6', '冷爪扯筋', 'heavy', 'ghost', 'shuidu', 'blue', 1, { mpCost: 12, cdTurns: 2, power: 1.79, extra: { bleed: 1 } }, '五指成钩撕扯皮肉，伤口渗血一回合。'),
  s('hvy_b_7', '边关重刺', 'heavy', 'body', 'chijin', 'blue', 1, { mpCost: 11, cdTurns: 2, power: 1.85 }, '老兵合身扑刺，力道大得吓人。'),
  s('hvy_b_8', '碧水回旋斩', 'heavy', 'sword', 'shuidu', 'blue', 1, { mpCost: 12, cdTurns: 2, power: 1.8 }, '软剑甩出一圈寒弧，擦着腰腹划过。'),
  s('hvy_b_9', '竹竿横扫', 'heavy', 'body', 'zhijia', 'blue', 1, { mpCost: 11, cdTurns: 2, power: 1.81 }, '长兵抡满一圈横扫下盘，震得人发飘。'),
  s('hvy_b_10', '铜铃惊魂', 'heavy', 'talisman', 'leizhuan', 'blue', 1, { mpCost: 13, cdTurns: 3, power: 1.72, extra: { stun: 1 } }, '死命晃响铜铃震得对面一愣神。'),
  s('hvy_b_11', '画符爆火', 'heavy', 'talisman', 'chijin', 'blue', 1, { mpCost: 12, cdTurns: 2, power: 1.83 }, '甩出三张连成串的火纸，轰然炸响。'),
  s('hvy_b_12', '抄簿砸角', 'heavy', 'ghost', 'fanzhang', 'blue', 1, { mpCost: 11, cdTurns: 2, power: 1.8 }, '拿厚重的包角硬册斜砸肩窝，酸疼半天。'),
  // Green +15
  s('hvy_g_1', '抡柴斧', 'heavy', 'body', 'chijin', 'green', 0, { mpCost: 8, cdTurns: 2, power: 1.56 }, '双手高举狠狠劈下，架势笨重却疼。'),
  s('hvy_g_2', '重踢门脚', 'heavy', 'body', 'zhijia', 'green', 0, { mpCost: 7, cdTurns: 2, power: 1.58 }, '照着膝盖正面一记猛踹，倒退三步。'),
  s('hvy_g_3', '猛泼冷水', 'heavy', 'water', 'shuidu', 'green', 0, { mpCost: 8, cdTurns: 2, power: 1.52 }, '半桶凉水迎面泼过去，冻得人哆嗦。'),
  s('hvy_g_4', '木棒砸肩', 'heavy', 'body', 'fanzhang', 'green', 0, { mpCost: 7, cdTurns: 2, power: 1.55 }, '挑准肩头死命敲下去，砸出青块。'),
  s('hvy_g_5', '双拳合捶', 'heavy', 'body', 'chijin', 'green', 0, { mpCost: 8, cdTurns: 2, power: 1.57 }, '双拳攥紧砸向胸口，声音闷响。'),
  s('hvy_g_6', '粗剑劈瓜', 'heavy', 'sword', 'chijin', 'green', 0, { mpCost: 8, cdTurns: 2, power: 1.58 }, '直来直去当头一剑，全靠手腕子狠劲。'),
  s('hvy_g_7', '爆竹吓虎', 'heavy', 'talisman', 'leizhuan', 'green', 0, { mpCost: 9, cdTurns: 2, power: 1.54 }, '点一根土爆竹扔到脚边，劈啪作响。'),
  s('hvy_g_8', '渔叉猛捅', 'heavy', 'water', 'shuidu', 'green', 0, { mpCost: 8, cdTurns: 2, power: 1.56 }, '借着身子前冲猛扎过去，力气颇足。'),
  s('hvy_g_9', '拍砖头', 'heavy', 'body', 'zhijia', 'green', 0, { mpCost: 7, cdTurns: 2, power: 1.6 }, '顺手抄起半截青砖照头拍下，朴实无华。'),
  s('hvy_g_10', '烟锅敲顶', 'heavy', 'talisman', 'fanzhang', 'green', 0, { mpCost: 8, cdTurns: 2, power: 1.55 }, '铜烟锅甩起来咚的一声，震得眼冒金星。'),
  s('hvy_g_11', '野狗扑咬', 'heavy', 'ghost', 'shuidu', 'green', 0, { mpCost: 8, cdTurns: 2, power: 1.54 }, '压低身子狠扑上去乱抓，难看却顶事。'),
  s('hvy_g_12', '粗电击', 'heavy', 'thunder', 'leizhuan', 'green', 0, { mpCost: 9, cdTurns: 2, power: 1.58 }, '攒半天劲甩出噼啪火星，麻人半瞬。'),
  s('hvy_g_13', '斜刀砍树', 'heavy', 'sword', 'chijin', 'green', 0, { mpCost: 8, cdTurns: 2, power: 1.57 }, '砍柴练出来的斜劈，劲大招沉。'),
  s('hvy_g_14', '甩铁链', 'heavy', 'body', 'zhijia', 'green', 0, { mpCost: 8, cdTurns: 2, power: 1.55 }, '抓着旧铁链抡过去，抽人火辣辣。'),
  s('hvy_g_15', '撒石灰粉', 'heavy', 'talisman', 'shuidu', 'green', 0, { mpCost: 7, cdTurns: 2, power: 1.5 }, '江湖下三滥老招数，糊人一脸白灰。'),
];

const MOVEMENT_EXTRA = [
  // Red +3
  s('mov_r_silu_shift', '司箓移位术', 'movement', 'talisman', 'fanzhang', 'red', 7, { mpCost: 22, cdTurns: 2, power: 1.25, extra: { shield: 68, heal: 36 } }, '挪开旧名册上的一行墨迹，人已凭空退到三丈外，气血顺带回稳。'),
  s('mov_r_lujie_walk', '八域踏空步', 'movement', 'sword', 'chijin', 'red', 7, { mpCost: 20, cdTurns: 2, power: 1.42, extra: { shield: 58 } }, '借异域裂隙错身掠影，躲开重击的同时顺手斩出一剑。'),
  s('mov_r_xuangui_shell', '玄龟不动身', 'movement', 'body', 'zhijia', 'red', 7, { mpCost: 22, cdTurns: 3, power: 1.15, extra: { shield: 96, heal: 42 } }, '气机凝成厚重龟甲罩住周身，站着不动硬吃重拳也不晃。'),
  // Orange +6
  s('mov_o_leishan', '紫霄闪身步', 'movement', 'thunder', 'leizhuan', 'orange', 5, { mpCost: 16, cdTurns: 2, power: 1.26, extra: { shield: 44 } }, '化作细电瞬移半丈，残影还留在原地挨打。'),
  s('mov_o_cangming', '沧溟化浪身', 'movement', 'water', 'shuidu', 'orange', 5, { mpCost: 17, cdTurns: 2, power: 1.1, extra: { shield: 50, heal: 28 } }, '身形像潮水般滑开，卸力回气两不耽误。'),
  s('mov_o_jianying', '鹤影流云步', 'movement', 'sword', 'fanzhang', 'orange', 5, { mpCost: 15, cdTurns: 2, power: 1.24, extra: { shield: 42 } }, '昆仑轻身秘法，踩着风声掠过敌锋反刺一剑。'),
  s('mov_o_yougui', '蚀月潜影', 'movement', 'ghost', 'shuidu', 'orange', 5, { mpCost: 16, cdTurns: 2, power: 1.18, extra: { shield: 46, heal: 22 } }, '借冷月霜雾隐去身形半息，顺便把气喘匀。'),
  s('mov_o_tiebi', '铁壁回身步', 'movement', 'body', 'zhijia', 'orange', 5, { mpCost: 16, cdTurns: 2, power: 1.12, extra: { shield: 64 } }, '厚甲错步立起铁墙，稳稳架开正面重击。'),
  s('mov_o_canlou', '司时退半息', 'movement', 'talisman', 'fanzhang', 'orange', 5, { mpCost: 15, cdTurns: 2, power: 1.2, extra: { shield: 48, heal: 20 } }, '踩准节拍往后撤半步，恰好避开对手最猛的锋芒。'),
  // Purple +9
  s('mov_p_1', '踏焰掠步', 'movement', 'sword', 'chijin', 'purple', 3, { mpCost: 13, cdTurns: 2, power: 1.16, extra: { shield: 30 } }, '鞋底带出火星急冲侧身，回手撩一剑。'),
  s('mov_p_2', '潜泽滑步', 'movement', 'water', 'shuidu', 'purple', 3, { mpCost: 13, cdTurns: 2, power: 1.0, extra: { shield: 34, heal: 18 } }, '脚下如踩湿泥贴地滑出，回口水灵稳血。'),
  s('mov_p_3', '惊电折步', 'movement', 'thunder', 'leizhuan', 'purple', 3, { mpCost: 14, cdTurns: 2, power: 1.15, extra: { shield: 28 } }, '借电弧猛折方向，叫对手扑个空。'),
  s('mov_p_4', '翻页遁影', 'movement', 'ghost', 'fanzhang', 'purple', 3, { mpCost: 13, cdTurns: 2, power: 1.06, extra: { shield: 36 } }, '袖中甩出纸页遮眼，人已换了站位。'),
  s('mov_p_5', '纸替换位', 'movement', 'body', 'zhijia', 'purple', 3, { mpCost: 12, cdTurns: 2, power: 0.98, extra: { shield: 38 } }, '丢出草人挡在身前，顺势退开两步。'),
  s('mov_p_6', '鬼市穿巷', 'movement', 'talisman', 'shuidu', 'purple', 3, { mpCost: 12, cdTurns: 2, power: 1.12, extra: { shield: 30 } }, '专钻死角与窄缝的溜人步法，极难锁住。'),
  s('mov_p_7', '星图挪移', 'movement', 'talisman', 'fanzhang', 'purple', 3, { mpCost: 13, cdTurns: 2, power: 1.08, extra: { shield: 34, heal: 14 } }, '照星位踩七步护住心脉，气血稳步回升。'),
  s('mov_p_8', '军阵横撤', 'movement', 'body', 'chijin', 'purple', 3, { mpCost: 12, cdTurns: 2, power: 1.14, extra: { shield: 34 } }, '边关老卒避骑兵的滑步，稳当可靠。'),
  s('mov_p_9', '定波浮身', 'movement', 'water', 'fanzhang', 'purple', 3, { mpCost: 13, cdTurns: 2, power: 1.02, extra: { shield: 36, heal: 18 } }, '借水韵卸去外力，顺手补一口气。'),
  // Blue +12
  s('mov_b_1', '游鱼身', 'movement', 'water', 'shuidu', 'blue', 1, { mpCost: 9, cdTurns: 2, power: 0.96, extra: { shield: 22 } }, '滑溜得像泥鳅，近身抓都抓不住。'),
  s('mov_b_2', '碎步换肩', 'movement', 'body', 'zhijia', 'blue', 1, { mpCost: 8, cdTurns: 2, power: 0.95, extra: { shield: 24 } }, '武馆常练的侧闪卸肩，挡拳顺手。'),
  s('mov_b_3', '柳絮随风', 'movement', 'sword', 'fanzhang', 'blue', 1, { mpCost: 9, cdTurns: 2, power: 1.02, extra: { shield: 20 } }, '借对手拳风飘开半尺，顺手反划一下。'),
  s('mov_b_4', '小电闪', 'movement', 'thunder', 'leizhuan', 'blue', 1, { mpCost: 10, cdTurns: 2, power: 1.0, extra: { shield: 20 } }, '脚底噼啪炸开一粒电花往前窜。'),
  s('mov_b_5', '黄符障眼', 'movement', 'talisman', 'zhijia', 'blue', 1, { mpCost: 9, cdTurns: 2, power: 0.94, extra: { shield: 24 } }, '抛张黄符冒股白烟，借烟挪位。'),
  s('mov_b_6', '冷影退步', 'movement', 'ghost', 'fanzhang', 'blue', 1, { mpCost: 9, cdTurns: 2, power: 0.98, extra: { shield: 22 } }, '黑山学徒学来的轻盈退步，悄没声息。'),
  s('mov_b_7', '云步回澜', 'movement', 'water', 'fanzhang', 'blue', 1, { mpCost: 10, cdTurns: 3, power: 0.88, extra: { shield: 22, heal: 12 } }, '旋身卸力兼回气，挺适合拉扯。'),
  s('mov_b_8', '赤步冲锋', 'movement', 'sword', 'chijin', 'blue', 1, { mpCost: 9, cdTurns: 2, power: 1.05, extra: { shield: 18 } }, '急扑半步硬抢先手，攻大于守。'),
  s('mov_b_9', '滚地卸力', 'movement', 'body', 'zhijia', 'blue', 1, { mpCost: 8, cdTurns: 2, power: 0.92, extra: { shield: 25 } }, '顺势在地上翻个滚，少吃大半闷棍。'),
  s('mov_b_10', '舟行避浪', 'movement', 'water', 'shuidu', 'blue', 1, { mpCost: 9, cdTurns: 2, power: 0.96, extra: { shield: 22 } }, '船工在晃悠甲板上站稳的本事，下盘稳极。'),
  s('mov_b_11', '画圆护步', 'movement', 'talisman', 'fanzhang', 'blue', 1, { mpCost: 9, cdTurns: 2, power: 0.94, extra: { shield: 24 } }, '脚尖踩个小圈聚气护身。'),
  s('mov_b_12', '夜雀跳墙', 'movement', 'ghost', 'chijin', 'blue', 1, { mpCost: 9, cdTurns: 2, power: 1.0, extra: { shield: 20 } }, '飞贼惯用的蹿跳步，灵活多变。'),
  // Green +15
  s('mov_g_1', '往后跳一步', 'movement', 'body', 'zhijia', 'green', 0, { mpCost: 6, cdTurns: 2, power: 0.8, extra: { shield: 12 } }, '见势不妙赶紧退后，先保住小命。'),
  s('mov_g_2', '侧身躲拳', 'movement', 'body', 'fanzhang', 'green', 0, { mpCost: 5, cdTurns: 2, power: 0.82, extra: { shield: 13 } }, '缩脖子侧肩让开正脸。'),
  s('mov_g_3', '打滑滑步', 'movement', 'water', 'shuidu', 'green', 0, { mpCost: 6, cdTurns: 2, power: 0.8, extra: { shield: 12 } }, '借着湿泥鞋底哧溜滑开。'),
  s('mov_g_4', '小跑绕圈', 'movement', 'body', 'chijin', 'green', 0, { mpCost: 5, cdTurns: 2, power: 0.84, extra: { shield: 11 } }, '围绕对手小跑喘气，顺手踢一脚。'),
  s('mov_g_5', '蹲身架臂', 'movement', 'body', 'zhijia', 'green', 0, { mpCost: 5, cdTurns: 2, power: 0.78, extra: { shield: 15 } }, '双臂抱头蹲低身子，硬扛一下。'),
  s('mov_g_6', '撒灰退避', 'movement', 'talisman', 'shuidu', 'green', 0, { mpCost: 6, cdTurns: 2, power: 0.82, extra: { shield: 12 } }, '踢起一把土灰趁乱后撤。'),
  s('mov_g_7', '跳草垛', 'movement', 'body', 'chijin', 'green', 0, { mpCost: 6, cdTurns: 2, power: 0.82, extra: { shield: 12 } }, '乡间追打时练出的蹿跳本事。'),
  s('mov_g_8', '贴墙缩肩', 'movement', 'ghost', 'fanzhang', 'green', 0, { mpCost: 6, cdTurns: 2, power: 0.79, extra: { shield: 14 } }, '背靠硬地缩成一团防偷袭。'),
  s('mov_g_9', '甩袍障目', 'movement', 'talisman', 'fanzhang', 'green', 0, { mpCost: 6, cdTurns: 2, power: 0.8, extra: { shield: 13 } }, '把宽大衣襟猛地一撩挡住视线。'),
  s('mov_g_10', '踩水退', 'movement', 'water', 'shuidu', 'green', 0, { mpCost: 6, cdTurns: 2, power: 0.8, extra: { shield: 13 } }, '蹚水往后倒退，不摔跤就行。'),
  s('mov_g_11', '电惊跳', 'movement', 'thunder', 'leizhuan', 'green', 0, { mpCost: 7, cdTurns: 2, power: 0.85, extra: { shield: 12 } }, '像被雷吓着似的一激灵蹦出老远。'),
  s('mov_g_12', '歪身躲刀', 'movement', 'sword', 'chijin', 'green', 0, { mpCost: 6, cdTurns: 2, power: 0.84, extra: { shield: 12 } }, '狼狈歪腰避开锋尖，顺手刺一剑。'),
  s('mov_g_13', '抱树兜圈', 'movement', 'body', 'zhijia', 'green', 0, { mpCost: 5, cdTurns: 2, power: 0.78, extra: { shield: 14 } }, '借着地形跟人绕来绕去耗力气。'),
  s('mov_g_14', '纸扇掩面', 'movement', 'talisman', 'fanzhang', 'green', 0, { mpCost: 6, cdTurns: 2, power: 0.79, extra: { shield: 13 } }, '摇起破扇子晃眼，偷空喘口气。'),
  s('mov_g_15', '低头窜', 'movement', 'ghost', 'shuidu', 'green', 0, { mpCost: 6, cdTurns: 2, power: 0.82, extra: { shield: 12 } }, '猫着腰从空当钻过去，省事有效。'),
];

const ULTIMATE_EXTRA = [
  // Red +3
  s('ult_r_silu_wipe', '司箓删名劫', 'ultimate', 'talisman', 'fanzhang', 'red', 8, { mpCost: 48, cdTurns: 4, power: 3.9, extra: { stun: 1, debtCost: 1 } }, '撕下旧天庭花名册一角猛拍过去，震慑三魂并强行撕碎护体，代价是自身多压一层债印。'),
  s('ult_r_chijin_burn', '赤烬焚九州', 'ultimate', 'sword', 'chijin', 'red', 8, { mpCost: 44, cdTurns: 4, power: 4.05, extra: { bleed: 4 } }, '聚起古道三百炉余火斩出横贯天际的一剑，火口四回合无法愈合。'),
  s('ult_r_bayu_chaos', '八域乱拼阵', 'ultimate', 'thunder', 'leizhuan', 'red', 8, { mpCost: 46, cdTurns: 4, power: 3.75, extra: { summonPaper: 2, poison: 3, stun: 1 } }, '强引八域残气同落：纸卒起阵、水毒漫身、紫雷定敌，乱得叫人绝望。'),
  // Orange +6
  s('ult_o_wanjun_sky', '万钧天雷狱', 'ultimate', 'thunder', 'leizhuan', 'orange', 6, { mpCost: 38, cdTurns: 4, power: 3.4, extra: { stun: 1 } }, '四面紫雷合拢成牢，硬生生把对手劈停在原地。'),
  s('ult_o_sanya_flood', '三押沉渊潮', 'ultimate', 'water', 'shuidu', 'orange', 6, { mpCost: 36, cdTurns: 4, power: 3.25, extra: { poison: 4 } }, '展开三押龙宫全契，黑水毒潮漫过全身四回合不散。'),
  s('ult_o_jianlu_rain', '剑炉万剑雨', 'ultimate', 'sword', 'chijin', 'orange', 6, { mpCost: 36, cdTurns: 4, power: 3.38, extra: { bleed: 3 } }, '倾倒昆仑剑炉百柄残剑如暴雨倾泻，满身血口。'),
  s('ult_o_xuanjia_charge', '玄甲破军冲', 'ultimate', 'body', 'zhijia', 'orange', 6, { mpCost: 34, cdTurns: 4, power: 3.18, extra: { shield: 85, summonPaper: 2 } }, '披重甲唤纸兵列阵冲锋，护体暴涨并碾碎防线。'),
  s('ult_o_liufa_mirror', '见证六法照', 'ultimate', 'ghost', 'fanzhang', 'orange', 6, { mpCost: 36, cdTurns: 4, power: 3.28, extra: { shield: 72, heal: 40 } }, '亮开黑山见证冷镜，强袭对手的同时厚护周身回气。'),
  s('ult_o_shiyue_end', '蚀月沉霜夜', 'ultimate', 'ghost', 'shuidu', 'orange', 6, { mpCost: 35, cdTurns: 4, power: 3.32, extra: { bleed: 2, poison: 3 } }, '月盐寒雾笼罩全场，冻裂皮肉且毒气入骨。'),
  // Purple +8
  s('ult_p_1', '辽东百纸阵', 'ultimate', 'body', 'zhijia', 'purple', 4, { mpCost: 28, cdTurns: 4, power: 2.52, extra: { summonPaper: 2 } }, '一口气抖出两具浸油草人甲兵，替你围殴挡刀。'),
  s('ult_p_2', '沉印升堂令', 'ultimate', 'water', 'shuidu', 'purple', 4, { mpCost: 29, cdTurns: 4, power: 2.68, extra: { poison: 3 } }, '拍下泥胎官印，寒毒泽水淹没脚踝三回合。'),
  s('ult_p_3', '残漏绝息斩', 'ultimate', 'sword', 'fanzhang', 'purple', 4, { mpCost: 28, cdTurns: 4, power: 2.74, extra: { bleed: 2 } }, '掐死对手破绽斩出绝杀一剑，干净利落。'),
  s('ult_p_4', '错印连爆', 'ultimate', 'talisman', 'chijin', 'purple', 4, { mpCost: 30, cdTurns: 4, power: 2.78, extra: { bleed: 2 } }, '一口气甩出九张朱砂错印符，轰隆隆连环炸开。'),
  s('ult_p_5', '守阙雷墙', 'ultimate', 'thunder', 'leizhuan', 'purple', 4, { mpCost: 30, cdTurns: 5, power: 2.62, extra: { stun: 1, shield: 36 } }, '雷光筑墙逼停来敌，同时替自己添一层雷盾。'),
  s('ult_p_6', '蓝布终审', 'ultimate', 'ghost', 'fanzhang', 'purple', 4, { mpCost: 28, cdTurns: 4, power: 2.64, extra: { shield: 45, heal: 24 } }, '啪的一声合上蓝布旧簿，震退对手并稳住气海。'),
  s('ult_p_7', '余火焚炉', 'ultimate', 'sword', 'chijin', 'purple', 4, { mpCost: 29, cdTurns: 4, power: 2.76, extra: { bleed: 3 } }, '掀翻整炉热烬剑气迎头砸下，烈焰噬肉。'),
  s('ult_p_8', '定波怒潮', 'ultimate', 'water', 'shuidu', 'purple', 4, { mpCost: 28, cdTurns: 4, power: 2.66, extra: { poison: 2, heal: 22 } }, '掀动大浪席卷全场，顺便吞回一口清凉水元。'),
  // Blue +12
  s('ult_b_1', '连环三斩', 'ultimate', 'sword', 'chijin', 'blue', 2, { mpCost: 22, cdTurns: 4, power: 2.32, extra: { bleed: 1 } }, '铆足劲头连挥三剑，一剑比一剑狠。'),
  s('ult_b_2', '千斤坠砸', 'ultimate', 'body', 'zhijia', 'blue', 2, { mpCost: 20, cdTurns: 4, power: 2.36 }, '凌空跃起照着头顶猛砸，地砖都要震裂。'),
  s('ult_b_3', '急涌水漩', 'ultimate', 'water', 'shuidu', 'blue', 2, { mpCost: 22, cdTurns: 4, power: 2.24, extra: { poison: 2 } }, '搅起一团浑水漩涡把人卷得七荤八素。'),
  s('ult_b_4', '轰天响雷', 'ultimate', 'thunder', 'leizhuan', 'blue', 2, { mpCost: 24, cdTurns: 4, power: 2.34, extra: { stun: 1 } }, '憋足电劲拍出闷雷，震得对面半瞬发愣。'),
  s('ult_b_5', '叠符炸炉', 'ultimate', 'talisman', 'chijin', 'blue', 2, { mpCost: 23, cdTurns: 4, power: 2.3 }, '五张火符绑在一块点着扔出去，声势吓人。'),
  s('ult_b_6', '纸卒围殴', 'ultimate', 'body', 'zhijia', 'blue', 2, { mpCost: 22, cdTurns: 4, power: 1.95, extra: { summonPaper: 1 } }, '扎个粗糙草人兵扔出去，能帮着挡上一两拳。'),
  s('ult_b_7', '阴风绕柱', 'ultimate', 'ghost', 'fanzhang', 'blue', 2, { mpCost: 22, cdTurns: 4, power: 2.22, extra: { shield: 28 } }, '借冷风兜住周身护体，顺势反抽一掌。'),
  s('ult_b_8', '碧波双龙', 'ultimate', 'water', 'fanzhang', 'blue', 2, { mpCost: 23, cdTurns: 4, power: 2.2, extra: { heal: 22 } }, '双道水柱冲出并顺带润回些许气血。'),
  s('ult_b_9', '外门剑阵', 'ultimate', 'sword', 'fanzhang', 'blue', 2, { mpCost: 22, cdTurns: 4, power: 2.28, extra: { shield: 22 } }, '正经外门合练的起手剑阵，攻守兼备。'),
  s('ult_b_10', '铜钟震耳', 'ultimate', 'talisman', 'leizhuan', 'blue', 2, { mpCost: 24, cdTurns: 4, power: 2.26, extra: { stun: 1 } }, '催动灵力猛撞大铜铃，震得脑仁嗡嗡响。'),
  s('ult_b_11', '镖头绝命刀', 'ultimate', 'sword', 'chijin', 'blue', 2, { mpCost: 21, cdTurns: 4, power: 2.35, extra: { bleed: 2 } }, '老镖头压箱底的拼命一刀，见血才收。'),
  s('ult_b_12', '黑山拍簿', 'ultimate', 'ghost', 'shuidu', 'blue', 2, { mpCost: 22, cdTurns: 4, power: 2.26, extra: { poison: 2 } }, '兜头扔出沾满湿泥的旧册，寒气渗体。'),
  // Green +15
  s('ult_g_1', '乱拳打死老师傅', 'ultimate', 'body', 'chijin', 'green', 0, { mpCost: 14, cdTurns: 4, power: 1.92 }, '不管章法抡起王八拳拼命捶一顿。'),
  s('ult_g_2', '抱腿死摔', 'ultimate', 'body', 'zhijia', 'green', 0, { mpCost: 13, cdTurns: 4, power: 1.95 }, '猛扑下去抱紧大腿把人甩翻在地。'),
  s('ult_g_3', '一桶冰水灌顶', 'ultimate', 'water', 'shuidu', 'green', 0, { mpCost: 14, cdTurns: 4, power: 1.88 }, '端起凉水缸子兜头浇下去。'),
  s('ult_g_4', '拼命直捅', 'ultimate', 'sword', 'chijin', 'green', 0, { mpCost: 14, cdTurns: 4, power: 1.96 }, '牙关一咬向前猛捅，赢了赚面子。'),
  s('ult_g_5', '全把碎符撒出去', 'ultimate', 'talisman', 'chijin', 'green', 0, { mpCost: 15, cdTurns: 4, power: 1.94 }, '把兜里攒着的所有便宜火符全砸出去。'),
  s('ult_g_6', '头槌硬撞', 'ultimate', 'body', 'zhijia', 'green', 0, { mpCost: 12, cdTurns: 4, power: 1.98 }, '闭上眼拿脑门顶上去，两边都懵。'),
  s('ult_g_7', '猛敲铜锣', 'ultimate', 'talisman', 'leizhuan', 'green', 0, { mpCost: 15, cdTurns: 4, power: 1.86 }, '贴耳敲响破铜锣，吓得对方直捂头。'),
  s('ult_g_8', '甩泥巴坨', 'ultimate', 'water', 'shuidu', 'green', 0, { mpCost: 13, cdTurns: 4, power: 1.88 }, '抠两把黑臭泥巴狠狠糊对面脸上。'),
  s('ult_g_9', '举板凳砸', 'ultimate', 'body', 'zhijia', 'green', 0, { mpCost: 13, cdTurns: 4, power: 1.94 }, '抄起茶摊长板凳抡圆了拍过去。'),
  s('ult_g_10', '乱舞树枝', 'ultimate', 'sword', 'fanzhang', 'green', 0, { mpCost: 14, cdTurns: 4, power: 1.9 }, '折根大树枝胡乱抽打，气势挺凶。'),
  s('ult_g_11', '急火燎衣', 'ultimate', 'talisman', 'chijin', 'green', 0, { mpCost: 15, cdTurns: 4, power: 1.93 }, '甩出火折子引燃干燥草束往前丢。'),
  s('ult_g_12', '大嗓门吼人', 'ultimate', 'ghost', 'fanzhang', 'green', 0, { mpCost: 13, cdTurns: 4, power: 1.85 }, '贴脸扯开嗓子嚎一嗓子震慑胆气。'),
  s('ult_g_13', '铁锅盖拍', 'ultimate', 'body', 'zhijia', 'green', 0, { mpCost: 13, cdTurns: 4, power: 1.92 }, '厨房借来的厚铁锅盖拍下去咣当响。'),
  s('ult_g_14', '窜电摸掌', 'ultimate', 'thunder', 'leizhuan', 'green', 0, { mpCost: 16, cdTurns: 4, power: 1.96 }, '浑身使劲挤出最大一团静电扑拍过去。'),
  s('ult_g_15', '踢翻火盆', 'ultimate', 'sword', 'chijin', 'green', 0, { mpCost: 14, cdTurns: 4, power: 1.95 }, '一脚踹翻炭盆，火星碎炭扑了满身。'),
];

const PASSIVE_EXTRA = [
  // Red +2 (total 4 red passives)
  passive('pas_r_silu_jing', '无主司箓总诀', 'talisman', 'fanzhang', 'red', 4, 9, 1.48,
    { hp: 180, mp: 160, atk: 32, def: 28, hpPct: 0.42, mpPct: 0.48, atkPct: 0.44, defPct: 0.42, crit: 0.08 },
    '据称拼凑自旧天庭主殿残壁的绝世心法，可一路直修至登仙圆满。', { anyRootMin: 12 }),
  passive('pas_r_bayu_jue', '八域混元功', 'body', 'zhijia', 'red', 4, 9, 1.45,
    { hp: 220, mp: 120, atk: 28, def: 34, hpPct: 0.48, defPct: 0.46, atkPct: 0.38, crit: 0.07 },
    '博采九州与八路旧部之长揉为一炉，气血如海，可直通登仙。', { anyRootMin: 10 }),

  // Orange +5 (total 8 orange passives)
  passive('pas_o_wanjun_xin', '万钧雷霆典', 'thunder', 'leizhuan', 'orange', 3, 8, 1.34,
    { mp: 110, atk: 24, atkPct: 0.36, mpPct: 0.36, crit: 0.06 },
    '雷部残印上抄下来的高阶心法，能顺利修至渡劫后期。', { root: 'thunder', min: 6 }),
  passive('pas_o_shigu_jing', '山海蚀骨篇', 'water', 'shuidu', 'orange', 3, 8, 1.32,
    { hp: 120, mp: 90, atk: 22, hpPct: 0.32, atkPct: 0.34, crit: 0.06 },
    '集山海毒瘴寒气淬炼脏腑，气机毒辣绵长，可修至渡劫后期。'),
  passive('pas_o_xuanjia_gong', '玄甲镇岳功', 'body', 'zhijia', 'orange', 3, 8, 1.32,
    { hp: 160, def: 26, hpPct: 0.4, defPct: 0.4 },
    '硬功心法的上乘极品，练成后皮骨胜铁，直抵渡劫后期。'),
  passive('pas_o_liufa_ce', '见证六法经', 'ghost', 'fanzhang', 'orange', 3, 8, 1.33,
    { hp: 130, mp: 100, def: 22, hpPct: 0.32, mpPct: 0.32, defPct: 0.34 },
    '黑山酒馆掌簿人代代私传的六法内经，稳如磐石，直达渡劫后期。'),
  passive('pas_o_shiyue_jue', '蚀月寒元诀', 'sword', 'chijin', 'orange', 3, 8, 1.33,
    { atk: 26, spd: 8, atkPct: 0.38, crit: 0.07 },
    '融合古道冷月与残火两气的奇功，锋锐异常，可至渡劫后期。'),

  // Purple +8 (total 12 purple passives)
  passive('pas_p_1', '辽东守关诀', 'body', 'zhijia', 'purple', 2, 6, 1.22, { hp: 90, def: 16, hpPct: 0.24, defPct: 0.24 }, '边关老将传下的养气厚功，可稳步修到化神后期。'),
  passive('pas_p_2', '沉印养水经', 'water', 'shuidu', 'purple', 2, 6, 1.21, { mp: 75, hp: 70, mpPct: 0.24, hpPct: 0.18 }, '泽底水修常修的柔韧心法，上限化神后期。'),
  passive('pas_p_3', '残漏调息法', 'talisman', 'fanzhang', 'purple', 2, 6, 1.22, { mp: 80, spd: 6, mpPct: 0.26, crit: 0.04 }, '钦天监内门秘传吐纳术，上限化神后期。'),
  passive('pas_p_4', '鬼市聚财功', 'ghost', 'fanzhang', 'purple', 2, 6, 1.2, { atk: 14, mp: 65, atkPct: 0.2, lootMul: 1.08 }, '断指掌柜顺手整理出来的杂学心法，上限化神后期。'),
  passive('pas_p_5', '赤烬燃铁诀', 'sword', 'chijin', 'purple', 2, 6, 1.23, { atk: 18, atkPct: 0.26, crit: 0.05 }, '辽东剑炉炉主心法，修成后剑意炽烈，上限化神后期。'),
  passive('pas_p_6', '南天守阶经', 'thunder', 'leizhuan', 'purple', 2, 6, 1.22, { atk: 16, def: 14, atkPct: 0.22, defPct: 0.2 }, '旧天兵巡守南天门时磨出来的基础正功，上限化神后期。'),
  passive('pas_p_7', '青竹定波诀', 'water', 'fanzhang', 'purple', 2, 6, 1.2, { hp: 80, mp: 70, hpPct: 0.2, mpPct: 0.22 }, '气海稳妥绵长，极少走火入魔，上限化神后期。'),
  passive('pas_p_8', '纸甲扎魂法', 'ghost', 'zhijia', 'purple', 2, 6, 1.21, { hp: 85, def: 14, mp: 55, defPct: 0.22 }, '能以自身微末真元养住草人魂魄，上限化神后期。'),

  // Blue +11 (total 16 blue passives)
  passive('pas_b_1', '运河行舟气', 'water', 'shuidu', 'blue', 1, 4, 1.13, { hp: 55, mp: 35, hpPct: 0.12, mpPct: 0.12 }, '船帮长老总结的水性导引术，最高可修到元婴后期。'),
  passive('pas_b_2', '边关硬骨操', 'body', 'zhijia', 'blue', 1, 4, 1.13, { hp: 65, def: 10, hpPct: 0.14, defPct: 0.12 }, '军营里熬炼筋骨的扎实套路，最高可至元婴后期。'),
  passive('pas_b_3', '庙口静心经', 'talisman', 'fanzhang', 'blue', 1, 4, 1.12, { mp: 45, def: 6, mpPct: 0.14 }, '画符先生用来稳住手抖的口诀，最高可至元婴后期。'),
  passive('pas_b_4', '抄簿安神法', 'ghost', 'fanzhang', 'blue', 1, 4, 1.12, { mp: 42, hp: 40, defPct: 0.1 }, '见证盟学徒抄书不犯困的小窍门，最高元婴后期。'),
  passive('pas_b_5', '青锋磨意诀', 'sword', 'chijin', 'blue', 1, 4, 1.14, { atk: 11, atkPct: 0.14, crit: 0.03 }, '散修剑客常买的入门剑意册，最高元婴后期。'),
  passive('pas_b_6', '小雷纹心法', 'thunder', 'leizhuan', 'blue', 1, 4, 1.14, { atk: 10, mp: 32, atkPct: 0.13 }, '雷纹养脉法的简化本，最高元婴后期。'),
  passive('pas_b_7', '粗纸扎气诀', 'body', 'zhijia', 'blue', 1, 4, 1.12, { hp: 60, def: 9, defPct: 0.12 }, '扎纸匠边扎纸边吐纳的野法子，最高元婴后期。'),
  passive('pas_b_8', '碧水清气篇', 'water', 'fanzhang', 'blue', 1, 4, 1.13, { hp: 50, mp: 40, hpPct: 0.1, mpPct: 0.12 }, '清润平稳的入门水修功法，最高元婴后期。'),
  passive('pas_b_9', '外门巡夜功', 'ghost', 'zhijia', 'blue', 1, 4, 1.12, { hp: 58, def: 8, spd: 3 }, '各派外门夜班弟子常练的提神内功，最高元婴后期。'),
  passive('pas_b_10', '赤砂暖脉法', 'sword', 'chijin', 'blue', 1, 4, 1.13, { atk: 10, hp: 45, atkPct: 0.12 }, '泡过赤砂温汤后配的练气口诀，最高元婴后期。'),
  passive('pas_b_11', '小八卦吐纳', 'talisman', 'leizhuan', 'blue', 1, 4, 1.13, { mp: 44, crit: 0.03, mpPct: 0.12 }, '照着简易八卦图调息，最高元婴后期。'),

  // Green +14 (total 20 green passives)
  passive('pas_g_1', '粗浅数息法', 'body', 'fanzhang', 'green', 0, 2, 1.06, { hp: 28, def: 3 }, '最便宜的数呼吸口诀，最多勉强修到结晶后期。'),
  passive('pas_g_2', '庄稼汉练气', 'body', 'zhijia', 'green', 0, 2, 1.07, { hp: 34, def: 4 }, '下地干活顺便沉气，最高结晶后期。'),
  passive('pas_g_3', '打坐省饭诀', 'talisman', 'fanzhang', 'green', 0, 2, 1.06, { hp: 24, mp: 18 }, '其实不能真辟谷，也就少咽两口唾沫，最高结晶后期。'),
  passive('pas_g_4', '小溪引气', 'water', 'shuidu', 'green', 0, 2, 1.07, { mp: 22, hp: 22 }, '对着河水瞎比划，凑合能沾点湿凉气，最高结晶后期。'),
  passive('pas_g_5', '敲铁养腕', 'sword', 'chijin', 'green', 0, 2, 1.07, { atk: 5, hp: 20 }, '打铁顺手练的力气诀，最高结晶后期。'),
  passive('pas_g_6', '粗麻防风功', 'body', 'zhijia', 'green', 0, 2, 1.06, { hp: 30, def: 4 }, '老汉冬天躲风窝总结的缩气法，最高结晶后期。'),
  passive('pas_g_7', '观星眨眼诀', 'talisman', 'fanzhang', 'green', 0, 2, 1.06, { mp: 20, spd: 2 }, '仰头盯星星盯酸眼，勉强养点神，最高结晶后期。'),
  passive('pas_g_8', '雷雨听声法', 'thunder', 'leizhuan', 'green', 0, 2, 1.07, { atk: 4, mp: 18 }, '打雷天蹲屋檐下瞎哼哼，最高结晶后期。'),
  passive('pas_g_9', '烧火养手功', 'sword', 'chijin', 'green', 0, 2, 1.07, { atk: 5, def: 2 }, '灶房拉风箱练出来的热掌底子，最高结晶后期。'),
  passive('pas_g_10', '摸黑走路诀', 'ghost', 'fanzhang', 'green', 0, 2, 1.06, { spd: 3, def: 3 }, '省灯油练出来的黑地耳目，最高结晶后期。'),
  passive('pas_g_11', '画圈糊符气', 'talisman', 'zhijia', 'green', 0, 2, 1.06, { mp: 20, def: 2 }, '照猫画虎画符攒的微弱灵息，最高结晶后期。'),
  passive('pas_g_12', '渔船晃腰功', 'water', 'shuidu', 'green', 0, 2, 1.06, { hp: 28, spd: 2 }, '船上练出来的下盘稳劲，最高结晶后期。'),
  passive('pas_g_13', '背柴壮背法', 'body', 'zhijia', 'green', 0, 2, 1.07, { hp: 32, atk: 4 }, '实实在在的苦力活，练久了肩背厚实，最高结晶后期。'),
  passive('pas_g_14', '读经不打盹', 'ghost', 'fanzhang', 'green', 0, 2, 1.06, { mp: 22, hp: 18 }, '破庙小沙弥传下来的土办法，最高结晶后期。'),
];

export const V20_EXTRA_SKILLS = [
  ...ATTACK_EXTRA,
  ...HEAVY_EXTRA,
  ...MOVEMENT_EXTRA,
  ...ULTIMATE_EXTRA,
  ...PASSIVE_EXTRA,
];

// Sanity tag reference check so linters see TAGS/ROOTS are used gracefully
void TAGS;
void ROOTS;
