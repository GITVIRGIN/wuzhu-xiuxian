import { NOBLE_INTRO_DATA } from '../data/mortal-journey.js';
import { evaluateNoblePlacement, confirmNobleEntry } from '../engine/mortal.js';

function esc(value) {
  return String(value === undefined || value === null ? '' : value).replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]),
  );
}

export function renderPrologueView(rootEl, ctx) {
  if (!rootEl) return;
  const options = Array.isArray(NOBLE_INTRO_DATA.sectOptions) ? NOBLE_INTRO_DATA.sectOptions : [];
  let selectedSectId = options[0] ? options[0].sectId : 'kunlun';

  function getState() {
    return ctx && typeof ctx.getState === 'function' ? ctx.getState() : null;
  }

  function confirm() {
    const state = getState();
    if (!state || !state.player) return;
    const res = confirmNobleEntry(state, selectedSectId);
    if (!res || !res.ok) {
      if (ctx && typeof ctx.toast === 'function') {
        ctx.toast((res && res.msg) || '山门名册上没写这个名字。');
      }
      return;
    }
    if (ctx && typeof ctx.finishNobleEntry === 'function') {
      ctx.finishNobleEntry(res);
    } else if (ctx && typeof ctx.finishPrologue === 'function') {
      ctx.finishPrologue();
    }
  }

  function render() {
    const state = getState();
    if (!state || !state.player) return;
    const placement = evaluateNoblePlacement(state);
    const paragraphs = Array.isArray(NOBLE_INTRO_DATA.letterParagraphs)
      ? NOBLE_INTRO_DATA.letterParagraphs
      : [];
    const letterHtml = paragraphs.map((line) => `<p>${esc(line)}</p>`).join('');

    const sectHtml = options.map((option) => {
      const selected = option.sectId === selectedSectId ? ' selected' : '';
      return `
        <button type="button" class="noble-sect-option${selected}" data-testid="noble-sect-${esc(option.sectId)}" data-noble-sect="${esc(option.sectId)}">
          <img class="noble-sect-avatar" src="${esc(option.leaderAvatar)}" alt="${esc(option.leaderName || option.name)}" />
          <span class="noble-sect-main">
            <span class="noble-sect-name">${esc(option.name)}</span>
            <span class="noble-sect-leader">引路：${esc(option.leaderName || '山门执事')}</span>
            <span class="noble-sect-note">${esc(option.note || '')}</span>
          </span>
        </button>
      `;
    }).join('');

    rootEl.innerHTML = `
      <div class="prologue-screen noble-screen" data-testid="prologue-screen">
        <header class="noble-top">
          <div class="noble-top-row">
            <div class="noble-kicker">门第举荐 · 拜入山门</div>
            <button type="button" class="btn btn-ghost btn-sm" data-testid="noble-back">返回重选</button>
          </div>
          <div class="noble-sub">${esc(NOBLE_INTRO_DATA.subtitle || '')}</div>
        </header>

        <div class="noble-letter" data-testid="noble-letter">${letterHtml}</div>

        <div class="noble-placement" data-testid="noble-placement">
          <div class="noble-placement-head">
            <span class="noble-placement-label">入门评定</span>
            <span class="noble-placement-rank">${esc(placement.rankLabel)}</span>
          </div>
          <p class="noble-placement-text">${esc(placement.appraisalText)}</p>
        </div>

        <h2 class="sec-title">择一处山门 <span class="sec-sub">三选一</span></h2>
        <div class="noble-sect-list" data-testid="noble-sect-list">${sectHtml}</div>

        <div class="noble-actions">
          <button type="button" class="btn btn-primary btn-block btn-prologue-next" data-testid="noble-confirm">持信入山</button>
        </div>
      </div>
    `;

    rootEl.querySelectorAll('[data-noble-sect]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.getAttribute('data-noble-sect');
        if (!next || next === selectedSectId) return;
        selectedSectId = next;
        render();
      });
    });

    const confirmBtn = rootEl.querySelector('[data-testid="noble-confirm"]');
    if (confirmBtn) confirmBtn.addEventListener('click', confirm);

    const backBtn = rootEl.querySelector('[data-testid="noble-back"]');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        if (ctx && typeof ctx.returnToTitle === 'function') ctx.returnToTitle();
      });
    }
  }

  const initial = getState();
  if (!initial || !initial.player) return;
  render();
}
