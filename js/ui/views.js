import {
  REGIONS,
  ROOTS,
  ORIGINS,
  INNATE_FATES,
  SECTS,
  BREAKTHROUGH_FATES,
  REALMS,
  REALM_PORTRAIT_TIERS,
  getPortraitTierForPlayer,
  getRegionSite,
} from '../data/world.js';
import {
  ITEMS,
  SKILLS,
  GEAR_SETS,
  RARITY_ORDER,
  RARITY_META,
  getRaritySourceHint,
  getGearSetById,
  getItemById,
  getSkillById,
} from '../data/items-skills.js';
import {
  BUILD_TAGS,
  HERB_SEEDS,
  ALCHEMY_RECIPES,
  getAffixById,
  getSynergyById,
  getSeedById,
} from '../data/affixes.js';
import {
  getDateLabel,
  getRealmLabel,
  getBiguStatus,
  getPillToxicityInfo,
  computeDerivedStats,
  computeCombatPowerProfile,
  computeActiveSynergies,
  computeActiveGearSets,
  computeInnateFateSynergies,
  listSaveSlots,
  saveGame,
  loadGame,
  deleteSaveSlot,
  exportSaveCode,
  importSaveCode,
  useItem,
  equipSkill,
  equipArtifact,
  getItemQty,
  GEAR_SLOTS,
  GEAR_SLOT_LABEL,
  checkSkillAptitude,
} from '../engine/state.js';
import {
  triggerExplore,
  exploreSite,
  selectSite,
  executeMissionAtSite,
  resolveEncounterAction,
  eatHotMeal,
  estimateFoodDaysAvailable,
  getTravelPlan,
  travelToRegion,
  restAndRecover,
  resolveEventChoice,
  getMarketStock,
  buyMarketItem,
  sellMarketItem,
  getResourceAcquireGuide,
  getTradeQuote,
  getEarnJobs,
  doEarnJob,
  buyRegionalTradeGood,
  sellAtStall,
  joinSect,
  leaveSect,
  acceptSectMission,
  abandonSectMission,
  getSectMissionGuide,
  turnInSectMission,
  buySectShopItem,
  clearDebtAtHeishan,
  advanceMonth,
  ENDGAME_ENDINGS,
  triggerEndgameEnding,
  MISSION_TIER_META,
  getScaledMissionPreview,
  getSectStipend,
  resolveMissionChoice,
  submitMissionItemFromBag,
} from '../engine/world-sim.js';
import {
  SECT_TALENT_TIERS,
  evaluateSectTalent,
  takeSectTalentExam,
  canTakeSectTalentExam,
} from '../engine/sect-talent.js';
import {
  getBreakthroughInfo,
  getMeditationOptions,
  meditate,
  attemptBreakthrough,
  chooseBreakthroughFate,
} from '../engine/breakthrough.js';
import {
  isPlayerAtCave,
  getCaveRecallCost,
  teleportToCaveByTalisman,
  teleportToCaveByArt,
  comprehendCaveRecallArt,
  getCaveArrayInfo,
  getCaveAcquireOptions,
  acquireCave,
  unlockCavePlot,
  buyCaveFurnace,
  upgradeCaveArray,
  plantHerb,
  harvestPlot,
  brewRecipe,
  comprehendSkill,
} from '../engine/cave.js';
import {
  getAvailableCases,
  acceptCase,
  getActiveCaseStep,
  advanceActiveCase,
  closeActiveCase,
} from '../engine/cases.js';
import {
  NPC_ACTIONS,
  MENTOR_ACTIONS,
  COMPANION_ACTIONS,
  getMentorStatus,
  getCompanionStatus,
  performNpcAction,
} from '../engine/npc-social.js';
import {
  getAvailableMortalJobs,
  getMortalOmenStatus,
  doMortalJob,
  tryStudyManualToAscend,
  useRecommendTokenToAscend,
  restAsMortal,
} from '../engine/mortal.js';
import { openAuctionModal } from './auction-view.js';
import { MAIN_STORY_CHAPTERS } from '../data/storyline.js';
import { getMainStoryStatus, advanceMainStoryStep, getRegionBossInfo } from '../engine/storyline.js';
import { getActiveSecretRealm, maybeTriggerWorldCrisis, resolveWorldCrisis, enterSecretRealm } from '../engine/crisis.js';

export const TABS = [
  { id: 'map', label: '舆图' },
  { id: 'cave', label: '洞府' },
  { id: 'character', label: '人物' },
  { id: 'sect', label: '宗门' },
  { id: 'rumor', label: '传闻' },
];

const RARITY_LABEL = {
  green: '凡品',
  blue: '良品',
  purple: '珍品',
  orange: '稀世',
  red: '绝品',
};

const SLOT_LABEL = {
  attack: '普攻',
  heavy: '神通',
  movement: '身法',
  ultimate: '绝技',
  passive: '心法',
};

const CATEGORY_LABEL = {
  food: '口粮辟谷',
  pill: '丹药',
  breakthrough: '破境丹',
  trade: '商货',
  material: '材料',
  artifact: '法宝',
  curio: '杂物',
  seed: '灵草籽',
};

const CATEGORY_ORDER = ['food', 'pill', 'breakthrough', 'trade', 'material', 'seed', 'artifact', 'curio'];

const RUMOR_FILTERS = [
  { id: 'all', label: '全部' },
  { id: 'me', label: '我' },
  { id: 'npc', label: '人物' },
  { id: 'world', label: '天下' },
  { id: 'combat', label: '战斗' },
];

let rumorFilter = 'all';
let caveSubTab = 'cultivate';
let alchemyMode = 'gentle';
let comprehendSkillId = null;
let comprehendLockId = null;
let comprehendPayMode = 'shards';
let sectSubTab = 'missions';
let sectShopCat = 'all';
let sectShopQtyId = null;

function renderQtyPickerHtml({ prefix, id, unitPrice, unitLabel, maxQty, initQty = 1, mode = 'buy', actionVerb = '买下' }) {
  const safeMax = Math.max(1, Math.floor(Number(maxQty) || 1));
  const curQty = Math.max(1, Math.min(safeMax, Math.floor(Number(initQty) || 1)));
  const total = curQty * Number(unitPrice || 0);
  const presets = [];
  if (mode === 'buy') {
    if (safeMax >= 5) presets.push(`<button type="button" class="qty-preset" data-qty-set="5">×5</button>`);
    if (safeMax >= 10) presets.push(`<button type="button" class="qty-preset" data-qty-set="10">×10</button>`);
    presets.push(`<button type="button" class="qty-preset" data-qty-set="${safeMax}">最大(${safeMax})</button>`);
  } else {
    if (safeMax >= 4) presets.push(`<button type="button" class="qty-preset" data-qty-set="${Math.floor(safeMax / 2)}">半数</button>`);
    presets.push(`<button type="button" class="qty-preset" data-qty-set="${safeMax}">全卖(${safeMax})</button>`);
  }
  return `
    <div class="qty-picker" data-testid="${esc(prefix)}-qty-picker-${esc(id)}">
      <div class="qty-top">
        <div class="qty-stepper">
          <button type="button" class="qty-step-btn" data-qty-dec aria-label="减少">-</button>
          <input type="number" inputmode="numeric" class="qty-input num" min="1" max="${safeMax}" value="${curQty}" data-testid="${esc(prefix)}-qty-input-${esc(id)}" data-qty-input />
          <button type="button" class="qty-step-btn" data-qty-inc aria-label="增加">+</button>
        </div>
        <div class="qty-presets">${presets.join('')}</div>
      </div>
      <div class="qty-footer">
        <span class="qty-total num" data-qty-total>共 ${total}${esc(unitLabel)}</span>
        <div class="qty-actions">
          <button type="button" class="btn btn-sm btn-ghost" data-qty-close>收起</button>
          <button type="button" class="btn btn-sm btn-primary" data-testid="${esc(prefix)}-qty-confirm-${esc(id)}" data-qty-confirm>${esc(actionVerb)} ${curQty} 份</button>
        </div>
      </div>
    </div>
  `;
}

function bindQtyPicker(container, { unitPrice, unitLabel, maxQty, actionVerb, onConfirm, onClose }) {
  if (!container) return;
  const safeMax = Math.max(1, Math.floor(Number(maxQty) || 1));
  const input = container.querySelector('[data-qty-input]');
  const totalEl = container.querySelector('[data-qty-total]');
  const confirmBtn = container.querySelector('[data-qty-confirm]');
  const clampQty = (raw) => {
    const n = Math.floor(Number(raw) || 0);
    return Math.max(1, Math.min(safeMax, n || 1));
  };
  let curQty = input ? clampQty(input.value) : 1;
  const syncUI = (writeInput = true) => {
    if (writeInput && input) input.value = String(curQty);
    if (totalEl) totalEl.textContent = `共 ${curQty * Number(unitPrice || 0)}${unitLabel}`;
    if (confirmBtn) confirmBtn.textContent = `${actionVerb} ${curQty} 份`;
  };
  if (input) {
    input.addEventListener('input', () => {
      const raw = input.value.trim();
      if (raw === '') return;
      curQty = clampQty(raw);
      syncUI(false);
    });
    input.addEventListener('blur', () => {
      curQty = clampQty(input.value);
      syncUI(true);
    });
  }
  const decBtn = container.querySelector('[data-qty-dec]');
  if (decBtn) decBtn.addEventListener('click', () => { curQty = Math.max(1, curQty - 1); syncUI(true); });
  const incBtn = container.querySelector('[data-qty-inc]');
  if (incBtn) incBtn.addEventListener('click', () => { curQty = Math.min(safeMax, curQty + 1); syncUI(true); });
  container.querySelectorAll('[data-qty-set]').forEach((btn) => {
    btn.addEventListener('click', () => {
      curQty = clampQty(btn.getAttribute('data-qty-set'));
      syncUI(true);
    });
  });
  if (confirmBtn) {
    confirmBtn.addEventListener('click', () => {
      curQty = input ? clampQty(input.value) : curQty;
      onConfirm(curQty);
    });
  }
  const closeBtn = container.querySelector('[data-qty-close]');
  if (closeBtn) closeBtn.addEventListener('click', () => onClose());
}

function tagMeta(tagId) {
  if (!tagId || tagId === 'general') return { name: '通用', color: '#5E564C' };
  const tag = BUILD_TAGS.find((row) => row.id === tagId);
  return tag ? { name: tag.name, color: tag.color } : { name: '词条', color: '#5E564C' };
}

function affixChipsHtml(skillId, player) {
  const map = player && player.skillAffixes && typeof player.skillAffixes === 'object'
    ? player.skillAffixes
    : {};
  const ids = Array.isArray(map[skillId]) ? map[skillId] : [];
  return ids.map((affixId) => {
    const affix = getAffixById(affixId);
    if (!affix) return '';
    const color = tagMeta(affix.tag).color;
    return `<span class="affix-chip" style="border-color:${esc(color)};color:${esc(color)};" title="${esc(affix.desc || '')}">${esc(affix.name)}</span>`;
  }).filter(Boolean).join('');
}

function esc(value) {
  return String(value === undefined || value === null ? '' : value).replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]),
  );
}

function toast(ctx, msg) {
  if (ctx && typeof ctx.toast === 'function' && msg) ctx.toast(String(msg));
}

function commit(ctx, msg) {
  if (ctx && typeof ctx.render === 'function') ctx.render();
  if (ctx && typeof ctx.save === 'function') ctx.save();
  toast(ctx, msg);
}

function commitKeepModal(ctx, msg) {
  if (ctx && typeof ctx.render === 'function') ctx.render();
  if (ctx && typeof ctx.save === 'function') ctx.save();
  toast(ctx, msg);
}

export function openBagModal(ctx, initialCat = 'all') {
  const ui = { cat: initialCat || 'all' };
  const tabs = [
    { id: 'all', label: '全部' },
    { id: 'food', label: '口粮辟谷' },
    { id: 'pill', label: '丹药' },
    { id: 'artifact', label: '法宝' },
    { id: 'trade', label: '商货' },
    { id: 'other', label: '材料杂物' },
  ];
  ctx.openModal({
    title: '随身包裹',
    testid: 'bag-modal',
    onMount(body, api) {
      const state = ctx.getState();
      if (!state || !state.player) return;
      const player = state.player;
      const regionId = player.regionId;
      const inventory = (Array.isArray(player.inventory) ? player.inventory : [])
        .filter((row) => row && row.qty > 0)
        .map((row) => ({ item: getItemById(row.id), qty: Number(row.qty) || 0 }))
        .filter((row) => Boolean(row.item));

      const filtered = inventory.filter(({ item }) => {
        if (ui.cat === 'all') return true;
        if (ui.cat === 'other') return ['material', 'curio', 'seed', 'breakthrough', 'consumable'].includes(item.category);
        return item.category === ui.cat;
      });

      const tabsHtml = tabs.map((t) => (
        `<button type="button" class="bag-tab${ui.cat === t.id ? ' active' : ''}" data-testid="bag-tab-${t.id}" data-bag-cat="${t.id}">${t.label}</button>`
      )).join('');

      const rowsHtml = filtered.length > 0
        ? filtered.map(({ item, qty }) => {
          const extras = [];
          if (item.satiety) extras.push(`饱腹+${item.satiety}`);
          if (item.biguDays) extras.push(`辟谷+${item.biguDays}天`);
          if (item.healHp) extras.push(`血+${item.healHp}`);
          if (item.healMp) extras.push(`灵+${item.healMp}`);
          if (item.addExp) extras.push(`修为+${item.addExp}`);
          if (item.category === 'trade') {
            const q = getTradeQuote(item.id, regionId);
            if (q) extras.push(`本地收${q.sellHere}文 · 去${q.bestRegionName}卖${q.bestPrice}文`);
          }
          let btns = '';
          if (item.usable && item.category !== 'breakthrough') {
            const useLbl = item.learnCaveRecall ? '研读' : (item.category === 'food' ? '食用' : '服用');
            btns += `<button type="button" class="btn btn-primary btn-sm" data-testid="bag-use-${esc(item.id)}" data-bag-use="${esc(item.id)}">${useLbl}</button>`;
          }
          if (item.category === 'artifact') {
            const slotKey = item.gearSlot || 'talisman';
            btns += `<button type="button" class="btn btn-sm" data-bag-eq="${esc(item.id)}" data-bag-slot="${esc(slotKey)}">装至${esc(GEAR_SLOT_LABEL[slotKey] || '法宝')}位</button>`;
          }
          return `
            <div class="bag-item-row" data-testid="bag-row-${esc(item.id)}">
              <div style="display:flex;gap:8px;align-items:flex-start;min-width:0;flex:1;">
                <img class="item-img" src="${esc(item.icon)}" alt="${esc(item.name)}" style="width:40px;height:40px;flex:0 0 auto;border:1px solid var(--line);" />
                <div style="min-width:0;">
                  <div class="row-title">${esc(item.name)} <span class="${rarityClass(item.rarity)} small">${rarityLabel(item.rarity)}</span> <span class="num small muted">×${qty}</span></div>
                  <div class="row-sub">${esc(extras.length ? extras.join(' · ') : (item.desc || ''))}</div>
                </div>
              </div>
              <div class="bag-item-actions">${btns || '<span class="small muted">材料</span>'}</div>
            </div>
          `;
        }).join('')
        : '<div class="muted small" style="padding:12px 0;">这一类里空空如也。</div>';

      body.innerHTML = `
        <div class="small muted" style="margin-bottom:8px;">灵钱 <b class="num">${Number(player.money) || 0}</b>文 · 碎箓 <b class="num">${Number(player.shards) || 0}</b>片 · 共 ${inventory.length} 种物件</div>
        <div class="bag-tabs" data-testid="bag-tabs">${tabsHtml}</div>
        <div class="ledger" data-testid="bag-list">${rowsHtml}</div>
      `;

      body.querySelectorAll('[data-bag-cat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          ui.cat = btn.getAttribute('data-bag-cat') || 'all';
          api.refresh();
        });
      });

      body.querySelectorAll('[data-bag-use]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = useItem(state, btn.getAttribute('data-bag-use'));
          if (res && res.ok) {
            commitKeepModal(ctx, res.msg);
            api.refresh();
          } else {
            toast(ctx, (res && res.msg) || '眼下用不了。');
          }
        });
      });

      body.querySelectorAll('[data-bag-eq]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = equipArtifact(state, btn.getAttribute('data-bag-eq'), btn.getAttribute('data-bag-slot'));
          if (res && res.ok) {
            commitKeepModal(ctx, res.msg);
            api.refresh();
          } else {
            toast(ctx, (res && res.msg) || '装备没换上。');
          }
        });
      });
    },
  });
}

export function openQuickRecoverModal(ctx, kind = 'hp') {
  const titleMap = { hp: '快捷补血', mp: '快捷回灵', satiety: '快捷进食', exp: '快捷提修为' };
  ctx.openModal({
    title: titleMap[kind] || '快捷补给',
    testid: 'recover-modal',
    onMount(body, api) {
      const state = ctx.getState();
      if (!state || !state.player) return;
      const player = state.player;
      const derived = computeDerivedStats(state);
      const region = getRegion(player.regionId);
      const bigu = getBiguStatus(player);
      const curSat = player.satiety !== undefined ? Math.round(Number(player.satiety)) : 85;
      const biguDays = Math.max(0, Math.round(Number(player.biguDays) || 0));

      let summaryHtml = '';
      if (kind === 'hp') {
        const pct = derived.hpMax > 0 ? Math.min(100, Math.round((Number(player.hp) || 0) / derived.hpMax * 100)) : 0;
        summaryHtml = `
          <div class="progress-line"><span>当前气血</span><span class="num">${player.hp} / ${derived.hpMax}</span></div>
          <div class="bar"><div class="bar-fill hp" style="width:${pct}%"></div></div>
        `;
      } else if (kind === 'mp') {
        const pct = derived.mpMax > 0 ? Math.min(100, Math.round((Number(player.mp) || 0) / derived.mpMax * 100)) : 0;
        summaryHtml = `
          <div class="progress-line"><span>当前灵力</span><span class="num">${player.mp} / ${derived.mpMax}</span></div>
          <div class="bar"><div class="bar-fill mp" style="width:${pct}%"></div></div>
        `;
      } else if (kind === 'exp') {
        const bt = getBreakthroughInfo(state);
        const tox = getPillToxicityInfo(player);
        const pct = bt.hasNext && bt.needExp > 0 ? Math.min(100, Math.round((bt.curExp / bt.needExp) * 100)) : 100;
        const rightText = bt.hasNext ? `${bt.curExp} / ${bt.needExp}` : '已至尽头';
        const effText = tox.blocked ? '已闭脉（暂不可吞丹）' : `${Math.round(tox.expMul * 100)}%`;
        const toxBarCls = tox.val >= 70 ? 'hp' : (tox.val >= 40 ? 'exp' : 'mp');
        summaryHtml = `
          <div class="progress-line"><span>当前修为（${esc(bt.currentRealmLabel)}）</span><span class="num">${esc(rightText)}</span></div>
          <div class="bar"><div class="bar-fill exp" style="width:${pct}%"></div></div>
          <div class="progress-line" style="margin-top:8px;"><span>丹毒（${esc(tox.label)} · 药效 ${esc(effText)}）</span><span class="num">${tox.val} / 100</span></div>
          <div class="bar"><div class="bar-fill ${toxBarCls}" style="width:${Math.min(100, tox.val)}%"></div></div>
        `;
      } else {
        summaryHtml = `
          <div class="progress-line"><span>当前饱腹（${esc(bigu.label)}${biguDays > 0 ? ` · 辟谷${biguDays}天` : ''}）</span><span class="num">${curSat} / 100</span></div>
          <div class="bar"><div class="bar-fill ${curSat < 25 && biguDays <= 0 ? 'hp' : 'mp'}" style="width:${Math.min(100, curSat)}%"></div></div>
        `;
      }

      const inventory = (Array.isArray(player.inventory) ? player.inventory : [])
        .filter((row) => row && row.qty > 0)
        .map((row) => ({ item: getItemById(row.id), qty: Number(row.qty) || 0 }))
        .filter(({ item }) => {
          if (!item || !item.usable || item.category === 'breakthrough') return false;
          if (kind === 'hp') return Number(item.healHp) > 0 || Number(item.healHpPct) > 0 || Boolean(item.cureInjury);
          if (kind === 'mp') return Number(item.healMp) > 0 || Number(item.healMpPct) > 0;
          if (kind === 'exp') return Number(item.addExp) > 0 || Number(item.clearToxicity) > 0;
          return Number(item.satiety) > 0 || Number(item.biguDays) > 0;
        });

      const listHtml = inventory.length > 0
        ? inventory.map(({ item, qty }) => {
          const eff = [];
          if (item.addExp) eff.push(`修为+${item.addExp}`);
          if (item.toxicityAdd) eff.push(`丹毒+${item.toxicityAdd}`);
          if (item.clearToxicity) eff.push(`排毒-${item.clearToxicity}`);
          if (item.satiety) eff.push(`饱腹+${item.satiety}`);
          if (item.biguDays) eff.push(`辟谷+${item.biguDays}天`);
          if (item.healHp || item.healHpPct) {
            const parts = [];
            if (item.healHp) parts.push(`${item.healHp}`);
            if (item.healHpPct) parts.push(`${Math.round(Number(item.healHpPct) * 100)}%气血`);
            eff.push(`气血+${parts.join('+')}`);
          }
          if (item.healMp || item.healMpPct) {
            const parts = [];
            if (item.healMp) parts.push(`${item.healMp}`);
            if (item.healMpPct) parts.push(`${Math.round(Number(item.healMpPct) * 100)}%灵力`);
            eff.push(`灵力+${parts.join('+')}`);
          }
          if (item.cureInjury) eff.push('愈重伤');
          if (item.cleanse) eff.push('驱负面');
          return `
            <div class="bag-item-row" data-testid="recover-item-${esc(item.id)}">
              <div style="display:flex;gap:8px;align-items:center;min-width:0;flex:1;">
                <img class="item-img" src="${esc(item.icon)}" alt="${esc(item.name)}" style="width:36px;height:36px;flex:0 0 auto;border:1px solid var(--line);" />
                <div style="min-width:0;">
                  <div class="row-title">${esc(item.name)} <span class="small muted num">×${qty}</span></div>
                  <div class="row-sub">${esc(eff.join(' · '))}</div>
                </div>
              </div>
              <button type="button" class="btn btn-primary btn-sm" data-testid="recover-use-${esc(item.id)}" data-rec-use="${esc(item.id)}">用1份</button>
            </div>
          `;
        }).join('')
        : '<div class="muted small" style="padding:10px 0;">背囊里没有对应的补给物品了。</div>';

      const caveBtnHtml = kind === 'exp'
        ? '<div class="btn-row" style="margin-top:10px;"><button type="button" class="btn btn-block" data-testid="recover-goto-cave">去闭关修炼</button></div>'
        : '';
      const mealBtnHtml = kind === 'satiety' && !bigu.isFasting
        ? `<div class="btn-row" style="margin-top:10px;"><button type="button" class="btn btn-block" data-testid="recover-eat-meal">${Number(player.money) >= 12 ? '在摊上吃碗热面（12文 · 饱腹+55 / 血+10%）' : '去庙口领碗稀粥（免费 · 1天）'}</button></div>`
        : '';
      const shopBtnHtml = region.hasMarket
        ? '<div class="btn-row" style="margin-top:8px;"><button type="button" class="btn btn-ghost btn-block" data-testid="recover-goto-market">去坊市买补给</button></div>'
        : '';

      body.innerHTML = `
        <div class="recover-summary">${summaryHtml}</div>
        <div class="ledger" data-testid="recover-list">${listHtml}</div>
        ${caveBtnHtml}
        ${mealBtnHtml}
        ${shopBtnHtml}
      `;

      body.querySelectorAll('[data-rec-use]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = useItem(state, btn.getAttribute('data-rec-use'));
          if (res && res.ok) {
            commitKeepModal(ctx, res.msg);
            api.refresh();
          } else {
            toast(ctx, (res && res.msg) || '眼下用不上。');
          }
        });
      });

      const caveBtn = body.querySelector('[data-testid="recover-goto-cave"]');
      if (caveBtn) {
        caveBtn.addEventListener('click', () => {
          api.close();
          if (typeof ctx.jumpToCave === 'function') ctx.jumpToCave();
        });
      }

      const mealBtn = body.querySelector('[data-testid="recover-eat-meal"]');
      if (mealBtn) {
        mealBtn.addEventListener('click', () => {
          const res = eatHotMeal(state);
          if (res && res.ok) {
            commitKeepModal(ctx, res.msg);
            api.refresh();
          } else {
            toast(ctx, (res && res.msg) || '吃不下了。');
          }
        });
      }

      const marketBtn = body.querySelector('[data-testid="recover-goto-market"]');
      if (marketBtn) {
        marketBtn.addEventListener('click', () => {
          api.close();
          openMarketModal(ctx);
        });
      }
    },
  });
}

function openShortageModal(ctx, spec) {
  if (!ctx || typeof ctx.openModal !== 'function' || !spec) return;
  const list = Array.isArray(spec.missing) ? spec.missing : [];
  ctx.openModal({
    title: spec.title || '材料不足',
    testid: 'shortage-modal',
    onMount(body, api) {
      const state = ctx.getState();
      if (!state || !state.player) return;
      const player = state.player;
      const money = Number(player.money) || 0;

      const evaluated = list.map((entry) => {
        const kind = entry.kind || 'item';
        const need = Math.max(1, Number(entry.need) || 1);
        const have = kind === 'money'
          ? money
          : (kind === 'shards' ? (Number(player.shards) || 0) : getItemQty(state, entry.id));
        const short = Math.max(0, need - have);
        const guide = getResourceAcquireGuide(state, kind === 'item' ? entry.id : kind);
        return {
          ...entry,
          kind,
          need,
          have,
          short,
          name: entry.name || guide.name,
          guide,
        };
      });

      const allReady = evaluated.every((row) => row.short <= 0);
      const rowsHtml = evaluated.map((row) => {
        const { guide } = row;
        const statusHtml = row.short <= 0
          ? '<span class="small primary">已补齐</span>'
          : `<span class="small cinnabar">还缺 ${row.short}</span>`;
        let actionHtml = '';
        if (row.short > 0) {
          if (guide.canQuickBuyHere) {
            const onePrice = guide.unitPrice;
            const buyAllQty = Math.min(row.short, Math.max(1, Number(guide.stockLeft) || row.short));
            const allPrice = onePrice * buyAllQty;
            actionHtml += `<div class="small primary" style="margin-top:4px;">本地【${esc(guide.marketName)}】有售 · 单价 ${onePrice} 文 · 余货 ${Number(guide.stockLeft) || 0}</div>`;
            actionHtml += '<div class="btn-row" style="margin-top:6px;">';
            actionHtml += `<button type="button" class="btn btn-sm btn-primary" data-testid="shortage-buy-one-${esc(row.id)}" data-sbuy-id="${esc(row.id)}" data-sbuy-qty="1" ${money >= onePrice ? '' : 'disabled'}>买1份（${onePrice}文）</button>`;
            if (buyAllQty > 1) {
              actionHtml += `<button type="button" class="btn btn-sm btn-primary" data-testid="shortage-buy-all-${esc(row.id)}" data-sbuy-id="${esc(row.id)}" data-sbuy-qty="${buyAllQty}" ${money >= allPrice ? '' : 'disabled'}>${buyAllQty < row.short ? `买余货${buyAllQty}份` : `一键补齐${buyAllQty}份`}（${allPrice}文）</button>`;
            }
            actionHtml += '</div>';
          } else {
            if (guide.reasonIfNoBuy) {
              actionHtml += `<div class="small cinnabar" style="margin-top:4px;">${esc(guide.reasonIfNoBuy)}</div>`;
            }
            if (row.kind === 'money') {
              actionHtml += '<div class="btn-row" style="margin-top:6px;"><button type="button" class="btn btn-sm btn-primary" data-testid="shortage-goto-earn">去营生赚银</button></div>';
            } else if (guide.buyRegionId) {
              const dest = getRegion(guide.buyRegionId);
              actionHtml += `<div class="btn-row" style="margin-top:6px;"><button type="button" class="btn btn-sm btn-primary" data-testid="shortage-travel-${esc(guide.buyRegionId)}" data-stravel="${esc(guide.buyRegionId)}">赶路去${esc(dest.shortName)}坊市</button></div>`;
            }
          }
          if (Array.isArray(guide.sources) && guide.sources.length > 0) {
            actionHtml += `
              <div class="shortage-sources">
                <div class="small muted">获取途径：</div>
                <ul>${guide.sources.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
              </div>
            `;
          }
        }
        return `
          <div class="shortage-card" data-testid="shortage-row-${esc(row.id)}">
            <div class="shortage-head">
              <span class="row-title">${esc(row.name)} <span class="num small muted">现有 ${row.have} / 需 ${row.need}</span></span>
              ${statusHtml}
            </div>
            ${actionHtml}
          </div>
        `;
      }).join('');

      const execBtnHtml = allReady
        ? (typeof spec.onReady === 'function'
          ? `<div class="btn-row" style="margin-top:12px;"><button type="button" class="btn btn-primary btn-block" data-testid="shortage-execute">材料已齐 · 立即${esc(spec.actionLabel || '继续')}</button></div>`
          : '<div class="btn-row" style="margin-top:12px;"><button type="button" class="btn btn-primary btn-block" data-testid="shortage-close">材料已齐 · 返回</button></div>')
        : '<div class="btn-row" style="margin-top:12px;"><button type="button" class="btn btn-ghost btn-block" data-testid="shortage-close">先去备齐</button></div>';

      body.innerHTML = `
        ${spec.subtitle ? `<div class="muted small" style="margin-bottom:8px;">${esc(spec.subtitle)}</div>` : ''}
        <div class="small muted" style="margin-bottom:8px;">手上灵钱 <b class="num">${money}</b>文 · 碎箓 <b class="num">${Number(player.shards) || 0}</b>片</div>
        <div data-testid="shortage-list">${rowsHtml}</div>
        ${execBtnHtml}
      `;

      body.querySelectorAll('[data-sbuy-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const itemId = btn.getAttribute('data-sbuy-id');
          const qty = Number(btn.getAttribute('data-sbuy-qty')) || 1;
          const res = buyMarketItem(state, itemId, qty);
          if (res && res.ok) {
            commitKeepModal(ctx, res.msg);
            api.refresh();
          } else {
            toast(ctx, (res && res.msg) || '没买成。');
          }
        });
      });

      const earnBtn = body.querySelector('[data-testid="shortage-goto-earn"]');
      if (earnBtn) {
        earnBtn.addEventListener('click', () => {
          api.close();
          openEarnMoneyModal(ctx);
        });
      }

      body.querySelectorAll('[data-stravel]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const reg = getRegion(btn.getAttribute('data-stravel'));
          api.close();
          openTravelModal(ctx, reg);
        });
      });

      const execBtn = body.querySelector('[data-testid="shortage-execute"]');
      if (execBtn) {
        execBtn.addEventListener('click', () => {
          api.close();
          spec.onReady();
        });
      }

      const closeBtn = body.querySelector('[data-testid="shortage-close"]');
      if (closeBtn) closeBtn.addEventListener('click', () => api.close());
    },
  });
}

function openEarnMoneyModal(ctx) {
  const ui = { tab: 'jobs', qtyKey: null };
  ctx.openModal({
    title: '营生赚银',
    testid: 'earn-modal',
    onMount(body, api) {
      const state = ctx.getState();
      if (!state || !state.player) return;
      const player = state.player;
      const region = getRegion(player.regionId);
      const money = Number(player.money) || 0;

      const tabsHtml = `
        <div class="earn-tabs" data-testid="earn-tabs">
          <button type="button" class="earn-tab${ui.tab === 'jobs' ? ' active' : ''}" data-testid="earn-tab-jobs" data-earn-tab="jobs">稳定营生</button>
          <button type="button" class="earn-tab${ui.tab === 'trade' ? ' active' : ''}" data-testid="earn-tab-trade" data-earn-tab="trade">跨州跑商</button>
          <button type="button" class="earn-tab${ui.tab === 'stall' ? ' active' : ''}" data-testid="earn-tab-stall" data-earn-tab="stall">摆摊变现</button>
        </div>
      `;

      let panelHtml = '';
      if (ui.tab === 'jobs') {
        const jobs = getEarnJobs(state);
        const doneThisMonth = jobs.length > 0 ? (Number(jobs[0].doneThisMonth) || 0) : Math.max(0, Math.floor(Number(state.world && state.world.earnJobsThisMonth) || 0));
        const payScalePct = jobs.length > 0 ? Math.round((Number(jobs[0].payScale) || 1) * 100) : (doneThisMonth < 2 ? 100 : (doneThisMonth < 4 ? 65 : 35));
        panelHtml = `
          <div class="muted small" style="margin-bottom:6px;">收入稳定不看脸。凡人做短工，引气后能接高薪私活；但每月零活有限，做多了报酬会递减。</div>
          <div class="tox-box${payScalePct < 100 ? ' warn' : ''}" data-testid="earn-quota-bar">
            <span>本月零活已做 <b class="num">${doneThisMonth}</b> 单</span>
            <span class="num">当前报酬倍率 ${payScalePct}%</span>
          </div>
          <div class="meditate-grid" data-testid="earn-jobs-list">
            ${jobs.map((job) => `
              <div class="meditate-card${job.available ? '' : ' disabled'}" data-testid="earn-job-${esc(job.id)}">
                <div class="med-top">
                  <span class="med-name">${esc(job.name)}</span>
                  <span class="med-exp num">${job.payMin}–${job.payMax} 文</span>
                </div>
                <div class="med-meta">${job.days}天${job.hpCost ? ` · 耗血${job.hpCost}` : ''}${job.mpCost ? ` · 耗灵${job.mpCost}` : ''} · ${esc(job.bonusNote || '')}${job.quotaNote ? ` · ${esc(job.quotaNote)}` : ''}</div>
                <div class="med-desc">${esc(job.desc)}</div>
                ${!job.available && job.reason ? `<div class="small cinnabar" style="margin-top:4px;">${esc(job.reason)}</div>` : ''}
                <div class="btn-row" style="margin-top:6px;">
                  <button type="button" class="btn btn-sm ${job.available ? 'btn-primary' : 'btn-ghost'}" data-testid="earn-do-${esc(job.id)}" data-earn-do="${esc(job.id)}" ${job.available ? '' : 'disabled'}>接这单</button>
                </div>
              </div>
            `).join('')}
          </div>
        `;
      } else if (ui.tab === 'trade') {
        const allTrades = ['trade_silk', 'trade_iron', 'trade_tea', 'trade_mineral'];
        const buyRows = allTrades
          .map((id) => getTradeQuote(id, region.id))
          .filter((q) => q && q.isOrigin);
        const ownedTrades = allTrades
          .map((id) => ({ quote: getTradeQuote(id, region.id), qty: getItemQty(state, id) }))
          .filter((row) => row.quote && row.qty > 0);
        panelHtml = `
          <div class="muted small" style="margin-bottom:8px;">产地买货，运到外州高价卖出赚差价。在「舆图」点击州名就能带货赶路。</div>
          <h3 class="modal-section">${esc(region.shortName)}产地进货</h3>
          <div class="ledger">
            ${buyRows.length > 0 ? buyRows.map((q) => {
              const maxBuy = Math.max(1, Math.min(99, Math.floor(money / q.buyPrice)));
              const pickerOpen = ui.qtyKey === `tbuy:${q.item.id}` && money >= q.buyPrice;
              return `
              <div class="qty-row-wrap">
                <div class="bag-item-row">
                  <div style="min-width:0;flex:1;">
                    <div class="row-title">${esc(q.item.name)} <span class="num small primary">进价 ${q.buyPrice}文</span></div>
                    <div class="row-sub">运往${esc(q.bestRegionName)}可卖 ${q.bestPrice}文/份（净赚 +${q.bestProfit}文）</div>
                  </div>
                  <div class="row-side-stack">
                    <button type="button" class="btn btn-primary btn-sm" data-testid="trade-buy-${esc(q.item.id)}" data-trade-buy="${esc(q.item.id)}" ${money >= q.buyPrice ? '' : 'disabled'}>进1份</button>
                    ${money >= q.buyPrice ? `<button type="button" class="btn btn-sm btn-ghost" data-testid="trade-buy-qty-open-${esc(q.item.id)}" data-earn-qty-open="tbuy:${esc(q.item.id)}">${pickerOpen ? '收起' : '自选'}</button>` : ''}
                  </div>
                </div>
                ${pickerOpen ? renderQtyPickerHtml({ prefix: 'trade-buy', id: q.item.id, unitPrice: q.buyPrice, unitLabel: '文', maxQty: maxBuy, initQty: Math.min(5, maxBuy), mode: 'buy', actionVerb: '进货' }) : ''}
              </div>`;
            }).join('') : '<div class="muted small" style="padding:8px 0;">此地不产特产商货，可把别州带来的货在此出手。</div>'}
          </div>
          <h3 class="modal-section">背囊商货卖出</h3>
          <div class="ledger">
            ${ownedTrades.length > 0 ? ownedTrades.map(({ quote: q, qty }) => {
              const pickerOpen = ui.qtyKey === `tsell:${q.item.id}` && qty > 1;
              return `
              <div class="qty-row-wrap">
                <div class="bag-item-row">
                  <div style="min-width:0;flex:1;">
                    <div class="row-title">${esc(q.item.name)} <span class="small muted num">×${qty}</span></div>
                    <div class="row-sub">本地收购价 <b class="num">${q.sellHere}文/份</b>${q.sellHere >= q.buyPrice ? `（净赚+${q.sellHere - q.buyPrice}文）` : `（最高${q.bestRegionName}${q.bestPrice}文）`}</div>
                  </div>
                  <div class="row-side-stack">
                    <button type="button" class="btn btn-sm" data-testid="trade-sell-${esc(q.item.id)}" data-trade-sell="${esc(q.item.id)}">卖1份</button>
                    ${qty > 1 ? `<button type="button" class="btn btn-sm btn-ghost" data-testid="trade-sell-qty-open-${esc(q.item.id)}" data-earn-qty-open="tsell:${esc(q.item.id)}">${pickerOpen ? '收起' : '自选'}</button>` : ''}
                  </div>
                </div>
                ${pickerOpen ? renderQtyPickerHtml({ prefix: 'trade-sell', id: q.item.id, unitPrice: q.sellHere, unitLabel: '文', maxQty: qty, initQty: qty, mode: 'sell', actionVerb: '卖出' }) : ''}
              </div>`;
            }).join('') : '<div class="muted small" style="padding:8px 0;">背囊里还没有特产商货。</div>'}
          </div>
        `;
      } else {
        const inventory = (Array.isArray(player.inventory) ? player.inventory : [])
          .filter((row) => row && row.qty > 0)
          .map((row) => ({ item: getItemById(row.id), qty: Number(row.qty) || 0 }))
          .filter(({ item }) => item && Number(item.price) > 0 && item.category !== 'artifact');
        panelHtml = `
          <div class="muted small" style="margin-bottom:8px;">花1天摆摊散卖，比坊市直接回收多赚一些（按市价六成八，商货按当地行市价）。</div>
          <div class="ledger">
            ${inventory.length > 0 ? inventory.map(({ item, qty }) => {
              const p = item.category === 'trade' && item.sellPrices
                ? Math.max(1, Number(item.sellPrices[region.id] || Math.floor(Number(item.price) * 0.68)))
                : Math.max(1, Math.floor(Number(item.price) * 0.68));
              const pickerOpen = ui.qtyKey === `stall:${item.id}` && qty > 1;
              return `
                <div class="qty-row-wrap">
                  <div class="bag-item-row">
                    <div style="min-width:0;flex:1;">
                      <div class="row-title">${esc(item.name)} <span class="small muted num">×${qty}</span></div>
                      <div class="row-sub">摆摊价 <b class="num">${p}文/份</b></div>
                    </div>
                    <div class="row-side-stack">
                      <button type="button" class="btn btn-sm" data-testid="stall-sell-${esc(item.id)}" data-stall-sell="${esc(item.id)}">摆摊卖1份</button>
                      ${qty > 1 ? `<button type="button" class="btn btn-sm btn-ghost" data-testid="stall-sell-qty-open-${esc(item.id)}" data-earn-qty-open="stall:${esc(item.id)}">${pickerOpen ? '收起' : '自选'}</button>` : ''}
                    </div>
                  </div>
                  ${pickerOpen ? renderQtyPickerHtml({ prefix: 'stall-sell', id: item.id, unitPrice: p, unitLabel: '文', maxQty: qty, initQty: qty, mode: 'sell', actionVerb: '摆摊卖' }) : ''}
                </div>
              `;
            }).join('') : '<div class="muted small" style="padding:8px 0;">背囊里没有能摆摊散卖的货。</div>'}
          </div>
        `;
      }

      body.innerHTML = `
        <div class="stat-line" style="margin-bottom:8px;"><span class="k">${esc(region.name)}</span><span class="v num">手上 ${money} 文</span></div>
        ${tabsHtml}
        ${panelHtml}
      `;

      body.querySelectorAll('[data-earn-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          ui.tab = btn.getAttribute('data-earn-tab') || 'jobs';
          ui.qtyKey = null;
          api.refresh();
        });
      });

      body.querySelectorAll('[data-earn-qty-open]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const k = btn.getAttribute('data-earn-qty-open');
          ui.qtyKey = ui.qtyKey === k ? null : k;
          api.refresh();
        });
      });

      if (ui.qtyKey) {
        const [kind, itemId] = ui.qtyKey.split(':');
        if (kind === 'tbuy') {
          const q = getTradeQuote(itemId, region.id);
          const picker = body.querySelector(`[data-testid="trade-buy-qty-picker-${itemId}"]`);
          if (q && picker) {
            bindQtyPicker(picker, {
              unitPrice: q.buyPrice,
              unitLabel: '文',
              maxQty: Math.max(1, Math.min(99, Math.floor(money / q.buyPrice))),
              actionVerb: '进货',
              onConfirm(qty) {
                const res = buyRegionalTradeGood(state, itemId, qty);
                if (res && res.ok) {
                  ui.qtyKey = null;
                  commitKeepModal(ctx, res.msg);
                  api.refresh();
                } else {
                  toast(ctx, (res && res.msg) || '没进成货。');
                }
              },
              onClose() { ui.qtyKey = null; api.refresh(); },
            });
          }
        } else if (kind === 'tsell') {
          const q = getTradeQuote(itemId, region.id);
          const maxQty = getItemQty(state, itemId);
          const picker = body.querySelector(`[data-testid="trade-sell-qty-picker-${itemId}"]`);
          if (q && maxQty > 0 && picker) {
            bindQtyPicker(picker, {
              unitPrice: q.sellHere,
              unitLabel: '文',
              maxQty,
              actionVerb: '卖出',
              onConfirm(qty) {
                const res = sellMarketItem(state, itemId, qty);
                if (res && res.ok) {
                  ui.qtyKey = null;
                  commitKeepModal(ctx, res.msg);
                  api.refresh();
                } else {
                  toast(ctx, (res && res.msg) || '没卖出去。');
                }
              },
              onClose() { ui.qtyKey = null; api.refresh(); },
            });
          }
        } else if (kind === 'stall') {
          const item = getItemById(itemId);
          const maxQty = getItemQty(state, itemId);
          const p = item && item.category === 'trade' && item.sellPrices
            ? Math.max(1, Number(item.sellPrices[region.id] || Math.floor(Number(item.price) * 0.68)))
            : Math.max(1, Math.floor(Number((item && item.price) || 1) * 0.68));
          const picker = body.querySelector(`[data-testid="stall-sell-qty-picker-${itemId}"]`);
          if (item && maxQty > 0 && picker) {
            bindQtyPicker(picker, {
              unitPrice: p,
              unitLabel: '文',
              maxQty,
              actionVerb: '摆摊卖',
              onConfirm(qty) {
                const res = sellAtStall(state, itemId, qty);
                if (res && res.ok) {
                  ui.qtyKey = null;
                  commitKeepModal(ctx, res.msg);
                  api.refresh();
                } else {
                  toast(ctx, (res && res.msg) || '没卖出去。');
                }
              },
              onClose() { ui.qtyKey = null; api.refresh(); },
            });
          }
        }
      }

      body.querySelectorAll('[data-earn-do]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = doEarnJob(state, btn.getAttribute('data-earn-do'));
          if (res && res.ok) {
            commitKeepModal(ctx, res.msg);
            if (res.omenTriggered) {
              api.close();
              openOmenModal(ctx, res.omenTriggered);
              return;
            }
            api.refresh();
          } else {
            toast(ctx, (res && res.msg) || '这单没接成。');
          }
        });
      });

      body.querySelectorAll('[data-trade-buy]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = buyRegionalTradeGood(state, btn.getAttribute('data-trade-buy'), 1);
          if (res && res.ok) {
            commitKeepModal(ctx, res.msg);
            api.refresh();
          } else {
            toast(ctx, (res && res.msg) || '没进成货。');
          }
        });
      });

      body.querySelectorAll('[data-trade-sell]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = sellMarketItem(state, btn.getAttribute('data-trade-sell'), 1);
          if (res && res.ok) {
            commitKeepModal(ctx, res.msg);
            api.refresh();
          } else {
            toast(ctx, (res && res.msg) || '没卖出去。');
          }
        });
      });

      body.querySelectorAll('[data-stall-sell]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = sellAtStall(state, btn.getAttribute('data-stall-sell'), 1);
          if (res && res.ok) {
            commitKeepModal(ctx, res.msg);
            api.refresh();
          } else {
            toast(ctx, (res && res.msg) || '没卖出去。');
          }
        });
      });
    },
  });
}

export function openSaveMenuModal(ctx) {
  ctx.openModal({
    title: '存档与退出',
    testid: 'save-menu-modal',
    onMount(body, api) {
      const state = ctx.getState();
      if (!state || !state.player) {
        body.innerHTML = '<div class="muted small">当前没有可保存的进度。</div>';
        return;
      }
      const curSlot = ['一', '二', '三'][Number(state.slot) || 0] || String((Number(state.slot) || 0) + 1);
      body.innerHTML = `
        <div class="save-menu-head">
          <div class="small muted">当前角色：${esc(state.player.name)} · 档位${curSlot} · ${esc(getDateLabel(state.clock))}</div>
          <div class="btn-row" style="margin-top:8px;">
            <button type="button" class="btn btn-primary" data-testid="menu-quick-save">立即存档</button>
            <button type="button" class="btn btn-danger" data-testid="menu-return-title">退出到主界面</button>
          </div>
          <div class="muted small" style="margin-top:6px;">退出时会先存好当前进度，再回到建角与读档页。</div>
        </div>
        <div data-testid="save-menu-body"></div>
      `;
      const quickSaveBtn = body.querySelector('[data-testid="menu-quick-save"]');
      if (quickSaveBtn) {
        quickSaveBtn.addEventListener('click', () => {
          const ok = saveGame(state);
          if (ok) {
            toast(ctx, `已保存到档位${curSlot}。`);
            api.refresh();
          } else {
            toast(ctx, '存档没写成，浏览器本地空间可能满了。');
          }
        });
      }
      const returnBtn = body.querySelector('[data-testid="menu-return-title"]');
      if (returnBtn) {
        returnBtn.addEventListener('click', () => {
          api.close();
          if (typeof ctx.returnToTitle === 'function') ctx.returnToTitle();
        });
      }
      const wrap = body.querySelector('[data-testid="save-menu-body"]');
      if (wrap) renderCaveSave(state, wrap, ctx);
    },
  });
}

export function openOmenModal(ctx, omen) {
  if (!ctx || typeof ctx.openModal !== 'function' || !omen) return;
  ctx.openModal({
    title: `【${omen.title || '异兆初显'}】`,
    testid: 'omen-modal',
    onMount(body, api) {
      body.innerHTML = `
        <div class="ascension-sheet" data-testid="omen-sheet">
          <div class="ascension-path">${esc(omen.stageName || omen.title || '气机有异')}</div>
          <p class="ascension-story">${esc(omen.text || '')}</p>
          ${omen.nextHint ? `<div class="action-result"><div class="line"><strong>下一步提示：</strong>${esc(omen.nextHint)}</div></div>` : ''}
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-primary btn-block" data-testid="omen-confirm">记在心里</button>
          </div>
        </div>
      `;
      const okBtn = body.querySelector('[data-testid="omen-confirm"]');
      if (okBtn) okBtn.addEventListener('click', () => api.close());
    },
  });
}

function openEncounterModal(ctx, encounter) {
  if (!ctx || typeof ctx.openModal !== 'function' || !encounter || !encounter.enemy) return;
  const ui = { error: '' };
  ctx.openModal({
    title: encounter.unavoidable ? '因果拦路' : '前方动静',
    testid: 'encounter-modal',
    onMount(body, api) {
      const state = ctx.getState();
      const enemy = encounter.enemy;
      const realmText = getRealmLabel(enemy.realmIdx || 0, enemy.stageIdx || 0);
      const tierCls = `strength-${encounter.strengthTier || 'even'}`;
      const bribe = encounter.bribeOption;
      let bribeHint = '';
      if (bribe) {
        if (bribe.kind === 'item') {
          const have = getItemQty(state, bribe.itemId);
          bribeHint = `背囊有 ${have} 份`;
        } else {
          bribeHint = `兜里有 ${Number(state.player.money) || 0} 文`;
        }
      }
      const actionsHtml = encounter.unavoidable
        ? `
          <div class="action-result error" style="margin-top:8px;"><div class="line">${esc(encounter.reasonText || '因果找上门，退无可退。')}</div></div>
          <div class="btn-row" style="margin-top:10px;">
            <button type="button" class="btn btn-danger-solid btn-block" data-testid="encounter-fight">硬接这一战</button>
            <button type="button" class="btn btn-ghost btn-block" data-testid="encounter-breakout">舍财强突（损15%血与15%钱，封顶60文）</button>
          </div>
          ${bribe ? `<div class="btn-row" style="margin-top:8px;"><button type="button" class="btn btn-primary btn-block" data-testid="encounter-bribe">${esc(bribe.label)}（${esc(bribeHint)}）</button></div>` : ''}
        `
        : `
          <div class="btn-row" style="margin-top:10px;">
            <button type="button" class="btn btn-danger-solid" data-testid="encounter-fight">亮兵迎战</button>
            <button type="button" class="btn" data-testid="encounter-evade">绕道避开（1天）</button>
          </div>
          ${bribe ? `<div class="btn-row" style="margin-top:8px;"><button type="button" class="btn btn-ghost btn-block" data-testid="encounter-bribe">${esc(bribe.label)}（${esc(bribeHint)}）</button></div>` : ''}
        `;

      body.innerHTML = `
        <div class="encounter-sheet" data-testid="encounter-sheet">
          <div class="encounter-head">
            <img class="avatar-img" src="${esc(enemy.avatar || 'assets/avatars/npc-ghost.webp')}" alt="${esc(enemy.name)}" style="width:52px;height:52px;border:1px solid var(--line);" />
            <div style="min-width:0;flex:1;">
              <div class="char-name" style="font-size:18px;">${esc(enemy.name)}${encounter.isMissionTarget ? ' <span class="site-badge mission">任务目标</span>' : ''}</div>
              <div class="small muted">${esc(realmText)} · 气血 ${Number(enemy.hpMax || enemy.hp) || 0}</div>
              <div class="strength-tag ${tierCls}" data-testid="encounter-strength">${esc(encounter.strengthLabel || '旗鼓相当')}</div>
            </div>
          </div>
          <p class="event-text" style="margin-top:10px;">${esc(encounter.reasonText || '')} ${esc(enemy.intro || '')}</p>
          ${ui.error ? `<div class="action-result error"><div class="line">${esc(ui.error)}</div></div>` : ''}
          ${actionsHtml}
        </div>
      `;

      const run = (act) => {
        const res = resolveEncounterAction(state, encounter, act);
        if (!res || !res.ok) {
          ui.error = (res && res.msg) || '这一步走不通。';
          api.refresh();
          return;
        }
        api.close();
        if (ctx.render) ctx.render();
        if (ctx.save) ctx.save();
        if (res.enterCombat && res.enemy) {
          if (res.msg) toast(ctx, res.msg);
          ctx.startCombat(res.enemy, res.combatOpts || { kind: 'wild' });
        } else if (res.msg) {
          toast(ctx, res.msg);
        }
      };

      const fightBtn = body.querySelector('[data-testid="encounter-fight"]');
      if (fightBtn) fightBtn.addEventListener('click', () => run('fight'));
      const evadeBtn = body.querySelector('[data-testid="encounter-evade"]');
      if (evadeBtn) evadeBtn.addEventListener('click', () => run('evade'));
      const bribeBtn = body.querySelector('[data-testid="encounter-bribe"]');
      if (bribeBtn) bribeBtn.addEventListener('click', () => run('bribe'));
      const breakBtn = body.querySelector('[data-testid="encounter-breakout"]');
      if (breakBtn) breakBtn.addEventListener('click', () => run('breakout'));
    },
  });
}

export function openAscensionModal(ctx, ascended) {
  if (!ctx || typeof ctx.openModal !== 'function' || !ascended) return;
  const skillName = ascended.skillName
    || (ascended.skillId && getSkillById(ascended.skillId)
      ? getSkillById(ascended.skillId).name
      : '');
  const sectName = ascended.sectName || '';
  ctx.openModal({
    title: '【初踏仙途】',
    testid: 'ascension-modal',
    onMount(body, api) {
      body.innerHTML = `
        <div class="ascension-sheet" data-testid="ascension-sheet">
          <div class="ascension-path">${esc(ascended.pathTitle || '引气入道')}</div>
          <p class="ascension-story">${esc(ascended.storyText || ascended.msg || '')}</p>
          <div class="ascension-stats">
            <div class="stat-line"><span class="k">气血上限</span><span class="v num">${Number(ascended.hpMax) || 0}</span></div>
            <div class="stat-line"><span class="k">灵力上限</span><span class="v num">${Number(ascended.mpMax) || 0}</span></div>
            ${skillName ? `<div class="stat-line"><span class="k">首门功法</span><span class="v">${esc(skillName)}</span></div>` : ''}
            ${sectName ? `<div class="stat-line"><span class="k">宗门身份</span><span class="v">${esc(sectName)}</span></div>` : ''}
          </div>
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-primary btn-block" data-testid="ascension-confirm">踏入仙途</button>
          </div>
        </div>
      `;
      const okBtn = body.querySelector('[data-testid="ascension-confirm"]');
      if (okBtn) {
        okBtn.addEventListener('click', () => {
          api.close();
          if (ctx && typeof ctx.render === 'function') ctx.render();
          if (ctx && typeof ctx.save === 'function') ctx.save();
          toast(ctx, '自此踏入炼气初期。');
        });
      }
    },
  });
}

function triggerAscension(ctx, ascended) {
  if (!ascended || !ascended.ascended) return false;
  if (ctx && typeof ctx.onAscended === 'function') {
    ctx.onAscended(ascended);
    return true;
  }
  if (ctx && typeof ctx.render === 'function') ctx.render();
  if (ctx && typeof ctx.save === 'function') ctx.save();
  openAscensionModal(ctx, ascended);
  return true;
}

function getRegion(regionId) {
  return REGIONS.find((row) => row.id === regionId) || REGIONS[0];
}

function getSect(sectId) {
  return SECTS.find((row) => row.id === sectId) || null;
}

function rootName(rootId) {
  const root = ROOTS.find((item) => item.id === rootId);
  return root ? root.name : (rootId || '无');
}

function rarityClass(rarity) {
  return `rarity-text-${rarity || 'green'}`;
}

function rarityLabel(rarity) {
  return RARITY_LABEL[rarity] || rarity || '';
}

function fxText(stats) {
  if (!stats) return '';
  const parts = [];
  if (stats.hp) parts.push(`气血${stats.hp > 0 ? '+' : ''}${stats.hp}`);
  if (stats.mp) parts.push(`灵力${stats.mp > 0 ? '+' : ''}${stats.mp}`);
  if (stats.atk) parts.push(`攻击${stats.atk > 0 ? '+' : ''}${stats.atk}`);
  if (stats.def) parts.push(`防御${stats.def > 0 ? '+' : ''}${stats.def}`);
  if (stats.spd) parts.push(`身法${stats.spd > 0 ? '+' : ''}${stats.spd}`);
  if (stats.crit) parts.push(`暴击${stats.crit > 0 ? '+' : ''}${Math.round(stats.crit * 100)}%`);
  return parts.join(' · ');
}

function appliedText(applied) {
  if (!applied || typeof applied !== 'object') return '';
  const parts = [];
  if (applied.money) parts.push(`灵钱${applied.money > 0 ? '+' : ''}${applied.money}文`);
  if (applied.exp) parts.push(`修为+${applied.exp}`);
  if (applied.hp) parts.push(`气血${applied.hp > 0 ? '+' : ''}${applied.hp}`);
  if (applied.mp) parts.push(`灵力${applied.mp > 0 ? '+' : ''}${applied.mp}`);
  if (applied.shards) parts.push(`碎箓${applied.shards > 0 ? '+' : ''}${applied.shards}`);
  if (applied.debt) parts.push(`债印${applied.debt > 0 ? '+' : ''}${applied.debt}`);
  if (applied.karma) parts.push(`香火缘${applied.karma > 0 ? '+' : ''}${applied.karma}`);
  if (applied.reputation) parts.push(`声望${applied.reputation > 0 ? '+' : ''}${applied.reputation}`);
  if (Array.isArray(applied.items)) {
    for (const row of applied.items) {
      const item = getItemById(row.id);
      parts.push(`${item ? item.name : row.id}×${row.qty || 1}`);
    }
  }
  if (applied.skillId) {
    const skill = getSkillById(applied.skillId);
    parts.push(`功法：${skill ? skill.name : applied.skillId}`);
  }
  if (applied.affinityDelta) parts.push(`某位熟人好感+${applied.affinityDelta}`);
  if (applied.moveRegion) parts.push(`挪到了${getRegion(applied.moveRegion).name}`);
  return parts.join(' · ');
}

export function renderTab(tabId, el, ctx) {
  const state = ctx.getState();
  if (!state || !el) return;
  if (tabId === 'cave') renderCaveTab(state, el, ctx);
  else if (tabId === 'character') renderCharacterTab(state, el, ctx);
  else if (tabId === 'sect') renderSectTab(state, el, ctx);
  else if (tabId === 'rumor') renderRumorTab(state, el, ctx);
  else renderMapTab(state, el, ctx);
}

/* ======================== 舆图 Tab ======================== */

function renderMapTab(state, el, ctx) {
  const player = state.player;
  const isMortal = player.isMortal === true;
  const region = getRegion(player.regionId);
  const currentSite = getRegionSite(region.id, player.siteId);
  if (currentSite) player.siteId = currentSite.id;
  const mission = player.activeMission;
  const activeCase = getActiveCaseStep(state);
  const caseStepRegion = activeCase && activeCase.step ? activeCase.step.regionId : null;
  const caseStepSite = activeCase && activeCase.step ? activeCase.step.siteId : null;
  const omenStatus = isMortal ? getMortalOmenStatus(state) : null;
  const omenRegion = omenStatus && omenStatus.target ? omenStatus.target.regionId : null;
  const omenSite = omenStatus && omenStatus.target ? omenStatus.target.siteId : null;

  const surgeId = state.world ? state.world.errorSurgeRegionId : null;
  const auctionOpen = Boolean(state.world && state.world.auctionOpen);
  const storyStatus = !isMortal ? getMainStoryStatus(state) : null;
  const activeSecret = !isMortal ? getActiveSecretRealm(state) : null;
  const regionBoss = !isMortal ? getRegionBossInfo(state, region.id) : null;
  const npcsHere = (state.npcs || []).filter(
    (npc) => npc && npc.alive !== false && npc.regionId === region.id,
  );

  const pinsHtml = REGIONS.map((reg) => {
    const isCurrent = reg.id === region.id;
    const badges = [];
    if (activeSecret && activeSecret.regionId === reg.id) {
      badges.push('<span class="pin-badge badge-secret">秘境</span>');
    } else if (storyStatus && !storyStatus.allDone && storyStatus.chapter && storyStatus.chapter.regionId === reg.id) {
      badges.push('<span class="pin-badge badge-story">主线</span>');
    } else if (mission && mission.targetRegionId === reg.id && Number(mission.progress || 0) < Number(mission.targetValue || 1)) {
      badges.push('<span class="pin-badge badge-mission">任务</span>');
    } else if (caseStepRegion === reg.id && !isMortal) {
      badges.push('<span class="pin-badge badge-case">案卷</span>');
    } else if (omenRegion === reg.id && isMortal) {
      badges.push('<span class="pin-badge badge-omen">预兆</span>');
    } else if (reg.id === surgeId) {
      badges.push('<span class="pin-badge">报错潮</span>');
    } else if (auctionOpen && reg.hasAuction) {
      badges.push('<span class="pin-badge">拍卖会</span>');
    }
    return `
      <button type="button" class="map-pin${isCurrent ? ' current' : ''}" style="left:${Number(reg.x) || 50}%;top:${Number(reg.y) || 50}%;" data-testid="map-pin-${reg.id}" data-region="${reg.id}" aria-label="${esc(reg.name)}">
        <span>${esc(reg.shortName)}</span>
        ${badges.join('')}
      </button>
    `;
  }).join('');

  const sitesHtml = (region.sites || []).map((site) => {
    const isSelected = currentSite && site.id === currentSite.id;
    const siteBadges = [];
    if (site.isSafe) siteBadges.push('<span class="site-badge safe">安稳</span>');
    if (mission && mission.targetRegionId === region.id && mission.targetSiteId === site.id && Number(mission.progress || 0) < Number(mission.targetValue || 1)) {
      siteBadges.push('<span class="site-badge mission">宗门任务</span>');
    }
    if (caseStepRegion === region.id && caseStepSite === site.id && !isMortal) {
      siteBadges.push('<span class="site-badge case">案卷线索</span>');
    }
    if (omenRegion === region.id && omenSite === site.id && isMortal) {
      siteBadges.push('<span class="site-badge omen">机缘预兆</span>');
    }
    return `
      <button type="button" class="site-row${isSelected ? ' selected' : ''}" data-testid="site-${esc(site.id)}" data-site="${esc(site.id)}">
        <div class="site-head">
          <span class="site-name">${esc(site.name)}</span>
          <span class="site-badges">${siteBadges.join('')}</span>
        </div>
        <div class="site-desc">${esc(site.desc)}</div>
        <div class="site-hint">常见产出：${esc(site.lootHint || '—')}</div>
      </button>
    `;
  }).join('');

  const missionHere = mission
    && mission.targetRegionId === region.id
    && currentSite
    && mission.targetSiteId === currentSite.id
    && Number(mission.progress || 0) < Number(mission.targetValue || 1);
  const mGuide = mission && !isMortal && Number(mission.progress || 0) < Number(mission.targetValue || 1)
    ? getSectMissionGuide(state, mission)
    : null;
  let missionShortcutHtml = '';
  if (missionHere && !isMortal) {
    missionShortcutHtml = `
      <button type="button" class="case-shortcut mission-shortcut" data-testid="action-site-mission">
        <span class="case-shortcut-kicker">宗门任务 · ${esc(currentSite.name)}（${Number(mission.progress) || 0}/${Number(mission.targetValue) || 1}）</span>
        <span class="case-shortcut-title">办理任务：${esc(mission.title)}</span>
        <span class="case-shortcut-sub">${esc(mission.desc || '人已到目标地标，点此直接办理。')}</span>
      </button>
    `;
  } else if (mGuide && !mGuide.inTargetRegion && mGuide.targetRegion) {
    missionShortcutHtml = `
      <button type="button" class="case-shortcut mission-shortcut" data-testid="map-mission-travel">
        <span class="case-shortcut-kicker">宗门差事在别州 · ${Number(mission.progress) || 0}/${Number(mission.targetValue) || 1}</span>
        <span class="case-shortcut-title">宗门差事「${esc(mission.title)}」在 ${esc(mGuide.siteLabel)}</span>
        <span class="case-shortcut-sub">点此启程赶往${esc(mGuide.targetRegion.name)}。</span>
      </button>
    `;
  } else if (mGuide && mGuide.inTargetRegion && !mGuide.inTargetSite && mGuide.targetSite) {
    missionShortcutHtml = `
      <button type="button" class="case-shortcut mission-shortcut" data-testid="map-mission-switch-site">
        <span class="case-shortcut-kicker">宗门差事在本州 · ${Number(mission.progress) || 0}/${Number(mission.targetValue) || 1}</span>
        <span class="case-shortcut-title">宗门差事「${esc(mission.title)}」在据点【${esc(mGuide.targetSite.name)}】</span>
        <span class="case-shortcut-sub">点此切换到目标据点并办理。</span>
      </button>
    `;
  }

  const npcStripHtml = npcsHere.length > 0
    ? npcsHere.map((npc) => `
        <button type="button" class="npc-chip" data-testid="map-npc-${npc.id}" data-npc="${npc.id}">
          <img class="avatar-img" src="${esc(npc.avatar)}" alt="${esc(npc.name)}" />
          <span class="chip-name">${esc(npc.name)}</span>
          <span class="chip-title">${esc(npc.title || '')}</span>
        </button>
      `).join('')
    : '<div class="muted small" style="padding:8px 0;">这一带暂时没碰上活人。</div>';

  const tagsHtml = (region.eventTags || []).map((tag) => `<span>${esc(tag)}</span>`).join('');
  const caseStep = activeCase && activeCase.step && activeCase.step.regionId === player.regionId
    ? activeCase.step
    : null;
  const caseShortcutHtml = caseStep && !isMortal
    ? `
      <button type="button" class="case-shortcut" data-testid="map-case-advance">
        <span class="case-shortcut-kicker">追查案卷 · ${esc(activeCase.caseData.shortTitle || activeCase.caseData.title)} 第${Number(caseStep.idx) + 1}步</span>
        <span class="case-shortcut-title">${esc(caseStep.buttonLabel || '继续追查')}</span>
        <span class="case-shortcut-sub">${esc(caseStep.clueEntry ? '案头已有线索，点这里接着往下查。' : '人已到了地界，点这里推进这一步。')}</span>
      </button>
    `
    : '';
  const canAuctionHere = region.id === 'yongning' && Boolean(region.hasAuction);
  const auctionBtn = canAuctionHere
    ? `<button type="button" class="btn btn-danger${auctionOpen ? '' : ' btn-span2'}" data-testid="action-auction">黑市拍卖会</button>
       ${auctionOpen ? '<button type="button" class="btn btn-danger" data-testid="action-auction-grand">半年拍卖会</button>' : ''}`
    : '';
  const mortalState = player.mortalState || {};
  const mortalWins = Number(mortalState.wins) || 0;
  const mortalJobs = Number(mortalState.jobsDone) || 0;
  const bigu = getBiguStatus(player);
  const mealLabel = Number(player.money) >= 12 ? '吃口热饭（12文）' : '领碗热粥（免费）';
  const siteExploreLabel = currentSite ? `搜寻${currentSite.name}` : '四处走动';

  const mortalStatusHtml = isMortal && omenStatus
    ? `
      <div class="mortal-status" data-testid="mortal-status-bar">
        <span class="mortal-status-title">${esc(omenStatus.stageName)}</span>
        <span>恶斗 <b class="num">${mortalWins}/3</b></span>
        <span>零工 <b class="num">${mortalJobs}</b> 次</span>
        <span class="mortal-status-hint">${esc(omenStatus.nextHint)}</span>
      </div>
    `
    : '';
  const quickGridHtml = isMortal
    ? `
      <div class="quick-grid">
        <button type="button" class="btn btn-primary" data-testid="action-explore">${esc(siteExploreLabel)}</button>
        <button type="button" class="btn" data-testid="action-earn-money">营生赚银</button>
        <button type="button" class="btn" data-testid="action-mortal-job">打零工糊口</button>
        <button type="button" class="btn" data-testid="action-eat-meal">${esc(mealLabel)}</button>
        <button type="button" class="btn" data-testid="action-map-rest">歇脚养伤（3天）</button>
        ${region.hasMarket ? '<button type="button" class="btn" data-testid="action-market">坊市</button>' : ''}
        <button type="button" class="btn btn-ghost" data-testid="action-pass-month">过月</button>
      </div>
    `
    : `
      <div class="quick-grid">
        <button type="button" class="btn btn-primary" data-testid="action-explore">${esc(siteExploreLabel)}</button>
        <button type="button" class="btn" data-testid="action-earn-money">营生赚银</button>
        <button type="button" class="btn" data-testid="action-map-rest">调息休整（3天）</button>
        ${!bigu.isFasting ? `<button type="button" class="btn" data-testid="action-eat-meal">${esc(mealLabel)}</button>` : '<button type="button" class="btn" data-testid="action-meditate">去修炼</button>'}
        ${region.hasMarket ? '<button type="button" class="btn" data-testid="action-market">坊市</button>' : ''}
        <button type="button" class="btn" data-testid="action-breakthrough">突破</button>
        <button type="button" class="btn btn-ghost" data-testid="action-pass-month">过月</button>
        ${auctionBtn}
      </div>
    `;

  let storyBannerHtml = '';
  if (storyStatus && !storyStatus.allDone && storyStatus.chapter) {
    const stTarget = storyStatus.targetSite ? `${storyStatus.targetRegion.shortName} · ${storyStatus.targetSite.name}` : storyStatus.targetRegion.name;
    let stBtn = '';
    if (storyStatus.inTargetSite) {
      stBtn = `<button type="button" class="btn btn-primary btn-sm" data-testid="action-story-advance">${storyStatus.isCombatStep ? '迎战首领' : '推进主线'}</button>`;
    } else if (storyStatus.inTargetRegion && storyStatus.targetSite) {
      stBtn = `<button type="button" class="btn btn-primary btn-sm" data-testid="action-story-switch-site">切到${esc(storyStatus.targetSite.name)}</button>`;
    } else {
      stBtn = `<button type="button" class="btn btn-primary btn-sm" data-testid="action-story-travel">前往${esc(storyStatus.targetRegion.shortName)}</button>`;
    }
    storyBannerHtml = `
      <div class="story-banner" data-testid="map-story-banner">
        <div class="story-banner-head">
          <span class="story-kicker">八州主线 · ${storyStatus.completedCount}/${storyStatus.totalChapters}</span>
          <button type="button" class="hud-mini-btn" data-testid="action-story-log">卷宗总览</button>
        </div>
        <div class="story-title">${esc(storyStatus.chapter.title)} · ${esc(storyStatus.step.title)}</div>
        <div class="story-sub">${esc(storyStatus.chapter.summary)} 目标：${esc(stTarget)}${storyStatus.realmLocked ? `（建议${esc(getRealmLabel(storyStatus.minRealm, 0))}）` : ''}</div>
        <div class="btn-row" style="margin-top:6px;">${stBtn}</div>
      </div>
    `;
  } else if (storyStatus && storyStatus.allDone) {
    storyBannerHtml = `
      <div class="story-banner done" data-testid="map-story-banner">
        <div class="story-banner-head">
          <span class="story-kicker">八州主线 · 全部完结</span>
          <button type="button" class="hud-mini-btn" data-testid="action-story-log">回看卷宗</button>
        </div>
        <div class="story-sub">八州劫波已悉数平定，修至登仙圆满即可于洞府开启「无主纪终章」。</div>
      </div>
    `;
  }

  const secretBannerHtml = activeSecret
    ? `
      <div class="secret-realm-banner" data-testid="map-secret-realm">
        <div class="story-banner-head">
          <span class="story-kicker cinnabar">限时秘境 · 剩${activeSecret.monthsLeft}个月</span>
          <span class="small muted">${esc(activeSecret.regionName)}</span>
        </div>
        <div class="story-title">${esc(activeSecret.name)}</div>
        <div class="story-sub">${esc(activeSecret.desc)}</div>
        <div class="btn-row" style="margin-top:6px;">
          ${activeSecret.regionId === region.id
            ? '<button type="button" class="btn btn-danger-solid btn-sm" data-testid="action-secret-realm">踏入秘境争宝</button>'
            : `<button type="button" class="btn btn-sm" data-testid="action-secret-travel">赶往${esc(activeSecret.regionName)}</button>`}
        </div>
      </div>
    `
    : '';

  const regionBossHtml = regionBoss && regionBoss.enemy
    ? `
      <div class="boss-card${regionBoss.onCooldown ? ' cooldown' : ''}" data-testid="region-boss-card">
        <div class="boss-card-main">
          <div class="boss-card-title">镇守首领 · ${esc(regionBoss.enemy.name)} <span class="small muted">（${esc(getRealmLabel(regionBoss.enemy.realmIdx, 0))}）</span></div>
          <div class="small muted">${regionBoss.onCooldown ? `首领蛰伏中 · 冷却剩余 ${regionBoss.cooldownDaysLeft} 天` : `${regionBoss.matName ? `必掉主材：${esc(regionBoss.matName)} · ` : ''}几率掉落珍稀神兵与碎箓`}</div>
        </div>
        <button type="button" class="btn btn-danger btn-sm" data-testid="action-region-boss" ${regionBoss.onCooldown ? 'disabled' : ''}>${regionBoss.onCooldown ? `冷却中（${regionBoss.cooldownDaysLeft}天）` : '挑战首领'}</button>
      </div>
    `
    : '';

  el.innerHTML = `
    <div class="map-tab" data-testid="tab-map">
      <h2 class="sec-title">九州舆图 <span class="sec-sub">${esc(player.name)} · ${esc(getDateLabel(state.clock))}</span></h2>
      <div class="map-canvas" data-testid="map-canvas">
        <img src="assets/map/map-jiuzhou.webp" alt="九州舆图" />
        ${pinsHtml}
      </div>

      <div class="scene-banner" data-testid="scene-banner">
        <img src="${esc(region.scene)}" alt="${esc(region.name)}场景" />
        <div class="scene-caption">
          <div class="scene-name-row">
            <span class="scene-name">${esc(region.name)}</span>
            <span class="scene-danger">${esc(region.dangerLabel || '')}</span>
          </div>
          <div class="scene-desc">${esc(region.desc)}</div>
          <div class="tag-line">
            <span>风险：${esc(region.dangerLabel || '')}</span>
            <span>常见：${esc(region.enemyPoolHint || '')}</span>
            ${tagsHtml}
          </div>
        </div>
      </div>

      ${mortalStatusHtml}
      ${storyBannerHtml}
      ${secretBannerHtml}

      <h2 class="sec-title">此地据点 <span class="sec-sub">点选切换落脚处</span></h2>
      <div class="site-list" data-testid="site-list">${sitesHtml}</div>
      ${regionBossHtml}

      ${missionShortcutHtml}
      ${caseShortcutHtml}

      <h2 class="sec-title">动身 <span class="sec-sub">${currentSite ? `当前：${esc(currentSite.name)}` : '一日一算'}</span></h2>
      ${quickGridHtml}

      <h2 class="sec-title">此地活人 <span class="sec-sub">${npcsHere.length} 位</span></h2>
      <div class="npc-strip" data-testid="map-npc-strip">
        ${npcStripHtml}
      </div>
    </div>
  `;

  el.querySelectorAll('[data-site]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sid = btn.getAttribute('data-site');
      const res = selectSite(state, sid);
      if (res && res.ok) {
        if (ctx.render) ctx.render();
        if (ctx.save) ctx.save();
      }
    });
  });

  const storyAdvBtn = el.querySelector('[data-testid="action-story-advance"]');
  if (storyAdvBtn && storyStatus && !storyStatus.allDone) {
    storyAdvBtn.addEventListener('click', () => openStoryStepModal(ctx, storyStatus));
  }
  const storySwitchBtn = el.querySelector('[data-testid="action-story-switch-site"]');
  if (storySwitchBtn && storyStatus && storyStatus.targetSite) {
    storySwitchBtn.addEventListener('click', () => {
      const res = selectSite(state, storyStatus.targetSite.id);
      if (res && res.ok) commit(ctx, `已切到主线据点「${storyStatus.targetSite.name}」。`);
    });
  }
  const storyTravelBtn = el.querySelector('[data-testid="action-story-travel"]');
  if (storyTravelBtn && storyStatus && storyStatus.targetRegion) {
    storyTravelBtn.addEventListener('click', () => openTravelModal(ctx, storyStatus.targetRegion));
  }
  const storyLogBtn = el.querySelector('[data-testid="action-story-log"]');
  if (storyLogBtn) {
    storyLogBtn.addEventListener('click', () => openStoryLogModal(ctx));
  }

  const srBtn = el.querySelector('[data-testid="action-secret-realm"]');
  if (srBtn) {
    srBtn.addEventListener('click', () => {
      const res = enterSecretRealm(state);
      if (res && res.needCombat && res.enemy) {
        commitKeepModal(ctx, res.msg);
        ctx.startCombat(res.enemy, res.combatOpts || { kind: 'boss' });
      } else {
        toast(ctx, (res && res.msg) || '秘境进不去。');
      }
    });
  }
  const srTravelBtn = el.querySelector('[data-testid="action-secret-travel"]');
  if (srTravelBtn && activeSecret) {
    srTravelBtn.addEventListener('click', () => {
      const reg = REGIONS.find((r) => r.id === activeSecret.regionId);
      if (reg) openTravelModal(ctx, reg);
    });
  }

  const regionBossBtn = el.querySelector('[data-testid="action-region-boss"]');
  if (regionBossBtn && regionBoss && regionBoss.enemy) {
    regionBossBtn.addEventListener('click', () => {
      if (regionBoss.onCooldown) {
        toast(ctx, `首领蛰伏中，还需${regionBoss.cooldownDaysLeft}天方可再战。`);
        return;
      }
      if (regionBoss.siteId) selectSite(state, regionBoss.siteId);
      ctx.startCombat({ ...regionBoss.enemy }, { kind: 'boss', isRegionBoss: true, regionId: region.id });
    });
  }

  const missionShortcutEl = el.querySelector('[data-testid="action-site-mission"]');
  if (missionShortcutEl) {
    missionShortcutEl.addEventListener('click', () => {
      const res = executeMissionAtSite(state, currentSite ? currentSite.id : null);
      if (!res || !res.ok) {
        toast(ctx, (res && res.msg) || '这桩差事眼下办不成。');
        return;
      }
      if (res.type === 'encounter' && res.encounter) {
        if (ctx.render) ctx.render();
        if (ctx.save) ctx.save();
        openEncounterModal(ctx, res.encounter);
        return;
      }
      if (res.type === 'mission_choice' && res.choiceSpec) {
        if (ctx.render) ctx.render();
        if (ctx.save) ctx.save();
        openMissionChoiceModal(ctx, res.choiceSpec);
        return;
      }
      commit(ctx, res.msg);
    });
  }

  const missionTravelEl = el.querySelector('[data-testid="map-mission-travel"]');
  if (missionTravelEl && mGuide && mGuide.targetRegion) {
    missionTravelEl.addEventListener('click', () => openTravelModal(ctx, mGuide.targetRegion));
  }

  const missionSwitchEl = el.querySelector('[data-testid="map-mission-switch-site"]');
  if (missionSwitchEl && mGuide && mGuide.targetSite) {
    missionSwitchEl.addEventListener('click', () => {
      const res = selectSite(state, mGuide.targetSite.id);
      if (res && res.ok) commit(ctx, `已切到「${mGuide.targetSite.name}」，点上方按钮就能办理差事。`);
    });
  }

  const caseShortcutEl = el.querySelector('[data-testid="map-case-advance"]');
  if (caseShortcutEl) {
    caseShortcutEl.addEventListener('click', () => handleCaseShortcut(state, ctx));
  }

  el.querySelectorAll('[data-region]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const regionId = btn.getAttribute('data-region');
      const target = REGIONS.find((row) => row.id === regionId);
      if (!target) return;
      if (target.id === state.player.regionId) {
        toast(ctx, `人已经在${target.name}了。`);
        return;
      }
      openTravelModal(ctx, target);
    });
  });

  const exploreBtn = el.querySelector('[data-testid="action-explore"]');
  if (exploreBtn) {
    exploreBtn.addEventListener('click', () => {
      const res = exploreSite(state, currentSite ? currentSite.id : null);
      if (!res) return;
      if (res.ascended && res.ascended.ascended) {
        commitKeepModal(ctx, res.msg);
        triggerAscension(ctx, res.ascended);
        return;
      }
      if (res.type === 'encounter' && res.encounter) {
        commitKeepModal(ctx, '');
        openEncounterModal(ctx, res.encounter);
      } else if (res.type === 'combat' && res.enemy) {
        commitKeepModal(ctx, res.msg);
        ctx.startCombat(res.enemy, { kind: 'wild' });
      } else if (res.type === 'event' && res.event) {
        commitKeepModal(ctx, '');
        openEventModal(ctx, res.event);
        if (res.omenTriggered) toast(ctx, `【${res.omenTriggered.title}】记下了新的异兆。`);
      } else {
        commit(ctx, res.text || res.msg);
        if (res.omenTriggered) openOmenModal(ctx, res.omenTriggered);
      }
    });
  }

  const eatMealBtn = el.querySelector('[data-testid="action-eat-meal"]');
  if (eatMealBtn) {
    eatMealBtn.addEventListener('click', () => {
      const res = eatHotMeal(state);
      if (res && res.ok) commit(ctx, res.msg);
      else toast(ctx, (res && res.msg) || '这顿没吃上。');
    });
  }

  const earnBtn = el.querySelector('[data-testid="action-earn-money"]');
  if (earnBtn) {
    earnBtn.addEventListener('click', () => {
      openEarnMoneyModal(ctx);
    });
  }

  const mortalJobBtn = el.querySelector('[data-testid="action-mortal-job"]');
  if (mortalJobBtn) {
    mortalJobBtn.addEventListener('click', () => {
      openMortalJobModal(ctx);
    });
  }

  const meditateBtn = el.querySelector('[data-testid="action-meditate"]');
  if (meditateBtn) {
    meditateBtn.addEventListener('click', () => {
      doMeditate(state, ctx, 'bare');
    });
  }

  const marketBtn = el.querySelector('[data-testid="action-market"]');
  if (marketBtn) {
    marketBtn.addEventListener('click', () => {
      if (!region.hasMarket) {
        toast(ctx, `${region.name}没有坊市，得去大城或水泽码头。`);
        return;
      }
      openMarketModal(ctx);
    });
  }

  const mapRestBtn = el.querySelector('[data-testid="action-map-rest"]');
  if (mapRestBtn) {
    mapRestBtn.addEventListener('click', () => {
      const res = restAndRecover(state, { source: 'map', days: 3 });
      if (!res || !res.ok) {
        toast(ctx, (res && res.msg) || '眼下不必歇息。');
        return;
      }
      commit(ctx, res.msg);
      if (res.ambushEncounter) openEncounterModal(ctx, res.ambushEncounter);
    });
  }

  const breakBtn = el.querySelector('[data-testid="action-breakthrough"]');
  if (breakBtn) {
    breakBtn.addEventListener('click', () => openBreakthroughModal(ctx, { source: 'map' }));
  }

  const monthBtn = el.querySelector('[data-testid="action-pass-month"]');
  if (monthBtn) {
    monthBtn.addEventListener('click', () => {
      const events = advanceMonth(state, 1);
      ctx.render();
      ctx.save();
      if (events && events.crisis) {
        openCrisisModal(ctx, events.crisis);
      } else {
        openMonthEventsModal(ctx, events, '本月纪事');
      }
    });
  }

  const auctionBtnEl = el.querySelector('[data-testid="action-auction"]');
  if (auctionBtnEl) {
    auctionBtnEl.addEventListener('click', () => {
      if (typeof ctx.openAuction === 'function') ctx.openAuction('night_market');
      else openAuctionModal(ctx, 'night_market');
    });
  }

  const auctionGrandBtnEl = el.querySelector('[data-testid="action-auction-grand"]');
  if (auctionGrandBtnEl) {
    auctionGrandBtnEl.addEventListener('click', () => {
      if (typeof ctx.openAuction === 'function') ctx.openAuction('semi_annual');
      else openAuctionModal(ctx, 'semi_annual');
    });
  }

  el.querySelectorAll('[data-npc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openNpcModal(ctx, btn.getAttribute('data-npc'));
    });
  });
}

function openMortalJobModal(ctx) {
  const ui = { error: '' };
  ctx.openModal({
    title: '打零工糊口',
    testid: 'mortal-job-modal',
    onMount(body, api) {
      const state = ctx.getState();
      const jobs = getAvailableMortalJobs(state);
      const rows = jobs.map((job) => `
        <button type="button" class="mortal-job-btn" data-testid="mortal-job-${esc(job.id)}" data-mortal-job="${esc(job.id)}">
          <span class="job-name">${esc(job.name)}</span>
          <span class="job-desc">${esc(job.desc || '')}</span>
          <span class="job-meta">约${job.days || 1}天 · 工钱${job.payMin || 0}–${job.payMax || 0}文 · 耗气血${job.hpCost || 0}</span>
        </button>
      `).join('') || '<div class="muted small" style="padding:8px 0;">这一带眼下没有招零工的地方，换个地界看看。</div>';
      body.innerHTML = `
        ${ui.error ? `<div class="action-result error"><div class="line">${esc(ui.error)}</div></div>` : ''}
        <div data-testid="mortal-job-list">${rows}</div>
      `;
      body.querySelectorAll('[data-mortal-job]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = doMortalJob(state, btn.getAttribute('data-mortal-job'));
          if (!res || !res.ok) {
            ui.error = (res && res.msg) || '这桩活没干成。';
            api.refresh();
            return;
          }
          ui.error = '';
          api.close();
          commitKeepModal(ctx, res.msg);
          if (res.ascended && res.ascended.ascended) {
            triggerAscension(ctx, res.ascended);
          } else if (res.omenTriggered) {
            openOmenModal(ctx, res.omenTriggered);
          }
        });
      });
    },
  });
}

function handleCaseShortcut(state, ctx) {
  const res = advanceActiveCase(state);
  if (!res || !res.ok) {
    if (res && res.msg) toast(ctx, res.msg);
    if (ctx && typeof ctx.render === 'function') ctx.render();
    if (ctx && typeof ctx.save === 'function') ctx.save();
    return;
  }
  if (res.needCombat && res.enemy) {
    commitKeepModal(ctx, res.msg);
    const opts = res.combatOpts || { kind: 'case', caseId: res.caseId, caseStepIdx: res.caseStepIdx };
    if (typeof ctx.startCaseCombat === 'function') ctx.startCaseCombat(res.enemy, opts);
    else if (typeof ctx.startCombat === 'function') ctx.startCombat(res.enemy, opts);
    return;
  }
  if (ctx && typeof ctx.render === 'function') ctx.render();
  if (ctx && typeof ctx.save === 'function') ctx.save();
  openCaseStepResultModal(ctx, res);
}

function openCaseStepResultModal(ctx, res) {
  const reward = res && res.reward ? res.reward : null;
  const rewardParts = [];
  if (reward) {
    if (reward.exp) rewardParts.push(`修为+${reward.exp}`);
    if (reward.money) rewardParts.push(`灵钱+${reward.money}文`);
    if (reward.shards) rewardParts.push(`碎箓+${reward.shards}`);
    for (const row of reward.items || []) {
      const item = getItemById(row.id);
      rewardParts.push(`${item ? item.name : row.id}×${row.qty || 1}`);
    }
  }
  ctx.openModal({
    title: res.caseData ? `案卷 · ${res.caseData.shortTitle || res.caseData.title}` : '追查案卷',
    testid: 'case-step-modal',
    onMount(body, api) {
      body.innerHTML = `
        ${res.clue ? `<div class="event-text" data-testid="case-clue">${esc(res.clue)}</div>` : ''}
        <div class="action-result"><div class="line">${esc(res.msg || '')}</div></div>
        ${rewardParts.length ? `<div class="stat-line"><span class="k">这一步所得</span><span class="v">${esc(rewardParts.join(' · '))}</span></div>` : ''}
        ${res.readyToClose ? '<div class="muted small" style="margin-top:8px;">末步已查明，去「宗门 → 黑山案卷」当众落印或悄悄压下。</div>' : ''}
        <div class="btn-row" style="margin-top:12px;">
          <button type="button" class="btn btn-primary btn-block" data-testid="modal-ok">知道了</button>
        </div>
      `;
      const ok = body.querySelector('[data-testid="modal-ok"]');
      if (ok) ok.addEventListener('click', () => api.close());
    },
  });
}

function doMeditate(state, ctx, mode = 'bare', opts = {}) {
  const res = meditate(state, mode, opts);
  if (!res) return;
  if (res.ok === false) {
    toast(ctx, res.msg || '眼下闭不了关。');
    return;
  }
  let msg = res.msg;
  if (res.readyToBreak) msg += ' 修为圆满，可以试着冲关。';
  commit(ctx, msg);
  if (res.ambushEncounter) {
    openEncounterModal(ctx, res.ambushEncounter);
  } else {
    const crisis = res.days >= 10 || mode !== 'bare' ? maybeTriggerWorldCrisis(state, 'meditate') : null;
    if (crisis) openCrisisModal(ctx, crisis);
  }
}

function openTravelModal(ctx, target) {
  const ui = { error: '' };
  ctx.openModal({
    title: `前往 ${target.name}`,
    testid: 'travel-modal',
    onMount(body, api) {
      const state = ctx.getState();
      const player = state.player;
      const plan = getTravelPlan(state, target.id);
      const timeLabel = plan.days > 0 ? `${plan.days}天` : '瞬至（0天）';
      const costParts = [];
      if (plan.moneyCost > 0) costParts.push(`${plan.moneyCost}文`);
      if (plan.mpCost > 0) costParts.push(`灵力${plan.mpCost}`);
      const costSummary = costParts.length ? costParts.join(' · ') : '无耗费';
      const confirmLabel = `${plan.modeName}前往（${costSummary} · ${plan.days > 0 ? `${plan.days}天` : '瞬至'}）`;
      body.innerHTML = `
        <img class="detail-image" src="${esc(target.scene)}" alt="${esc(target.name)}" />
        <div class="scene-name-row">
          <span class="scene-name">${esc(target.name)}</span>
          <span class="scene-danger">${esc(target.dangerLabel || '')}</span>
        </div>
        <p class="scene-desc">${esc(target.desc)}</p>
        <div class="stat-line"><span class="k">出行方式</span><span class="v primary">${esc(plan.modeName)}</span></div>
        <div class="stat-line"><span class="k">耗时</span><span class="v num">${esc(timeLabel)}</span></div>
        ${plan.moneyCost > 0 ? `<div class="stat-line"><span class="k">路费</span><span class="v num">${plan.moneyCost}文（有${Number(player.money) || 0}文）</span></div>` : '<div class="stat-line"><span class="k">路费</span><span class="v">免凡间路费</span></div>'}
        ${plan.mpCost > 0 ? `<div class="stat-line"><span class="k">耗灵</span><span class="v num">${plan.mpCost}点（有${Math.floor(Number(player.mp) || 0)}点）</span></div>` : ''}
        <div class="stat-line"><span class="k">推荐境界</span><span class="v">${esc(getRealmLabel(target.minRealm, 0))}</span></div>
        <div class="stat-line"><span class="k">常见对手</span><span class="v">${esc(target.enemyPoolHint || '')}</span></div>
        <div class="small muted" style="margin:6px 0;">${esc(plan.desc)}</div>
        ${plan.underRealm ? '<div class="action-result error"><div class="line">此地比你境界高一截，路上容易撞上硬茬。</div></div>' : ''}
        ${!plan.canAffordMp ? `<div class="action-result error"><div class="line">灵力不足，施展「${esc(plan.modeName)}」需${plan.mpCost}点灵力。</div></div>` : ''}
        ${ui.error ? `<div class="action-result error"><div class="line">${esc(ui.error)}</div></div>` : ''}
        <div class="btn-row" style="margin-top:12px;">
          <button type="button" class="btn btn-primary btn-block" data-testid="travel-confirm" ${plan.canTravel ? '' : 'disabled'}>${esc(confirmLabel)}</button>
          ${!plan.canAffordMp ? '<button type="button" class="btn btn-block" data-testid="travel-rest-recover">原地调息回气（3天）</button>' : ''}
        </div>
      `;
      const restBtn = body.querySelector('[data-testid="travel-rest-recover"]');
      if (restBtn) {
        restBtn.addEventListener('click', () => {
          const r = restAndRecover(state, { source: 'map', days: 3 });
          if (r && r.ok) {
            ctx.render();
            ctx.save();
            toast(ctx, r.msg);
            if (r.ambushEncounter) {
              api.close();
              openEncounterModal(ctx, r.ambushEncounter);
              return;
            }
            api.refresh();
          } else {
            toast(ctx, (r && r.msg) || '调息未成。');
          }
        });
      }
      const confirm = body.querySelector('[data-testid="travel-confirm"]');
      if (confirm) {
        confirm.addEventListener('click', () => {
          const res = travelToRegion(state, target.id);
          if (!res.ok) {
            ui.error = res.msg || '走不成。';
            api.refresh();
            return;
          }
          api.close();
          commitKeepModal(ctx, res.msg);
          if (res.ambushEncounter) {
            openEncounterModal(ctx, res.ambushEncounter);
          } else if (res.ambushEnemy) {
            ctx.startCombat(res.ambushEnemy, { kind: 'wild' });
          } else {
            const crisis = maybeTriggerWorldCrisis(state, 'travel');
            if (crisis) openCrisisModal(ctx, crisis);
          }
        });
      }
    },
  });
}

/* ======================== 洞府 Tab ======================== */

function renderMortalCaveTab(state, el, ctx) {
  const player = state.player;
  const hasToken = getItemQty(state, 'sect_recommend_token') > 0;
  const hasBrokenPage = getItemQty(state, 'yinqi_broken_page') > 0;
  const hasBook = getItemQty(state, 'market_yinqi_book') > 0;
  const hasAnyClue = hasToken || hasBrokenPage || hasBook;
  const omen = getMortalOmenStatus(state);
  const studyCount = omen.studyCount || 0;
  const mealLabel = Number(player.money) >= 12 ? '吃口热饭（12文 · 饱腹+55）' : '领碗热粥（免费 · 1天）';

  const omenLogsHtml = omen.logs.length > 0
    ? omen.logs.slice(0, 3).map((row) => `<div class="omen-log-item"><strong>${esc(row.title)}：</strong>${esc(row.text)}</div>`).join('')
    : '<div class="muted small">暂未感应到灵气异样。多在坊市走动、扛活打架，机缘自然找上门。</div>';

  let chanceHtml = '';
  if (hasToken) {
    chanceHtml += `
      <button type="button" class="btn btn-primary btn-block" data-testid="mortal-use-token">凭引荐牌拜入山门</button>
    `;
  }
  if (hasBrokenPage) {
    const label = studyCount === 0 ? '初参残页 · 感气（3天）' : '引气破关 · 踏入仙途（6天）';
    chanceHtml += `
      <button type="button" class="btn btn-primary btn-block" data-testid="mortal-study-broken-steady">${label}</button>
      <button type="button" class="btn btn-danger btn-block" data-testid="mortal-study-broken-bold">借野气强冲（债印+1）</button>
    `;
  }
  if (hasBook) {
    const label = studyCount === 0 ? '初参旧册 · 感气（3天）' : '依册破关 · 踏入仙途（6天）';
    chanceHtml += `
      <button type="button" class="btn btn-primary btn-block" data-testid="mortal-study-book">${label}</button>
    `;
  }
  if (!hasAnyClue) {
    chanceHtml = `
      <ul class="mortal-hint-list" data-testid="mortal-clue-hints">
        <li>去大城坊市转转，旧书摊上可能压着发黄吐纳册子。</li>
        <li>多和引气入道的修士搭话，好感到了二十五，可以开口请教。</li>
        <li>替宗门杂役跑跑腿，兴许能混到一块引荐牌。</li>
        <li>实在无门，就在野地里硬打三场恶斗，以武入道。</li>
      </ul>
    `;
  }

  el.innerHTML = `
    <div class="cave-tab" data-testid="tab-cave">
      <div class="scene-banner cave-banner" data-testid="cave-banner">
        <img src="assets/scenes/scene-cave.webp" alt="落脚处" />
      </div>

      <h2 class="sec-title">仙缘预兆 <span class="sec-sub">${esc(omen.stageName)} · ${omen.progress}%</span></h2>
      <div class="omen-box" data-testid="mortal-omen-box">
        <div class="bar" style="margin-bottom:8px;"><div class="bar-fill mp" style="width:${omen.progress}%"></div></div>
        <div class="omen-next"><strong>去向提示：</strong>${esc(omen.nextHint)}</div>
        <div class="omen-logs">${omenLogsHtml}</div>
      </div>

      <h2 class="sec-title">歇脚补给 <span class="sec-sub">饱腹 ${Math.round(Number(player.satiety !== undefined ? player.satiety : 85))}/100</span></h2>
      <div class="mortal-rest-block">
        <div class="btn-row">
          <button type="button" class="btn" data-testid="mortal-eat-meal">${esc(mealLabel)}</button>
          <button type="button" class="btn btn-primary" data-testid="mortal-rest">歇脚回血（5天）</button>
        </div>
        <div class="muted small" style="margin-top:6px;">歇脚期间照样要耗口粮，断粮会饿掉气血。</div>
      </div>

      <h2 class="sec-title">寻仙机缘 <span class="sec-sub">${hasAnyClue ? '行囊里已有门路' : '尚无门路'}</span></h2>
      <div class="mortal-chance-block" data-testid="mortal-chance">${chanceHtml}</div>

      <div data-testid="mortal-save-wrap"></div>
    </div>
  `;

  const mealBtn = el.querySelector('[data-testid="mortal-eat-meal"]');
  if (mealBtn) {
    mealBtn.addEventListener('click', () => {
      const res = eatHotMeal(state);
      if (res && res.ok) commit(ctx, res.msg);
      else toast(ctx, (res && res.msg) || '这顿没吃上。');
    });
  }

  const restBtn = el.querySelector('[data-testid="mortal-rest"]');
  if (restBtn) {
    restBtn.addEventListener('click', () => {
      const res = restAsMortal(state, 5);
      if (res && res.ok) commit(ctx, res.msg);
      else toast(ctx, (res && res.msg) || '歇脚没歇成。');
    });
  }

  const finishAscend = (res) => {
    if (res && res.ok && res.ascended) {
      triggerAscension(ctx, res);
      return true;
    }
    return false;
  };

  const tokenBtn = el.querySelector('[data-testid="mortal-use-token"]');
  if (tokenBtn) {
    tokenBtn.addEventListener('click', () => {
      const res = useRecommendTokenToAscend(state);
      if (finishAscend(res)) return;
      toast(ctx, (res && res.msg) || '引荐牌没递出去。');
    });
  }

  const study = (itemId, mode) => {
    const res = tryStudyManualToAscend(state, itemId, mode);
    if (finishAscend(res)) return;
    if (res && res.omenOnly && res.omenTriggered) {
      if (ctx.render) ctx.render();
      if (ctx.save) ctx.save();
      openOmenModal(ctx, res.omenTriggered);
      return;
    }
    if (res && (res.failed || res.ok || res.hungry)) {
      commitKeepModal(ctx, res.msg || '');
    } else {
      toast(ctx, (res && res.msg) || '这一页读不动。');
    }
  };

  const steadyPageBtn = el.querySelector('[data-testid="mortal-study-broken-steady"]');
  if (steadyPageBtn) {
    steadyPageBtn.addEventListener('click', () => study('yinqi_broken_page', 'steady'));
  }
  const boldPageBtn = el.querySelector('[data-testid="mortal-study-broken-bold"]');
  if (boldPageBtn) {
    boldPageBtn.addEventListener('click', () => study('yinqi_broken_page', 'bold'));
  }
  const bookBtn = el.querySelector('[data-testid="mortal-study-book"]');
  if (bookBtn) {
    bookBtn.addEventListener('click', () => study('market_yinqi_book', 'steady'));
  }

  const saveWrap = el.querySelector('[data-testid="mortal-save-wrap"]');
  if (saveWrap) renderCaveSave(state, saveWrap, ctx);
}

function renderCaveAwayPanel(state, el, ctx, caveInfo, caveLoc) {
  const player = state.player;
  const talismanQty = getItemQty(state, 'cave_return_talisman');
  const recallLearned = player.caveRecallLearned === true;
  const recallCost = getCaveRecallCost(state);
  const canCastRecall = recallLearned && (Number(player.mp) || 0) >= recallCost;
  const travelPlan = getTravelPlan(state, caveLoc.caveRegionId);
  const curReg = getRegion(player.regionId);
  const timeTxt = travelPlan && travelPlan.days > 0 ? `${travelPlan.days}天` : '瞬至';
  const costParts = [];
  if (travelPlan && travelPlan.moneyCost > 0) costParts.push(`${travelPlan.moneyCost}文`);
  if (travelPlan && travelPlan.mpCost > 0) costParts.push(`灵力${travelPlan.mpCost}`);
  const travelLabel = travelPlan
    ? `${travelPlan.modeName}返回【${caveLoc.caveRegionName}】（${[...costParts, timeTxt].join(' · ')}）`
    : `赶路返回【${caveLoc.caveRegionName}】`;

  el.innerHTML = `
    <div class="cave-away-panel" data-testid="cave-away-panel">
      <div class="cave-away-title">洞府远在异州 · ${esc(caveInfo.caveName)}</div>
      <div class="stat-line"><span class="k">洞府所在</span><span class="v primary">${esc(caveLoc.caveRegionName)}</span></div>
      <div class="stat-line"><span class="k">当前位置</span><span class="v">${esc(caveLoc.currentRegionName)}</span></div>
      <div class="cave-away-actions">
        <button type="button" class="btn btn-primary btn-block" data-testid="cave-teleport-art" ${canCastRecall ? '' : 'disabled'}>${recallLearned ? `施展「归府缩地术」瞬回（耗${recallCost}灵力）` : '尚未习得「归府缩地术」'}</button>
        <button type="button" class="btn btn-block" data-testid="cave-teleport-talisman" ${talismanQty > 0 ? '' : 'disabled'}>使用「缩地归府符」瞬回（有${talismanQty}张）</button>
        ${talismanQty <= 0 && curReg.hasMarket ? '<button type="button" class="btn btn-ghost btn-block" data-testid="cave-goto-market-talisman">去本地坊市购买归府符</button>' : ''}
        <button type="button" class="btn btn-block" data-testid="cave-travel-back" ${travelPlan && travelPlan.canTravel ? '' : 'disabled'}>${esc(travelLabel)}</button>
      </div>
      <div class="cave-away-hint">洞府闭关、药圃和丹炉均须人回洞府才可操持。习得「归府缩地术」的门路：晋升宗门内门自动获传、宗门藏经阁 35 贡献兑换秘卷，或金丹期在自家洞府耗 1 片碎箓参悟。</div>
    </div>
  `;

  const artBtn = el.querySelector('[data-testid="cave-teleport-art"]');
  if (artBtn) {
    artBtn.addEventListener('click', () => {
      const res = teleportToCaveByArt(state);
      if (res && res.ok) commit(ctx, res.msg);
      else toast(ctx, (res && res.msg) || '传送失败。');
    });
  }
  const talBtn = el.querySelector('[data-testid="cave-teleport-talisman"]');
  if (talBtn) {
    talBtn.addEventListener('click', () => {
      const res = teleportToCaveByTalisman(state);
      if (res && res.ok) commit(ctx, res.msg);
      else toast(ctx, (res && res.msg) || '归府符没催动。');
    });
  }
  const marketBtn = el.querySelector('[data-testid="cave-goto-market-talisman"]');
  if (marketBtn) {
    marketBtn.addEventListener('click', () => openMarketModal(ctx));
  }
  const backBtn = el.querySelector('[data-testid="cave-travel-back"]');
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      const res = travelToRegion(state, caveLoc.caveRegionId);
      if (!res || !res.ok) {
        toast(ctx, (res && res.msg) || '眼下赶不回去。');
        return;
      }
      commit(ctx, res.msg);
      if (res.ambushEncounter) openEncounterModal(ctx, res.ambushEncounter);
    });
  }
}

function renderCaveTab(state, el, ctx) {
  if (state.player && state.player.isMortal === true) {
    renderMortalCaveTab(state, el, ctx);
    return;
  }
  const caveInfo = getCaveArrayInfo(state);
  const caveLoc = isPlayerAtCave(state);
  const subs = [
    { id: 'cultivate', label: '修炼', testid: 'cave-sub-cultivate' },
    { id: 'garden', label: caveInfo.owned ? '洞府药圃' : '置办洞府', testid: 'cave-sub-garden' },
    { id: 'alchemy', label: '丹炉参悟', testid: 'cave-sub-alchemy' },
    { id: 'save', label: '存档', testid: 'cave-sub-save' },
  ];
  el.innerHTML = `
    <div class="cave-tab" data-testid="tab-cave">
      <div class="scene-banner cave-banner" data-testid="cave-banner">
        <img src="assets/scenes/scene-cave.webp" alt="${esc(caveInfo.caveName)}" />
      </div>
      <div class="sub-tabs" data-testid="cave-sub-tabs">
        ${subs.map((sub) => `<button type="button" class="sub-tab${caveSubTab === sub.id ? ' active' : ''}" data-testid="${sub.testid}" data-cave-sub="${sub.id}">${sub.label}</button>`).join('')}
      </div>
      <div class="cave-sub-body" data-testid="cave-sub-body"></div>
    </div>
  `;
  el.querySelectorAll('[data-cave-sub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('data-cave-sub');
      if (!next || next === caveSubTab) return;
      caveSubTab = next;
      renderCaveTab(state, el, ctx);
    });
  });
  const body = el.querySelector('[data-testid="cave-sub-body"]');
  if (!body) return;
  if (caveSubTab === 'save') {
    renderCaveSave(state, body, ctx);
    return;
  }
  if (caveLoc.owned && !caveLoc.atCave) {
    renderCaveAwayPanel(state, body, ctx, caveInfo, caveLoc);
    return;
  }
  if (caveSubTab === 'garden') renderCaveGarden(state, body, ctx);
  else if (caveSubTab === 'alchemy') renderCaveAlchemy(state, body, ctx);
  else renderCaveCultivate(state, body, ctx);
}

function renderCaveCultivate(state, el, ctx) {
  const player = state.player;
  const info = getBreakthroughInfo(state);
  const bigu = getBiguStatus(player);
  const foodDays = estimateFoodDaysAvailable(state);
  const medOptions = getMeditationOptions(state);
  const fates = (player.breakthroughFates || [])
    .map((id) => BREAKTHROUGH_FATES.find((f) => f.id === id))
    .filter(Boolean);
  const pending = Array.isArray(player.pendingFateChoices) ? player.pendingFateChoices : [];
  const expPct = info.needExp > 0 ? Math.min(100, Math.round((info.curExp / info.needExp) * 100)) : 100;

  const fatesHtml = fates.length > 0
    ? fates.map((fate) => `
        <div class="fate-list-row" data-testid="cave-fate-${fate.id}">
          <div class="name">${esc(fate.name)}</div>
          <div class="desc">${esc(fate.desc)}</div>
          <div class="desc cinnabar">${esc(fate.costNote || '')}</div>
        </div>
      `).join('')
    : '<div class="muted small" style="padding:8px 0;">还没改过命。每次大境界冲关过后，可从三道逆天改命里选一道。</div>';

  const medHtml = medOptions.map((opt) => `
    <button type="button" class="meditate-card${opt.available ? '' : ' disabled'}" data-testid="cave-meditate-${opt.id}" data-med-mode="${opt.id}" ${opt.available ? '' : 'disabled'}>
      <div class="med-top">
        <span class="med-name">${esc(opt.name)}</span>
        <span class="med-exp num">+${opt.estExp} 修为</span>
      </div>
      <div class="med-meta">${opt.days}天 · ${esc(opt.costLabel)}${!opt.foodOk ? ' · <b class="cinnabar">口粮不足</b>' : ''}</div>
      <div class="med-desc">${esc(opt.desc)}</div>
    </button>
  `).join('');

  const itemLine = info.needItemName
    ? `<div class="stat-line"><span class="k">${info.isMajor ? '破境丹' : '冲关丹药'}</span><span class="v">${esc(info.needItemName)} ${info.curQty}/${info.needQty}</span></div>`
    : '';
  const shardLine = info.needShards > 0
    ? `<div class="stat-line"><span class="k">碎箓</span><span class="v num">${info.curShards}/${info.needShards}</span></div>`
    : '';

  const foodLine = bigu.isFasting
    ? '已辟谷 · 闭关不耗口粮'
    : `${bigu.label} · 饱腹 ${Math.round(Number(player.satiety !== undefined ? player.satiety : 85))}/100 · 可撑约 ${foodDays} 天`;
  const caveInfo = getCaveArrayInfo(state);
  const dwellingLine = `${caveInfo.caveName} · ${caveInfo.name}（修为×${caveInfo.expMul}）`;

  const derivedCave = computeDerivedStats(state);
  const toxInfo = getPillToxicityInfo(player);
  const toxCls = toxInfo.val >= 70 ? ' danger' : (toxInfo.val >= 40 ? ' warn' : '');
  const toxEffectTxt = toxInfo.blocked ? '丹毒闭脉（暂不可吞丹）' : `药效 ${Math.round(toxInfo.expMul * 100)}%`;

  el.innerHTML = `
    <div data-testid="cave-cultivate">
      <h2 class="sec-title">闭关修炼 <span class="sec-sub">${esc(getRealmLabel(player.realmIdx, player.stageIdx))} · ${esc(getDateLabel(state.clock))}</span></h2>
      <div class="stat-line"><span class="k">当前居所</span><span class="v">${esc(dwellingLine)}</span></div>
      ${caveInfo.owned && caveInfo.regionName ? `<div class="stat-line"><span class="k">洞府位置</span><span class="v primary">${esc(caveInfo.regionName)}</span></div>` : ''}
      <div class="stat-line"><span class="k">生存状态</span><span class="v">${esc(foodLine)}</span></div>
      <div class="tox-box${toxCls}" data-testid="cave-toxicity-status">
        <span>丹毒 <b class="num">${toxInfo.val}/100</b> · ${esc(toxInfo.label)}</span>
        <span class="num">${esc(toxEffectTxt)}</span>
      </div>
      ${derivedCave.injuryNote ? `<div class="injury-banner" data-testid="cave-injury-status">${esc(derivedCave.injuryNote)}</div>` : ''}
      <div class="cave-rest-bar">
        <button type="button" class="btn btn-sm" data-testid="cave-rest-recover">洞府调息 · 回血回灵（3天）</button>
        ${caveInfo.owned && !player.caveRecallLearned && Number(player.realmIdx) >= 2 ? '<button type="button" class="btn btn-sm btn-primary" data-testid="cave-learn-recall">参悟「归府缩地术」（1碎箓）</button>' : ''}
      </div>
      ${!caveInfo.owned ? `
        <div class="action-result" style="margin:6px 0 8px;">
          <div class="line">名下还没有自己的洞府，只能暂住${esc(caveInfo.caveName)}。置办洞府后才能布聚灵阵、开药田和支丹炉。</div>
          <div class="btn-row" style="margin-top:6px;">
            <button type="button" class="btn btn-sm btn-primary" data-testid="cave-goto-acquire">去置办洞府</button>
          </div>
        </div>
      ` : ''}
      <div class="meditate-grid" data-testid="meditate-grid">${medHtml}</div>
      <div class="muted small" style="margin-top:6px;">丹药和干粮可在坊市购买，或在「药圃 / 丹炉」自给。债印太重或仇敌太多时，十天闭关可能被人打断。</div>

      <h2 class="sec-title">突破渡劫 <span class="sec-sub">${esc(info.currentRealmLabel)} → ${esc(info.hasNext ? info.nextRealmLabel : '已至尽头')}</span></h2>
      <div class="progress-line">
        <span>当前修为</span>
        <span class="num">${info.curExp} / ${info.needExp}</span>
      </div>
      <div class="bar" style="margin-bottom:8px;"><div class="bar-fill mp" style="width:${expPct}%"></div></div>
      <div class="stat-line"><span class="k">主修心法</span><span class="v">${esc(info.passiveSkillName || '野路吐纳')} · 最高至${esc(info.manualMaxLabel || '筑基后期')}</span></div>
      ${info.hasNext && info.companionGuard ? `<div class="stat-line"><span class="k">道侣护心</span><span class="v primary">${esc(info.companionGuard.name)}（${info.isMajor ? `劫伤-${info.companionGuard.pct}%` : '稳关+6%'}）</span></div>` : ''}
      ${itemLine}
      ${shardLine}
      <div class="stat-line"><span class="k">冲关路数</span><span class="v">${info.isMajor ? '大境界 · 需渡天规报错劫' : (info.hasNext ? (info.realmIdx >= 1 ? `小境界 · 耗${info.minorDays}天 · 稳妥度约 ${info.minorSuccessPct}%` : `小境界 · 耗${info.minorDays}天 · 稳过`) : '—')}</span></div>
      ${info.reason ? `<div class="action-result ${info.canBreak ? '' : 'error'}"><div class="line">${esc(info.reason)}</div></div>` : ''}
      ${pending.length > 0 ? `<div class="action-result"><div class="line">冲关成功，眼前浮着三道逆天改命，尚未选定。</div></div>` : ''}
      <div class="btn-row" style="margin-top:10px;">
        ${!info.hasNext && info.canAscendFinale
          ? '<button type="button" class="btn btn-danger-solid btn-block" data-testid="endgame-open-btn">开启无主纪终章</button>'
          : (pending.length > 0
            ? '<button type="button" class="btn btn-danger-solid btn-block" data-testid="cave-fate-pick">三选一 · 逆天改命</button>'
            : '<button type="button" class="btn btn-primary btn-block" data-testid="cave-breakthrough">尝试突破</button>')}
      </div>

      <h2 class="sec-title">逆天改命 <span class="sec-sub">已得 ${fates.length} 道</span></h2>
      <div>${fatesHtml}</div>
    </div>
  `;

  const gotoAcquireBtn = el.querySelector('[data-testid="cave-goto-acquire"]');
  if (gotoAcquireBtn) {
    gotoAcquireBtn.addEventListener('click', () => {
      caveSubTab = 'garden';
      if (ctx.render) ctx.render();
    });
  }

  const restCaveBtn = el.querySelector('[data-testid="cave-rest-recover"]');
  if (restCaveBtn) {
    restCaveBtn.addEventListener('click', () => {
      const res = restAndRecover(state, { source: 'cave', days: 3 });
      if (res && res.ok) commit(ctx, res.msg);
      else toast(ctx, (res && res.msg) || '眼下不必调息。');
    });
  }

  const learnRecallBtn = el.querySelector('[data-testid="cave-learn-recall"]');
  if (learnRecallBtn) {
    learnRecallBtn.addEventListener('click', () => {
      const res = comprehendCaveRecallArt(state);
      if (res && res.ok) commit(ctx, res.msg);
      else toast(ctx, (res && res.msg) || '参悟未成。');
    });
  }

  el.querySelectorAll('[data-med-mode]').forEach((btn) => {
    btn.addEventListener('click', () => doMeditate(state, ctx, btn.getAttribute('data-med-mode'), { fromCave: true }));
  });

  const breakBtn = el.querySelector('[data-testid="cave-breakthrough"]');
  if (breakBtn) breakBtn.addEventListener('click', () => openBreakthroughModal(ctx, { source: 'cave' }));
  const fateBtn = el.querySelector('[data-testid="cave-fate-pick"]');
  if (fateBtn) fateBtn.addEventListener('click', () => openBreakthroughModal(ctx, { source: 'cave' }));
  const endgameBtn = el.querySelector('[data-testid="endgame-open-btn"]');
  if (endgameBtn) endgameBtn.addEventListener('click', () => openEndgameModal(ctx));
}

function renderCaveGarden(state, el, ctx) {
  const info = getCaveArrayInfo(state);
  if (!info.owned) {
    const options = getCaveAcquireOptions(state);
    const optHtml = options.map((opt) => `
      <div class="meditate-card${opt.available ? '' : ' disabled'}" data-testid="cave-acquire-row-${esc(opt.id)}">
        <div class="med-top">
          <span class="med-name">${esc(opt.name)}</span>
          <span class="small primary">${esc(opt.costText)}</span>
        </div>
        <div class="med-desc">${esc(opt.desc)}</div>
        ${!opt.available && opt.reason ? `<div class="small cinnabar" style="margin-top:4px;">${esc(opt.reason)}</div>` : ''}
        <div class="btn-row" style="margin-top:8px;">
          <button type="button" class="btn btn-sm ${opt.available ? 'btn-primary' : 'btn-ghost'}" data-testid="cave-acquire-${esc(opt.id)}" data-acquire="${esc(opt.id)}" ${opt.available ? '' : 'disabled'}>${opt.available ? '立契置办' : '条件未足'}</button>
        </div>
      </div>
    `).join('');
    el.innerHTML = `
      <div data-testid="cave-acquire-panel">
        <h2 class="sec-title">开辟洞府 <span class="sec-sub">当前暂住：${esc(info.caveName)}</span></h2>
        <div class="muted small" style="margin-bottom:8px;">散修和外门弟子都不白送洞府。盘下或领到毛坯洞府后，聚灵阵、药田和丹炉再一样一样置办起来。</div>
        <div class="meditate-grid">${optHtml}</div>
      </div>
    `;
    el.querySelectorAll('[data-acquire]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = acquireCave(state, btn.getAttribute('data-acquire'));
        if (res && res.ok) commit(ctx, res.msg);
        else toast(ctx, (res && res.msg) || '洞府没置办成。');
      });
    });
    return;
  }

  const seedList = HERB_SEEDS.map((seed) => ({ seed, qty: getItemQty(state, seed.id) }))
    .filter((row) => row.qty > 0);
  const arrayActionLabel = info.level <= 0
    ? `布设${info.nextName || '青石引露阵'}（${info.nextCostMoney}文 · ${info.nextCostShards}片碎箓）`
    : `升级聚灵阵`;

  const nextHtml = info.isMax
    ? '<div class="action-result"><div class="line">已布到洞天聚灵阵，再往上没路了。</div></div>'
    : `
      <div class="progress-line">
        <span>${info.level <= 0 ? '首座阵法' : '下一级'} ${esc(info.nextName || '')}</span>
        <span class="num">${info.nextCostMoney}文 · ${info.nextCostShards}片碎箓</span>
      </div>
      <div class="muted small">${info.level <= 0 ? '布阵后' : '升级后'}：修为×${info.nextExpMul} · 月回气+${info.nextMonthlyRegenBonus} · 稀有词条+${Math.round((Number(info.nextRareAffixBonus) || 0) * 100)}%</div>
      <div class="btn-row" style="margin-top:8px;">
        <button type="button" class="btn btn-primary btn-block" data-testid="cave-upgrade-array">${esc(arrayActionLabel)}</button>
      </div>
    `;

  const unlocked = Math.max(0, Math.min(3, Number(info.plotsUnlocked) || 0));
  const plots = [0, 1, 2].map((idx) => {
    if (idx >= unlocked) {
      const isNext = idx === unlocked;
      const unlockCost = info.nextPlotCost || 40;
      return `
        <div class="cave-plot empty" data-testid="cave-plot-${idx}">
          <div class="plot-head">
            <span class="plot-idx">第${idx + 1}块药田</span>
            <span class="plot-state">未开垦</span>
          </div>
          <div class="plot-desc">还是堆满碎石的荒地，清理出来才能种灵草。</div>
          <div class="plot-foot">
            <span class="muted small">${isNext ? `开垦需 ${unlockCost} 文` : '先开垦前一块'}</span>
            ${isNext
              ? `<button type="button" class="btn btn-primary btn-sm" data-testid="cave-unlock-plot">开垦（${unlockCost}文）</button>`
              : '<span class="small muted">未解锁</span>'}
          </div>
        </div>
      `;
    }
    const plot = info.plots ? info.plots[idx] : null;
    if (!plot) {
      const seedBtns = seedList.length > 0
        ? seedList.map(({ seed, qty }) => `
            <button type="button" class="seed-btn" data-testid="cave-plant-${idx}-${esc(seed.id)}" data-plant-plot="${idx}" data-plant-seed="${esc(seed.id)}">
              <span>${esc(seed.name)}</span>
              <small>×${qty} · ${seed.growDays}天熟</small>
            </button>
          `).join('')
        : '<span class="muted small">背囊里没有灵草种子，永宁坊市里能买到。</span> <button type="button" class="btn btn-sm" data-testid="cave-seed-shortage">买种子 / 查途径</button>';
      return `
        <div class="cave-plot empty" data-testid="cave-plot-${idx}">
          <div class="plot-head">
            <span class="plot-idx">第${idx + 1}块药田</span>
            <span class="plot-state">空地</span>
          </div>
          <div class="seed-pick-row">${seedBtns}</div>
        </div>
      `;
    }
    const seed = getSeedById(plot.seedId);
    const seedName = seed ? seed.name : '灵草';
    const remain = Math.max(0, Number(plot.remainingDays) || 0);
    const mature = remain <= 0;
    const yieldItem = seed ? getItemById(seed.yieldItemId) : null;
    const yieldName = yieldItem ? yieldItem.name : seedName;
    return `
      <div class="cave-plot ${mature ? 'mature' : 'growing'}" data-testid="cave-plot-${idx}">
        <div class="plot-head">
          <span class="plot-idx">第${idx + 1}块药田 · ${esc(seedName)}</span>
          <span class="plot-state${mature ? ' mature' : ''}">${mature ? '已成熟' : `还差 ${Math.ceil(remain)} 天`}</span>
        </div>
        <div class="plot-desc">${esc(seed ? seed.desc : '')}</div>
        <div class="plot-foot">
          <span class="muted small">收成：${esc(yieldName)}×${seed ? seed.yieldQty : 1}</span>
          ${mature
            ? `<button type="button" class="btn btn-primary btn-sm" data-testid="cave-harvest-${idx}" data-harvest-plot="${idx}">一键收获</button>`
            : '<span class="small muted">生长中</span>'}
        </div>
      </div>
    `;
  }).join('');

  el.innerHTML = `
    <div data-testid="cave-garden">
      <h2 class="sec-title">${esc(info.caveName)} · 聚灵阵 <span class="sec-sub">${esc(info.name)} · ${info.level}/${info.maxLevel} 级</span></h2>
      <div class="array-panel" data-testid="cave-array-info">
        <div class="array-row"><span>修为倍率</span><b class="num">×${info.expMul}</b></div>
        <div class="array-row"><span>月回气</span><b class="num">+${info.monthlyRegenBonus}</b></div>
        <div class="array-row"><span>稀有词条加成</span><b class="num">+${Math.round((Number(info.rareAffixBonus) || 0) * 100)}%</b></div>
        <div class="array-desc">${esc(info.desc || '')}</div>
      </div>
      ${nextHtml}

      <h2 class="sec-title">灵草药田 <span class="sec-sub">已开垦 ${unlocked}/3 块</span></h2>
      <div class="plot-list">${plots}</div>
    </div>
  `;

  const unlockBtn = el.querySelector('[data-testid="cave-unlock-plot"]');
  if (unlockBtn) {
    unlockBtn.addEventListener('click', () => {
      const curInfo = getCaveArrayInfo(state);
      const cost = curInfo.nextPlotCost || 40;
      if ((Number(state.player.money) || 0) < cost) {
        openShortageModal(ctx, {
          title: '开垦药田缺钱',
          subtitle: '攒够灵钱即可清理碎石开出药田。',
          missing: [{ kind: 'money', id: 'money', name: '灵钱', need: cost }],
        });
        return;
      }
      const res = unlockCavePlot(state);
      if (res && res.ok) commit(ctx, res.msg);
      else toast(ctx, (res && res.msg) || '这块地没开出来。');
    });
  }

  const seedShortBtn = el.querySelector('[data-testid="cave-seed-shortage"]');
  if (seedShortBtn) {
    seedShortBtn.addEventListener('click', () => {
      const missingSeeds = [
        { kind: 'item', id: 'seed_qinglu', name: '青露草籽', need: 1 },
        { kind: 'item', id: 'seed_chixue', name: '赤血藤籽', need: 1 },
        { kind: 'item', id: 'seed_yinbai', name: '阴柏苗', need: 1 },
      ];
      if ((Number(state.player.realmIdx) || 0) >= 5) {
        missingSeeds.push({ kind: 'item', id: 'seed_tianlu', name: '天露玉芝孢', need: 1 });
      }
      openShortageModal(ctx, {
        title: '灵草种子 · 获取途径',
        subtitle: '挑一种灵草种子买回背囊，就能在空药田里种下。',
        missing: missingSeeds,
      });
    });
  }

  const upgradeBtn = el.querySelector('[data-testid="cave-upgrade-array"]');
  if (upgradeBtn) {
    upgradeBtn.addEventListener('click', () => {
      const curInfo = getCaveArrayInfo(state);
      if (curInfo.next) {
        const missing = [];
        if ((Number(state.player.money) || 0) < Number(curInfo.nextCostMoney || 0)) {
          missing.push({ kind: 'money', id: 'money', name: '灵钱', need: Number(curInfo.nextCostMoney) });
        }
        if ((Number(state.player.shards) || 0) < Number(curInfo.nextCostShards || 0)) {
          missing.push({ kind: 'shards', id: 'shards', name: '碎箓', need: Number(curInfo.nextCostShards) });
        }
        if (missing.length > 0) {
          openShortageModal(ctx, {
            title: `布阵缺料 · ${curInfo.nextName}`,
            subtitle: '凑齐灵钱与碎箓后即可埋设阵基。',
            missing,
            actionLabel: curInfo.level <= 0 ? '布设聚灵阵' : '升级聚灵阵',
            onReady: () => {
              const r = upgradeCaveArray(state);
              if (r && r.ok) commit(ctx, r.msg);
              else toast(ctx, (r && r.msg) || '阵石没埋下去。');
            },
          });
          return;
        }
      }
      const res = upgradeCaveArray(state);
      if (res && res.ok) commit(ctx, res.msg);
      else toast(ctx, (res && res.msg) || '阵石没埋下去。');
    });
  }

  el.querySelectorAll('[data-plant-seed]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const plotIdx = Number(btn.getAttribute('data-plant-plot'));
      const seedId = btn.getAttribute('data-plant-seed');
      const res = plantHerb(state, plotIdx, seedId);
      if (res && res.ok) commit(ctx, res.msg);
      else toast(ctx, (res && res.msg) || '种子没种下去。');
    });
  });

  el.querySelectorAll('[data-harvest-plot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const plotIdx = Number(btn.getAttribute('data-harvest-plot'));
      const res = harvestPlot(state, plotIdx);
      if (res && res.ok) commit(ctx, res.msg);
      else toast(ctx, (res && res.msg) || '还没到收的时候。');
    });
  });
}

function renderCaveAlchemy(state, el, ctx) {
  const player = state.player;
  const caveInfo = getCaveArrayInfo(state);
  const arrayLevel = Math.max(0, Number(caveInfo.level) || 0);
  const fierce = alchemyMode === 'fierce';

  const modeHtml = `
    <div class="brew-mode-toggle" data-testid="cave-brew-mode">
      <button type="button" class="brew-mode-btn${fierce ? '' : ' active'}" data-testid="cave-brew-mode-gentle" data-brew-mode="gentle">文火稳炼</button>
      <button type="button" class="brew-mode-btn${fierce ? ' active' : ''}" data-testid="cave-brew-mode-fierce" data-brew-mode="fierce">猛火添碎箓</button>
    </div>
    <div class="muted small" style="margin:4px 0 6px;">${fierce ? '猛火多花碎箓，成丹可能翻倍，成功率低一截。' : '文火不耗碎箓，出丹稳当。'}</div>
  `;

  const recipesHtml = ALCHEMY_RECIPES.map((recipe) => {
    const ingTextHtml = (recipe.ingredients || []).map((ing) => {
      const item = getItemById(ing.id);
      const have = getItemQty(state, ing.id);
      const label = `${esc(item ? item.name : ing.id)} ${have}/${ing.qty}`;
      return have < ing.qty ? `<span class="cinnabar">${label}</span>` : label;
    }).join(' · ');
    let rate = Number(recipe.baseSuccess || 0.7) + arrayLevel * 0.04;
    if (fierce) rate -= 0.08;
    rate = Math.max(0.05, Math.min(0.96, rate));
    const shardCost = fierce ? Math.max(0, Number(recipe.fierceBonusShards) || 0) : 0;
    const outItem = getItemById(recipe.outItemId);
    const outName = outItem ? outItem.name : recipe.name;
    return `
      <div class="ledger-row recipe-row" data-testid="recipe-${esc(recipe.id)}">
        <div class="row-main">
          <div class="row-title">${esc(recipe.name)} <span class="small muted">出 ${esc(outName)}×${recipe.outQty || 1}</span></div>
          <div class="row-sub">${esc(recipe.desc || '')}</div>
          <div class="row-sub">药材：${ingTextHtml}</div>
          <div class="row-sub">炭火 ${recipe.costMoney || 0}文${shardCost > 0 ? ` · 碎箓${shardCost}片` : ''} · 成功率约 ${Math.round(rate * 100)}%</div>
        </div>
        <div class="row-side">
          <button type="button" class="btn btn-sm ${fierce ? 'btn-danger' : 'btn-primary'}" data-testid="cave-brew-${esc(recipe.id)}" data-brew-recipe="${esc(recipe.id)}">开炉</button>
        </div>
      </div>
    `;
  }).join('');

  const learnedSkills = (Array.isArray(player.learnedSkills) ? player.learnedSkills : [])
    .map((id) => getSkillById(id))
    .filter(Boolean);
  if (!comprehendSkillId || !learnedSkills.some((skill) => skill.id === comprehendSkillId)) {
    comprehendSkillId = learnedSkills[0] ? learnedSkills[0].id : null;
  }
  const currentSkill = learnedSkills.find((skill) => skill.id === comprehendSkillId) || null;
  const affixIds = currentSkill && player.skillAffixes && Array.isArray(player.skillAffixes[currentSkill.id])
    ? player.skillAffixes[currentSkill.id]
    : [];
  if (comprehendLockId && !affixIds.includes(comprehendLockId)) comprehendLockId = null;

  const skillPickHtml = learnedSkills.length > 0
    ? learnedSkills.map((skill) => `
        <button type="button" class="skill-pick-btn${skill.id === comprehendSkillId ? ' active' : ''}" data-testid="cave-comprehend-skill-${esc(skill.id)}" data-comprehend-skill="${esc(skill.id)}">${esc(skill.name)}</button>
      `).join('')
    : '<span class="muted small">还没学会功法，先去弄一本册子。</span>';

  const affixHtml = affixIds.length > 0
    ? affixIds.map((affixId) => {
      const affix = getAffixById(affixId);
      if (!affix) return '';
      const color = tagMeta(affix.tag).color;
      const locked = comprehendLockId === affixId;
      return `
        <button type="button" class="affix-lock-btn${locked ? ' locked' : ''}" style="border-color:${esc(color)};" data-testid="cave-comprehend-lock-${esc(affixId)}" data-comprehend-lock="${esc(affixId)}">
          <span class="affix-chip" style="border-color:${esc(color)};color:${esc(color)};">${esc(affix.name)}</span>
          <small>${esc(affix.desc || '')}</small>
          <em>${locked ? '已锁定' : '点此锁定'}</em>
        </button>
      `;
    }).join('')
    : '<div class="muted small" style="padding:4px 0;">这门功法还没挂词条，参悟一次就能添上第一条。</div>';

  const useMoney = comprehendPayMode === 'money';
  const costMoney = useMoney ? (comprehendLockId ? 120 : 60) : 0;
  const costShards = useMoney ? 0 : (comprehendLockId ? 2 : 1);

  const furnaceSectionHtml = !caveInfo.owned
    ? `
      <div class="action-result" data-testid="cave-no-furnace">
        <div class="line">名下还没置办洞府，丹炉没地方搁，暂时开不了炉。</div>
        <div class="btn-row" style="margin-top:8px;">
          <button type="button" class="btn btn-sm btn-primary" data-testid="alchemy-goto-acquire">去置办洞府</button>
        </div>
      </div>
    `
    : (!caveInfo.hasFurnace
      ? `
        <div class="action-result" data-testid="cave-no-furnace">
          <div class="line">洞府已经有了，但还没置办丹炉。搬一座粗铜旧丹炉回来要 ${caveInfo.furnaceCost} 文。</div>
          <div class="btn-row" style="margin-top:8px;">
            <button type="button" class="btn btn-sm btn-primary" data-testid="cave-buy-furnace">置办粗铜旧丹炉（${caveInfo.furnaceCost}文）</button>
          </div>
        </div>
      `
      : `${modeHtml}<div class="ledger">${recipesHtml}</div>`);

  el.innerHTML = `
    <div data-testid="cave-alchemy">
      <h2 class="sec-title">丹炉 · ${ALCHEMY_RECIPES.length}张丹方 <span class="sec-sub">手上 ${Number(player.money) || 0}文 · ${Number(player.shards) || 0}片碎箓</span></h2>
      ${furnaceSectionHtml}

      <h2 class="sec-title">功法参悟 <span class="sec-sub">洗词条 · 补变化</span></h2>
      <div class="comprehend-box" data-testid="cave-comprehend">
        <div class="comprehend-label">选一本已学功法</div>
        <div class="skill-pick-row">${skillPickHtml}</div>
        <div class="comprehend-label">当前词条（可锁住一条，参悟时只换其余）</div>
        <div class="affix-lock-list">${affixHtml}</div>
        ${comprehendLockId ? '<div class="btn-row" style="margin-top:6px;"><button type="button" class="btn btn-ghost btn-sm" data-testid="cave-comprehend-lock-none">不锁定，全部重洗</button></div>' : ''}
        <div class="comprehend-label">付款方式</div>
        <div class="brew-mode-toggle">
          <button type="button" class="brew-mode-btn${useMoney ? '' : ' active'}" data-testid="cave-comprehend-pay-shards" data-comprehend-pay="shards">碎箓 ${useMoney ? '' : `${comprehendLockId ? 2 : 1}片`}</button>
          <button type="button" class="brew-mode-btn${useMoney ? ' active' : ''}" data-testid="cave-comprehend-pay-money" data-comprehend-pay="money">灵钱 ${useMoney ? `${comprehendLockId ? 120 : 60}文` : ''}</button>
        </div>
        <div class="btn-row" style="margin-top:8px;">
          <button type="button" class="btn btn-primary btn-block" data-testid="cave-comprehend-go" ${currentSkill ? '' : 'disabled'}>参悟一页（${useMoney ? `${costMoney}文` : `${costShards}片碎箓`}）</button>
        </div>
        <div class="muted small" style="margin-top:6px;">${comprehendLockId ? '锁住词条后，参悟只替换另一条，花费也更高。' : '不锁定则随机换下一条；最多挂三条词条。'}</div>
      </div>
    </div>
  `;

  const goAcquireBtn = el.querySelector('[data-testid="alchemy-goto-acquire"]');
  if (goAcquireBtn) {
    goAcquireBtn.addEventListener('click', () => {
      caveSubTab = 'garden';
      if (ctx.render) ctx.render();
    });
  }

  const buyFurnaceBtn = el.querySelector('[data-testid="cave-buy-furnace"]');
  if (buyFurnaceBtn) {
    buyFurnaceBtn.addEventListener('click', () => {
      const curInfo = getCaveArrayInfo(state);
      if ((Number(state.player.money) || 0) < curInfo.furnaceCost) {
        openShortageModal(ctx, {
          title: '置办丹炉缺钱',
          subtitle: '搬回粗铜旧丹炉后就能自炼丹药。',
          missing: [{ kind: 'money', id: 'money', name: '灵钱', need: curInfo.furnaceCost }],
          actionLabel: '置办丹炉',
          onReady: () => {
            const r = buyCaveFurnace(state);
            if (r && r.ok) commit(ctx, r.msg);
            else toast(ctx, (r && r.msg) || '丹炉没搬回来。');
          },
        });
        return;
      }
      const res = buyCaveFurnace(state);
      if (res && res.ok) commit(ctx, res.msg);
      else toast(ctx, (res && res.msg) || '丹炉没搬回来。');
    });
  }

  el.querySelectorAll('[data-brew-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('data-brew-mode') === 'fierce' ? 'fierce' : 'gentle';
      if (next === alchemyMode) return;
      alchemyMode = next;
      renderCaveAlchemy(state, el, ctx);
    });
  });

  el.querySelectorAll('[data-brew-recipe]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const recipeId = btn.getAttribute('data-brew-recipe');
      const recipe = ALCHEMY_RECIPES.find((r) => r.id === recipeId);
      if (recipe) {
        const missing = [];
        for (const ing of recipe.ingredients || []) {
          const have = getItemQty(state, ing.id);
          if (have < ing.qty) {
            const item = getItemById(ing.id);
            missing.push({ kind: 'item', id: ing.id, name: item ? item.name : ing.id, need: ing.qty });
          }
        }
        const costMoney = Number(recipe.costMoney) || 0;
        if ((Number(state.player.money) || 0) < costMoney) {
          missing.push({ kind: 'money', id: 'money', name: '灵钱（炭火费）', need: costMoney });
        }
        const shardCost = alchemyMode === 'fierce' ? Math.max(0, Number(recipe.fierceBonusShards) || 0) : 0;
        if (shardCost > 0 && (Number(state.player.shards) || 0) < shardCost) {
          missing.push({ kind: 'shards', id: 'shards', name: '碎箓（猛火耗材）', need: shardCost });
        }
        if (missing.length > 0) {
          const modeSnap = alchemyMode;
          openShortageModal(ctx, {
            title: `开炉缺料 · ${recipe.name}`,
            subtitle: '凑齐下列药材与耗材后即可开炉。',
            missing,
            actionLabel: '开炉炼丹',
            onReady: () => {
              const r = brewRecipe(state, recipeId, modeSnap);
              if (r && r.ok) commit(ctx, r.msg);
              else toast(ctx, (r && r.msg) || '炉子没点着。');
            },
          });
          return;
        }
      }
      const res = brewRecipe(state, recipeId, alchemyMode);
      if (res && res.ok) commit(ctx, res.msg);
      else toast(ctx, (res && res.msg) || '炉子没点着。');
    });
  });

  el.querySelectorAll('[data-comprehend-skill]').forEach((btn) => {
    btn.addEventListener('click', () => {
      comprehendSkillId = btn.getAttribute('data-comprehend-skill');
      comprehendLockId = null;
      renderCaveAlchemy(state, el, ctx);
    });
  });

  el.querySelectorAll('[data-comprehend-lock]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-comprehend-lock');
      comprehendLockId = comprehendLockId === id ? null : id;
      renderCaveAlchemy(state, el, ctx);
    });
  });

  const lockNoneBtn = el.querySelector('[data-testid="cave-comprehend-lock-none"]');
  if (lockNoneBtn) {
    lockNoneBtn.addEventListener('click', () => {
      comprehendLockId = null;
      renderCaveAlchemy(state, el, ctx);
    });
  }

  el.querySelectorAll('[data-comprehend-pay]').forEach((btn) => {
    btn.addEventListener('click', () => {
      comprehendPayMode = btn.getAttribute('data-comprehend-pay') === 'money' ? 'money' : 'shards';
      renderCaveAlchemy(state, el, ctx);
    });
  });

  const goBtn = el.querySelector('[data-testid="cave-comprehend-go"]');
  if (goBtn) {
    goBtn.addEventListener('click', () => {
      if (!comprehendSkillId) return;
      const res = comprehendSkill(state, comprehendSkillId, comprehendLockId, comprehendPayMode);
      if (res && res.ok) commit(ctx, res.msg);
      else toast(ctx, (res && res.msg) || '这一页参不透。');
    });
  }
}

function renderCaveSave(state, el, ctx) {
  const slots = listSaveSlots();
  const slotsHtml = slots.map((row) => {
    const label = `档位${['一', '二', '三'][row.slot] || row.slot + 1}`;
    const isActive = Number(row.slot) === Number(state.slot);
    const infoHtml = row.exists
      ? `${esc(row.name)} · ${esc(row.realmLabel)} · ${esc(row.dateLabel)}`
      : '空档';
    return `
      <div class="save-slot-row" data-testid="cave-slot-${row.slot}">
        <div class="row-main">
          <div class="row-title">${label}${isActive ? ' <span class="primary small">· 当前</span>' : ''}</div>
          <div class="row-sub">${infoHtml}</div>
        </div>
        <div class="row-side">
          <button type="button" class="btn btn-primary btn-sm" data-testid="cave-save-${row.slot}" data-save-slot="${row.slot}">存档</button>
          ${row.exists ? `<button type="button" class="btn btn-sm" data-testid="cave-load-${row.slot}" data-load-slot="${row.slot}">读档</button>` : ''}
          ${row.exists ? `<button type="button" class="btn btn-ghost btn-sm" data-testid="cave-delete-${row.slot}" data-delete-slot="${row.slot}">删</button>` : ''}
        </div>
      </div>
    `;
  }).join('');

  const exportCode = exportSaveCode(state);

  el.innerHTML = `
    <div data-testid="cave-save">
      <h2 class="sec-title">本地存读档 <span class="sec-sub">三个档位</span></h2>
      <div class="ledger">${slotsHtml}</div>

      <h2 class="sec-title">存档码 <span class="sec-sub">可复制给另一台设备</span></h2>
      <div class="modal-section" style="margin-top:4px;">导出当前存档</div>
      <textarea class="code-area" readonly data-testid="cave-export-code" aria-label="导出存档码">${esc(exportCode)}</textarea>
      <div class="btn-row" style="margin-top:8px;">
        <button type="button" class="btn btn-ghost" data-testid="cave-copy-code">复制存档码</button>
      </div>
      <div class="modal-section">导入存档码</div>
      <textarea class="code-area" data-testid="cave-import-input" placeholder="把存档码粘到这里" aria-label="导入存档码"></textarea>
      <div class="btn-row" style="margin-top:8px;">
        <button type="button" class="btn btn-primary" data-testid="cave-import-btn">导入并继续</button>
      </div>
    </div>
  `;

  const saveSlotLabel = (s) => ['一', '二', '三'][s] || String(s + 1);
  el.querySelectorAll('[data-save-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slot = Number(btn.getAttribute('data-save-slot'));
      const ok = saveGame(state, slot);
      if (ok) {
        if (typeof ctx.refreshModal === 'function') ctx.refreshModal();
        commitKeepModal(ctx, `已存档到档位${saveSlotLabel(slot)}。`);
      } else {
        toast(ctx, '存档没写成，浏览器本地空间可能满了。');
      }
    });
  });

  el.querySelectorAll('[data-load-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slot = Number(btn.getAttribute('data-load-slot'));
      const loaded = loadGame(slot);
      if (!loaded) {
        toast(ctx, '这个档位读不出来。');
        return;
      }
      ctx.startNewGame(loaded);
    });
  });

  el.querySelectorAll('[data-delete-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slot = Number(btn.getAttribute('data-delete-slot'));
      deleteSaveSlot(slot);
      if (typeof ctx.refreshModal === 'function') ctx.refreshModal();
      commitKeepModal(ctx, '档位已清空。');
    });
  });

  const copyBtn = el.querySelector('[data-testid="cave-copy-code"]');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const area = el.querySelector('[data-testid="cave-export-code"]');
      if (!area) return;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(area.value);
          toast(ctx, '存档码已复制。');
          return;
        }
      } catch (err) {
        // 剪贴板不可用时退回选中文本
      }
      area.focus();
      area.select();
      toast(ctx, '已选中存档码，长按复制即可。');
    });
  }

  const importBtn = el.querySelector('[data-testid="cave-import-btn"]');
  if (importBtn) {
    importBtn.addEventListener('click', () => {
      const area = el.querySelector('[data-testid="cave-import-input"]');
      const code = area ? area.value : '';
      const loaded = importSaveCode(code);
      if (!loaded) {
        toast(ctx, '存档码对不上，什么都没读出来。');
        return;
      }
      ctx.startNewGame(loaded);
    });
  }
}

/* ======================== 人物 Tab ======================== */

function renderCharacterTab(state, el, ctx) {
  const player = state.player;
  const isMortal = player.isMortal === true;
  const derived = computeDerivedStats(state);
  const realm = REALMS[player.realmIdx] || REALMS[0];
  const sect = getSect(player.sectId);
  const origin = ORIGINS.find((row) => row.id === player.originId);
  const roots = player.roots || {};
  const rootMax = Math.max(10, ...ROOTS.map((root) => Number(roots[root.id]) || 0));
  const ascensionPath = player.mortalState && player.mortalState.ascensionPath
    ? player.mortalState.ascensionPath
    : '';

  const rootsHtml = ROOTS.map((root) => {
    const val = Number(roots[root.id]) || 0;
    const width = Math.max(0, Math.min(100, Math.round((val / rootMax) * 100)));
    return `
      <div class="root-row" data-testid="root-row-${root.id}">
        <span class="root-name" style="color:${esc(root.color)}">${esc(root.name)}</span>
        <div class="root-track"><div class="root-fill" style="width:${width}%;background:${esc(root.color)};"></div></div>
        <span class="root-val num">${val}</span>
      </div>
    `;
  }).join('');

  const synergies = computeActiveSynergies(state);
  const synergyHtml = BUILD_TAGS.map((tag) => {
    const count = Number(synergies.counts && synergies.counts[tag.id]) || 0;
    const active = (synergies.activeList || []).find((row) => row.id === tag.id) || null;
    const synergyData = getSynergyById(tag.id);
    const tierLabel = active ? (active.tier === 4 ? '4件大成' : '2件小成') : '2件小成 / 4件大成';
    const desc = active
      ? (active.tier === 4 ? (active.desc4 || active.desc2 || '') : (active.desc2 || ''))
      : (synergyData ? synergyData.desc2 || '' : '');
    return `
      <div class="synergy-row${active ? ' active' : ''}" data-testid="synergy-row-${esc(tag.id)}" style="border-left-color:${esc(tag.color)};">
        <div class="synergy-head">
          <span class="synergy-name" style="color:${esc(tag.color)};">${esc(tag.name)}</span>
          <span class="synergy-count num">${count} 点</span>
          <span class="synergy-tier${active ? '' : ' idle'}" style="border-color:${esc(tag.color)};color:${esc(tag.color)};">${esc(tierLabel)}</span>
        </div>
        <div class="synergy-desc">${esc(desc)}</div>
      </div>
    `;
  }).join('');

  const skillSlots = ['attack', 'heavy', 'movement', 'ultimate', 'passive'];
  const skillSlotsHtml = skillSlots.map((slot) => {
    const skillId = player.equippedSkills ? player.equippedSkills[slot] : null;
    const skill = skillId ? getSkillById(skillId) : null;
    const chips = skill ? affixChipsHtml(skill.id, player) : '';
    let passiveMeta = '';
    if (slot === 'passive' && skill) {
      const rMax = skill.realmMax !== undefined ? Number(skill.realmMax) : 9;
      const capText = rMax >= 9 ? '直通登仙' : `最高${REALMS[rMax] ? `${REALMS[rMax].name}后期` : '筑基后期'}`;
      const mulText = skill.expMul ? `修炼×${skill.expMul}` : '';
      passiveMeta = `<div class="char-passive-meta" data-testid="char-passive-meta">${esc([capText, mulText].filter(Boolean).join(' · '))}</div>`;
    }
    return `
      <div class="char-skill-slot-wrap" data-testid="char-skill-slot-wrap-${slot}">
        <button type="button" class="slot-btn${skill ? ` rarity-slot-${esc(skill.rarity || 'green')}` : ''}" data-testid="char-skill-slot-${slot}" data-skill-slot="${slot}">
          <span class="slot-label">${SLOT_LABEL[slot] || slot}</span>
          <span class="slot-name">${skill ? `${esc(skill.name)}<span class="rarity-pill ${esc(skill.rarity || 'green')}">${esc(rarityLabel(skill.rarity))}</span>` : '空'}</span>
        </button>
        ${passiveMeta}
        ${chips ? `<div class="affix-list" data-testid="char-skill-affixes-${slot}">${chips}</div>` : ''}
      </div>
    `;
  }).join('');

  const learnedSkills = (Array.isArray(player.learnedSkills) ? player.learnedSkills : [])
    .map((id) => getSkillById(id))
    .filter(Boolean);
  const learnedHtml = learnedSkills.length > 0
    ? learnedSkills.map((skill) => {
      const chips = affixChipsHtml(skill.id, player);
      return `
        <div class="learned-skill-row" data-testid="char-learned-skill-${esc(skill.id)}">
          <div class="row-main">
            <div class="row-title">${esc(skill.name)} <span class="small muted">${esc(SLOT_LABEL[skill.slot] || skill.slot || '')} · ${esc(rootName(skill.root))}灵根 · ${esc(rarityLabel(skill.rarity))}</span></div>
            <div class="row-sub">${esc(skill.desc || '')}</div>
            ${chips ? `<div class="affix-list" data-testid="char-skill-affixes-list-${esc(skill.id)}">${chips}</div>` : ''}
          </div>
        </div>
      `;
    }).join('')
    : '<div class="muted small" style="padding:8px 0;">还没学会功法。</div>';

  const gearMap = player.equippedGear || {};
  const artifactSlotsHtml = GEAR_SLOTS.map((slot) => {
    const itemId = gearMap[slot] || null;
    const item = itemId ? getItemById(itemId) : null;
    const gearSet = item && item.setId ? getGearSetById(item.setId) : null;
    const traitTag = item && item.trait && item.trait.name
      ? `<span class="slot-trait">${esc(item.trait.name)}</span>`
      : '';
    const setTag = gearSet
      ? `<span class="slot-set-badge" style="color:${esc(gearSet.color)};">【${esc(gearSet.name)}】</span>`
      : '';
    return `
      <button type="button" class="slot-btn gear-slot-card${item ? ` rarity-slot-${esc(item.rarity || 'green')}` : ''}" data-testid="char-gear-slot-${slot}" data-gear-slot="${slot}">
        <div class="gear-slot-btn-inner">
          ${item ? `<img class="gear-slot-thumb" src="${esc(item.icon)}" alt="${esc(item.name)}" />` : '<div class="gear-slot-thumb empty">空</div>'}
          <div class="gear-slot-meta">
            <span class="slot-label">${esc(GEAR_SLOT_LABEL[slot] || slot)}</span>
            <span class="slot-name">${item ? `${esc(item.name)}<span class="rarity-pill ${esc(item.rarity || 'green')}">${esc(rarityLabel(item.rarity))}</span>` : '空'}</span>
            ${setTag || traitTag ? `<div class="gear-slot-subtags">${setTag}${traitTag}</div>` : ''}
          </div>
        </div>
      </button>
    `;
  }).join('');

  const gearSetsResult = computeActiveGearSets(state);
  const gearSetsHtml = gearSetsResult.equippedSets.length > 0
    ? gearSetsResult.equippedSets.map((entry) => {
      const { set, count, maxCount, has2, has4 } = entry;
      const meta = RARITY_META[set.rarity] || RARITY_META.green;
      return `
        <div class="gear-set-card rarity-slot-${esc(set.rarity)}" data-testid="char-gear-set-${esc(set.id)}">
          <div class="gear-set-head">
            <span class="gear-set-name" style="color:${esc(set.color)};">${esc(set.name)} <span class="rarity-pill ${esc(set.rarity)}">${esc(meta.label)}</span></span>
            <span class="gear-set-count num">${count}/${maxCount}</span>
          </div>
          <div class="small muted">${esc(set.origin)}</div>
          <div class="gear-set-bonus${has2 ? ' active' : ''}"><strong>(2)</strong> ${esc(set.bonus2.desc)}</div>
          ${set.bonus4 ? `<div class="gear-set-bonus${has4 ? ' active' : ''}"><strong>(4)</strong> ${esc(set.bonus4.desc)}</div>` : ''}
        </div>
      `;
    }).join('')
    : '<div class="muted small" style="padding:6px 0;">暂未穿戴套装器物，凑齐2件或4件同套即可激活联动。</div>';

  const inventory = Array.isArray(player.inventory) ? player.inventory.filter((row) => row && row.qty > 0) : [];
  const groups = new Map();
  for (const row of inventory) {
    const item = getItemById(row.id);
    if (!item) continue;
    const cat = item.category || 'curio';
    if (!groups.has(cat)) groups.set(cat, []);
    groups.get(cat).push({ item, qty: Number(row.qty) || 0 });
  }
  let bagHtml = '';
  for (const cat of CATEGORY_ORDER) {
    const list = groups.get(cat);
    if (!list || list.length === 0) continue;
    const cells = list.map(({ item, qty }) => `
      <button type="button" class="item-cell" data-testid="item-cell-${item.id}" data-item="${item.id}" title="${esc(item.name)}">
        <img class="item-img" src="${esc(item.icon)}" alt="${esc(item.name)}" />
        <span class="cell-name ${rarityClass(item.rarity)}">${esc(item.name)}</span>
        <span class="cell-qty">×${qty}</span>
      </button>
    `).join('');
    bagHtml += `
      <div class="item-group-title">${CATEGORY_LABEL[cat] || cat} <span class="num">${list.length}种</span></div>
      <div class="item-grid">${cells}</div>
    `;
  }
  if (!bagHtml) bagHtml = '<div class="muted small" style="padding:8px 0;">背囊空着。</div>';

  const sectText = sect
    ? `${sect.name} · ${(sect.ranks.find((r) => Number(r.rank) === Number(player.sectRank || 0)) || sect.ranks[0]).name}`
    : '散修（未入宗门）';

  const portraitInfo = getPortraitTierForPlayer(player);
  el.innerHTML = `
    <div class="char-tab" data-testid="tab-character">
      <div class="char-head">
        <div class="char-portrait-col">
          <div class="char-portrait portrait-tier-${portraitInfo.tier}" data-testid="char-portrait-frame" data-portrait-tier="${portraitInfo.tier}" title="查看境界法相演变">
            <img class="portrait-img" src="${esc(portraitInfo.portrait)}" alt="${esc(player.name)}立绘" data-testid="char-portrait-img" />
            <span class="portrait-stage-seal" data-testid="char-portrait-stage">${esc(portraitInfo.stageTitle)}</span>
          </div>
          <button type="button" class="portrait-gallery-link" data-testid="char-portrait-gallery-btn">法相演变</button>
        </div>
        <div class="char-info">
          <div class="char-name">${esc(player.name)}</div>
          <div class="char-sub">${esc(origin ? origin.name : '散修')} · ${esc(player.gender === 'female' ? '女' : '男')}</div>
          <div class="stat-line"><span class="k">境界</span><span class="v primary">${esc(getRealmLabel(player.realmIdx, player.stageIdx, isMortal))}</span></div>
          <div class="stat-line"><span class="k">入道机缘</span><span class="v">${esc(isMortal ? '尚未引气' : (ascensionPath || '—'))}</span></div>
          <div class="stat-line"><span class="k">寿元</span><span class="v num">${player.age} / ${realm.lifespan} 岁</span></div>
          <div class="stat-line"><span class="k">债印</span><span class="v cinnabar num">${player.debt} 层</span></div>
          <div class="stat-line"><span class="k">灵钱</span><span class="v num">${player.money} 文</span></div>
          <div class="stat-line"><span class="k">碎箓</span><span class="v num">${player.shards} 片</span></div>
          <div class="stat-line"><span class="k">声望</span><span class="v num">${player.reputation}</span></div>
          <div class="stat-line"><span class="k">宗门</span><span class="v">${esc(sectText)}</span></div>
        </div>
      </div>

      ${derived.debtPenaltyNote ? `<div class="action-result error"><div class="line">${esc(derived.debtPenaltyNote)}</div></div>` : ''}
      ${derived.injuryNote ? `<div class="injury-banner" data-testid="char-injury-note">${esc(derived.injuryNote)}</div>` : ''}
      ${!isMortal && Number(player.pillToxicity) > 0 ? (() => {
        const tox = getPillToxicityInfo(player);
        const cls = tox.val >= 70 ? ' danger' : (tox.val >= 40 ? ' warn' : '');
        return `<div class="tox-box${cls}" data-testid="char-toxicity-note"><span>丹毒 <b class="num">${tox.val}/100</b> · ${esc(tox.label)}</span><span class="num">${tox.blocked ? '已闭脉' : `药效 ${Math.round(tox.expMul * 100)}%`}</span></div>`;
      })() : ''}

      ${!isMortal ? (() => {
        const pp = computeCombatPowerProfile(state);
        return `
          <div class="power-profile-box" data-testid="char-power-profile">
            <div class="power-head">
              <span><strong>武备战力</strong> <span class="num">${pp.totalPower}</span> <span class="small muted">/ 同境标准 ${pp.expectedPower}</span></span>
              <span class="power-verdict ${esc(pp.verdictTone)}">${esc(pp.verdict)}</span>
            </div>
            <div class="power-breakdown small muted">
              境界底子 ${pp.realmScore} · 功法心法 ${pp.manualScore} · 四槽器物 ${pp.gearScore}（${pp.gearSlotsFilled}/4）· 灵根共鸣 ${pp.synergyScore}
            </div>
            ${pp.isHollow ? '<div class="small cinnabar" style="margin-top:4px;">境界虚高而缺少对应功法器物，实战中被低阶强敌击中将额外承伤！</div>' : ''}
          </div>
        `;
      })() : ''}

      <h2 class="sec-title">根基 <span class="sec-sub">当前属性</span></h2>
      <div class="stat-line"><span class="k">气血</span><span class="v num">${player.hp} / ${derived.hpMax}</span></div>
      <div class="stat-line"><span class="k">灵力</span><span class="v num">${derived.mpMax > 0 ? `${player.mp} / ${derived.mpMax}` : '未引气'}</span></div>
      <div class="stat-line"><span class="k">攻击</span><span class="v num">${derived.atk}</span></div>
      <div class="stat-line"><span class="k">防御</span><span class="v num">${derived.def}</span></div>
      <div class="stat-line"><span class="k">身法</span><span class="v num">${derived.spd}</span></div>
      <div class="stat-line"><span class="k">暴击</span><span class="v num">${Math.round(derived.crit * 100)}%</span></div>

      <h2 class="sec-title">六大灵根 <span class="sec-sub">剑 · 雷 · 水 · 幽 · 体 · 符</span></h2>
      <div>${rootsHtml}</div>

      ${(() => {
        const fIds = Array.isArray(player.innateFates) ? player.innateFates : [];
        const fObjs = fIds.map((id) => INNATE_FATES.find((f) => f.id === id)).filter(Boolean);
        const fSyn = computeInnateFateSynergies(fIds);
        if (fObjs.length === 0) return '';
        const pills = fObjs.map((f) => `<span class="fate-char-pill rarity-${esc(f.rarity || 'green')}">${esc(f.name)}</span>`).join('');
        const synCards = fSyn.activeList.map((entry) => `
          <div class="fate-syn-card ${esc(entry.tier)}" style="border-left-color:${esc(entry.color)};" data-testid="char-fate-syn-${esc(entry.id)}">
            <div class="fate-syn-head">
              <span class="fate-syn-name" style="color:${esc(entry.color)};">${esc(entry.name)}</span>
              <span class="fate-syn-badge ${esc(entry.tier)}">${esc(entry.tierLabel)}</span>
            </div>
            <div class="fate-syn-desc">${esc(entry.desc)}</div>
          </div>
        `).join('');
        return `
          <div class="char-fate-box" data-testid="char-innate-fates">
            <div class="small muted" style="margin-bottom:4px;"><strong>先天气运</strong> · ${fSyn.activeList.length > 0 ? `已激活 ${fSyn.activeList.length} 项联动` : '未成联动'}</div>
            <div class="fate-char-pills">${pills}</div>
            ${synCards}
          </div>
        `;
      })()}

      ${isMortal
        ? `<h2 class="sec-title">流派共鸣 <span class="sec-sub">尚未开脉</span></h2>
          <div class="mortal-note" data-testid="char-mortal-note">凡人筋骨，尚未开灵脉。</div>`
        : `<h2 class="sec-title">流派共鸣 <span class="sec-sub">已生效 ${(synergies.activeList || []).length} 支</span></h2>
          <div class="synergy-panel" data-testid="char-synergy">${synergyHtml}</div>`}

      <h2 class="sec-title">功法与四槽装备 <span class="sec-sub">点槽位换装 · <button type="button" class="hud-mini-btn" data-testid="char-codex-btn">品阶图鉴</button></span></h2>
      <div data-testid="char-skill-slots">${skillSlotsHtml}</div>
      <div class="char-gear-grid" data-testid="char-artifact-slots">${artifactSlotsHtml}</div>
      <div class="gear-set-panel" data-testid="char-gear-sets">
        <div class="small muted" style="margin-bottom:4px;"><strong>装备套装共鸣</strong> · 已激活 ${gearSetsResult.activeList.length} 套</div>
        ${gearSetsHtml}
      </div>

      <h2 class="sec-title">已学功法 <span class="sec-sub">${learnedSkills.length} 本</span></h2>
      <div class="learned-skill-list" data-testid="char-learned-skills">${learnedHtml}</div>

      <h2 class="sec-title">背囊 <span class="sec-sub">${inventory.length} 格 · <button type="button" class="hud-mini-btn" data-testid="char-open-bag">展开包裹</button></span></h2>
      <div data-testid="char-inventory">${bagHtml}</div>
    </div>
  `;

  const codexBtn = el.querySelector('[data-testid="char-codex-btn"]');
  if (codexBtn) {
    codexBtn.addEventListener('click', () => openCodexModal(ctx));
  }

  const openBagBtn = el.querySelector('[data-testid="char-open-bag"]');
  if (openBagBtn) {
    openBagBtn.addEventListener('click', () => {
      openBagModal(ctx, 'all');
    });
  }

  el.querySelectorAll('[data-skill-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openSkillSlotModal(ctx, btn.getAttribute('data-skill-slot'));
    });
  });

  const portraitFrame = el.querySelector('[data-testid="char-portrait-frame"]');
  if (portraitFrame) {
    portraitFrame.addEventListener('click', () => openPortraitEvolutionModal(ctx));
  }
  const portraitGalleryBtn = el.querySelector('[data-testid="char-portrait-gallery-btn"]');
  if (portraitGalleryBtn) {
    portraitGalleryBtn.addEventListener('click', () => openPortraitEvolutionModal(ctx));
  }

  el.querySelectorAll('[data-gear-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openArtifactSlotModal(ctx, btn.getAttribute('data-gear-slot'));
    });
  });

  el.querySelectorAll('[data-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openItemModal(ctx, btn.getAttribute('data-item'));
    });
  });
}

/* ======================== 宗门 Tab ======================== */

function resolveShopEntry(entry) {
  if (entry.kind === 'skill') {
    const skill = getSkillById(entry.id);
    return {
      name: skill ? skill.name : entry.id,
      desc: skill ? skill.desc : '',
      icon: skill ? skill.icon : 'assets/items/item-jianzhengbu.webp',
      rarity: skill ? skill.rarity : 'blue',
    };
  }
  const item = getItemById(entry.id);
  return {
    name: item ? item.name : entry.id,
    desc: item ? item.desc : '',
    icon: item ? item.icon : 'assets/items/item-pill-pojing.webp',
    rarity: item ? item.rarity : 'green',
  };
}

function debtSectionHtml(player) {
  const debt = Number(player.debt) || 0;
  return `
    <h2 class="sec-title">黑山见证簿 · 消债 <span class="sec-sub">当前债印 ${debt} 层</span></h2>
    <div class="muted small" style="margin-bottom:8px;">黑山见证盟的核验案桌常设山口。烧香、贡献、现钱，三条路都能销掉一层债印。</div>
    <div class="btn-row">
      <button type="button" class="btn" data-testid="debt-clear-incense" data-debt-mode="incense">烧柏木香×2</button>
      <button type="button" class="btn" data-testid="debt-clear-contrib" data-debt-mode="contrib">贡献 20</button>
      <button type="button" class="btn" data-testid="debt-clear-money" data-debt-mode="money">灵钱 80文</button>
    </div>
  `;
}

const CASE_STATUS_LABEL = {
  completed: '已结',
  active: '在办',
  available: '可接',
  locked: '未解锁',
};

function casesSectionHtml(state) {
  const list = getAvailableCases(state);
  const casesState = state.cases || {};
  const activeId = casesState.activeId || null;
  const activeRow = list.find((row) => row.id === activeId) || null;
  const completedCount = list.filter((row) => row.status === 'completed').length;

  const rows = list.map((row) => {
    const total = Number(row.totalSteps) || 0;
    const done = Math.min(total, Number(row.stepIdx) || 0);
    const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
    let action = '';
    if (row.status === 'available') {
      action = `<button type="button" class="btn btn-primary btn-sm" data-testid="case-accept-${esc(row.id)}" data-case-accept="${esc(row.id)}">接下案卷</button>`;
    } else if (row.status === 'active') {
      action = '<span class="small primary">压在案头</span>';
    } else if (row.status === 'locked') {
      action = `<span class="small muted">还差结案 ${Number(row.unlockRemaining) || 0} 桩</span>`;
    } else {
      action = '<span class="small muted">卷宗已合</span>';
    }
    return `
      <div class="ledger-row case-row" data-testid="case-row-${esc(row.id)}">
        <div class="row-main">
          <div class="row-title">
            <img class="case-icon" src="${esc(row.icon || 'assets/items/item-dossier.webp')}" alt="" />
            ${esc(row.title || row.shortTitle || '')}
            <span class="case-status ${esc(row.status)}" data-testid="case-status-${esc(row.id)}">${esc(CASE_STATUS_LABEL[row.status] || row.status)}</span>
          </div>
          <div class="row-sub">${esc(row.summary || '')}</div>
          <div class="row-sub">步骤进度 ${done}/${total}${row.status === 'locked' ? ` · 需再结案 ${Number(row.unlockRemaining) || 0} 桩` : ''}</div>
          <div class="case-progress"><span class="case-progress-fill" style="width:${pct}%"></span></div>
        </div>
        <div class="row-side">${action}</div>
      </div>
    `;
  }).join('');

  let activeHtml = '';
  if (activeRow) {
    const steps = Array.isArray(activeRow.steps) ? activeRow.steps : [];
    const progress = activeRow.progress || { stepIdx: 0, awaitingClose: false };
    const currentIdx = Math.min(steps.length, Math.max(0, Number(progress.stepIdx) || 0));
    const readyToClose = Boolean(progress.awaitingClose) || currentIdx >= steps.length;
    const pct = steps.length > 0 ? Math.min(100, Math.round((Math.min(currentIdx, steps.length) / steps.length) * 100)) : 0;
    const stepRows = steps.map((step, idx) => {
      const done = idx < currentIdx;
      const current = idx === currentIdx && !readyToClose;
      const region = getRegion(step.regionId);
      const stateText = done ? '已查明' : (current ? '待追查' : '未到');
      return `
        <div class="case-step${done ? ' done' : ''}${current ? ' current' : ''}" data-testid="case-step-${esc(activeRow.id)}-${idx}">
          <span class="case-step-idx num">${idx + 1}</span>
          <span class="case-step-main">
            <span class="case-step-label">${esc(step.buttonLabel || `第${idx + 1}步`)}</span>
            <span class="case-step-sub">${esc(region.name)} · ${stateText}</span>
          </span>
        </div>
      `;
    }).join('');

    let closeHtml = '';
    if (readyToClose && activeRow.closures) {
      closeHtml = `
        <div class="case-closure" data-testid="case-closure-box">
          <div class="modal-section">卷宗已到末步 · 择一落印</div>
          ${['public_close', 'shadow_close'].map((mode) => {
            const closure = activeRow.closures[mode];
            if (!closure) return '';
            const rewardParts = [];
            if (closure.rewardReputation) rewardParts.push(`声望+${closure.rewardReputation}`);
            if (closure.rewardMoney) rewardParts.push(`${closure.rewardMoney}文`);
            if (closure.rewardShards) rewardParts.push(`碎箓+${closure.rewardShards}片`);
            for (const entry of closure.rewardItems || []) {
              const item = getItemById(entry.id);
              rewardParts.push(`${item ? item.name : entry.id}×${entry.qty || 1}`);
            }
            if (closure.debtDelta) rewardParts.push(`债印${closure.debtDelta > 0 ? '+' : ''}${closure.debtDelta}`);
            const testid = mode === 'public_close' ? 'case-close-public' : 'case-close-shadow';
            return `
              <button type="button" class="closure-btn${mode === 'shadow_close' ? ' shadow' : ''}" data-testid="${testid}" data-case-close="${mode}">
                <span class="closure-label">${esc(closure.label || (mode === 'public_close' ? '当众落印' : '悄悄压下'))}</span>
                <span class="closure-desc">${esc(closure.desc || '')}</span>
                <small>${esc(rewardParts.join(' · '))}</small>
              </button>
            `;
          }).join('')}
        </div>
      `;
    } else if (!readyToClose && steps[currentIdx]) {
      const nextStep = steps[currentIdx];
      closeHtml = `<div class="muted small" style="margin-top:6px;">下一步：${esc(getRegion(nextStep.regionId).name)} · ${esc(nextStep.buttonLabel || '')}。人到了地界，去舆图点「追查案卷」。</div>`;
    }

    activeHtml = `
      <div class="case-active" data-testid="case-active-detail">
        <h2 class="sec-title">在办 · ${esc(activeRow.shortTitle || activeRow.title)} <span class="sec-sub">${Math.min(currentIdx, steps.length)}/${steps.length} 步</span></h2>
        <div class="case-progress" style="margin-bottom:6px;"><span class="case-progress-fill" style="width:${pct}%"></span></div>
        <div class="case-steps">${stepRows}</div>
        ${closeHtml}
      </div>
    `;
  }

  const log = Array.isArray(casesState.testimonyLog) ? casesState.testimonyLog.slice().reverse() : [];
  const testimonyHtml = log.length > 0
    ? log.map((row) => `
        <div class="testimony-item">
          <div class="testimony-meta"><span>${esc(row.caseTitle || '')} · 第${Number(row.stepIdx) + 1}步</span><span>${esc(row.dateLabel || '')}</span></div>
          <div class="testimony-text">${esc(row.clue || '')}</div>
        </div>
      `).join('')
    : '<div class="muted small" style="padding:6px 0;">蓝布《见证簿》还空着。查实的线索会一条条记在这里。</div>';

  return `
    <h2 class="sec-title">黑山案卷 <span class="sec-sub">已结 ${completedCount}/${list.length} 桩</span></h2>
    <div class="ledger">${rows}</div>
    ${activeHtml}
    <h2 class="sec-title">蓝布《见证簿》 <span class="sec-sub">已录 ${log.length} 条证词</span></h2>
    <div class="testimony-log" data-testid="testimony-log">${testimonyHtml}</div>
  `;
}

function bindCasesHandlers(el, state, ctx) {
  el.querySelectorAll('[data-case-accept]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = acceptCase(state, btn.getAttribute('data-case-accept'));
      if (res && res.ok) commit(ctx, res.msg);
      else toast(ctx, (res && res.msg) || '这卷翻不开。');
    });
  });
  el.querySelectorAll('[data-case-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-case-close');
      const res = closeActiveCase(state, mode);
      if (res && res.ok) commit(ctx, res.msg);
      else toast(ctx, (res && res.msg) || '印落不下去。');
    });
  });
}

function renderSectTab(state, el, ctx) {
  const player = state.player;
  const sect = getSect(player.sectId);
  let bodyHtml = '';

  if (!sect) {
    const listHtml = SECTS.map((row) => {
      const region = getRegion(row.regionId);
      const leader = (state.npcs || []).find((npc) => npc && npc.id === row.leaderNpcId);
      const ranksText = (row.ranks || []).map((rank) => `${rank.name}（贡献${rank.contribNeed}）`).join(' → ');
      const preview = evaluateSectTalent(state, row.id);
      const mulNote = preview.stipendMul > 1 ? ` · 月俸×${preview.stipendMul}` : '';
      return `
        <div class="ledger-row" style="display:block;" data-testid="sect-item-${row.id}">
          <div class="row-title">${esc(row.name)} <span class="small primary">${esc(rootName(row.rootFocus))}灵根</span></div>
          <div class="row-sub">「${esc(row.motto)}」</div>
          <div class="row-sub">${esc(row.desc)}</div>
          <div class="row-sub">驻地：${esc(region.name)}${leader ? ` · 主事：${esc(leader.name)}` : ''}</div>
          <div class="sect-preview-box ${esc(preview.tierCode)}" data-testid="sect-preview-${row.id}">
            <div><span class="sect-tier-badge ${esc(preview.tierCode)}">${esc(preview.shortLabel)}</span><strong>测灵预估：</strong>直授【${esc(preview.rankName)}】${esc(mulNote)}</div>
            <div class="small muted">${preview.reason ? `依据：${esc(preview.reason)}` : '可入门后修行达标参与测灵考核晋升'}${preview.rewardPreview && preview.rewardPreview.gearName ? ` · 赏${esc(preview.rewardPreview.gearName)}` : ''}</div>
          </div>
          <div class="row-sub">晋升：${esc(ranksText)}</div>
          <div class="btn-row" style="margin-top:8px;">
            <button type="button" class="btn btn-primary" data-testid="sect-join-${row.id}" data-join="${row.id}">拜入${esc(row.name)}</button>
            <button type="button" class="btn btn-ghost" data-testid="sect-treatment-btn" data-treat-sect="${row.id}">查看四档待遇</button>
          </div>
        </div>
      `;
    }).join('');
    bodyHtml = `
      <h2 class="sec-title">四大宗门 <span class="sec-sub">择一而入 · 山门测灵</span></h2>
      <div class="ledger">${listHtml}</div>
    `;
  } else {
    const ranks = sect.ranks || [];
    const rank = ranks.find((row) => Number(row.rank) === Number(player.sectRank || 0)) || ranks[0] || { name: '门人', stipendMoney: 0, stipendShards: 0, contribNeed: 0 };
    const nextRank = ranks.find((row) => Number(row.rank) === Number(rank.rank) + 1) || null;
    const stipend = getSectStipend(state, sect, rank);
    const nextStipend = nextRank ? getSectStipend(state, sect, nextRank) : null;
    const examInfo = canTakeSectTalentExam(state);
    const examEv = examInfo.appraisal;
    const honorText = player.sectHonorTitle ? ` · ${player.sectHonorTitle}` : '';
    const stipendMulTag = stipend.talentMul && stipend.talentMul > 1 ? `（天赋×${stipend.talentMul}）` : '';
    const formatStipend = (st) => {
      const parts = [`${st.money || 0}文`];
      if (st.shards > 0) parts.push(`碎箓${st.shards}片`);
      if (st.itemId) {
        const stItem = getItemById(st.itemId);
        parts.push(`${stItem ? stItem.name : st.itemId}×${st.itemQty || 1}`);
      }
      return parts.join(' · ');
    };
    const examBoxHtml = examInfo.canUpgrade && examEv ? `
      <div class="sect-exam-box ${esc(examEv.tierCode)}" data-testid="sect-talent-exam-box">
        <div class="sect-exam-head">
          <span class="sect-tier-badge ${esc(examEv.tierCode)}">${esc(examEv.shortLabel)}</span>
          <strong>宗门测灵考核 · 可破格晋升</strong>
        </div>
        <div class="small">测灵石已感应到你的资质（${esc(examEv.reason || examEv.shortLabel)}），可直授【${esc(examEv.rankName)}】${examEv.honorTitle ? ` · ${examEv.honorTitle}` : ''}${examEv.stipendMul > 1 ? ` · 月俸×${examEv.stipendMul}` : ''}。</div>
        <div class="btn-row" style="margin-top:8px;">
          <button type="button" class="btn btn-primary btn-block" data-testid="sect-talent-exam-btn">参加测灵考核 · 破格晋升</button>
        </div>
      </div>
    ` : '';
    const active = player.activeMission;
    const activeGuide = active ? getSectMissionGuide(state, active) : null;
    const missions = sect.missions || [];
    const activeHtml = active && activeGuide ? (() => {
      const target = Math.max(1, Number(active.targetValue) || 1);
      const progress = Math.min(target, Number(active.progress) || 0);
      const pct = Math.round((progress / target) * 100);
      const ready = progress >= target;
      const tierMeta = MISSION_TIER_META[active.tier || 'bing'] || MISSION_TIER_META.bing;
      const bagItemQty = active.targetType === 'collect' && active.targetItemId
        ? getItemQty(state, active.targetItemId)
        : 0;
      const bagItem = active.targetItemId ? getItemById(active.targetItemId) : null;
      const rewardParts = [`贡献${active.rewardContrib || 0}`, `${active.rewardMoney || 0}文`, `${active.rewardExp || 0}修为`];
      if (Number(active.rewardShards) > 0) rewardParts.push(`碎箓${active.rewardShards}片`);
      if (active.rewardItemId) {
        const rItem = getItemById(active.rewardItemId);
        rewardParts.push(`${rItem ? rItem.name : active.rewardItemId}×1`);
      }
      let actionBtns = '';
      if (ready) {
        actionBtns = '<button type="button" class="btn btn-primary" data-testid="sect-turn-in">交任务领赏</button>';
      } else {
        if (activeGuide.inTargetSite) {
          actionBtns += '<button type="button" class="btn btn-primary" data-testid="sect-do-mission-now">就在本地 · 直接办理</button>';
          actionBtns += '<button type="button" class="btn" data-testid="sect-goto-map">去舆图查看</button>';
        } else if (activeGuide.inTargetRegion && activeGuide.targetSite) {
          actionBtns += `<button type="button" class="btn btn-primary" data-testid="sect-goto-map">切到【${esc(activeGuide.targetSite.name)}】办理</button>`;
        } else if (activeGuide.targetRegion) {
          actionBtns += `<button type="button" class="btn btn-primary" data-testid="sect-travel-mission">启程前往${esc(activeGuide.targetRegion.shortName)}</button>`;
          actionBtns += '<button type="button" class="btn" data-testid="sect-goto-map">去舆图查看</button>';
        }
        if (bagItemQty > 0 && bagItem) {
          actionBtns += `<button type="button" class="btn btn-sm" data-testid="sect-submit-bag-item">上缴${esc(bagItem.name)}（有${bagItemQty}）</button>`;
        }
        actionBtns += '<button type="button" class="btn" data-testid="sect-turn-in" disabled>交任务（未完成）</button>';
        actionBtns += '<button type="button" class="btn btn-ghost btn-sm" data-testid="sect-abandon-mission">放弃差事</button>';
      }
      return `
        <div class="action-result" data-testid="sect-active-mission" style="margin-bottom:8px;">
          <div class="line"><span class="mission-tier-badge ${esc(tierMeta.cls)}">${esc(tierMeta.label)}</span><strong>当前差事：${esc(active.title)}</strong></div>
          <div class="line muted small">${esc(active.desc || '')}</div>
          <div class="mission-guide-box">
            <div class="line small primary"><strong>目标地点：</strong>${esc(activeGuide.siteLabel)}</div>
            <div class="line small"><strong>怎么做：</strong>${esc(activeGuide.stepHint)}</div>
            <div class="line small muted"><strong>当前位置：</strong>${esc(activeGuide.locationHint)}</div>
          </div>
          <div class="progress-line"><span>进度</span><span class="num">${progress} / ${target}${ready ? ' · 可交差' : ''}</span></div>
          <div class="bar" style="margin-bottom:8px;"><div class="bar-fill mp" style="width:${pct}%"></div></div>
          <div class="small muted">奖励：${esc(rewardParts.join(' · '))}</div>
          <div class="btn-row" style="margin-top:8px;">${actionBtns}</div>
        </div>
      `;
    })() : '';
    const missionRows = missions.map((mission) => {
      const preview = getScaledMissionPreview(state, mission);
      const minRealm = Number(mission.minRealm || 0);
      const locked = Number(player.realmIdx || 0) < minRealm;
      const minLabel = REALMS[minRealm] ? `${REALMS[minRealm].name}初期` : '';
      const rParts = [`${preview.scaledContrib}贡献`, `${preview.scaledMoney}文`, `${preview.scaledExp}修为`];
      if (preview.scaledShards > 0) rParts.push(`碎箓${preview.scaledShards}片`);
      if (preview.bonusItemName) rParts.push(`${preview.bonusItemName}×1`);
      return `
        <div class="ledger-row">
          <div class="row-main">
            <div class="row-title"><span class="mission-tier-badge ${esc(preview.tierMeta.cls)}">${esc(preview.tierMeta.label)}</span>${esc(mission.title)}${locked ? ` <span class="small cinnabar">（需${esc(minLabel)}）</span>` : ''}</div>
            <div class="row-sub">${esc(mission.desc)}</div>
            ${mission.targetSiteName ? `<div class="row-sub primary">目标地点：${esc(mission.targetSiteName)}</div>` : ''}
            <div class="row-sub">目标 ${mission.targetValue} · 奖励 ${esc(rParts.join(' · '))}</div>
          </div>
          <div class="row-side">
            <button type="button" class="btn btn-sm" data-testid="sect-accept-${mission.id}" data-accept="${mission.id}" ${locked ? 'disabled' : ''}>${locked ? '境界未够' : '接任务'}</button>
          </div>
        </div>
      `;
    }).join('');
    const allShopItems = sect.shopItems || [];
    const skillShopCount = allShopItems.filter((e) => e.kind === 'skill').length;
    const itemShopCount = allShopItems.filter((e) => e.kind !== 'skill').length;
    const filteredShop = allShopItems.filter((e) => {
      if (sectShopCat === 'skill') return e.kind === 'skill';
      if (sectShopCat === 'item') return e.kind !== 'skill';
      return true;
    });
    const sectShopTabsHtml = `
      <div class="market-tabs" data-testid="sect-shop-tabs">
        <button type="button" class="market-tab${sectShopCat === 'all' ? ' active' : ''}" data-testid="sect-shop-tab-all" data-sect-shop-cat="all">全部(${allShopItems.length})</button>
        <button type="button" class="market-tab${sectShopCat === 'skill' ? ' active' : ''}" data-testid="sect-shop-tab-skill" data-sect-shop-cat="skill">功法(${skillShopCount})</button>
        <button type="button" class="market-tab${sectShopCat === 'item' ? ' active' : ''}" data-testid="sect-shop-tab-item" data-sect-shop-cat="item">丹药器物(${itemShopCount})</button>
      </div>
    `;
    const shopRows = filteredShop.map((entry) => {
      const info = resolveShopEntry(entry);
      const contrib = Number(player.sectContrib) || 0;
      const cost = Number(entry.cost || 0);
      const enough = contrib >= cost;
      const canBatch = entry.kind !== 'skill' && enough && cost > 0;
      const maxAff = canBatch ? Math.max(1, Math.min(99, Math.floor(contrib / cost))) : 1;
      const pickerOpen = canBatch && sectShopQtyId === entry.id;
      return `
        <div class="qty-row-wrap">
          <div class="ledger-row">
            <div class="row-main" style="display:flex;gap:8px;align-items:flex-start;">
              <img class="item-img" src="${esc(info.icon)}" alt="${esc(info.name)}" style="width:38px;height:38px;flex:0 0 auto;border:1px solid var(--line);" />
              <div style="min-width:0;">
                <div class="row-title">${esc(info.name)} <span class="${rarityClass(info.rarity)} small">${rarityLabel(info.rarity)}</span></div>
                <div class="row-sub">${esc(info.desc || '')}</div>
              </div>
            </div>
            <div class="row-side-stack">
              <button type="button" class="btn btn-sm" data-testid="sect-shop-${entry.kind}-${entry.id}" data-shop-kind="${entry.kind}" data-shop-id="${entry.id}" ${enough ? '' : 'disabled'}>${entry.cost} 贡献</button>
              ${canBatch ? `<button type="button" class="btn btn-sm btn-ghost" data-testid="sect-shop-qty-open-${entry.id}" data-sect-shop-qty-open="${entry.id}">${pickerOpen ? '收起' : '自选'}</button>` : ''}
            </div>
          </div>
          ${pickerOpen ? renderQtyPickerHtml({ prefix: 'sect-shop', id: entry.id, unitPrice: cost, unitLabel: ' 贡献', maxQty: maxAff, initQty: Math.min(2, maxAff), mode: 'buy', actionVerb: '兑换' }) : ''}
        </div>
      `;
    }).join('');

    bodyHtml = `
      <h2 class="sec-title">${esc(sect.name)} <span class="sec-sub">「${esc(sect.motto)}」</span></h2>
      <div class="scene-desc">${esc(sect.desc)}</div>
      <div class="stat-line"><span class="k">职位</span><span class="v primary">${esc(rank.name)}${esc(honorText)}</span></div>
      <div class="stat-line"><span class="k">贡献</span><span class="v num">${Number(player.sectContrib) || 0}</span></div>
      <div class="stat-line"><span class="k" style="white-space:nowrap;">月俸</span><span class="v num">${esc(formatStipend(stipend))}${esc(stipendMulTag)}</span></div>
      ${nextRank ? `<div class="stat-line"><span class="k" style="white-space:nowrap;">下一职位</span><span class="v">${esc(nextRank.name)}（贡献${nextRank.contribNeed} · ${esc(formatStipend(nextStipend))}）</span></div>` : '<div class="stat-line"><span class="k" style="white-space:nowrap;">下一职位</span><span class="v">已至本门最高位</span></div>'}
      ${examBoxHtml}
      <div class="btn-row" style="margin-top:8px;">
        <button type="button" class="btn btn-sm" data-testid="sect-treatment-btn" data-treat-sect="${esc(sect.id)}">天赋待遇一览</button>
        ${!examInfo.canUpgrade && Number(player.sectRank || 0) < 3 ? '<button type="button" class="btn btn-sm" data-testid="sect-talent-exam-btn">测灵复核</button>' : ''}
        <button type="button" class="btn btn-ghost btn-sm" data-testid="sect-leave">退出宗门</button>
      </div>

      <h2 class="sec-title">宗门差事 <span class="sec-sub">领任务 · 交任务</span></h2>
      ${activeHtml}
      <div class="ledger">${missionRows}</div>

      <h2 class="sec-title">藏经阁 <span class="sec-sub">贡献兑换</span></h2>
      ${sectShopTabsHtml}
      <div class="ledger">${shopRows || '<div class="muted small" style="padding:8px 0;">此分类下暂无藏品。</div>'}</div>
    `;
  }

  const subsHtml = `
    <div class="sub-tabs" data-testid="sect-sub-tabs">
      <button type="button" class="sub-tab${sectSubTab === 'missions' ? ' active' : ''}" data-testid="sect-sub-missions" data-sect-sub="missions">宗门差事</button>
      <button type="button" class="sub-tab${sectSubTab === 'cases' ? ' active' : ''}" data-testid="sect-sub-cases" data-sect-sub="cases">黑山案卷</button>
    </div>
  `;
  const contentHtml = sectSubTab === 'cases'
    ? casesSectionHtml(state)
    : `${bodyHtml}<div data-testid="debt-section">${debtSectionHtml(player)}</div>`;

  el.innerHTML = `
    <div class="sect-tab" data-testid="tab-sect">
      ${subsHtml}
      ${contentHtml}
    </div>
  `;

  el.querySelectorAll('[data-sect-sub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('data-sect-sub');
      if (!next || next === sectSubTab) return;
      sectSubTab = next;
      renderSectTab(state, el, ctx);
    });
  });

  el.querySelectorAll('[data-sect-shop-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('data-sect-shop-cat');
      if (!next || next === sectShopCat) return;
      sectShopCat = next;
      sectShopQtyId = null;
      renderSectTab(state, el, ctx);
    });
  });

  el.querySelectorAll('[data-sect-shop-qty-open]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('data-sect-shop-qty-open');
      sectShopQtyId = sectShopQtyId === next ? null : next;
      renderSectTab(state, el, ctx);
    });
  });

  if (sectShopQtyId) {
    const current = getSect(state.player.sectId);
    const raw = current ? (current.shopItems || []).find((row) => row.kind !== 'skill' && row.id === sectShopQtyId) : null;
    const picker = el.querySelector(`[data-testid="sect-shop-qty-picker-${sectShopQtyId}"]`);
    if (raw && picker) {
      const cost = Number(raw.cost || 0);
      const maxAff = cost > 0 ? Math.max(1, Math.min(99, Math.floor((Number(player.sectContrib) || 0) / cost))) : 1;
      bindQtyPicker(picker, {
        unitPrice: cost,
        unitLabel: ' 贡献',
        maxQty: maxAff,
        actionVerb: '兑换',
        onConfirm(qty) {
          const res = buySectShopItem(state, raw, qty);
          if (res.ok) {
            sectShopQtyId = null;
            commit(ctx, res.msg);
          } else {
            toast(ctx, res.msg);
          }
        },
        onClose() {
          sectShopQtyId = null;
          renderSectTab(state, el, ctx);
        },
      });
    }
  }

  if (sectSubTab === 'cases') {
    bindCasesHandlers(el, state, ctx);
    return;
  }

  el.querySelectorAll('[data-join]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = joinSect(state, btn.getAttribute('data-join'));
      if (res.ok) {
        if (res.appraisal) {
          commit(ctx, '');
          openSectAppraisalModal(ctx, res);
        } else {
          commit(ctx, res.msg);
        }
      } else {
        toast(ctx, res.msg);
      }
    });
  });

  el.querySelectorAll('[data-treat-sect]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openSectTreatmentModal(ctx, btn.getAttribute('data-treat-sect'));
    });
  });

  const examBtn = el.querySelector('[data-testid="sect-talent-exam-btn"]');
  if (examBtn) {
    examBtn.addEventListener('click', () => {
      const res = takeSectTalentExam(state);
      if (res.ok) {
        commit(ctx, '');
        openSectAppraisalModal(ctx, res);
      } else {
        toast(ctx, res.msg);
      }
    });
  }

  const leaveBtn = el.querySelector('[data-testid="sect-leave"]');
  if (leaveBtn) {
    leaveBtn.addEventListener('click', () => {
      const res = leaveSect(state);
      if (res.ok) commit(ctx, res.msg);
      else toast(ctx, res.msg);
    });
  }

  el.querySelectorAll('[data-accept]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = acceptSectMission(state, btn.getAttribute('data-accept'));
      if (res.ok) commit(ctx, res.msg);
      else toast(ctx, res.msg);
    });
  });

  const doMissionNowBtn = el.querySelector('[data-testid="sect-do-mission-now"]');
  if (doMissionNowBtn) {
    doMissionNowBtn.addEventListener('click', () => {
      const g = getSectMissionGuide(state);
      const res = executeMissionAtSite(state, g && g.targetSite ? g.targetSite.id : null);
      if (!res || !res.ok) {
        toast(ctx, (res && res.msg) || '这桩差事眼下办不成。');
        return;
      }
      if (res.type === 'encounter' && res.encounter) {
        if (ctx.render) ctx.render();
        if (ctx.save) ctx.save();
        openEncounterModal(ctx, res.encounter);
        return;
      }
      if (res.type === 'mission_choice' && res.choiceSpec) {
        if (ctx.render) ctx.render();
        if (ctx.save) ctx.save();
        openMissionChoiceModal(ctx, res.choiceSpec);
        return;
      }
      commit(ctx, res.msg);
    });
  }

  const submitBagBtn = el.querySelector('[data-testid="sect-submit-bag-item"]');
  if (submitBagBtn) {
    submitBagBtn.addEventListener('click', () => {
      const res = submitMissionItemFromBag(state);
      if (res && res.ok) commit(ctx, res.msg);
      else toast(ctx, (res && res.msg) || '上缴失败。');
    });
  }

  const gotoMapBtn = el.querySelector('[data-testid="sect-goto-map"]');
  if (gotoMapBtn) {
    gotoMapBtn.addEventListener('click', () => {
      const g = getSectMissionGuide(state);
      if (g && g.inTargetRegion && g.targetSite) selectSite(state, g.targetSite.id);
      if (ctx && typeof ctx.jumpToMap === 'function') ctx.jumpToMap();
    });
  }

  const travelMissionBtn = el.querySelector('[data-testid="sect-travel-mission"]');
  if (travelMissionBtn) {
    travelMissionBtn.addEventListener('click', () => {
      const g = getSectMissionGuide(state);
      if (g && g.targetRegion) openTravelModal(ctx, g.targetRegion);
    });
  }

  const abandonBtn = el.querySelector('[data-testid="sect-abandon-mission"]');
  if (abandonBtn) {
    abandonBtn.addEventListener('click', () => {
      const res = abandonSectMission(state);
      if (res && res.ok) commit(ctx, res.msg);
      else toast(ctx, (res && res.msg) || '没放弃掉。');
    });
  }

  const turnBtn = el.querySelector('[data-testid="sect-turn-in"]');
  if (turnBtn) {
    turnBtn.addEventListener('click', () => {
      const res = turnInSectMission(state);
      if (res.ok) commit(ctx, res.msg);
      else toast(ctx, res.msg);
    });
  }

  el.querySelectorAll('[data-shop-kind]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const kind = btn.getAttribute('data-shop-kind');
      const id = btn.getAttribute('data-shop-id');
      const current = getSect(state.player.sectId);
      if (!current) return;
      const raw = (current.shopItems || []).find((row) => row.kind === kind && row.id === id);
      if (!raw) return;
      const res = buySectShopItem(state, raw);
      if (res.ok) commit(ctx, res.msg);
      else toast(ctx, res.msg);
    });
  });

  el.querySelectorAll('[data-debt-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = clearDebtAtHeishan(state, btn.getAttribute('data-debt-mode'));
      if (res.ok) commit(ctx, res.msg);
      else toast(ctx, res.msg);
    });
  });
}

/* ======================== 传闻 Tab ======================== */

function renderRumorTab(state, el, ctx) {
  const chronicle = Array.isArray(state.chronicle) ? state.chronicle : [];
  const filtered = chronicle.filter((row) => {
    if (!row) return false;
    const tag = row.tag || '';
    if (rumorFilter === 'all') return true;
    if (rumorFilter === 'me') return tag === '我';
    if (rumorFilter === 'npc') return tag === '人物';
    if (rumorFilter === 'world') return tag === '天下' || tag === '宗门' || tag === '突破';
    if (rumorFilter === 'combat') return tag === '战斗';
    return true;
  }).slice(0, 60);

  const filtersHtml = RUMOR_FILTERS.map((item) => `
    <button type="button" class="filter-btn${rumorFilter === item.id ? ' active' : ''}" data-testid="rumor-filter-${item.id}" data-filter="${item.id}">${esc(item.label)}</button>
  `).join('');

  const chronicleHtml = filtered.length > 0
    ? filtered.map((row) => {
      const dateLabel = row.dateLabel || getDateLabel(state.clock);
      return `
        <div class="chronicle-item tag-${esc(row.tag || '天下')}">
          <div class="chronicle-meta"><span class="chronicle-tag">${esc(row.tag || '纪事')}</span><span>${esc(dateLabel)}</span></div>
          <div class="chronicle-text">${esc(row.text || '')}</div>
        </div>
      `;
    }).join('')
    : '<div class="muted small" style="padding:10px 0;">这一栏还没记下什么。</div>';

  const npcsHtml = (state.npcs || []).map((npc) => {
    if (!npc) return '';
    const alive = npc.alive !== false;
    const region = getRegion(npc.regionId);
    return `
      <button type="button" class="npc-list-row${alive ? '' : ' npc-dead'}" data-testid="npc-row-${npc.id}" data-npc="${npc.id}">
        <img class="avatar-img" src="${esc(npc.avatar)}" alt="${esc(npc.name)}" />
        <span class="npc-main">
          <span class="npc-name">${esc(npc.name)}</span>
          <span class="npc-sub" style="display:block;">${esc(npc.title || '散修')} · ${esc(region.shortName)} · ${esc(rootName(npc.root))}灵根</span>
        </span>
        <span class="npc-side">
          <span style="display:block;">${alive ? esc(npc.relation || '陌生') : '已故'}</span>
          <span class="num">${alive ? `好感 ${Number(npc.affinity) || 0}` : '—'}</span>
        </span>
      </button>
    `;
  }).join('');

  el.innerHTML = `
    <div class="rumor-tab" data-testid="tab-rumor">
      <h2 class="sec-title">月度传闻 <span class="sec-sub">${esc(getDateLabel(state.clock))}</span></h2>
      <div class="filter-row" data-testid="rumor-filters">${filtersHtml}</div>
      <div data-testid="rumor-feed">${chronicleHtml}</div>

      <h2 class="sec-title">活人名录 <span class="sec-sub">${(state.npcs || []).length} 位</span></h2>
      <div data-testid="npc-roster">${npcsHtml}</div>
    </div>
  `;

  el.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      rumorFilter = btn.getAttribute('data-filter') || 'all';
      renderRumorTab(state, el, ctx);
    });
  });

  el.querySelectorAll('[data-npc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openNpcModal(ctx, btn.getAttribute('data-npc'));
    });
  });
}

/* ======================== 通用弹窗 ======================== */

function openMonthEventsModal(ctx, events, title) {
  ctx.openModal({
    title: title || '本月纪事',
    testid: 'month-events-modal',
    onMount(body, api) {
      const list = Array.isArray(events) ? events : [];
      const state = ctx.getState();
      const dateLabel = state ? getDateLabel(state.clock) : '';
      body.innerHTML = `
        ${list.length === 0
          ? '<div class="muted small">这个月风平浪静，卷宗里没添新事。</div>'
          : `<div class="ledger">${list.map((ev) => `
              <div class="chronicle-item tag-${esc(ev.tag || '天下')}">
                <div class="chronicle-meta"><span class="chronicle-tag">${esc(ev.tag || '纪事')}</span><span>${esc(dateLabel)}</span></div>
                <div class="chronicle-text">${esc(ev.text || '')}</div>
              </div>
            `).join('')}</div>`}
        <div class="btn-row" style="margin-top:12px;">
          <button type="button" class="btn btn-primary btn-block" data-testid="modal-ok">知道了</button>
        </div>
      `;
      const ok = body.querySelector('[data-testid="modal-ok"]');
      if (ok) ok.addEventListener('click', () => api.close());
    },
  });
}

function openEventModal(ctx, event) {
  const ui = { resolved: null, error: '' };
  ctx.openModal({
    title: `奇遇 · ${event.title || ''}`,
    testid: 'event-modal',
    onMount(body, api) {
      const state = ctx.getState();
      const choices = Array.isArray(event.choices) ? event.choices : [];

      if (ui.resolved) {
        const res = ui.resolved;
        const applied = appliedText(res.applied);
        body.innerHTML = `
          <div class="event-text" data-testid="event-outcome">${esc(res.log || res.msg || '')}</div>
          ${applied ? `<div class="action-result"><div class="line">${esc(applied)}</div></div>` : ''}
          <div class="btn-row" style="margin-top:12px;">
            <button type="button" class="btn btn-primary btn-block" data-testid="event-continue">收下这份因果</button>
          </div>
        `;
        const cont = body.querySelector('[data-testid="event-continue"]');
        if (cont) cont.addEventListener('click', () => api.close());
        return;
      }

      const choicesHtml = choices.map((choice, idx) => {
        const hints = [];
        if (choice.costMoney) hints.push(`花费${choice.costMoney}文`);
        if (Array.isArray(choice.costItems)) {
          for (const cost of choice.costItems) {
            const item = getItemById(cost.id);
            hints.push(`${item ? item.name : cost.id}×${cost.qty || 1}`);
          }
        }
        if (choice.requireRoot) hints.push(`需${rootName(choice.requireRoot)}灵根`);
        if (choice.requireDebtAtLeast !== undefined) hints.push(`债印≥${choice.requireDebtAtLeast}`);
        if (choice.requireDebtLess !== undefined) hints.push(`债印<${choice.requireDebtLess}`);
        return `
          <button type="button" class="event-choice" data-testid="event-choice-${idx}" data-choice="${idx}">
            <span>${esc(choice.label || `选项${idx + 1}`)}</span>
            ${hints.length ? `<small>${esc(hints.join(' · '))}</small>` : ''}
          </button>
        `;
      }).join('');

      body.innerHTML = `
        <div class="event-text">${esc(event.text || '')}</div>
        ${ui.error ? `<div class="action-result error"><div class="line">${esc(ui.error)}</div></div>` : ''}
        <div data-testid="event-choices">${choicesHtml}</div>
      `;

      body.querySelectorAll('[data-choice]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-choice'));
          const res = resolveEventChoice(state, event, idx);
          if (!res.ok) {
            ui.error = res.msg || '这一步走不通。';
            api.refresh();
            return;
          }
          ui.error = '';
          ui.resolved = res;
          ctx.render();
          ctx.save();
          const ascResult = res.ascendedResult || (res.ascended && res.ascended.ascended ? res.ascended : null);
          if (ascResult && ascResult.ascended) {
            api.close();
            triggerAscension(ctx, ascResult);
            return;
          }
          if (res.combatEnemy) {
            api.close();
            toast(ctx, res.log || res.msg || '');
            ctx.startCombat(res.combatEnemy, { kind: 'wild' });
            return;
          }
          toast(ctx, res.log || res.msg || '');
          api.refresh();
        });
      });
    },
  });
}

export function openBreakthroughModal(ctx, opts = {}) {
  const source = opts.source === 'map' ? 'map' : 'cave';
  const ui = { error: '', result: null, fatePicked: null };
  ctx.openModal({
    title: '突破渡劫',
    testid: 'breakthrough-modal',
    onMount(body, api) {
      const state = ctx.getState();
      const player = state.player;
      const info = getBreakthroughInfo(state, { source });
      const risk = info.locationRisk || { riskLevel: 'safe', label: '自家洞府 · 护阵安稳', warning: '' };
      const isWildRisk = risk.riskLevel === 'high' || risk.riskLevel === 'extreme';
      const pending = Array.isArray(player.pendingFateChoices) ? player.pendingFateChoices : [];

      if (pending.length > 0) {
        const options = pending
          .map((id) => BREAKTHROUGH_FATES.find((f) => f.id === id))
          .filter(Boolean);
        body.innerHTML = `
          <div class="muted small">冲关已过，旧天规的缝隙里浮出三道逆天改命，只能认下一道。</div>
          ${ui.fatePicked ? `<div class="action-result"><div class="line">${esc(ui.fatePicked.msg || '')}</div></div>` : ''}
          <h3 class="modal-section">三选一</h3>
          ${options.map((fate) => `
            <button type="button" class="method-btn" data-testid="fate-choice-${fate.id}" data-fate="${fate.id}" ${ui.fatePicked ? 'disabled' : ''}>
              <span class="m-name">${esc(fate.name)}</span>
              <span class="m-desc">${esc(fate.desc)}</span>
              <span class="m-cost">${esc(fate.costNote || '')}</span>
            </button>
          `).join('')}
          ${ui.fatePicked ? '<div class="btn-row" style="margin-top:10px;"><button type="button" class="btn btn-primary btn-block" data-testid="breakthrough-close">收下</button></div>' : ''}
        `;
        body.querySelectorAll('[data-fate]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const res = chooseBreakthroughFate(state, btn.getAttribute('data-fate'));
            if (!res.ok) {
              ui.error = res.msg || '这道改命选不了。';
              toast(ctx, ui.error);
              return;
            }
            ui.error = '';
            ui.fatePicked = res;
            ctx.render();
            ctx.save();
            toast(ctx, res.msg);
            api.refresh();
          });
        });
        const closeBtn = body.querySelector('[data-testid="breakthrough-close"]');
        if (closeBtn) closeBtn.addEventListener('click', () => api.close());
        return;
      }

      const expPct = info.needExp > 0 ? Math.min(100, Math.round((info.curExp / info.needExp) * 100)) : 100;
      const infoHtml = `
        <div class="stat-line"><span class="k">当前境界</span><span class="v primary">${esc(info.currentRealmLabel)}</span></div>
        <div class="stat-line"><span class="k">目标境界</span><span class="v">${esc(info.hasNext ? info.nextRealmLabel : '已至尽头')}</span></div>
        <div class="stat-line"><span class="k">破境地界</span><span class="v${isWildRisk ? ' cinnabar' : ''}">${esc(risk.label)}</span></div>
        ${isWildRisk && risk.warning ? `<div class="bt-risk-box ${esc(risk.riskLevel)}" data-testid="bt-location-risk">${esc(risk.warning)}</div>` : ''}
        <div class="progress-line"><span>修为</span><span class="num">${info.curExp} / ${info.needExp}</span></div>
        <div class="bar" style="margin-bottom:8px;"><div class="bar-fill mp" style="width:${expPct}%"></div></div>
        ${info.needItemName ? `<div class="stat-line"><span class="k">${info.isMajor ? '破境丹' : '冲关丹药'}</span><span class="v">${esc(info.needItemName)} ${info.curQty}/${info.needQty}</span></div>` : ''}
      ${info.needShards > 0 ? `<div class="stat-line"><span class="k">碎箓</span><span class="v num">${info.curShards}/${info.needShards}</span></div>` : ''}
      <div class="stat-line"><span class="k">主修心法</span><span class="v">${esc(info.passiveSkillName || '野路吐纳')} · 最高至${esc(info.manualMaxLabel || '筑基后期')}</span></div>
      ${info.hasNext && !info.isMajor && info.realmIdx >= 1 ? `<div class="stat-line"><span class="k" style="white-space:nowrap;">稳妥度</span><span class="v num">约 ${info.minorSuccessPct}%（阵法/护法+，债印-）</span></div>` : ''}
      ${info.hasNext && info.mentorGuard && (info.isMajor || info.realmIdx >= 1) ? `<div class="stat-line"><span class="k">师父护法</span><span class="v primary">${info.isMajor ? `${esc(info.mentorGuard.name)}压阵（劫伤-${info.mentorGuard.pct}%）` : `${esc(info.mentorGuard.name)}压阵（稳关 +8%）`}</span></div>` : ''}
      ${info.hasNext && info.companionGuard && (info.isMajor || info.realmIdx >= 1) ? `<div class="stat-line"><span class="k">道侣护心</span><span class="v primary">${info.isMajor ? `${esc(info.companionGuard.name)}护心（劫伤-${info.companionGuard.pct}%）` : `${esc(info.companionGuard.name)}护心（稳关 +6%）`}</span></div>` : ''}
      `;

      let actionHtml = '';
      if (ui.result && ui.result.ok) {
        const evolved = ui.result.portraitTierChanged && ui.result.newPortraitTier
          ? ui.result.newPortraitTier
          : null;
        actionHtml = `
          <div class="action-result">
            <div class="line">${esc(ui.result.msg || '')}</div>
            ${ui.fatePicked ? `<div class="line"><strong>${esc(ui.fatePicked.msg || '')}</strong></div>` : ''}
          </div>
          ${evolved ? `
            <div class="bt-portrait-evolved" data-testid="bt-portrait-evolved">
              <img src="${esc(evolved.portrait)}" alt="${esc(evolved.stageTitle)}" />
              <div>
                <div class="small primary"><strong>法相蜕变 · ${esc(evolved.stageTitle)}</strong></div>
                <div class="small muted">${esc(evolved.flavor || '')}</div>
              </div>
            </div>
          ` : ''}
          <div class="btn-row" style="margin-top:10px;">
            <button type="button" class="btn btn-primary btn-block" data-testid="breakthrough-close">收下</button>
          </div>
        `;
      } else if (ui.result && ui.result.failed) {
        actionHtml = `
          <div class="action-result error"><div class="line">${esc(ui.result.msg || '')}</div></div>
          <div class="btn-row" style="margin-top:10px;">
            <button type="button" class="btn btn-primary" data-testid="breakthrough-retry">再备一次</button>
            <button type="button" class="btn btn-ghost" data-testid="breakthrough-close">先退下</button>
          </div>
        `;
      } else if (info.awaitingFate) {
        actionHtml = '<div class="action-result"><div class="line">先把上一回的逆天改命选定。</div></div>';
      } else if (!info.hasNext) {
        actionHtml = `
          <div class="action-result"><div class="line">${info.canAscendFinale ? '已至登仙圆满，可前往开启无主纪终章。' : '已至当前境界尽头，再往上没有路可走。'}</div></div>
          <div class="btn-row" style="margin-top:10px;">
            ${info.canAscendFinale ? '<button type="button" class="btn btn-danger-solid btn-block" data-testid="endgame-open-btn">开启无主纪终章</button>' : ''}
            <button type="button" class="btn btn-ghost btn-block" data-testid="breakthrough-close">合上</button>
          </div>
        `;
      } else if (!info.canBreak) {
        const hasMissingMat = !info.manualBlocked && (
          (Boolean(info.needItem) && info.curQty < info.needQty)
          || (info.needShards > 0 && info.curShards < info.needShards)
        );
        actionHtml = `
          <div class="action-result error"><div class="line">${esc(info.reason || '条件还差一截。')}</div></div>
          <div class="btn-row" style="margin-top:10px;">
            ${info.manualBlocked ? '<button type="button" class="btn btn-primary btn-block" data-testid="bt-goto-char-manual">去人物页换心法</button>' : ''}
            ${hasMissingMat ? '<button type="button" class="btn btn-primary btn-block" data-testid="bt-shortage-btn">查缺料 / 快捷补齐</button>' : ''}
            <button type="button" class="btn btn-ghost btn-block" data-testid="breakthrough-close">合上</button>
          </div>
        `;
      } else if (info.isMajor) {
        const methods = (info.methods || []).map((method) => `
          <button type="button" class="method-btn" data-testid="breakthrough-method-${method.id}" data-method="${method.id}" ${method.available ? '' : 'disabled'}>
            <span class="m-name">${esc(method.name)}</span>
            <span class="m-desc">${esc(method.desc)}</span>
            <span class="m-cost">${esc(method.costText || '')}${method.available ? '' : ' · 眼下用不了'}</span>
          </button>
        `).join('');
        actionHtml = `<h3 class="modal-section">选择渡劫法子</h3>${methods}`;
      } else {
        actionHtml = `
          <div class="btn-row" style="margin-top:10px;">
            <button type="button" class="btn ${isWildRisk ? 'btn-danger' : 'btn-primary'} btn-block" data-testid="breakthrough-go">${isWildRisk ? '冒险就地冲关' : '直接冲关'}</button>
            ${isWildRisk && state.cave && state.cave.owned ? '<button type="button" class="btn btn-block" data-testid="bt-goto-cave">先回洞府再冲</button>' : ''}
          </div>
        `;
      }

      body.innerHTML = `
        ${infoHtml}
        ${ui.error ? `<div class="action-result error"><div class="line">${esc(ui.error)}</div></div>` : ''}
        ${actionHtml}
      `;

      const doAttempt = (method) => {
        const res = attemptBreakthrough(state, method, { source });
        if (res && res.interrupted && res.ambushEncounter) {
          api.close();
          commitKeepModal(ctx, res.msg);
          openEncounterModal(ctx, res.ambushEncounter);
          return;
        }
        ui.result = res;
        ui.error = (!res.ok && !res.failed) ? (res.msg || '') : '';
        if (res.ok || res.failed) {
          ctx.render();
          ctx.save();
        }
        toast(ctx, res.msg);
        api.refresh();
      };

      const btGotoCaveBtn = body.querySelector('[data-testid="bt-goto-cave"]');
      if (btGotoCaveBtn) {
        btGotoCaveBtn.addEventListener('click', () => {
          api.close();
          const caveNav = document.querySelector('[data-testid="nav-cave"]');
          if (caveNav) caveNav.click();
        });
      }

      const goBtn = body.querySelector('[data-testid="breakthrough-go"]');
      if (goBtn) goBtn.addEventListener('click', () => doAttempt('brute'));

      body.querySelectorAll('[data-method]').forEach((btn) => {
        btn.addEventListener('click', () => doAttempt(btn.getAttribute('data-method')));
      });

      const retryBtn = body.querySelector('[data-testid="breakthrough-retry"]');
      if (retryBtn) {
        retryBtn.addEventListener('click', () => {
          ui.result = null;
          ui.error = '';
          api.refresh();
        });
      }

      const btShortBtn = body.querySelector('[data-testid="bt-shortage-btn"]');
      if (btShortBtn) {
        btShortBtn.addEventListener('click', () => {
          const missing = [];
          if (info.needItem && info.curQty < info.needQty) {
            missing.push({ kind: 'item', id: info.needItem, name: info.needItemName || info.needItem, need: info.needQty });
          }
          if (info.needShards > 0 && info.curShards < info.needShards) {
            missing.push({ kind: 'shards', id: 'shards', name: '碎箓', need: info.needShards });
          }
          openShortageModal(ctx, {
            title: '突破缺料',
            subtitle: '凑齐破境丹和碎箓后再试冲关。',
            missing,
            actionLabel: '返回冲关',
            onReady: () => openBreakthroughModal(ctx, { source }),
          });
        });
      }

      const btCloseManual = body.querySelector('[data-testid="bt-goto-char-manual"]');
      if (btCloseManual) {
        btCloseManual.addEventListener('click', () => {
          api.close();
          const charNav = document.querySelector('[data-testid="nav-character"]');
          if (charNav) charNav.click();
          setTimeout(() => openSkillSlotModal(ctx, 'passive'), 60);
        });
      }

      const btEndgameBtn = body.querySelector('[data-testid="endgame-open-btn"]');
      if (btEndgameBtn) {
        btEndgameBtn.addEventListener('click', () => {
          api.close();
          openEndgameModal(ctx);
        });
      }

      const closeBtn = body.querySelector('[data-testid="breakthrough-close"]');
      if (closeBtn) closeBtn.addEventListener('click', () => api.close());
    },
  });
}

function classifyMarketEntry(entry) {
  if (!entry) return 'supply';
  if (entry.kind === 'skill') return 'gear';
  const cat = entry.category || '';
  const id = String(entry.id || '');
  if (cat === 'trade') return 'trade';
  if (cat === 'artifact') return 'gear';
  if (cat === 'herb' || cat === 'seed' || id.startsWith('herb_') || id.startsWith('seed_')) return 'herbs';
  if (cat === 'breakthrough' || cat === 'cultivation' || id === 'market_yinqi_book' || id === 'juqi_san' || id === 'peiyuan_dan' || id === 'ningyuan_dan') return 'cultivation';
  return 'supply';
}

function openMarketModal(ctx) {
  const ui = { error: '', cat: 'all', qtyKey: null };
  ctx.openModal({
    title: '坊市',
    testid: 'market-modal',
    onMount(body, api) {
      const state = ctx.getState();
      const player = state.player;
      const region = getRegion(player.regionId);
      if (!region.hasMarket) {
        body.innerHTML = '<div class="action-result error"><div class="line">此地没有坊市。</div></div>';
        return;
      }
      const stock = getMarketStock(state);
      const money = Number(player.money) || 0;
      const learned = Array.isArray(player.learnedSkills) ? player.learnedSkills : [];
      const inventory = Array.isArray(player.inventory)
        ? player.inventory.filter((row) => row && row.qty > 0 && getItemById(row.id))
        : [];

      const counts = { all: stock.length, supply: 0, cultivation: 0, herbs: 0, gear: 0, trade: 0, sell: inventory.length };
      for (const entry of stock) {
        const c = classifyMarketEntry(entry);
        counts[c] = (counts[c] || 0) + 1;
      }

      const catDefs = [
        { id: 'all', label: `全部(${counts.all})` },
        { id: 'supply', label: `补给口粮(${counts.supply})` },
        { id: 'cultivation', label: `修炼破境(${counts.cultivation})` },
        { id: 'herbs', label: `药材灵种(${counts.herbs})` },
        { id: 'gear', label: `兵甲功法(${counts.gear})` },
        { id: 'trade', label: `特产商货(${counts.trade})` },
        { id: 'sell', label: `回收变卖(${counts.sell})` },
      ];
      const tabsHtml = `
        <div class="market-tabs" data-testid="market-tabs">
          ${catDefs.map((tab) => `<button type="button" class="market-tab${ui.cat === tab.id ? ' active' : ''}" data-testid="market-tab-${tab.id}" data-market-cat="${tab.id}">${esc(tab.label)}</button>`).join('')}
        </div>
      `;

      const filteredStock = ui.cat === 'all'
        ? stock
        : (ui.cat === 'sell' ? [] : stock.filter((entry) => classifyMarketEntry(entry) === ui.cat));

      const stockHtml = filteredStock.map((entry) => {
        const isSkill = entry.kind === 'skill';
        const already = isSkill && learned.includes(entry.id);
        const tooPoor = money < Number(entry.price);
        let aptBlocked = '';
        let passiveHint = '';
        if (isSkill && entry.slot === 'passive') {
          const skObj = getSkillById(entry.id);
          if (skObj) {
            const rMax = skObj.realmMax !== undefined ? Number(skObj.realmMax) : 9;
            const capTxt = rMax >= 9 ? '直通登仙' : `上限${REALMS[rMax] ? `${REALMS[rMax].name}后期` : ''}`;
            const mulTxt = skObj.expMul ? `修炼×${skObj.expMul}` : '';
            passiveHint = [capTxt, mulTxt].filter(Boolean).join(' · ');
            const apt = checkSkillAptitude(player, skObj);
            if (!apt.ok) aptBlocked = apt.reqText || apt.reason || '资质未达标';
          }
        }
        const soldOut = !isSkill && Number(entry.stock) <= 0;
        const disabled = already || tooPoor || soldOut || Boolean(aptBlocked);
        const maxBuyable = (!isSkill && !disabled && Number(entry.price) > 0)
          ? Math.min(Number(entry.stock) || 0, Math.floor(money / Number(entry.price)))
          : 0;
        const canPickQty = !isSkill && !disabled && Number(entry.stock) > 1 && maxBuyable >= 1;
        const pickerOpen = canPickQty && ui.qtyKey === `buy:${entry.id}`;
        const slotText = isSkill ? `功法·${SLOT_LABEL[entry.slot] || entry.slot}` : '';
        const ownedQty = !isSkill ? getItemQty(state, entry.id) : 0;
        const metaRight = isSkill
          ? (already ? ' · 已学会' : (aptBlocked ? ' · 资质未达' : ''))
          : ` · 余货 ${Number(entry.stock) || 0} · 已有 ${ownedQty}`;
        return `
          <div class="qty-row-wrap">
            <div class="ledger-row" data-testid="market-stock-${esc(entry.id)}">
              <div class="row-main" style="display:flex;gap:8px;align-items:flex-start;">
                <img class="item-img" src="${esc(entry.icon)}" alt="${esc(entry.name)}" style="width:40px;height:40px;flex:0 0 auto;border:1px solid var(--line);" />
                <div style="min-width:0;">
                  <div class="row-title">${esc(entry.name)} <span class="${rarityClass(entry.rarity)} small">${rarityLabel(entry.rarity)}</span>${slotText ? ` <span class="small primary">${slotText}</span>` : ''}</div>
                  <div class="row-sub">${esc(entry.desc || '')}</div>
                  ${passiveHint ? `<div class="row-sub primary">${esc(passiveHint)}${aptBlocked ? ` · <span class="cinnabar">${esc(aptBlocked)}</span>` : ''}</div>` : ''}
                  <div class="row-sub num">${entry.price}文${metaRight}</div>
                </div>
              </div>
              <div class="row-side-stack">
                <button type="button" class="btn btn-sm ${disabled ? 'btn-ghost' : ''}" data-testid="market-buy-${esc(entry.id)}" data-buy="${esc(entry.id)}" ${disabled ? 'disabled' : ''}>${soldOut ? '已售罄' : '买下'}</button>
                ${canPickQty ? `<button type="button" class="btn btn-sm btn-ghost" data-testid="market-qty-open-${esc(entry.id)}" data-mkt-qty-open="buy:${esc(entry.id)}">${pickerOpen ? '收起' : '自选'}</button>` : ''}
              </div>
            </div>
            ${pickerOpen ? renderQtyPickerHtml({ prefix: 'market-buy', id: entry.id, unitPrice: Number(entry.price), unitLabel: '文', maxQty: maxBuyable, initQty: Math.min(5, maxBuyable), mode: 'buy', actionVerb: '买下' }) : ''}
          </div>
        `;
      }).join('');

      const sellHtml = inventory.map((row) => {
        const item = getItemById(row.id);
        if (!item) return '';
        const price = item.category === 'trade' && item.sellPrices
          ? Math.max(1, Number(item.sellPrices[region.id] || Math.floor((Number(item.price) || 1) * 0.75)))
          : Math.max(1, Math.floor((Number(item.price) || 1) * 0.55));
        const pickerOpen = row.qty > 1 && ui.qtyKey === `sell:${item.id}`;
        return `
          <div class="qty-row-wrap">
            <div class="ledger-row" data-testid="market-sell-row-${esc(item.id)}">
              <div class="row-main" style="display:flex;gap:8px;align-items:center;">
                <img class="item-img" src="${esc(item.icon)}" alt="${esc(item.name)}" style="width:36px;height:36px;flex:0 0 auto;border:1px solid var(--line);" />
                <div style="min-width:0;">
                  <div class="row-title">${esc(item.name)} <span class="num small muted">×${row.qty}</span></div>
                  <div class="row-sub num">回收价 ${price}文</div>
                </div>
              </div>
              <div class="row-side-stack">
                <button type="button" class="btn btn-sm btn-ghost" data-testid="market-sell-${esc(item.id)}" data-sell="${esc(item.id)}">卖一份</button>
                ${row.qty > 1 ? `<button type="button" class="btn btn-sm btn-ghost" data-testid="market-sell-qty-open-${esc(item.id)}" data-mkt-qty-open="sell:${esc(item.id)}">${pickerOpen ? '收起' : '自选'}</button>` : ''}
              </div>
            </div>
            ${pickerOpen ? renderQtyPickerHtml({ prefix: 'market-sell', id: item.id, unitPrice: price, unitLabel: '文', maxQty: row.qty, initQty: row.qty, mode: 'sell', actionVerb: '卖出' }) : ''}
          </div>
        `;
      }).join('') || '<div class="muted small" style="padding:8px 0;">背囊里没有可卖的东西。</div>';

      const listBodyHtml = ui.cat === 'sell'
        ? `<h3 class="modal-section">回收变卖</h3><div class="muted small" style="margin-bottom:6px;">坊市按市价五成五回收杂物，特产商货按当地行市价收购。</div><div class="ledger">${sellHtml}</div>`
        : `<h3 class="modal-section">货架</h3><div class="ledger">${stockHtml || '<div class="muted small" style="padding:8px 0;">此分类眼下无货。</div>'}</div>`;

      body.innerHTML = `
        <div class="stat-line"><span class="k">${esc(region.name)}坊市</span><span class="v num">身上 ${money} 文</span></div>
        <div class="muted small" style="margin:4px 0 8px;">坊市只售初阶丹药与绿蓝器物；金丹及以上破境丹、紫橙红功法与四槽神兵须经八州主线、挑战首领、洞府自炼、永宁拍卖、宗门藏经阁或师徒道侣获取。</div>
        ${tabsHtml}
        ${ui.error ? `<div class="action-result error"><div class="line">${esc(ui.error)}</div></div>` : ''}
        ${listBodyHtml}
      `;

      body.querySelectorAll('[data-market-cat]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const next = btn.getAttribute('data-market-cat') || 'all';
          if (next === ui.cat) return;
          ui.cat = next;
          ui.qtyKey = null;
          ui.error = '';
          api.refresh();
        });
      });

      body.querySelectorAll('[data-mkt-qty-open]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const k = btn.getAttribute('data-mkt-qty-open');
          ui.qtyKey = ui.qtyKey === k ? null : k;
          api.refresh();
        });
      });

      if (ui.qtyKey) {
        const [kind, itemId] = ui.qtyKey.split(':');
        if (kind === 'buy') {
          const entry = stock.find((row) => row.id === itemId && row.kind !== 'skill');
          const picker = body.querySelector(`[data-testid="market-buy-qty-picker-${itemId}"]`);
          if (entry && picker) {
            const maxBuyable = Math.min(Number(entry.stock) || 0, Math.floor(money / Math.max(1, Number(entry.price) || 1)));
            bindQtyPicker(picker, {
              unitPrice: Number(entry.price),
              unitLabel: '文',
              maxQty: Math.max(1, maxBuyable),
              actionVerb: '买下',
              onConfirm(qty) {
                const res = buyMarketItem(state, itemId, qty);
                ui.error = res.ok ? '' : (res.msg || '');
                if (res.ok) {
                  ui.qtyKey = null;
                  ctx.render();
                  ctx.save();
                }
                toast(ctx, res.msg);
                api.refresh();
              },
              onClose() { ui.qtyKey = null; api.refresh(); },
            });
          }
        } else if (kind === 'sell') {
          const item = getItemById(itemId);
          const maxQty = getItemQty(state, itemId);
          const picker = body.querySelector(`[data-testid="market-sell-qty-picker-${itemId}"]`);
          if (item && maxQty > 0 && picker) {
            const price = item.category === 'trade' && item.sellPrices
              ? Math.max(1, Number(item.sellPrices[region.id] || Math.floor((Number(item.price) || 1) * 0.75)))
              : Math.max(1, Math.floor((Number(item.price) || 1) * 0.55));
            bindQtyPicker(picker, {
              unitPrice: price,
              unitLabel: '文',
              maxQty,
              actionVerb: '卖出',
              onConfirm(qty) {
                const res = sellMarketItem(state, itemId, qty);
                ui.error = res.ok ? '' : (res.msg || '');
                if (res.ok) {
                  ui.qtyKey = null;
                  ctx.render();
                  ctx.save();
                }
                toast(ctx, res.msg);
                api.refresh();
              },
              onClose() { ui.qtyKey = null; api.refresh(); },
            });
          }
        }
      }

      body.querySelectorAll('[data-buy]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = buyMarketItem(state, btn.getAttribute('data-buy'), 1);
          ui.error = res.ok ? '' : (res.msg || '');
          if (res.ok) {
            ctx.render();
            ctx.save();
          }
          toast(ctx, res.msg);
          api.refresh();
        });
      });

      body.querySelectorAll('[data-sell]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = sellMarketItem(state, btn.getAttribute('data-sell'), 1);
          ui.error = res.ok ? '' : (res.msg || '');
          if (res.ok) {
            ctx.render();
            ctx.save();
          }
          toast(ctx, res.msg);
          api.refresh();
        });
      });
    },
  });
}

function openSkillSlotModal(ctx, slot) {
  ctx.openModal({
    title: `功法 · ${SLOT_LABEL[slot] || slot || ''}位`,
    testid: `skill-slot-modal-${slot}`,
    onMount(body, api) {
      const state = ctx.getState();
      const player = state.player;
      const learned = Array.isArray(player.learnedSkills) ? player.learnedSkills : [];
      const equippedId = player.equippedSkills ? player.equippedSkills[slot] : null;
      const list = learned
        .map((id) => getSkillById(id))
        .filter(Boolean)
        .filter((skill) => skill.slot === slot);

      const rows = list.map((skill) => {
        const isEq = equippedId === skill.id;
        const parts = [
          `${rootName(skill.root)}灵根`,
          `${skill.mpCost || 0}灵力`,
          `冷却${skill.cdTurns || 0}回合`,
        ];
        if (skill.power) parts.push(`威力${skill.power}`);
        if (skill.passiveStats) parts.push(fxText(skill.passiveStats));
        if (skill.heal) parts.push(`回血${skill.heal}`);
        if (skill.shield) parts.push(`护盾${skill.shield}`);
        if (skill.stun) parts.push(`定身${skill.stun}`);
        if (skill.bleed) parts.push(`流血${skill.bleed}`);
        if (skill.poison) parts.push(`水毒${skill.poison}`);
        if (skill.debtCost) parts.push(`债印+${skill.debtCost}`);
        if (skill.slot === 'passive') {
          const rMax = skill.realmMax !== undefined ? Number(skill.realmMax) : 9;
          parts.push(rMax >= 9 ? '直通登仙' : `上限${REALMS[rMax] ? `${REALMS[rMax].name}后期` : ''}`);
          if (skill.expMul) parts.push(`修炼×${skill.expMul}`);
          if (skill.aptitudeReq) {
            const apt = checkSkillAptitude(player, skill);
            parts.push(apt.reqText || (apt.ok ? '资质已达' : '资质未达'));
          }
        }
        const chips = affixChipsHtml(skill.id, player);
        return `
          <div class="ledger-row">
            <div class="row-main" style="display:flex;gap:8px;align-items:flex-start;">
              <img class="item-img" src="${esc(skill.icon)}" alt="${esc(skill.name)}" style="width:40px;height:40px;flex:0 0 auto;border:1px solid var(--line);" />
              <div style="min-width:0;">
                <div class="row-title">${esc(skill.name)} <span class="${rarityClass(skill.rarity)} small">${rarityLabel(skill.rarity)}</span>${isEq ? ' <span class="primary small">· 已装配</span>' : ''}</div>
                <div class="row-sub">${esc(skill.desc || '')}</div>
                <div class="row-sub">${esc(parts.join(' · '))}</div>
                <div class="row-sub muted">来源：${esc(getRaritySourceHint(skill.rarity, 'skill'))}</div>
                ${chips ? `<div class="affix-list">${chips}</div>` : ''}
              </div>
            </div>
            <div class="row-side">
              <button type="button" class="btn btn-sm ${isEq ? 'btn-ghost' : 'btn-primary'}" data-testid="equip-skill-${esc(skill.id)}" data-equip-skill="${esc(skill.id)}" ${isEq ? 'disabled' : ''}>${isEq ? '已装配' : '装备'}</button>
            </div>
          </div>
        `;
      }).join('') || `<div class="muted small" style="padding:8px 0;">还没学会${SLOT_LABEL[slot] || ''}位的功法。去坊市、藏经阁或奇遇里找找。</div>`;

      body.innerHTML = `<div class="ledger">${rows}</div>`;

      body.querySelectorAll('[data-equip-skill]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = equipSkill(state, btn.getAttribute('data-equip-skill'));
          if (res.ok) {
            commitKeepModal(ctx, res.msg);
            api.refresh();
          } else {
            toast(ctx, res.msg);
          }
        });
      });
    },
  });
}

function openArtifactSlotModal(ctx, slotOrIdx) {
  const slotName = GEAR_SLOTS.includes(slotOrIdx)
    ? slotOrIdx
    : (slotOrIdx === 1 ? 'armor' : 'weapon');
  const slotLabel = GEAR_SLOT_LABEL[slotName] || '法宝';
  ctx.openModal({
    title: `装备 · ${slotLabel}位`,
    testid: `artifact-slot-modal-${slotName}`,
    onMount(body, api) {
      const state = ctx.getState();
      const player = state.player;
      const gearMap = player.equippedGear || {};
      const currentId = gearMap[slotName] || null;
      const inventory = Array.isArray(player.inventory)
        ? player.inventory.filter((row) => row && row.qty > 0)
        : [];
      const list = inventory
        .map((row) => ({ item: getItemById(row.id), qty: Number(row.qty) || 0 }))
        .filter((row) => row.item && row.item.category === 'artifact' && (row.item.gearSlot || 'talisman') === slotName);

      const gearSetCounts = new Map();
      for (const s of GEAR_SLOTS) {
        const eqId = gearMap[s];
        const eqIt = eqId ? getItemById(eqId) : null;
        if (eqIt && eqIt.setId) gearSetCounts.set(eqIt.setId, (gearSetCounts.get(eqIt.setId) || 0) + 1);
      }
      const rows = list.map(({ item, qty }) => {
        const isEq = currentId === item.id;
        const gs = item.setId ? getGearSetById(item.setId) : null;
        const gsCnt = gs ? (gearSetCounts.get(gs.id) || 0) : 0;
        const setHtml = gs
          ? `<div class="row-sub" style="color:${esc(gs.color)};">套装·${esc(gs.name)}（当前已穿 ${gsCnt}/${gs.pieceCount}）· (2)${esc(gs.bonus2.desc)}${gs.bonus4 ? ` ｜ (4)${esc(gs.bonus4.desc)}` : ''}</div>`
          : '';
        const traitHtml = item.trait && item.trait.name
          ? `<div class="row-sub primary">特效·${esc(item.trait.name)}：${esc(item.trait.desc || '')}</div>`
          : '';
        return `
          <div class="ledger-row">
            <div class="row-main" style="display:flex;gap:8px;align-items:flex-start;">
              <img class="item-img" src="${esc(item.icon)}" alt="${esc(item.name)}" style="width:42px;height:42px;flex:0 0 auto;border:1px solid var(--line);object-fit:contain;background:var(--paper-2);" />
              <div style="min-width:0;">
                <div class="row-title">${esc(item.name)} <span class="${rarityClass(item.rarity)} small">${rarityLabel(item.rarity)}</span> <span class="small muted num">×${qty}</span>${isEq ? ' <span class="primary small">· 已装配</span>' : ''}</div>
                <div class="row-sub">${esc(item.desc || '')}</div>
                <div class="row-sub">${esc(fxText(item.stats))}</div>
                <div class="row-sub muted">来源：${esc(getRaritySourceHint(item.rarity, 'gear'))}</div>
                ${traitHtml}
                ${setHtml}
              </div>
            </div>
            <div class="row-side">
              <button type="button" class="btn btn-sm ${isEq ? 'btn-ghost' : 'btn-primary'}" data-testid="equip-artifact-${esc(item.id)}" data-equip-artifact="${esc(item.id)}" ${isEq ? 'disabled' : ''}>${isEq ? '已装配' : '装上'}</button>
            </div>
          </div>
        `;
      }).join('') || `<div class="muted small" style="padding:8px 0;">背囊里没有${esc(slotLabel)}位器物。坊市、拍卖会或藏经阁里能寻到。</div>`;

      body.innerHTML = `<div class="ledger">${rows}</div>`;

      body.querySelectorAll('[data-equip-artifact]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = equipArtifact(state, btn.getAttribute('data-equip-artifact'), slotName);
          if (res.ok) {
            commitKeepModal(ctx, res.msg);
            api.refresh();
          } else {
            toast(ctx, res.msg);
          }
        });
      });
    },
  });
}

function openItemModal(ctx, itemId) {
  ctx.openModal({
    title: '物品详情',
    testid: `item-modal-${itemId}`,
    onMount(body, api) {
      const state = ctx.getState();
      const item = getItemById(itemId);
      if (!item) {
        body.innerHTML = '<div class="muted small">没有这件东西。</div>';
        return;
      }
      const qty = getItemQty(state, item.id);
      const cat = CATEGORY_LABEL[item.category] || item.category || '';
      const extra = [];
      if (item.satiety) extra.push(`回饱腹${item.satiety}`);
      if (item.biguDays) extra.push(`辟谷${item.biguDays}天`);
      if (item.healHp) extra.push(`回气血${item.healHp}`);
      if (item.healMp) extra.push(`回灵力${item.healMp}`);
      if (item.addExp) extra.push(`修为+${item.addExp}`);
      if (item.clearDebt) extra.push(`债印-${item.clearDebt}`);
      if (item.debtCost) extra.push(`债印+${item.debtCost}`);

      let actions = '';
      if (item.usable && item.category !== 'breakthrough') {
        actions += `<button type="button" class="btn btn-primary" data-testid="item-use-btn">${item.combatUsable ? '服用' : '使用'}</button>`;
      }
      if (item.category === 'artifact') {
        const slotKey = item.gearSlot || 'talisman';
        actions += `<button type="button" class="btn btn-primary" data-testid="item-equip-smart" data-slot="${esc(slotKey)}">装备至${esc(GEAR_SLOT_LABEL[slotKey] || '法宝')}位</button>`;
      }

      const itemSet = item.setId ? getGearSetById(item.setId) : null;
      let itemSetHtml = '';
      if (itemSet) {
        const gsState = computeActiveGearSets(state);
        const match = gsState.equippedSets.find((e) => e.id === itemSet.id);
        const cnt = match ? match.count : 0;
        const h2 = Boolean(match && match.has2);
        const h4 = Boolean(match && match.has4);
        itemSetHtml = `
          <div class="gear-set-card rarity-slot-${esc(itemSet.rarity)}" style="margin-top:8px;">
            <div class="gear-set-head">
              <span class="gear-set-name" style="color:${esc(itemSet.color)};">套装·${esc(itemSet.name)}</span>
              <span class="gear-set-count num">${cnt}/${itemSet.pieceCount}</span>
            </div>
            <div class="small muted">${esc(itemSet.origin)} · ${esc(itemSet.flavor)}</div>
            <div class="gear-set-bonus${h2 ? ' active' : ''}"><strong>(2)</strong> ${esc(itemSet.bonus2.desc)}</div>
            ${itemSet.bonus4 ? `<div class="gear-set-bonus${h4 ? ' active' : ''}"><strong>(4)</strong> ${esc(itemSet.bonus4.desc)}</div>` : ''}
          </div>
        `;
      }

      body.innerHTML = `
        <div style="display:flex;gap:12px;align-items:flex-start;">
          <img class="detail-item-image" src="${esc(item.icon)}" alt="${esc(item.name)}" style="margin-bottom:0;flex:0 0 auto;object-fit:contain;background:var(--paper-2);" />
          <div style="min-width:0;">
            <div class="char-name" style="font-size:18px;">${esc(item.name)}</div>
            <div class="small ${rarityClass(item.rarity)}">${rarityLabel(item.rarity)} · ${esc(cat)} · ×${qty}</div>
            <div class="small muted num">市价 ${item.price || 0}文</div>
          </div>
        </div>
        <p class="modal-npc-bio">${esc(item.desc || '')}</p>
        ${item.stats ? `<div class="stat-line"><span class="k">属性</span><span class="v">${esc(fxText(item.stats))}</span></div>` : ''}
        ${item.trait && item.trait.name ? `<div class="stat-line"><span class="k">特效</span><span class="v primary">${esc(item.trait.name)}：${esc(item.trait.desc || '')}</span></div>` : ''}
        ${itemSetHtml}
        ${extra.length ? `<div class="stat-line"><span class="k">效用</span><span class="v">${esc(extra.join(' · '))}</span></div>` : ''}
        ${item.category === 'breakthrough' ? '<div class="muted small" style="margin-top:8px;">破境丹要在冲关渡劫时用，平时吃不得。</div>' : ''}
        ${actions ? `<div class="btn-row" style="margin-top:12px;">${actions}</div>` : ''}
      `;

      const useBtn = body.querySelector('[data-testid="item-use-btn"]');
      if (useBtn) {
        useBtn.addEventListener('click', () => {
          const res = useItem(state, item.id);
          if (res.ok) {
            commitKeepModal(ctx, res.msg);
            api.refresh();
          } else {
            toast(ctx, res.msg);
          }
        });
      }

      const eqSmart = body.querySelector('[data-testid="item-equip-smart"]');
      if (eqSmart) {
        eqSmart.addEventListener('click', () => {
          const res = equipArtifact(state, item.id, eqSmart.getAttribute('data-slot'));
          if (res.ok) {
            commitKeepModal(ctx, res.msg);
            api.refresh();
          } else {
            toast(ctx, res.msg);
          }
        });
      }
    },
  });
}

function openNpcModal(ctx, npcId) {
  const ui = { result: null, giftOpen: false, selectedGift: null };
  ctx.openModal({
    title: '人物志',
    testid: 'npc-modal',
    onMount(body, api) {
      const state = ctx.getState();
      const npc = (state.npcs || []).find((row) => row && row.id === npcId);
      if (!npc) {
        body.innerHTML = '<div class="muted small">名录里找不到这个人。</div>';
        return;
      }
      const region = getRegion(npc.regionId);
      const sect = getSect(npc.sectId);
      const alive = npc.alive !== false;
      const affinity = Math.max(0, Math.min(100, Number(npc.affinity) || 0));
      const realmLabel = getRealmLabel(npc.realmIdx || 0, npc.stageIdx || 0);

      const isMortal = state.player && state.player.isMortal === true;
      const isMaster = alive && npc.relation === '师徒';
      const isCompanion = alive && npc.relation === '道侣';
      const visibleActions = NPC_ACTIONS.filter((action) => {
        if (action.mortalOnly && !isMortal) return false;
        if (action.id === 'apprentice' && npc.relation === '师徒') return false;
        if (action.id === 'swear' && (npc.relation === '结义' || npc.relation === '道侣')) return false;
        if (action.id === 'romance' && npc.relation === '道侣') return false;
        return true;
      });
      let companionSectionHtml = '';
      if (isCompanion) {
        const cStatus = getCompanionStatus(state, npc);
        const cPassive = cStatus.bonusActive
          ? `道侣同心：修炼速度+10% · 渡劫护心（劫伤-${cStatus.guardPct}%）`
          : '好感满70激活修炼速度+10%与渡劫护心。';
        const cBtns = COMPANION_ACTIONS.map((action) => {
          let sub = action.sub || '';
          if (action.id === 'companion_dual') {
            sub = cStatus.dualReady ? '本月可用 · 5天 · 修为+灵根' : '本月已双修';
          } else if (action.id === 'companion_heal') {
            sub = cStatus.healReady
              ? (cStatus.canClearDebt ? '可满血满灵并消债印' : '本月可用 · 2天 · 补满状态')
              : '本月已温养';
          } else if (action.id === 'companion_supply') {
            sub = cStatus.supplyReady
              ? '本季可用 · 丹药/碎箓/盘缠'
              : (affinity < 75 ? '需好感75' : `还需等${cStatus.supplyMonthsWait}个月`);
          }
          return `
            <button type="button" class="action-btn recommend" data-testid="npc-action-${action.id}" data-action="${action.id}" title="${esc(action.desc || '')}">
              <span>${esc(action.label)}</span>
              <small>${esc(sub)}</small>
            </button>
          `;
        }).join('');
        companionSectionHtml = `
          <div data-testid="npc-companion-section">
            <h3 class="modal-section">道侣同修</h3>
            <div class="small primary" style="margin-bottom:6px;">${esc(cPassive)}</div>
            <div class="action-grid">${cBtns}</div>
          </div>
        `;
      }
      let mentorSectionHtml = '';
      if (isMaster) {
        const mStatus = getMentorStatus(state, npc);
        const passiveLine = `师徒加成：索要成功率+28% · 拍场求让+18%${mStatus.guardActive ? ` · 大境界渡劫护法（劫伤-${mStatus.guardPct}%）` : ''}`;
        const mentorBtns = MENTOR_ACTIONS.map((action) => {
          let sub = action.sub || '';
          if (action.id === 'mentor_teach') {
            sub = mStatus.teachReady ? '本月可用 · 3天 · 修为+灵根' : '本月已点拨';
          } else if (action.id === 'mentor_art') {
            sub = mStatus.artsGiven >= 3
              ? '三阶衣钵已尽数传授'
              : `第${mStatus.artsGiven + 1}/3阶 · 需好感${mStatus.nextArtAffinity}`;
          } else if (action.id === 'mentor_gift') {
            sub = mStatus.giftReady
              ? '本季可用 · 丹药/盘缠'
              : (affinity < 55 ? '需好感55' : `还需等${mStatus.giftMonthsWait}个月`);
          }
          return `
            <button type="button" class="action-btn recommend" data-testid="npc-action-${action.id}" data-action="${action.id}" title="${esc(action.desc || '')}">
              <span>${esc(action.label)}</span>
              <small>${esc(sub)}</small>
            </button>
          `;
        }).join('');
        mentorSectionHtml = `
          <div data-testid="npc-mentor-section">
            <h3 class="modal-section">师门传授</h3>
            <div class="small primary" style="margin-bottom:6px;">${esc(passiveLine)}</div>
            <div class="action-grid">${mentorBtns}</div>
          </div>
        `;
      }
      const actionsHtml = alive ? `
        ${companionSectionHtml}
        ${mentorSectionHtml}
        <h3 class="modal-section">交际动作 <span class="small muted" style="font-family:var(--sans);font-weight:400;">${visibleActions.length} 种路数</span></h3>
        <div class="action-grid" data-testid="npc-actions">
          ${visibleActions.map((action) => {
            const cls = action.danger ? ' danger' : (action.combat ? ' recommend' : '');
            let hint = '';
            if (action.threshold) hint = `需好感${action.threshold}`;
            else if (action.requiresItem) hint = '从背囊挑一件';
            else if (action.id === 'guide') hint = action.sub || '需好感25';
            else if (action.id === 'spar') hint = '点到为止';
            else if (action.id === 'kill') hint = '涨债印';
            else if (action.id === 'chat') hint = '花1天';
            else if (action.id === 'debate') hint = '花3天';
            else if (action.id === 'ask') hint = '看交情';
            else if (action.id === 'steal') hint = '看身法';
            return `
              <button type="button" class="action-btn${cls}" data-testid="npc-action-${action.id}" data-action="${action.id}" title="${esc(action.desc || '')}">
                <span>${esc(action.label || action.name)}</span>
                <small>${esc(hint)}</small>
              </button>
            `;
          }).join('')}
        </div>
      ` : '';

      let giftHtml = '';
      if (alive && ui.giftOpen) {
        const inventory = Array.isArray(state.player.inventory)
          ? state.player.inventory.filter((row) => row && row.qty > 0)
          : [];
        const rows = inventory.map((row) => {
          const item = getItemById(row.id);
          if (!item) return '';
          const selected = ui.selectedGift === item.id ? ' selected' : '';
          return `
            <button type="button" class="gift-row${selected}" data-testid="npc-gift-item-${esc(item.id)}" data-gift-item="${esc(item.id)}">
              <img class="item-img" src="${esc(item.icon)}" alt="${esc(item.name)}" />
              <span style="flex:1;min-width:0;">${esc(item.name)} ×${row.qty}</span>
              <span class="small muted">${item.price || 0}文</span>
            </button>
          `;
        }).join('') || '<div class="muted small" style="padding:6px 0;">背囊空着，没东西可送。</div>';
        giftHtml = `
          <div class="gift-picker" data-testid="npc-gift-picker">
            <div class="muted small" style="margin-bottom:4px;">挑一件东西送出去，对方喜好会改变好感涨幅：</div>
            ${rows}
            <div class="btn-row" style="margin-top:8px;">
              <button type="button" class="btn btn-primary btn-sm" data-testid="npc-gift-confirm" ${ui.selectedGift ? '' : 'disabled'}>送出</button>
              <button type="button" class="btn btn-ghost btn-sm" data-testid="npc-gift-cancel">收起来</button>
            </div>
          </div>
        `;
      }

      const resultHtml = ui.result ? `
        <div class="action-result${ui.result.ok ? '' : ' error'}" data-testid="npc-action-result">
          <div class="line"><strong>${esc(ui.result.msg || '')}</strong></div>
          ${(Array.isArray(ui.result.lines) ? ui.result.lines : []).map((line) => `<div class="line">${esc(line)}</div>`).join('')}
        </div>
      ` : '';

      body.innerHTML = `
        <div class="modal-npc-head">
          <img class="avatar-img" src="${esc(npc.avatar)}" alt="${esc(npc.name)}" />
          <div class="npc-head-main">
            <div class="modal-npc-name">${esc(npc.name)}</div>
            <div class="modal-npc-title">${esc(npc.title || '散修')} · ${esc(realmLabel)} · ${esc(rootName(npc.root))}灵根</div>
            <div class="small muted">所在地：${esc(region.name)} · ${sect ? esc(sect.name) : '无门无派'}</div>
            <div class="small">关系：<strong>${esc(npc.relation || '陌生')}</strong> · 好感 <span class="num cinnabar">${affinity}</span>/100</div>
            <div class="bar" style="margin-top:4px;"><div class="bar-fill affinity" style="width:${affinity}%"></div></div>
          </div>
        </div>
        <p class="modal-npc-bio">${esc(npc.bio || '')}</p>
        ${!alive ? `<div class="action-result error" data-testid="npc-dead-note"><div class="line">此人已故${npc.deathCause ? `（${esc(npc.deathCause)}）` : ''}，只剩名录上的名字。</div></div>` : ''}
        ${resultHtml}
        ${actionsHtml}
        ${giftHtml}
      `;

      const runAction = (actionId, payload) => {
        const res = performNpcAction(state, npc.id, actionId, payload);
        const ascResult = res && (res.ascendedResult
          || (res.guideResult && res.guideResult.ascended ? res.guideResult : null));
        if (ascResult && ascResult.ascended) {
          ui.result = null;
          ui.giftOpen = false;
          ui.selectedGift = null;
          api.close();
          if (ctx && typeof ctx.save === 'function') ctx.save();
          triggerAscension(ctx, ascResult);
          return;
        }
        if (res.enterCombat && res.enterCombat.enemy) {
          ui.result = null;
          ui.giftOpen = false;
          ui.selectedGift = null;
          api.close();
          commitKeepModal(ctx, res.msg);
          ctx.startCombat(res.enterCombat.enemy, res.enterCombat.opts || {});
          return;
        }
        ui.result = res;
        ui.giftOpen = false;
        ui.selectedGift = null;
        commitKeepModal(ctx, res.msg);
        api.refresh();
      };

      body.querySelectorAll('[data-action]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const actionId = btn.getAttribute('data-action');
          if (actionId === 'gift') {
            ui.result = null;
            ui.giftOpen = !ui.giftOpen;
            ui.selectedGift = null;
            api.refresh();
            return;
          }
          runAction(actionId);
        });
      });

      body.querySelectorAll('[data-gift-item]').forEach((btn) => {
        btn.addEventListener('click', () => {
          ui.selectedGift = btn.getAttribute('data-gift-item');
          api.refresh();
        });
      });

      const giftConfirm = body.querySelector('[data-testid="npc-gift-confirm"]');
      if (giftConfirm) {
        giftConfirm.addEventListener('click', () => {
          if (!ui.selectedGift) return;
          runAction('gift', { itemId: ui.selectedGift });
        });
      }

      const giftCancel = body.querySelector('[data-testid="npc-gift-cancel"]');
      if (giftCancel) {
        giftCancel.addEventListener('click', () => {
          ui.giftOpen = false;
          ui.selectedGift = null;
          api.refresh();
        });
      }
    },
  });
}

function openMissionChoiceModal(ctx, choiceSpec) {
  if (!ctx || typeof ctx.openModal !== 'function' || !choiceSpec) return;
  const ui = { error: '' };
  ctx.openModal({
    title: choiceSpec.title || '差事波折',
    testid: 'mission-choice-modal',
    onMount(body, api) {
      const state = ctx.getState();
      const options = Array.isArray(choiceSpec.options) ? choiceSpec.options : [];
      const optsHtml = options.map((opt, idx) => `
        <button type="button" class="event-choice" data-testid="mission-choice-${idx}" data-mc-idx="${idx}">
          <span>${esc(opt.label || `应对${idx + 1}`)}</span>
          ${opt.sub ? `<small>${esc(opt.sub)}</small>` : ''}
        </button>
      `).join('');
      body.innerHTML = `
        <div class="mission-choice-text">${esc(choiceSpec.text || '')}</div>
        ${ui.error ? `<div class="action-result error"><div class="line">${esc(ui.error)}</div></div>` : ''}
        <div>${optsHtml}</div>
      `;
      body.querySelectorAll('[data-mc-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-mc-idx'));
          const res = resolveMissionChoice(state, choiceSpec, idx);
          if (!res || !res.ok) {
            ui.error = (res && res.msg) || '这个法子眼下行不通。';
            api.refresh();
            return;
          }
          api.close();
          if (res.type === 'encounter' && res.encounter) {
            if (ctx.render) ctx.render();
            if (ctx.save) ctx.save();
            openEncounterModal(ctx, res.encounter);
            return;
          }
          commit(ctx, res.msg);
        });
      });
    },
  });
}

function openEndgameModal(ctx) {
  if (!ctx || typeof ctx.openModal !== 'function') return;
  const ui = { ending: null };
  ctx.openModal({
    title: '无主纪终章',
    testid: 'endgame-modal',
    onMount(body, api) {
      const state = ctx.getState();
      if (ui.ending) {
        const end = ui.ending;
        body.innerHTML = `
          <div class="ascension-sheet">
            <div class="ascension-path">${esc(end.title)}</div>
            <p class="ascension-story">${esc(end.text)}</p>
            <div class="btn-row" style="margin-top:12px;">
              <button type="button" class="btn btn-primary btn-block" data-testid="endgame-close">继续留世游历</button>
            </div>
          </div>
        `;
        const closeBtn = body.querySelector('[data-testid="endgame-close"]');
        if (closeBtn) closeBtn.addEventListener('click', () => api.close());
        return;
      }
      const listHtml = ENDGAME_ENDINGS.map((end) => `
        <button type="button" class="endgame-card" data-testid="endgame-pick-${esc(end.id)}" data-ending="${esc(end.id)}">
          <div class="endgame-title">${esc(end.title)}</div>
          <div class="endgame-sub">${esc(end.sub || '')}</div>
        </button>
      `).join('');
      body.innerHTML = `
        <div class="muted small" style="margin-bottom:10px;">你已立于司箓废庭尽头，那张空了三百年的交椅就在眼前。择一条路收束此局：</div>
        <div>${listHtml}</div>
      `;
      body.querySelectorAll('[data-ending]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = triggerEndgameEnding(state, btn.getAttribute('data-ending'));
          if (res && res.ok) {
            ui.ending = res.ending;
            ctx.render();
            ctx.save();
            api.refresh();
          } else {
            toast(ctx, (res && res.msg) || '终章尚未定下。');
          }
        });
      });
    },
  });
}

function openPortraitEvolutionModal(ctx) {
  if (!ctx || typeof ctx.openModal !== 'function') return;
  ctx.openModal({
    title: '境界法相演变',
    testid: 'portrait-evolution-modal',
    onMount(body) {
      const state = ctx.getState();
      const player = state && state.player ? state.player : {};
      const gender = player.gender === 'female' ? 'female' : 'male';
      const curInfo = getPortraitTierForPlayer(player);
      const cardsHtml = REALM_PORTRAIT_TIERS.map((entry) => {
        const unlocked = curInfo.tier >= entry.tier;
        const isCurrent = curInfo.tier === entry.tier;
        const imgSrc = entry.portrait[gender];
        return `
          <div class="portrait-evo-card${unlocked ? '' : ' locked'}${isCurrent ? ' current' : ''}" data-testid="portrait-evo-tier-${entry.tier}">
            <img src="${esc(imgSrc)}" alt="${esc(entry.stageTitle)}" />
            <div class="portrait-evo-head">
              <span class="portrait-evo-title">${esc(entry.stageTitle)}</span>
              <span class="small ${isCurrent ? 'primary' : 'muted'}">${isCurrent ? '当前' : (unlocked ? '已解锁' : '未解锁')}</span>
            </div>
            <div class="portrait-evo-desc">${esc(unlocked ? entry.flavor : entry.unlockLabel)}</div>
          </div>
        `;
      }).join('');
      body.innerHTML = `
        <div class="muted small" style="margin-bottom:8px;">法相随大境界蜕变：炼气/筑基 → 结晶/金丹 → 具灵/元婴 → 化神/悟道 → 羽化/登仙。</div>
        <div class="portrait-evo-grid">${cardsHtml}</div>
      `;
    },
  });
}

function openStoryStepModal(ctx, initialStatus) {
  if (!ctx || typeof ctx.openModal !== 'function' || !initialStatus || initialStatus.allDone) return;
  const ui = { error: '' };
  ctx.openModal({
    title: `${initialStatus.chapter.title}`,
    testid: 'story-modal',
    onMount(body, api) {
      const state = ctx.getState();
      const status = getMainStoryStatus(state);
      if (!status || status.allDone) {
        api.close();
        return;
      }
      const { step } = status;
      const bodyChoices = status.isCombatStep
        ? `<button type="button" class="btn btn-danger-solid btn-block" data-testid="story-fight-boss">迎战首领</button>`
        : (step.choices || []).map((opt, idx) => `
            <button type="button" class="event-choice" data-testid="story-choice-${idx}" data-st-idx="${idx}">
              <span>${esc(opt.label)}</span>
            </button>
          `).join('');
      body.innerHTML = `
        <div class="small primary" style="margin-bottom:4px;"><strong>${esc(step.title)}</strong>（第 ${status.stepIdx + 1}/${status.chapter.steps.length} 步）</div>
        <div class="mission-choice-text">${esc(step.text)}</div>
        ${ui.error ? `<div class="action-result error"><div class="line">${esc(ui.error)}</div></div>` : ''}
        <div>${bodyChoices}</div>
      `;
      const bossBtn = body.querySelector('[data-testid="story-fight-boss"]');
      if (bossBtn) {
        bossBtn.addEventListener('click', () => {
          const res = advanceMainStoryStep(state, 0);
          if (!res || !res.ok) {
            ui.error = (res && res.msg) || '无法迎战。';
            api.refresh();
            return;
          }
          api.close();
          if (res.needCombat && res.enemy) {
            ctx.startCombat(res.enemy, res.combatOpts || { kind: 'boss' });
          }
        });
      }
      body.querySelectorAll('[data-st-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = advanceMainStoryStep(state, Number(btn.getAttribute('data-st-idx')));
          if (!res || !res.ok) {
            ui.error = (res && res.msg) || '这一步走不通。';
            api.refresh();
            return;
          }
          api.close();
          commit(ctx, res.msg);
        });
      });
    },
  });
}

function openStoryLogModal(ctx) {
  if (!ctx || typeof ctx.openModal !== 'function') return;
  ctx.openModal({
    title: '八州主线卷宗',
    testid: 'story-log-modal',
    onMount(body) {
      const state = ctx.getState();
      const doneSet = new Set((state.story && state.story.completedChapters) || []);
      const curIdx = Number(state.story && state.story.chapterIdx) || 0;
      const rows = MAIN_STORY_CHAPTERS.map((ch, idx) => {
        const done = doneSet.has(ch.id);
        const cur = !done && idx === curIdx;
        const reg = getRegion(ch.regionId);
        return `
          <div class="ledger-row">
            <div class="row-main">
              <div class="row-title">${esc(ch.title)} <span class="small ${done ? 'primary' : (cur ? 'cinnabar' : 'muted')}">${done ? '已结' : (cur ? '当前' : '未至')}</span></div>
              <div class="row-sub">${esc(reg.name)} · 建议${esc(getRealmLabel(ch.minRealm, 0))}</div>
              <div class="row-sub">${esc(ch.summary)}</div>
            </div>
          </div>
        `;
      }).join('');
      body.innerHTML = `<div class="ledger">${rows}</div>`;
    },
  });
}

export function openCrisisModal(ctx, crisis) {
  if (!ctx || typeof ctx.openModal !== 'function' || !crisis) return;
  const ui = { error: '' };
  ctx.openModal({
    title: `${crisis.tag || '突发劫波'} · ${crisis.title}`,
    testid: 'crisis-modal',
    blocking: true,
    onMount(body, api) {
      const state = ctx.getState();
      const cur = (state.world && state.world.activeCrisis) || crisis;
      const opts = Array.isArray(cur.choices) ? cur.choices : [];
      const rIdx = Math.max(0, Number(state.player && state.player.realmIdx) || 0);
      const optsHtml = opts.map((opt, idx) => {
        let hint = '';
        if (opt.moneyScale) hint = `需${Math.round(opt.moneyScale * (1 + rIdx * 0.55))}文`;
        else if (opt.shardCost) hint = `需碎箓×${opt.shardCost}`;
        else if (opt.incenseCost) hint = `需香×${opt.incenseCost}或${opt.moneyCostFallback || 60}文`;
        return `
          <button type="button" class="event-choice" data-testid="crisis-choice-${idx}" data-cr-idx="${idx}">
            <span>${esc(opt.label)}</span>
            ${hint ? `<small>${esc(hint)}</small>` : ''}
          </button>
        `;
      }).join('');
      body.innerHTML = `
        <div class="crisis-header">此番劫波避无可避，须当场择一应对：</div>
        <div class="mission-choice-text">${esc(cur.text || '')}</div>
        ${ui.error ? `<div class="action-result error"><div class="line">${esc(ui.error)}</div></div>` : ''}
        <div>${optsHtml}</div>
      `;
      body.querySelectorAll('[data-cr-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const res = resolveWorldCrisis(state, Number(btn.getAttribute('data-cr-idx')));
          if (!res || !res.ok) {
            ui.error = (res && res.msg) || '这个应对法子使不了。';
            api.refresh();
            return;
          }
          api.close();
          if (res.needCombat && res.enemy) {
            commitKeepModal(ctx, res.msg);
            ctx.startCombat(res.enemy, res.combatOpts || { kind: 'wild' });
          } else {
            commit(ctx, res.msg);
          }
        });
      });
    },
  });
}

function openCodexModal(ctx) {
  if (!ctx || typeof ctx.openModal !== 'function') return;
  const ui = { tab: 'skill', rarity: 'all', gearSlot: 'all' };
  ctx.openModal({
    title: '五档品阶与套装图鉴',
    testid: 'codex-modal',
    onMount(body, api) {
      const state = ctx.getState();
      const player = state && state.player ? state.player : {};
      const learnedSet = new Set(Array.isArray(player.learnedSkills) ? player.learnedSkills : []);
      const ownedGearSet = new Set(
        (Array.isArray(player.inventory) ? player.inventory : [])
          .filter((r) => r && r.qty > 0)
          .map((r) => r.id),
      );
      if (player.equippedGear) {
        for (const id of Object.values(player.equippedGear)) if (id) ownedGearSet.add(id);
      }

      const skillList = SKILLS.filter((s) => !s.isMortalSkill);
      const gearList = ITEMS.filter((it) => it.category === 'artifact');
      const curBase = ui.tab === 'gear' ? gearList : (ui.tab === 'set' ? GEAR_SETS : skillList);
      const counts = { red: 0, orange: 0, purple: 0, blue: 0, green: 0 };
      for (const row of curBase) counts[row.rarity] = (counts[row.rarity] || 0) + 1;

      const chipsHtml = RARITY_ORDER.map((r) => {
        const meta = RARITY_META[r];
        const act = ui.rarity === r ? ' active' : '';
        return `<button type="button" class="codex-tier-chip ${r}${act}" data-testid="codex-filter-${r}" data-cdx-r="${r}"><div>${meta.label}</div><div>${counts[r] || 0}</div></button>`;
      }).join('');

      let slotFilterHtml = '';
      if (ui.tab === 'gear') {
        slotFilterHtml = `
          <div class="codex-slot-filters">
            ${[['all', '全部'], ['weapon', '兵刃'], ['armor', '护甲'], ['talisman', '法宝'], ['ornament', '佩饰']].map(([k, lbl]) => (
              `<button type="button" class="hud-mini-btn${ui.gearSlot === k ? ' active' : ''}" data-cdx-slot="${k}">${lbl}</button>`
            )).join('')}
          </div>
        `;
      }

      let bodyListHtml = '';
      if (ui.tab === 'set') {
        const filteredSets = GEAR_SETS
          .filter((s) => ui.rarity === 'all' || s.rarity === ui.rarity)
          .sort((a, b) => RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity));
        bodyListHtml = filteredSets.map((set) => {
          const meta = RARITY_META[set.rarity] || RARITY_META.green;
          const members = gearList.filter((it) => it.setId === set.id);
          const ownedCount = members.filter((it) => ownedGearSet.has(it.id)).length;
          const piecesHtml = members.map((it) => {
            const own = ownedGearSet.has(it.id);
            return `
              <div class="codex-set-piece${own ? ' owned' : ''}" title="${esc(it.name)}">
                <img class="codex-gear-thumb" src="${esc(it.icon)}" alt="${esc(it.name)}" loading="lazy" />
                <div class="codex-piece-name">${esc(it.name)}</div>
              </div>
            `;
          }).join('');
          return `
            <div class="gear-set-card rarity-slot-${esc(set.rarity)}" data-testid="codex-set-${esc(set.id)}">
              <div class="gear-set-head">
                <span class="gear-set-name" style="color:${esc(set.color)};">${esc(set.name)} <span class="rarity-pill ${esc(set.rarity)}">${esc(meta.label)}</span></span>
                <span class="gear-set-count num">已有 ${ownedCount}/${set.pieceCount}</span>
              </div>
              <div class="small muted">${esc(set.origin)} · ${esc(set.flavor)}</div>
              <div class="codex-set-pieces">${piecesHtml}</div>
              <div class="gear-set-bonus"><strong>(2)</strong> ${esc(set.bonus2.desc)}</div>
              ${set.bonus4 ? `<div class="gear-set-bonus"><strong>(4)</strong> ${esc(set.bonus4.desc)}</div>` : ''}
            </div>
          `;
        }).join('');
      } else {
        const filtered = curBase
          .filter((row) => ui.rarity === 'all' || row.rarity === ui.rarity)
          .filter((row) => ui.tab !== 'gear' || ui.gearSlot === 'all' || (row.gearSlot || 'talisman') === ui.gearSlot)
          .sort((a, b) => RARITY_ORDER.indexOf(a.rarity) - RARITY_ORDER.indexOf(b.rarity));
        bodyListHtml = filtered.map((row) => {
          const isGear = ui.tab === 'gear';
          const owned = isGear ? ownedGearSet.has(row.id) : learnedSet.has(row.id);
          const slotTxt = isGear
            ? (GEAR_SLOT_LABEL[row.gearSlot || 'talisman'] || '法宝')
            : (SLOT_LABEL[row.slot] || row.slot);
          const meta = RARITY_META[row.rarity] || RARITY_META.green;
          const hint = row.sourceHint || getRaritySourceHint(row.rarity, isGear ? 'gear' : 'skill');
          const setObj = isGear && row.setId ? getGearSetById(row.setId) : null;
          return `
            <div class="ledger-row codex-row rarity-slot-${esc(row.rarity)}${owned ? '' : ' unowned'}" data-testid="codex-row-${esc(row.id)}">
              ${isGear ? `<img class="codex-gear-thumb" src="${esc(row.icon)}" alt="${esc(row.name)}" loading="lazy" />` : ''}
              <div class="row-main" style="padding-left:6px;min-width:0;">
                <div class="row-title">${esc(row.name)}<span class="rarity-pill ${esc(row.rarity)}">${esc(meta.label)}</span> <span class="small muted">${esc(slotTxt)}</span> ${setObj ? `<span class="small" style="color:${esc(setObj.color)};">· 【${esc(setObj.name)}】</span>` : ''} ${owned ? '<span class="small primary">· 已得</span>' : ''}</div>
                <div class="row-sub">${esc(row.desc || '')}</div>
                <div class="codex-source">获取：${esc(hint)}</div>
              </div>
            </div>
          `;
        }).join('');
      }

      body.innerHTML = `
        <div class="sub-tabs" style="margin-top:0;">
          <button type="button" class="sub-tab${ui.tab === 'skill' ? ' active' : ''}" data-testid="codex-tab-skill" data-cdx-tab="skill">功法 (${skillList.length})</button>
          <button type="button" class="sub-tab${ui.tab === 'gear' ? ' active' : ''}" data-testid="codex-tab-gear" data-cdx-tab="gear">装备 (${gearList.length})</button>
          <button type="button" class="sub-tab${ui.tab === 'set' ? ' active' : ''}" data-testid="codex-tab-set" data-cdx-tab="set">套装 (${GEAR_SETS.length})</button>
        </div>
        <div class="muted small">绝品红 &gt; 稀世橙 &gt; 珍品紫 &gt; 良品蓝 &gt; 凡品绿（点选品阶筛选，再点一次恢复全部）：</div>
        <div class="codex-summary" data-testid="codex-summary">${chipsHtml}</div>
        ${slotFilterHtml}
        <div class="${ui.tab === 'set' ? 'codex-set-list' : 'ledger'}">${bodyListHtml}</div>
      `;

      body.querySelectorAll('[data-cdx-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          ui.tab = btn.getAttribute('data-cdx-tab') || 'skill';
          ui.rarity = 'all';
          ui.gearSlot = 'all';
          api.refresh();
        });
      });
      body.querySelectorAll('[data-cdx-r]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const r = btn.getAttribute('data-cdx-r');
          ui.rarity = ui.rarity === r ? 'all' : r;
          api.refresh();
        });
      });
      body.querySelectorAll('[data-cdx-slot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          ui.gearSlot = btn.getAttribute('data-cdx-slot') || 'all';
          api.refresh();
        });
      });
    },
  });
}

function openSectAppraisalModal(ctx, res) {
  if (!ctx || typeof ctx.openModal !== 'function' || !res) return;
  const ev = res.appraisal || {};
  const title = res.title || `山门测灵大典 · ${ev.tierLabel || ''}`;
  const rewards = Array.isArray(res.rewardParts) ? res.rewardParts : [];
  ctx.openModal({
    title,
    testid: 'sect-appraisal-modal',
    onMount(body, api) {
      const mulNote = ev.stipendMul && ev.stipendMul > 1 ? ` · 月俸×${ev.stipendMul}` : '';
      const honorLine = ev.honorTitle
        ? `<div class="stat-line"><span class="k">圣子封号</span><span class="v cinnabar">${esc(ev.honorTitle)}</span></div>`
        : '';
      const rewardHtml = rewards.length > 0
        ? `<div class="sect-appraisal-rewards"><strong>赐予待遇：</strong><br/>${rewards.map((x) => `· ${esc(x)}`).join('<br/>')}</div>`
        : (res.isRepeatClaim ? '<div class="sect-appraisal-rewards muted">同档入门赏赐此前已领，本次仅恢复相应职位与名号。</div>' : '');
      body.innerHTML = `
        <div class="sect-appraisal-body">
          <div style="margin-bottom:6px;"><span class="sect-tier-badge ${esc(ev.tierCode || 'bing')}">${esc(ev.tierLabel || '寻常弟子')}</span>${ev.reason ? `<span class="small muted">测灵依据：${esc(ev.reason)}</span>` : ''}</div>
          <div class="stat-line"><span class="k">拜入宗门</span><span class="v">${esc(ev.sectName || (res.sect && res.sect.name) || '')}</span></div>
          <div class="stat-line"><span class="k">授受职位</span><span class="v primary">${esc(ev.rankName || res.rankName || '')}${esc(mulNote)}</span></div>
          ${honorLine}
          <div class="sect-appraisal-story">${esc(ev.appraisalText || res.appraisalText || '')}</div>
          ${rewardHtml}
          <div class="btn-row">
            <button type="button" class="btn btn-primary btn-block" data-testid="sect-appraisal-ok">领命入座</button>
          </div>
        </div>
      `;
      const okBtn = body.querySelector('[data-testid="sect-appraisal-ok"]');
      if (okBtn) okBtn.addEventListener('click', () => api.close());
    },
  });
}

function openSectTreatmentModal(ctx, sectId) {
  if (!ctx || typeof ctx.openModal !== 'function') return;
  const state = ctx.getState();
  const sect = SECTS.find((s) => s.id === sectId) || SECTS[0];
  const curEval = evaluateSectTalent(state, sect.id);
  ctx.openModal({
    title: `${sect.name} · 四档天赋待遇`,
    testid: 'sect-treatment-modal',
    onMount(body, api) {
      const rowsHtml = SECT_TALENT_TIERS.map((tier) => {
        const isCurrent = tier.rank === curEval.rank;
        const rankRow = (sect.ranks || []).find((r) => Number(r.rank) === tier.rank);
        const rankTitle = rankRow ? rankRow.name : '';
        return `
          <div class="sect-treatment-row${isCurrent ? ' current' : ''}">
            <div>
              <span class="sect-tier-badge ${esc(tier.tierCode)}">${esc(tier.shortLabel)}</span>
              <strong>${esc(tier.tierLabel)}</strong>
              ${rankTitle ? `<span class="small primary"> · 直授【${esc(rankTitle)}】</span>` : ''}
              ${isCurrent ? ' <span class="small cinnabar">（当前预估）</span>' : ''}
            </div>
            <div class="small muted" style="margin-top:3px;"><strong>门槛：</strong>${esc(tier.condSummary)}</div>
            <div class="small" style="margin-top:2px;"><strong>待遇：</strong>${esc(tier.perksSummary)}</div>
          </div>
        `;
      }).join('');
      body.innerHTML = `
        <div class="small muted" style="margin-bottom:6px;">山门测灵优先契合本门主修流派（${esc(rootName(sect.rootFocus))}系）。若眼下资质未达更高档位，日后修为、灵根或气运达标后，可随时在「宗门」页参加测灵考核破格晋升。</div>
        <div>${rowsHtml}</div>
        <div class="btn-row" style="margin-top:10px;">
          <button type="button" class="btn btn-block" data-testid="sect-treatment-close">知道了</button>
        </div>
      `;
      const closeBtn = body.querySelector('[data-testid="sect-treatment-close"]');
      if (closeBtn) closeBtn.addEventListener('click', () => api.close());
    },
  });
}


