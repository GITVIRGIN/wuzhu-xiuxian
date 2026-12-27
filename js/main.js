import { REALMS } from './data/world.js';
import {
  saveGame,
  loadGame,
  listSaveSlots,
  skipPrologue,
  getDateLabel,
  getRealmLabel,
  getBiguStatus,
  computeDerivedStats,
  ACTIVE_SLOT_KEY,
} from './engine/state.js';
import { renderCreateView } from './ui/create-view.js';
import { renderPrologueView } from './ui/prologue-view.js';
import {
  renderTab,
  TABS,
  openAscensionModal,
  openOmenModal,
  openSaveMenuModal,
  openBagModal,
  openQuickRecoverModal,
  openBreakthroughModal,
  openCrisisModal,
} from './ui/views.js';
import { getMortalOmenStatus } from './engine/mortal.js';
import { getBreakthroughInfo } from './engine/breakthrough.js';
import { createCombatController } from './ui/combat-view.js';
import { openAuctionModal } from './ui/auction-view.js';

const appEl = document.getElementById('app');
const modalRoot = document.getElementById('modal-root');
const combatRoot = document.getElementById('combat-root');
const toastRoot = document.getElementById('toast-root');

let state = null;
let screen = 'create';
let activeTab = 'map';
let modal = null;
let combatController = null;

function esc(value) {
  return String(value === undefined || value === null ? '' : value).replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]),
  );
}

function toast(msg) {
  if (!toastRoot || !msg) return;
  const node = document.createElement('div');
  node.className = 'toast';
  node.setAttribute('data-testid', 'toast');
  node.textContent = String(msg);
  toastRoot.appendChild(node);
  while (toastRoot.children.length > 1) {
    toastRoot.removeChild(toastRoot.firstChild);
  }
  setTimeout(() => {
    if (node.parentNode) node.parentNode.removeChild(node);
  }, 2000);
}

function save(silent = true) {
  if (!state) return false;
  const ok = saveGame(state);
  if (!ok && !silent) toast('存档没写成，浏览器本地空间可能满了。');
  return ok;
}

function closeModal() {
  modal = null;
  renderModal();
}

function renderModal() {
  if (!modalRoot) return;
  if (!modal) {
    modalRoot.innerHTML = '';
    return;
  }
  const spec = modal;
  const isBlocking = Boolean(spec.blocking);
  modalRoot.innerHTML = `
    <div class="modal-overlay" data-testid="${esc(spec.testid || 'modal')}">
      <div class="modal-sheet" role="dialog" aria-modal="true">
        <div class="modal-head">
          <div class="modal-title">${esc(spec.title || '')}</div>
          ${isBlocking ? '' : '<button type="button" class="modal-close" data-testid="modal-close">关闭</button>'}
        </div>
        <div class="modal-body" data-testid="modal-body"></div>
      </div>
    </div>
  `;
  const overlay = modalRoot.querySelector('.modal-overlay');
  const body = modalRoot.querySelector('.modal-body');
  const closeBtn = modalRoot.querySelector('[data-testid="modal-close"]');
  const api = {
    close: () => closeModal(),
    refresh: () => renderModal(),
  };
  if (closeBtn) closeBtn.addEventListener('click', () => closeModal());
  if (overlay && !isBlocking) {
    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay) closeModal();
    });
  }
  if (body && typeof spec.onMount === 'function') {
    try {
      spec.onMount(body, api);
    } catch (err) {
      body.innerHTML = '<div class="action-result error"><div class="line">弹窗载入出错，先合上再来。</div></div>';
    }
  }
}

function openModal(spec) {
  if (!spec || typeof spec.onMount !== 'function') return;
  modal = spec;
  renderModal();
}

function renderGame() {
  if (!appEl || !state) return;
  const player = state.player;
  const derived = computeDerivedStats(state);
  const realm = REALMS[player.realmIdx] || REALMS[0];
  const dateLabel = getDateLabel(state.clock);
  const isMortal = player.isMortal === true;
  const realmLabel = getRealmLabel(player.realmIdx, player.stageIdx, isMortal);
  const hpPct = derived.hpMax > 0 ? Math.max(0, Math.min(100, Math.round((Number(player.hp) || 0) / derived.hpMax * 100))) : 0;
  const mpPct = derived.mpMax > 0 ? Math.max(0, Math.min(100, Math.round((Number(player.mp) || 0) / derived.mpMax * 100))) : 0;
  const caveOwned = Boolean(state.cave && state.cave.owned);
  const caveNavLabel = isMortal
    ? '落脚处'
    : (caveOwned ? '洞府' : (player.sectId ? '厢房' : '落脚处'));
  const navTabs = TABS.map((tab) => ({
    ...tab,
    label: tab.id === 'cave' ? caveNavLabel : tab.label,
  }));
  const bigu = getBiguStatus(player);
  const satiety = player.satiety !== undefined ? Math.round(Number(player.satiety)) : 85;
  const biguDays = Math.max(0, Math.round(Number(player.biguDays) || 0));
  let satHtml = '';
  if (bigu.isFasting) {
    satHtml = '<span class="hud-bigu" data-testid="hud-satiety">已辟谷</span>';
  } else if (biguDays > 0) {
    satHtml = `<span class="hud-bigu-wrap"><span class="hud-bigu" data-testid="hud-satiety">辟谷<b class="num">${biguDays}</b>天</span><button type="button" class="hud-mini-btn" data-testid="hud-recover-satiety">+进食</button></span>`;
  } else if (satiety < 25) {
    satHtml = `<span class="hud-bigu-wrap"><span class="hud-hungry" data-testid="hud-satiety">饥饿<b class="num">${satiety}</b></span><button type="button" class="hud-mini-btn danger" data-testid="hud-recover-satiety">+进食</button></span>`;
  } else {
    satHtml = `<span class="hud-bigu-wrap"><span data-testid="hud-satiety">饱腹<b class="num">${satiety}</b></span><button type="button" class="hud-mini-btn" data-testid="hud-recover-satiety">+进食</button></span>`;
  }
  const bagCount = Array.isArray(player.inventory)
    ? player.inventory.filter((row) => row && row.qty > 0).length
    : 0;

  let expBlockHtml = '';
  if (isMortal) {
    const omen = getMortalOmenStatus(state);
    const omenPct = Math.max(0, Math.min(100, Math.round(Number(omen.progress) || 0)));
    expBlockHtml = `
      <div class="hud-exp-block" data-testid="hud-exp-bar">
        <div class="hud-bar-label">
          <span>仙缘预兆</span>
          <span class="hud-bar-right"><span>${esc(omen.stageName)}</span> <span class="num">${omenPct}%</span></span>
        </div>
        <div class="bar"><div class="bar-fill exp" style="width:${omenPct}%"></div></div>
      </div>
    `;
  } else {
    const bt = getBreakthroughInfo(state);
    const expPct = bt.hasNext && bt.needExp > 0
      ? Math.max(0, Math.min(100, Math.round((bt.curExp / bt.needExp) * 100)))
      : 100;
    const expText = bt.hasNext ? `${bt.curExp}/${bt.needExp}` : '已至尽头';
    let expActionBtn = '';
    if (bt.awaitingFate) {
      expActionBtn = '<button type="button" class="hud-mini-btn danger" data-testid="hud-breakthrough-btn">选改命</button>';
    } else if (bt.hasNext && bt.curExp >= bt.needExp) {
      const btnCls = bt.canBreak ? 'hud-mini-btn danger' : 'hud-mini-btn';
      const btnText = bt.canBreak ? '可突破' : '已满·突破';
      expActionBtn = `<button type="button" class="${btnCls}" data-testid="hud-breakthrough-btn">${btnText}</button>`;
    } else if (bt.hasNext) {
      expActionBtn = '<button type="button" class="hud-mini-btn" data-testid="hud-recover-exp">+修为</button>';
    }
    expBlockHtml = `
      <div class="hud-exp-block" data-testid="hud-exp-bar">
        <div class="hud-bar-label">
          <span>修为</span>
          <span class="hud-bar-right"><span class="num">${esc(expText)}</span>${expActionBtn}</span>
        </div>
        <div class="bar"><div class="bar-fill exp" style="width:${expPct}%"></div></div>
      </div>
    `;
  }

  appEl.innerHTML = `
    <header class="hud" data-testid="hud">
      <div class="hud-row">
        <div class="hud-title-wrap">
          <span class="hud-title">无主仙途</span>
          <span class="hud-realm${isMortal ? ' mortal' : ''}" data-testid="hud-realm">${esc(realmLabel)}</span>
          <span class="hud-date" data-testid="hud-date">${esc(dateLabel)}</span>
        </div>
        <div class="hud-actions">
          <button type="button" class="hud-menu-btn hud-bag-btn" data-testid="hud-bag-btn" aria-label="随身包裹">包裹(${bagCount})</button>
          <button type="button" class="hud-menu-btn" data-testid="hud-save-menu" aria-label="存档与退出">存档</button>
        </div>
      </div>
      <div class="hud-bars">
        <div class="hud-bar-block">
          <div class="hud-bar-label">
            <span>气血</span>
            <span class="hud-bar-right"><span class="num">${player.hp}/${derived.hpMax}</span><button type="button" class="hud-mini-btn" data-testid="hud-recover-hp">+血</button></span>
          </div>
          <div class="bar"><div class="bar-fill hp" style="width:${hpPct}%"></div></div>
        </div>
        <div class="hud-bar-block">
          ${derived.mpMax <= 0
            ? '<div class="hud-bar-label"><span>灵力</span><span class="num">未引气</span></div><div class="bar"><div class="bar-fill mp" style="width:0%"></div></div>'
            : `<div class="hud-bar-label"><span>灵力</span><span class="hud-bar-right"><span class="num">${player.mp}/${derived.mpMax}</span><button type="button" class="hud-mini-btn" data-testid="hud-recover-mp">+灵</button></span></div><div class="bar"><div class="bar-fill mp" style="width:${mpPct}%"></div></div>`}
        </div>
      </div>
      ${expBlockHtml}
      <div class="hud-stats">
        <span>灵钱 <b class="num">${player.money}</b>文</span>
        ${satHtml}
        <span>碎箓 <b class="num">${player.shards}</b></span>
        <span class="stat-debt">债印 <b class="num">${player.debt}</b></span>
        <span>寿元 <b class="num">${player.age}</b>/${realm.lifespan}</span>
      </div>
    </header>
    <main class="tab-content" id="tab-content" data-testid="tab-content"></main>
    <nav class="bottom-nav" data-testid="bottom-nav" aria-label="主导航">
      ${navTabs.map((tab) => `<button type="button" class="nav-btn${activeTab === tab.id ? ' active' : ''}" data-testid="nav-${tab.id}" data-tab="${tab.id}">${esc(tab.label)}</button>`).join('')}
    </nav>
  `;

  const contentEl = appEl.querySelector('#tab-content');
  renderTab(activeTab, contentEl, ctx);

  const saveMenuBtn = appEl.querySelector('[data-testid="hud-save-menu"]');
  if (saveMenuBtn) {
    saveMenuBtn.addEventListener('click', () => {
      if (ctx.openSaveMenu) ctx.openSaveMenu();
    });
  }
  const bagBtn = appEl.querySelector('[data-testid="hud-bag-btn"]');
  if (bagBtn) {
    bagBtn.addEventListener('click', () => {
      if (ctx.openBag) ctx.openBag('all');
    });
  }
  const recHpBtn = appEl.querySelector('[data-testid="hud-recover-hp"]');
  if (recHpBtn) {
    recHpBtn.addEventListener('click', () => {
      if (ctx.openQuickRecover) ctx.openQuickRecover('hp');
    });
  }
  const recMpBtn = appEl.querySelector('[data-testid="hud-recover-mp"]');
  if (recMpBtn) {
    recMpBtn.addEventListener('click', () => {
      if (ctx.openQuickRecover) ctx.openQuickRecover('mp');
    });
  }
  const recSatBtn = appEl.querySelector('[data-testid="hud-recover-satiety"]');
  if (recSatBtn) {
    recSatBtn.addEventListener('click', () => {
      if (ctx.openQuickRecover) ctx.openQuickRecover('satiety');
    });
  }
  const recExpBtn = appEl.querySelector('[data-testid="hud-recover-exp"]');
  if (recExpBtn) {
    recExpBtn.addEventListener('click', () => {
      if (ctx.openQuickRecover) ctx.openQuickRecover('exp');
    });
  }
  const btBtn = appEl.querySelector('[data-testid="hud-breakthrough-btn"]');
  if (btBtn) {
    btBtn.addEventListener('click', () => {
      openBreakthroughModal(ctx, { source: activeTab === 'cave' ? 'cave' : 'map' });
    });
  }

  appEl.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextTab = btn.getAttribute('data-tab');
      if (!nextTab || nextTab === activeTab) return;
      activeTab = nextTab;
      closeModal();
      render();
      if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
        window.scrollTo(0, 0);
      }
    });
  });
}

function render() {
  if (!appEl) return;
  if (screen === 'prologue' && state) {
    renderPrologueView(appEl, ctx);
  } else if (screen === 'game' && state) {
    renderGame();
  } else {
    renderCreateView(appEl, ctx);
  }
}

function resolveStartScreen(st) {
  if (!st || !st.player) return 'game';
  const p = st.player;
  if (p.prologueDone === true) return 'game';
  if (p.originId === 'noble_scion') return 'prologue';
  return 'game';
}

function startNewGame(nextState) {
  if (!nextState) return;
  state = nextState;
  screen = resolveStartScreen(state);
  activeTab = 'map';
  if (!state.uiFlags || typeof state.uiFlags !== 'object') {
    state.uiFlags = { autoBattle: true, battleSpeed: 1 };
  }
  closeModal();
  if (combatController) combatController.destroy();
  save(true);
  render();
  if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
    window.scrollTo(0, 0);
  }
  if (screen === 'game' && state.player) {
    const suffix = state.player.isMortal === true ? '开始' : '继续';
    toast(`${state.player.name}的故事从${getDateLabel(state.clock)}${suffix}。`);
  }
}

function startCombat(enemy, opts) {
  if (!state || !enemy) return;
  closeModal();
  if (combatController) combatController.start(enemy, opts || {});
}

const ctx = {
  getState: () => state,
  save: () => save(true),
  render: () => render(),
  toast: (msg) => toast(msg),
  openModal: (spec) => openModal(spec),
  closeModal: () => closeModal(),
  refreshModal: () => renderModal(),
  startNewGame: (nextState) => startNewGame(nextState),
  finishPrologue: () => {
    if (!state) return;
    if (state.player && state.player.prologueDone !== true) {
      skipPrologue(state);
    }
    screen = 'game';
    activeTab = 'map';
    save(true);
    render();
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo(0, 0);
    }
    toast('已踏入炼气初期。');
  },
  finishNobleEntry: (result) => {
    if (!state) return;
    screen = 'game';
    activeTab = 'map';
    save(true);
    render();
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo(0, 0);
    }
    toast((result && result.msg) || '持信入山，已拜入门下。');
  },
  onAscended: (ascended) => {
    if (!state || !ascended) return;
    if (!ascended.ascended) {
      if (ascended.omenTriggered) {
        render();
        save(true);
        openOmenModal(ctx, ascended.omenTriggered);
        return;
      }
      if (ascended.msg) toast(ascended.msg);
      return;
    }
    render();
    save(true);
    openAscensionModal(ctx, ascended);
  },
  onOmen: (omen) => {
    if (!state || !omen) return;
    render();
    save(true);
    openOmenModal(ctx, omen);
  },
  jumpToMap: () => {
    activeTab = 'map';
    closeModal();
    render();
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo(0, 0);
    }
  },
  jumpToCave: () => {
    activeTab = 'cave';
    closeModal();
    render();
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo(0, 0);
    }
  },
  openAuction: (kind) => {
    if (!state) return;
    openAuctionModal(ctx, kind);
  },
  openSaveMenu: () => {
    if (!state) return;
    openSaveMenuModal(ctx);
  },
  openBag: (cat = 'all') => {
    if (!state) return;
    openBagModal(ctx, cat);
  },
  openQuickRecover: (kind = 'hp') => {
    if (!state) return;
    openQuickRecoverModal(ctx, kind);
  },
  returnToTitle: () => {
    if (state && screen === 'game') save(true);
    closeModal();
    if (combatController) combatController.destroy();
    screen = 'create';
    activeTab = 'map';
    render();
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo(0, 0);
    }
  },
  startCombat: (enemy, opts) => startCombat(enemy, opts),
  startCaseCombat: (enemy, opts) => startCombat(enemy, opts || { kind: 'case' }),
};

combatController = createCombatController({ rootEl: combatRoot, ctx });

function readBootSlot() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      const raw = globalThis.localStorage.getItem(ACTIVE_SLOT_KEY);
      const n = Number(raw);
      if (Number.isInteger(n) && n >= 0 && n < 3) {
        const slots = listSaveSlots();
        const row = slots.find((item) => item.slot === n);
        if (row && row.exists) return n;
      }
    }
  } catch (err) {
    // 本地存储不可用时退回到建角页
  }
  const slots = listSaveSlots();
  const found = slots.find((row) => row.exists);
  return found ? found.slot : null;
}

function bootLoad() {
  const slot = readBootSlot();
  if (slot === null) return;
  const loaded = loadGame(slot);
  if (!loaded || !loaded.player) return;
  state = loaded;
  activeTab = 'map';
  screen = resolveStartScreen(loaded);
  if (!state.uiFlags || typeof state.uiFlags !== 'object') {
    state.uiFlags = { autoBattle: true, battleSpeed: 1 };
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    if (state && screen === 'game') save(true);
  });
  window.addEventListener('pagehide', () => {
    if (state && screen === 'game') save(true);
  });
}

bootLoad();
render();
if (state && screen === 'game' && state.world && state.world.activeCrisis) {
  openCrisisModal(ctx, state.world.activeCrisis);
}
