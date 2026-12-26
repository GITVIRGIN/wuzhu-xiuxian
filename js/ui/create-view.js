import {
  GAME_META,
  ORIGINS,
  ROOTS,
  FATE_LINEAGES,
  FATE_SYNERGIES,
  RANDOM_SURNAMES,
  RANDOM_GIVEN_MALE,
  RANDOM_GIVEN_FEMALE,
  PORTRAIT_PATHS,
  AVATAR_PATHS,
} from '../data/world.js';
import { getItemById } from '../data/items-skills.js';
import {
  createNewGame,
  rollInnateFates,
  computeInnateFateSynergies,
  listSaveSlots,
  loadGame,
  deleteSaveSlot,
  getRealmLabel,
} from '../engine/state.js';

const RARITY_LABEL = {
  green: '凡品',
  blue: '良品',
  purple: '珍品',
  orange: '稀世',
  red: '绝品',
};

const ui = {
  gender: 'male',
  name: '',
  originId: ORIGINS[0].id,
  fates: null,
  locked: [false, false, false],
  showSynergyGuide: false,
  inited: false,
};

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function esc(value) {
  return String(value === undefined || value === null ? '' : value).replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]),
  );
}

function rollName(gender) {
  const surname = pick(RANDOM_SURNAMES);
  const givenPool = gender === 'female' ? RANDOM_GIVEN_FEMALE : RANDOM_GIVEN_MALE;
  return `${surname}${pick(givenPool)}`;
}

function ensureInit() {
  if (ui.inited && Array.isArray(ui.fates) && ui.fates.length === 3) return;
  ui.fates = rollInnateFates(3);
  ui.inited = true;
}

function fxSummary(effects) {
  if (!effects) return '';
  const parts = [];
  if (effects.hp) parts.push(`气血${effects.hp > 0 ? '+' : ''}${effects.hp}`);
  if (effects.hpPct) parts.push(`气血+${Math.round(effects.hpPct * 100)}%`);
  if (effects.mp) parts.push(`灵力${effects.mp > 0 ? '+' : ''}${effects.mp}`);
  if (effects.mpPct) parts.push(`灵力+${Math.round(effects.mpPct * 100)}%`);
  if (effects.atk) parts.push(`攻击${effects.atk > 0 ? '+' : ''}${effects.atk}`);
  if (effects.atkPct) parts.push(`攻击+${Math.round(effects.atkPct * 100)}%`);
  if (effects.def) parts.push(`防御${effects.def > 0 ? '+' : ''}${effects.def}`);
  if (effects.defPct) parts.push(`防御+${Math.round(effects.defPct * 100)}%`);
  if (effects.spd) parts.push(`身法${effects.spd > 0 ? '+' : ''}${effects.spd}`);
  if (effects.crit) parts.push(`暴击${effects.crit > 0 ? '+' : ''}${Math.round(effects.crit * 100)}%`);
  if (effects.roots) parts.push(`六灵根各+${effects.roots}`);
  if (effects.rootBonus && typeof effects.rootBonus === 'object') {
    for (const [rid, val] of Object.entries(effects.rootBonus)) {
      const rMeta = ROOTS.find((r) => r.id === rid);
      parts.push(`${rMeta ? rMeta.name : rid}+${val}`);
    }
  }
  if (effects.money) parts.push(`灵钱${effects.money > 0 ? '+' : ''}${effects.money}`);
  if (effects.shards) parts.push(`碎箓${effects.shards > 0 ? '+' : ''}${effects.shards}`);
  if (effects.debt) parts.push(`债印${effects.debt > 0 ? '+' : ''}${effects.debt}`);
  if (effects.expMul && effects.expMul !== 1) parts.push(`修炼×${effects.expMul}`);
  if (effects.lootMul && effects.lootMul !== 1) parts.push(`战利×${effects.lootMul}`);
  if (effects.affinityMul && effects.affinityMul !== 1) parts.push(`好感×${effects.affinityMul}`);
  if (effects.tribulationReduce) parts.push(`雷劫减伤${Math.round(effects.tribulationReduce * 100)}%`);
  if (effects.upkeepMoney) parts.push(`月供${effects.upkeepMoney}文`);
  return parts.join(' · ');
}

function originSummary(origin) {
  const rootParts = [];
  const bonusRoots = origin.bonusRoots || {};
  for (const root of ROOTS) {
    const val = Number(bonusRoots[root.id] || 0);
    if (val > 0) rootParts.push(`${root.name}+${val}`);
  }
  const itemParts = (origin.startItems || []).map((row) => {
    const item = getItemById(row.id);
    return `${item ? item.name : row.id}×${row.qty}`;
  });
  const money = origin.startMoney || 0;
  const shards = origin.startShards || 0;
  const debt = origin.startDebt || 0;
  return {
    roots: rootParts.join(' '),
    items: itemParts.join('、'),
    money,
    shards,
    debt,
  };
}

function slotLabel(index) {
  return ['一', '二', '三'][index] || String(index + 1);
}

export function renderCreateView(rootEl, ctx) {
  ensureInit();

  function render() {
    const slots = listSaveSlots();
    const portraitSrc = PORTRAIT_PATHS[ui.gender];
    const avatarSrc = AVATAR_PATHS[ui.gender];
    const maleActive = ui.gender === 'male' ? ' active' : '';
    const femaleActive = ui.gender === 'female' ? ' active' : '';
    const nameValue = esc(ui.name);

    const originHtml = ORIGINS.map((origin) => {
      const selected = origin.id === ui.originId ? ' selected' : '';
      const isNoble = origin.id === 'noble_scion';
      const trackLabel = isNoble ? '门第举荐 · 炼气起步' : '凡胎入世 · 自寻仙缘';
      const trackCls = isNoble ? 'noble' : 'mortal';
      const sum = originSummary(origin);
      const extra = [];
      if (sum.roots) extra.push(`灵根：${sum.roots}`);
      extra.push(`灵钱${sum.money}文`);
      if (sum.shards) extra.push(`碎箓${sum.shards}`);
      if (sum.debt) extra.push(`债印${sum.debt}层`);
      if (sum.items) extra.push(`随身：${sum.items}`);
      return `
        <button type="button" class="choice-item${selected}" data-testid="create-origin-${origin.id}" data-origin="${origin.id}">
          <span class="choice-head">
            <span class="choice-name">${origin.name}</span>
            <span class="choice-tag">${origin.tag || ''}</span>
          </span>
          <div class="choice-track ${trackCls}">${trackLabel}</div>
          <div class="choice-desc">${origin.desc || ''}</div>
          <div class="choice-desc">${extra.join('　')}</div>
        </button>
      `;
    }).join('');
    const startLabel = ui.originId === 'noble_scion' ? '持信赴山门' : '凡胎入世';

    const fateHtml = ui.fates.map((fate, idx) => {
      const rarity = fate.rarity || 'green';
      const isLocked = Boolean(ui.locked && ui.locked[idx]);
      const tagsHtml = (Array.isArray(fate.tags) ? fate.tags : []).map((tid) => {
        const meta = FATE_LINEAGES.find((l) => l.id === tid);
        if (!meta) return '';
        return `<span class="fate-lineage-tag" style="color:${meta.color};border-color:${meta.color};">${meta.name}</span>`;
      }).join('');
      return `
        <div class="fate-slot rarity-${rarity}${isLocked ? ' locked' : ''}" data-testid="create-fate-${idx}-${fate.id}">
          <div class="fate-slot-top">
            <div class="fate-name">${fate.name}</div>
            <button type="button" class="fate-lock-btn${isLocked ? ' active' : ''}" data-testid="fate-lock-${idx}" data-lock-idx="${idx}">${isLocked ? '已锁' : '锁定'}</button>
          </div>
          <div class="fate-meta-row">
            <span class="fate-rarity rarity-text-${rarity}">${RARITY_LABEL[rarity] || rarity}</span>
            <span class="fate-tags">${tagsHtml}</span>
          </div>
          <div class="fate-desc">${fate.desc || ''}</div>
          <div class="fate-desc">${fxSummary(fate.effects)}</div>
        </div>
      `;
    }).join('');

    const fateSyn = computeInnateFateSynergies(ui.fates);
    const fateSynHtml = fateSyn.activeList.length > 0
      ? fateSyn.activeList.map((entry) => `
          <div class="fate-syn-card ${entry.tier}" style="border-left-color:${entry.color};" data-testid="create-fate-syn-${entry.id}">
            <div class="fate-syn-head">
              <span class="fate-syn-name" style="color:${entry.color};">${entry.name}</span>
              <span class="fate-syn-badge ${entry.tier}">${entry.tierLabel}</span>
            </div>
            <div class="fate-syn-desc">${entry.desc}</div>
          </div>
        `).join('')
      : '<div class="muted small">暂未激活联动。同系2条起激活，凑齐<strong>红+橙+紫（或双红）同系</strong>触发「绝世超级联动」；跨系红+橙+紫亦可触发「三才聚命」。</div>';

    const guideHtml = ui.showSynergyGuide
      ? `
        <div class="fate-guide-panel" data-testid="create-fate-guide-panel">
          <div class="fate-guide-row"><strong>三红逆天命</strong>（任意3条红品）：六灵根+12、全属性+22%、修炼×1.3、战利×1.25、开局护盾18%</div>
          <div class="fate-guide-row"><strong>三才聚命</strong>（跨系红+橙+紫）：六灵根+8、全属性+14%、修炼×1.18、神通绝技伤+16%</div>
          ${FATE_SYNERGIES.map((s) => {
            const lMeta = FATE_LINEAGES.find((l) => l.id === s.lineage);
            return `<div class="fate-guide-row"><strong style="color:${s.color};">${s.supreme.name}</strong>（${lMeta ? lMeta.name : s.lineage}·红橙紫）：${s.supreme.desc}</div>`;
          }).join('')}
        </div>
      `
      : '';

    const saveHtml = slots.map((row) => {
      const label = `档位${slotLabel(row.slot)}`;
      if (!row.exists) {
        return `
          <div class="save-slot-row" data-testid="create-slot-${row.slot}">
            <div class="row-main">
              <div class="row-title">${label}</div>
              <div class="row-sub">空档</div>
            </div>
            <span class="small muted">—</span>
          </div>
        `;
      }
      const realmText = row.realmLabel || getRealmLabel(0, 0);
      return `
        <div class="save-slot-row" data-testid="create-slot-${row.slot}">
          <div class="row-main">
            <div class="row-title">${label} · ${esc(row.name || '无名客')}</div>
            <div class="row-sub">${esc(realmText)} · ${esc(row.dateLabel || '')}</div>
          </div>
          <div class="row-side">
            <button type="button" class="btn btn-primary btn-sm" data-testid="create-load-slot-${row.slot}" data-load="${row.slot}">读取</button>
            <button type="button" class="btn btn-ghost btn-sm" data-testid="create-delete-slot-${row.slot}" data-delete="${row.slot}">删除</button>
          </div>
        </div>
      `;
    }).join('');

    const existingSlots = slots.filter((row) => row.exists);
    const quickContinueHtml = existingSlots.length > 0
      ? `
        <div class="quick-continue" data-testid="create-quick-continue">
          <div class="quick-continue-head">继续旧档</div>
          <div class="ledger">
            ${existingSlots.map((row) => `
              <div class="save-slot-row" data-testid="quick-slot-${row.slot}">
                <div class="row-main">
                  <div class="row-title">档位${slotLabel(row.slot)} · ${esc(row.name || '无名客')}</div>
                  <div class="row-sub">${esc(row.realmLabel || getRealmLabel(0, 0))} · ${esc(row.dateLabel || '')}</div>
                </div>
                <div class="row-side">
                  <button type="button" class="btn btn-primary btn-sm" data-testid="quick-load-slot-${row.slot}" data-load="${row.slot}">继续</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `
      : '';

    rootEl.innerHTML = `
      <div class="create-screen" data-testid="create-screen">
        <div class="create-hero">
          <h1>${GAME_META.title}</h1>
          <div class="sub">${GAME_META.subtitle}</div>
          <p class="intro">崇祯十七年春，天庭清场失败，连夜封了南天门跑路。半部摔碎的《玄箓》和满屋子没关机的法器砸进乱世——地上没了皇帝，天上也没了老板。选个出身，提刀还是引气，自己挣活路。</p>
        </div>

        ${quickContinueHtml}

        <h2 class="sec-title">一、择貌与道号 <span class="sec-sub">${ui.gender === 'male' ? '男散修' : '女散修'}</span></h2>
        <div class="create-portrait">
          <img id="create-portrait-img" class="portrait-img" src="${portraitSrc}" alt="${ui.gender === 'male' ? '男散修立绘' : '女散修立绘'}" data-testid="create-portrait" />
        </div>
        <div class="gender-toggle">
          <button type="button" class="gender-btn${maleActive}" data-testid="create-gender-male" data-gender="male">
            <img src="${AVATAR_PATHS.male}" alt="" style="width:20px;height:20px;display:inline-block;vertical-align:-5px;margin-right:4px;object-fit:cover;object-position:top center;border:1px solid #D8CEBC;" />男
          </button>
          <button type="button" class="gender-btn${femaleActive}" data-testid="create-gender-female" data-gender="female">
            <img src="${AVATAR_PATHS.female}" alt="" style="width:20px;height:20px;display:inline-block;vertical-align:-5px;margin-right:4px;object-fit:cover;object-position:top center;border:1px solid #D8CEBC;" />女
          </button>
        </div>

        <div class="name-row" style="margin-top:10px;">
          <input id="create-name-input" class="name-input" type="text" maxlength="12" placeholder="输入道号（留空为无名客）" value="${nameValue}" data-testid="create-name-input" aria-label="道号" />
          <button type="button" class="btn btn-ghost" data-testid="create-random-name">随机</button>
        </div>

        <h2 class="sec-title">二、出身 <span class="sec-sub">五选一 · 双轨开局</span></h2>
        <div class="choice-list">
          ${originHtml}
        </div>

        <h2 class="sec-title">三、先天气运 <span class="sec-sub">三槽 · 72条五档池（6红起）· 可锁定重摇</span></h2>
        <div class="fate-row" data-testid="create-fates">
          ${fateHtml}
        </div>
        <div class="fate-syn-box" data-testid="create-fate-synergy">
          ${fateSynHtml}
        </div>
        <div class="btn-row" style="margin-top:8px;">
          <button type="button" class="btn btn-primary" style="flex:1;" data-testid="create-reroll-fates">重摇气运</button>
          <button type="button" class="btn btn-ghost" data-testid="create-fate-guide-btn">${ui.showSynergyGuide ? '收起配方' : '联动配方'}</button>
        </div>
        ${guideHtml}

        <div class="btn-row" style="margin-top:16px;">
          <button type="button" class="btn btn-danger-solid btn-block" data-testid="create-start" style="min-height:52px;font-size:16px;font-family:var(--serif);letter-spacing:2px;">${startLabel}</button>
        </div>

        <h2 class="sec-title">四、读取旧档 <span class="sec-sub">本地存档</span></h2>
        <div class="ledger">
          ${saveHtml}
        </div>
      </div>
    `;

    bind();
  }

  function bind() {
    const root = rootEl.querySelector('.create-screen');
    if (!root) return;

    const input = root.querySelector('#create-name-input');
    if (input) {
      input.addEventListener('input', () => {
        ui.name = input.value;
      });
    }

    root.querySelectorAll('[data-gender]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.getAttribute('data-gender');
        if (next === ui.gender) return;
        ui.gender = next === 'female' ? 'female' : 'male';
        render();
      });
    });

    const randomBtn = root.querySelector('[data-testid="create-random-name"]');
    if (randomBtn) {
      randomBtn.addEventListener('click', () => {
        ui.name = rollName(ui.gender);
        render();
      });
    }

    root.querySelectorAll('[data-origin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-origin');
        if (!id || id === ui.originId) return;
        ui.originId = id;
        render();
      });
    });

    root.querySelectorAll('[data-lock-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-lock-idx'));
        if (!Array.isArray(ui.locked)) ui.locked = [false, false, false];
        if (!ui.locked[idx]) {
          const lockedCount = ui.locked.filter(Boolean).length;
          if (lockedCount >= 2) {
            if (ctx && typeof ctx.toast === 'function') ctx.toast('最多同时锁定2槽，留1槽重摇。');
            return;
          }
          ui.locked[idx] = true;
        } else {
          ui.locked[idx] = false;
        }
        render();
      });
    });

    const guideBtn = root.querySelector('[data-testid="create-fate-guide-btn"]');
    if (guideBtn) {
      guideBtn.addEventListener('click', () => {
        ui.showSynergyGuide = !ui.showSynergyGuide;
        render();
      });
    }

    const rerollBtn = root.querySelector('[data-testid="create-reroll-fates"]');
    if (rerollBtn) {
      rerollBtn.addEventListener('click', () => {
        const lockedArr = (ui.fates || []).map((f, i) => (ui.locked && ui.locked[i] ? f : null));
        const prevKey = (ui.fates || []).map((f) => f.id).join(',');
        let next = rollInnateFates(3, Math.random, lockedArr);
        let guard = 0;
        while (next.map((f) => f.id).join(',') === prevKey && guard < 6) {
          next = rollInnateFates(3, Math.random, lockedArr);
          guard += 1;
        }
        ui.fates = next;
        render();
      });
    }

    const startBtn = root.querySelector('[data-testid="create-start"]');
    if (startBtn) {
      startBtn.addEventListener('click', () => {
        const name = (ui.name || '').trim();
        const slots = listSaveSlots();
        const empty = slots.find((row) => !row.exists);
        const slot = empty ? empty.slot : 0;
        const state = createNewGame({
          name: name || '无名客',
          gender: ui.gender,
          originId: ui.originId,
          fateIds: (ui.fates || []).map((f) => f.id),
          slot,
        });
        ctx.startNewGame(state);
      });
    }

    root.querySelectorAll('[data-load]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = Number(btn.getAttribute('data-load'));
        const loaded = loadGame(slot);
        if (!loaded) {
          if (ctx && typeof ctx.toast === 'function') ctx.toast('这个档位读不出来。');
          return;
        }
        ctx.startNewGame(loaded);
      });
    });

    root.querySelectorAll('[data-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = Number(btn.getAttribute('data-delete'));
        deleteSaveSlot(slot);
        render();
      });
    });
  }

  render();
}
