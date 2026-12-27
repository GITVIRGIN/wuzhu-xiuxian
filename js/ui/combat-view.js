import {
  createCombatSession,
  stepCombatTurn,
  getCombatUsableItems,
} from '../engine/combat.js';
import { getSkillById, getItemById } from '../data/items-skills.js';
import { getRealmLabel } from '../engine/state.js';

function esc(value) {
  return String(value === undefined || value === null ? '' : value).replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]),
  );
}

function pct(cur, max) {
  const m = Number(max) || 0;
  if (m <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((Number(cur) || 0) / m * 100)));
}

function statusTags(unit) {
  const st = (unit && unit.status) || {};
  const tags = [];
  if (st.bleed > 0) tags.push(`<span class="status-tag bleed">流血${st.bleed}</span>`);
  if (st.poison > 0) tags.push(`<span class="status-tag poison">水毒${st.poison}</span>`);
  if (st.shield > 0) tags.push(`<span class="status-tag shield">护盾${st.shield}</span>`);
  if (st.stun > 0) tags.push(`<span class="status-tag stun">定身${st.stun}</span>`);
  if (st.focus > 0) tags.push('<span class="status-tag focus">蓄势</span>');
  if (st.defend > 0) tags.push('<span class="status-tag shield">防御</span>');
  if (st.vulnerable > 0) tags.push('<span class="status-tag bleed">易伤</span>');
  return tags.join('');
}

const SKILL_BUTTONS = [
  { slot: 'attack', label: '普攻', testid: 'attack' },
  { slot: 'heavy', label: '神通', testid: 'heavy' },
  { slot: 'movement', label: '身法', testid: 'movement' },
  { slot: 'ultimate', label: '绝技', testid: 'ultimate' },
];

const SYNERGY_SHORT = {
  zhijia: '纸甲',
  leizhuan: '雷部',
  shuidu: '沉印',
  fanzhang: '明镜',
  chijin: '赤烬',
};

function synergyRowHtml(session) {
  const list = [];
  const activeList = session && session.synergies && Array.isArray(session.synergies.activeList)
    ? session.synergies.activeList
    : [];
  for (const row of activeList) {
    const short = SYNERGY_SHORT[row.id] || row.name || row.id;
    list.push(`<span class="combat-synergy-chip" style="border-color:${esc(row.color)};color:${esc(row.color)};">${esc(short)}${Number(row.count) || 0}件</span>`);
  }
  const hasThunder = activeList.some((row) => row && row.id === 'leizhuan');
  const charge = Number(session && session.thunderCharge) || 0;
  if (hasThunder || charge > 0) {
    list.push(`<span class="combat-synergy-chip thunder">雷荷 ${charge}/3</span>`);
  }
  const paper = Number(session && session.paperSoldiers) || 0;
  if (paper > 0) {
    list.push(`<span class="combat-synergy-chip">纸兵×${paper}</span>`);
  }
  const fateSynNames = session && session.gearTraits && Array.isArray(session.gearTraits.fateSynNames)
    ? session.gearTraits.fateSynNames
    : [];
  for (const fn of fateSynNames) {
    list.push(`<span class="combat-synergy-chip fatesyn" data-testid="combat-fate-syn-chip">${esc(fn)}</span>`);
  }
  const setNames = session && session.gearTraits && Array.isArray(session.gearTraits.setNames)
    ? session.gearTraits.setNames
    : [];
  for (const sn of setNames) {
    list.push(`<span class="combat-synergy-chip gearset" data-testid="combat-gear-set-chip">${esc(sn)}</span>`);
  }
  const traitNames = session && session.gearTraits && Array.isArray(session.gearTraits.names)
    ? session.gearTraits.names
    : [];
  for (const tn of traitNames.slice(0, 4)) {
    list.push(`<span class="combat-synergy-chip gear">${esc(tn)}</span>`);
  }
  if (list.length === 0) return '';
  return `<div class="combat-synergy-row" data-testid="combat-synergies">${list.join('')}</div>`;
}

export function createCombatController({ rootEl, ctx }) {
  let session = null;
  let timer = null;
  let finished = false;

  function getState() {
    return ctx && typeof ctx.getState === 'function' ? ctx.getState() : null;
  }

  function clearTimer() {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  }

  function isAuto() {
    const state = getState();
    const flags = state && state.uiFlags ? state.uiFlags : {};
    return flags.autoBattle !== false;
  }

  function getSpeed() {
    const state = getState();
    const flags = state && state.uiFlags ? state.uiFlags : {};
    return Number(flags.battleSpeed) === 2 ? 2 : 1;
  }

  function isRunning() {
    return Boolean(session) && !finished && session.status === 'running' && !session.settled;
  }

  function syncTimer() {
    clearTimer();
    if (!isRunning()) return;
    if (!isAuto()) return;
    const ms = getSpeed() === 2 ? 360 : 760;
    timer = setInterval(() => {
      if (!isRunning()) return;
      doStep(null);
    }, ms);
  }

  function preferredItem(state) {
    if (!state) return null;
    const list = getCombatUsableItems(state);
    if (!Array.isArray(list) || list.length === 0 || !session) return null;
    const hpMissing = Math.max(0, session.player.hpMax - session.player.hp);
    const mpMissing = Math.max(0, session.player.mpMax - session.player.mp);
    const useful = list.filter((it) => (it.healHp && hpMissing > 0) || (it.healMp && mpMissing > 0));
    if (useful.length === 0) return null;
    if (hpMissing / Math.max(1, session.player.hpMax) > 0.25) {
      return useful.find((it) => it.healHp) || useful[0];
    }
    if (mpMissing > 0) {
      return useful.find((it) => it.healMp) || useful[0];
    }
    return useful[0];
  }

  function resolveSkill(state, buttonSlot) {
    const player = state.player || {};
    const eq = player.equippedSkills || {};
    const learned = Array.isArray(player.learnedSkills) ? player.learnedSkills : [];
    const skillId = eq[buttonSlot];
    if (!skillId || !learned.includes(skillId)) return null;
    const skill = getSkillById(skillId);
    if (!skill) return null;
    return { slot: buttonSlot, skill };
  }

  function renderBattle() {
    if (!session) {
      if (rootEl) rootEl.innerHTML = '';
      return;
    }
    const state = getState();
    const p = session.player;
    const e = session.enemy;
    const settled = !isRunning();
    const auto = isAuto();
    const speed = getSpeed();
    const statePlayer = (state && state.player) || {};
    const playerIsMortal = statePlayer.isMortal === true;
    const playerRealm = getRealmLabel(statePlayer.realmIdx, statePlayer.stageIdx || 0, playerIsMortal);
    const enemyRealm = getRealmLabel(e.realmIdx || 0, e.stageIdx || 0);
    const playerMpMax = Number(p.mpMax) || 0;

    const entries = Array.isArray(session.logEntries) ? session.logEntries : [];
    const recent = entries.slice(-12);
    const logHtml = recent
      .map((row) => `<div class="log-line ${esc(row.side || 'system')}">${esc(row.text)}</div>`)
      .join('');

    const modeHtml = `
      <div class="combat-modes">
        <button type="button" class="mode-btn${auto && speed === 1 ? ' active' : ''}" data-testid="combat-mode-1" data-mode="1">自动 1×</button>
        <button type="button" class="mode-btn${auto && speed === 2 ? ' active' : ''}" data-testid="combat-mode-2" data-mode="2">自动 2×</button>
        <button type="button" class="mode-btn${!auto ? ' active' : ''}" data-testid="combat-mode-manual" data-mode="manual">手动</button>
      </div>
    `;

    const item = preferredItem(state);
    const itemText = item
      ? `${esc(item.name)}×${item.qty}`
      : (getCombatUsableItems(state || {}).length > 0 ? '暂无需服' : '无丹药');

    const skillBtnsHtml = SKILL_BUTTONS.map((cfg) => {
      const resolved = state ? resolveSkill(state, cfg.slot) : null;
      let small = playerIsMortal ? '凡人无灵' : '未装配';
      let disabled = true;
      if (playerIsMortal && cfg.slot !== 'attack') {
        disabled = true;
      } else if (resolved) {
        const cd = Number((session.cooldowns && session.cooldowns[resolved.slot]) || 0);
        const cost = Number(resolved.skill.mpCost) || 0;
        const noMp = cost > p.mp;
        disabled = cd > 0 || noMp;
        const suffix = cd > 0 ? `冷却${cd}` : (noMp ? `需${cost}灵` : `${cost ? `${cost}灵` : '无耗'}`);
        small = `${resolved.skill.name} · ${suffix}`;
      }
      return `
        <button type="button" class="combat-btn${resolved && !disabled ? ' primary' : ''}" data-testid="combat-skill-${cfg.testid}" data-skill="${cfg.slot}" ${disabled ? 'disabled' : ''}>
          <span>${cfg.label}</span>
          <small>${esc(small)}</small>
        </button>
      `;
    }).join('');

    const barHtml = settled ? '' : `
      <div class="combat-bar combat-bar-4" data-testid="combat-bar">
        ${skillBtnsHtml}
        <button type="button" class="combat-btn" data-testid="combat-defend">
          <span>防御</span>
          <small>护盾+减伤</small>
        </button>
        <button type="button" class="combat-btn" data-testid="combat-focus">
          <span>蓄势</span>
          <small>下击+45%</small>
        </button>
        <button type="button" class="combat-btn" data-testid="combat-item" ${item ? '' : 'disabled'}>
          <span>丹药</span>
          <small>${itemText}</small>
        </button>
        <button type="button" class="combat-btn danger" data-testid="combat-flee">
          <span>撤退</span>
          <small>${session.kind === 'tribulation' ? '不可退' : '看身法'}</small>
        </button>
      </div>
    `;

    const intent = session.nextEnemyIntent;
    let intentText = '';
    if (!settled && intent) {
      const fx = [];
      if (Number(intent.mult) >= 1.4) fx.push('重击');
      if (intent.shield) fx.push('护盾');
      if (intent.stun) fx.push('定身');
      if (intent.bleed) fx.push('流血');
      if (intent.poison) fx.push('水毒');
      intentText = `下回合：${intent.name || '出手'}${fx.length ? `（${fx.join('/')}）` : ''}`;
    }

    let resultHtml = '';
    if (settled) {
      resultHtml = buildResultHtml();
    }

    const titleText = session.kind === 'spar'
      ? '切磋'
      : (session.kind === 'kill_npc' || session.kind === 'ambush'
        ? '生死相搏'
        : (session.kind === 'tribulation'
          ? '雷劫'
          : (session.kind === 'boss'
            ? '强敌拦路'
            : (session.kind === 'case' ? '案卷追查' : '遭遇战'))));

    if (rootEl) {
      rootEl.innerHTML = `
        <div class="combat-overlay" data-testid="combat-overlay">
          <div class="combat-panel" data-testid="combat-panel">
            <div class="combat-head">
              <div class="combat-title">${esc(titleText)} · 第${session.turn + 1}回合</div>
              ${settled ? '' : modeHtml}
            </div>
            ${synergyRowHtml(session)}
            <div class="combat-arena">
              <div class="fighter player-side" data-testid="combat-player">
                <div class="fighter-top">
                  <img class="avatar-img" src="${esc(p.avatar || 'assets/avatars/pc-male.webp')}" alt="${esc(p.name)}" />
                  <div>
                    <div class="f-name">${esc(p.name)}</div>
                    <div class="f-sub">${esc(playerRealm)}</div>
                  </div>
                </div>
                <div class="fighter-bars">
                  <div class="fighter-bar-label"><span>气血</span><span class="num">${Math.max(0, Math.round(p.hp))}/${p.hpMax}</span></div>
                  <div class="bar"><div class="bar-fill hp" style="width:${pct(p.hp, p.hpMax)}%"></div></div>
                  ${playerMpMax <= 0
                    ? '<div class="fighter-bar-label"><span>灵力</span><span class="num">未引气</span></div><div class="bar"><div class="bar-fill mp" style="width:0%"></div></div>'
                    : `<div class="fighter-bar-label"><span>灵力</span><span class="num">${Math.max(0, Math.round(p.mp))}/${p.mpMax}</span></div><div class="bar"><div class="bar-fill mp" style="width:${pct(p.mp, p.mpMax)}%"></div></div>`}
                </div>
                <div class="status-tags">${statusTags(p)}</div>
              </div>
              <div class="fighter enemy-side" data-testid="combat-enemy">
                <div class="fighter-top">
                  <img class="avatar-img" src="${esc(e.avatar || 'assets/avatars/npc-ghost.webp')}" alt="${esc(e.name)}" />
                  <div>
                    <div class="f-name">${esc(e.name)}${e.isBoss ? ' <span class="cinnabar small">首领</span>' : ''}</div>
                    <div class="f-sub">${esc(enemyRealm)}${e.title ? ` · ${esc(e.title)}` : ''}</div>
                  </div>
                </div>
                <div class="fighter-bars">
                  <div class="fighter-bar-label"><span>气血</span><span class="num">${Math.max(0, Math.round(e.hp))}/${e.hpMax}</span></div>
                  <div class="bar"><div class="bar-fill hp" style="width:${pct(e.hp, e.hpMax)}%"></div></div>
                  <div class="fighter-bar-label"><span>灵力</span><span class="num">${Math.max(0, Math.round(e.mp))}/${e.mpMax}</span></div>
                  <div class="bar"><div class="bar-fill mp" style="width:${pct(e.mp, e.mpMax)}%"></div></div>
                </div>
                <div class="status-tags">${statusTags(e)}</div>
                ${intentText ? `<div class="enemy-intent" data-testid="combat-enemy-intent">${esc(intentText)}</div>` : ''}
              </div>
            </div>
            <div class="combat-log" data-testid="combat-log">
              ${logHtml}
            </div>
            ${resultHtml}
            ${barHtml}
          </div>
        </div>
      `;
      const logEl = rootEl.querySelector('.combat-log');
      if (logEl) logEl.scrollTop = logEl.scrollHeight;
      bind();
    }
  }

  function buildResultHtml() {
    const r = session.rewards || session.result || {};
    const kind = session.kind;
    const status = session.status;
    let title = '战罢';
    let titleCls = '';
    if (status === 'won') {
      title = kind === 'spar' ? '切磋占先' : (kind === 'tribulation' ? '劫过' : '得胜');
      titleCls = 'win';
    } else if (status === 'lost') {
      title = kind === 'spar' ? '切磋落败' : (kind === 'tribulation' ? '劫未扛住' : '败退');
      titleCls = 'lose';
    } else if (status === 'fled') {
      title = '脱身';
    }

    const rows = [];
    if (status === 'won' && kind !== 'spar' && kind !== 'tribulation') {
      rows.push(['修为', `+${Number(r.exp) || 0}`]);
      rows.push(['灵钱', `+${Number(r.money) || 0}文`]);
      if (Number(r.shards) > 0) rows.push(['碎箓', `+${Number(r.shards)}片`]);
      const items = Array.isArray(r.items) ? r.items : [];
      for (const row of items) {
        const item = getItemById(row.id);
        rows.push(['战利', `${item ? item.name : row.id}×${row.qty}`]);
      }
      if (r.storyWin) {
        rows.push(['主线推进', `${r.storyWin.chapterTitle}${r.storyWin.gained && r.storyWin.gained.length ? `（${r.storyWin.gained.join('、')}）` : ''}`]);
      }
      if (r.secretRealmWin) {
        rows.push(['秘境通关', `${r.secretRealmWin.realmName}${r.secretRealmWin.gained && r.secretRealmWin.gained.length ? `（${r.secretRealmWin.gained.join('、')}）` : ''}`]);
      }
      if (r.caseAdvance) {
        rows.push(['黑山案卷', r.caseAdvance.readyToClose ? '线索已齐 · 可落印结案' : (r.caseAdvance.clue || '推进1步')]);
      }
      if (r.missionProgress) {
        rows.push(['宗门差事', `${r.missionProgress.progress}/${r.missionProgress.target}${r.missionProgress.completed ? ' · 可交差' : ''}`]);
      }
      if (r.bossCooldownDays) {
        rows.push(['首领冷却', `${r.bossCooldownDays}天`]);
      }
      if (Number(r.toxCleared) > 0) {
        rows.push(['排毒', `-${Number(r.toxCleared)}`]);
      }
    }
    if (status !== 'won' && r.bossCooldownDays) {
      rows.push(['首领冷却', `${r.bossCooldownDays}天`]);
    }
    if (kind === 'spar' && Number(r.affinityDelta) !== 0) {
      rows.push(['好感', `${r.affinityDelta >= 0 ? '+' : ''}${r.affinityDelta}`]);
    }
    if (Number(r.moneyLost) > 0) rows.push(['丢钱', `${r.moneyLost}文`]);
    if (Number(r.expLost) > 0) rows.push(['损修为', `-${r.expLost}`]);
    if (Number(r.injuryDays) > 0) rows.push(['重伤', `${r.injuryDays}天`]);
    if (r.droppedItemName) rows.push(['遗落', `${r.droppedItemName}×1`]);
    if (r.npcDead) rows.push(['债印', '+1 层']);
    if (kind === 'tribulation' && status === 'won') rows.push(['雷劫', '已过']);

    const linesHtml = rows
      .map(([k, v]) => `<div class="result-line"><span class="k muted">${esc(k)}</span><span class="v num">${esc(v)}</span></div>`)
      .join('');
    const npcLine = r.npcLine ? `<div class="action-result"><div class="line">${esc(r.npcLine)}</div></div>` : '';

    let tip = '';
    if (kind === 'spar') tip = status === 'won' ? '点到为止，对方收手认负。' : (status === 'lost' ? '对方留了手，没伤和气。' : '你收了手，切磋作罢。');
    else if (kind === 'tribulation') tip = status === 'won' ? '劫雷散了，天光落回原处。' : '护住心脉退下，修为保住大半，还能再来。';
    else if (status === 'lost') tip = '带1点血退回永宁州城。';
    else if (status === 'fled') tip = '抽身退走，无伤而返。';

    return `
      <div class="combat-result" data-testid="combat-result">
        <div class="combat-result-title ${titleCls}">${esc(title)}</div>
        ${tip ? `<div class="muted small" style="margin-bottom:6px;">${esc(tip)}</div>` : ''}
        ${linesHtml}
        ${npcLine}
        <div class="btn-row" style="margin-top:12px;">
          <button type="button" class="btn btn-primary btn-block" data-testid="combat-result-close">收下战果</button>
        </div>
      </div>
    `;
  }

  function bind() {
    if (!rootEl) return;
    rootEl.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-mode');
        const state = getState();
        if (!state) return;
        if (!state.uiFlags) state.uiFlags = { autoBattle: true, battleSpeed: 1 };
        if (mode === 'manual') {
          state.uiFlags.autoBattle = false;
        } else if (mode === '2') {
          state.uiFlags.autoBattle = true;
          state.uiFlags.battleSpeed = 2;
        } else {
          state.uiFlags.autoBattle = true;
          state.uiFlags.battleSpeed = 1;
        }
        if (typeof ctx.save === 'function') ctx.save();
        syncTimer();
        renderBattle();
      });
    });

    rootEl.querySelectorAll('[data-skill]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!isRunning()) return;
        const state = getState();
        if (!state) return;
        const resolved = resolveSkill(state, btn.getAttribute('data-skill'));
        if (!resolved) {
          doStep(null);
          return;
        }
        doStep({ type: 'skill', slot: resolved.slot });
      });
    });

    const defendBtn = rootEl.querySelector('[data-testid="combat-defend"]');
    if (defendBtn) {
      defendBtn.addEventListener('click', () => {
        if (!isRunning()) return;
        doStep({ type: 'defend' });
      });
    }

    const focusBtn = rootEl.querySelector('[data-testid="combat-focus"]');
    if (focusBtn) {
      focusBtn.addEventListener('click', () => {
        if (!isRunning()) return;
        doStep({ type: 'focus' });
      });
    }

    const itemBtn = rootEl.querySelector('[data-testid="combat-item"]');
    if (itemBtn) {
      itemBtn.addEventListener('click', () => {
        if (!isRunning()) return;
        const state = getState();
        const item = preferredItem(state);
        if (!item) {
          if (ctx.toast) ctx.toast('背囊里没有能马上用的丹药。');
          return;
        }
        doStep({ type: 'item', itemId: item.id });
      });
    }

    const fleeBtn = rootEl.querySelector('[data-testid="combat-flee"]');
    if (fleeBtn) {
      fleeBtn.addEventListener('click', () => {
        if (!isRunning()) return;
        doStep({ type: 'flee' });
      });
    }

    const closeBtn = rootEl.querySelector('[data-testid="combat-result-close"]');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        const rewards = session && (session.rewards || session.result);
        const ascended = rewards && rewards.ascended ? rewards.ascended : null;
        close();
        if (ascended && ascended.ascended && ctx && typeof ctx.onAscended === 'function') {
          ctx.onAscended(ascended);
        } else if (ascended && ascended.omenTriggered && ctx && typeof ctx.onOmen === 'function') {
          ctx.onOmen(ascended.omenTriggered);
        }
      });
    }
  }

  function doStep(action) {
    if (!isRunning()) return;
    const state = getState();
    if (!state) return;
    try {
      stepCombatTurn(session, state, action);
    } catch (err) {
      clearTimer();
      if (ctx.toast) ctx.toast('战斗推演出错，已停下。');
      return;
    }
    if (!isRunning()) {
      finish();
    } else {
      renderBattle();
    }
  }

  function finish() {
    clearTimer();
    finished = true;
    if (typeof ctx.save === 'function') ctx.save();
    if (typeof ctx.render === 'function') ctx.render();
    renderBattle();
  }

  function close() {
    clearTimer();
    session = null;
    finished = false;
    if (rootEl) rootEl.innerHTML = '';
    if (typeof ctx.render === 'function') ctx.render();
    if (typeof ctx.save === 'function') ctx.save();
  }

  function start(enemy, opts = {}) {
    const state = getState();
    if (!state) return false;
    clearTimer();
    const options = {
      ...opts,
      kind: opts.kind || 'wild',
      npcId: opts.npcId || null,
      missionType: opts.missionType || null,
      caseId: opts.caseId || null,
      caseStepIdx: opts.caseStepIdx !== undefined && opts.caseStepIdx !== null
        ? Number(opts.caseStepIdx)
        : null,
    };
    const next = createCombatSession(state, enemy, options);
    if (!next) {
      if (ctx.toast) ctx.toast('对手没露面。');
      return false;
    }
    session = next;
    finished = false;
    renderBattle();
    syncTimer();
    return true;
  }

  function isActive() {
    return Boolean(session);
  }

  function destroy() {
    clearTimer();
    session = null;
    finished = false;
    if (rootEl) rootEl.innerHTML = '';
  }

  return { start, close, isActive, destroy };
}
