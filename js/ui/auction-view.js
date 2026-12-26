import { getItemById, getSkillById } from '../data/items-skills.js';
import { BUILD_TAGS, getAffixById } from '../data/affixes.js';
import { getDateLabel } from '../engine/state.js';
import {
  canOpenAuction,
  createAuctionSession,
  playerBid,
  holdPlayerBid,
  playerBluff,
  playerScout,
  passCurrentLot,
  advanceAuctionLot,
  pursueWinner,
} from '../engine/auction.js';

const HAMMER_LABELS = ['起拍', '一锤', '二锤', '落槌'];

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

function esc(value) {
  return String(value === undefined || value === null ? '' : value).replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]),
  );
}

function rarityClass(rarity) {
  return `rarity-text-${rarity || 'green'}`;
}

function tagMeta(tagId) {
  if (!tagId || tagId === 'general') return { name: '通用', color: '#5E564C' };
  const tag = BUILD_TAGS.find((row) => row.id === tagId);
  return tag ? { name: tag.name, color: tag.color } : { name: '词条', color: '#5E564C' };
}

function chipHtml(label, color) {
  return `<span class="affix-chip" style="border-color:${esc(color)};color:${esc(color)};">${esc(label)}</span>`;
}

function lotView(lot) {
  const item = lot.itemId ? getItemById(lot.itemId) : null;
  const skill = lot.skillId ? getSkillById(lot.skillId) : null;
  const affix = lot.affix || (lot.affixId ? getAffixById(lot.affixId) : null);
  return {
    icon: lot.icon || (skill && skill.icon) || (item && item.icon) || 'assets/items/item-dossier.webp',
    name: lot.name || (skill ? `${skill.name}秘籍` : (item ? item.name : '无名拍品')),
    desc: lot.desc || (skill && skill.desc) || (item && item.desc) || '',
    rarity: lot.rarity || (skill && skill.rarity) || (item && item.rarity) || 'green',
    qty: Math.max(1, Number(lot.qty) || 1),
    item,
    skill,
    affix,
    buildTag: lot.buildTag || (skill && skill.buildTag) || null,
    slot: lot.slot || (skill && skill.slot) || null,
  };
}

function nextBidOf(current, pct) {
  const cur = Math.max(1, Number(current) || 1);
  return Math.max(cur + 1, Math.round(cur * (1 + pct / 100)));
}

export function openAuctionModal(ctx, kind = 'night_market') {
  const auctionKind = kind === 'semi_annual' ? 'semi_annual' : 'night_market';

  ctx.openModal({
    title: auctionKind === 'semi_annual' ? '永宁半年大拍' : '永宁黑市夜拍',
    testid: 'auction-modal',
    onMount(body, api) {
      const state = ctx.getState();
      if (!state) return;

      const ui = {
        session: null,
        error: '',
        notice: '',
      };

      const check = canOpenAuction(state, auctionKind);
      if (!check.ok) {
        body.innerHTML = `
          <div class="auction-banner">
            <img src="assets/scenes/scene-auction.webp" alt="永宁拍卖会" />
          </div>
          <div class="action-result error"><div class="line">${esc(check.msg || '拍卖会还没开张。')}</div></div>
          <div class="btn-row" style="margin-top:10px;">
            <button type="button" class="btn btn-ghost btn-block" data-testid="modal-ok">合上</button>
          </div>
        `;
        const ok = body.querySelector('[data-testid="modal-ok"]');
        if (ok) ok.addEventListener('click', () => api.close());
        return;
      }

      ui.session = createAuctionSession(state, auctionKind);
      if (!ui.session) {
        body.innerHTML = `
          <div class="action-result error"><div class="line">拍场今天没揭棚，改日再来碰碰运气。</div></div>
        `;
        return;
      }
      if (ctx && typeof ctx.save === 'function') ctx.save();

      function sync() {
        if (ctx && typeof ctx.save === 'function') ctx.save();
        if (ctx && typeof ctx.render === 'function') ctx.render();
      }

      function toastMsg(msg) {
        if (msg && ctx && typeof ctx.toast === 'function') ctx.toast(msg);
      }

      function bid(pct) {
        const res = playerBid(ui.session, state, pct);
        if (!res || !res.ok) {
          ui.error = (res && res.msg) || '这一口喊不出去。';
          toastMsg(ui.error);
          render();
          return;
        }
        ui.error = '';
        ui.notice = res.msg || '';
        if (res.outbidBy && res.outbidBy.line) ui.notice = `${res.msg} ${res.outbidBy.line}`;
        toastMsg(res.msg);
        render();
        sync();
      }

      function holdBid() {
        const res = holdPlayerBid(ui.session, state);
        if (!res || !res.ok) {
          ui.error = (res && res.msg) || '拍师还没敲槌。';
          toastMsg(ui.error);
          render();
          return;
        }
        ui.error = '';
        ui.notice = res.msg || '';
        if (res.outbidBy && res.outbidBy.line) ui.notice = `${res.msg} ${res.outbidBy.line}`;
        toastMsg(res.msg);
        render();
        sync();
      }

      function bluff() {
        const res = playerBluff(ui.session, state);
        if (!res || !res.ok) {
          ui.error = (res && res.msg) || '这嗓子没喊出来。';
          toastMsg(ui.error);
          render();
          return;
        }
        ui.error = '';
        ui.notice = res.msg || '';
        toastMsg(res.msg);
        render();
        sync();
      }

      function scout() {
        const res = playerScout(ui.session, state);
        if (!res || !res.ok) {
          ui.error = (res && res.msg) || '看不出深浅。';
          toastMsg(ui.error);
          render();
          return;
        }
        ui.error = '';
        ui.notice = res.msg || '';
        toastMsg(res.msg);
        render();
        sync();
      }

      function passLot() {
        const res = passCurrentLot(ui.session, state);
        if (!res || !res.ok) {
          ui.error = (res && res.msg) || '牌子还收不回来。';
          toastMsg(ui.error);
          render();
          return;
        }
        ui.error = '';
        ui.notice = res.msg || '';
        toastMsg(res.msg);
        render();
        sync();
      }

      function nextLot() {
        const res = advanceAuctionLot(ui.session, state);
        if (!res || !res.ok) {
          ui.error = (res && res.msg) || '下一件还搬不上来。';
          toastMsg(ui.error);
          render();
          return;
        }
        ui.error = '';
        ui.notice = res.msg || '';
        toastMsg(res.msg);
        render();
        sync();
      }

      function pursue(mode) {
        const res = pursueWinner(ui.session, state, mode);
        if (!res || !res.ok) {
          ui.error = (res && res.msg) || '这一手没跟上。';
          toastMsg(ui.error);
          render();
          return;
        }
        ui.error = '';
        ui.notice = res.msg || '';
        const enemy = res.combatEnemy || res.enemy || null;
        if (enemy) {
          if (ctx && typeof ctx.save === 'function') ctx.save();
          api.close();
          toastMsg(res.msg);
          if (ctx && typeof ctx.startCombat === 'function') {
            ctx.startCombat(enemy, res.combatOpts || { kind: 'kill_npc', npcId: res.npcId || null });
          }
          return;
        }
        toastMsg(res.msg);
        render();
        sync();
      }

      function bind() {
        const on = (sel, handler) => {
          body.querySelectorAll(sel).forEach((btn) => {
            btn.addEventListener('click', () => handler(btn));
          });
        };
        on('[data-testid="auction-bid-10"]', () => bid(10));
        on('[data-testid="auction-bid-25"]', () => bid(25));
        on('[data-testid="auction-hold"]', () => holdBid());
        on('[data-testid="auction-bluff"]', () => bluff());
        on('[data-testid="auction-scout"]', () => scout());
        on('[data-testid="auction-pass"]', () => passLot());
        on('[data-testid="auction-next"]', () => nextLot());
        on('[data-testid="auction-pursue-negotiate"]', () => pursue('negotiate'));
        on('[data-testid="auction-pursue-ambush"]', () => pursue('ambush'));
        on('[data-testid="auction-pursue-give-up"]', () => pursue('give_up'));
        on('[data-testid="auction-close-summary"]', () => api.close());
      }

      function renderHeader(session) {
        const total = session.lots.length;
        const isClosed = session.status === 'closed';
        const idxLabel = isClosed
          ? `共 ${total} 件`
          : `第 ${Math.min(session.lotIdx + 1, total)}/${total} 件`;
        return `
          <div class="auction-banner">
            <img src="assets/scenes/scene-auction.webp" alt="永宁拍卖会" />
          </div>
          <div class="auction-head-row">
            <div class="auction-head-title">
              <span class="auction-title">${esc(session.title || '永宁拍卖会')}</span>
              <span class="auction-date">${esc(getDateLabel(state.clock))}</span>
            </div>
            <span class="auction-lot-index" data-testid="auction-lot-index">${esc(idxLabel)}</span>
          </div>
        `;
      }

      function renderHammer(session) {
        const stage = Math.max(0, Math.min(3, Number(session.hammerStage) || 0));
        const steps = HAMMER_LABELS.map((label, idx) => {
          const active = idx <= stage ? ' active' : '';
          const current = idx === stage ? ' current' : '';
          return `<span class="hammer-step${active}${current}" data-testid="auction-hammer-${idx}">${esc(label)}</span>`;
        }).join('<span class="hammer-sep">·</span>');
        return `<div class="auction-hammer" data-testid="auction-hammer">${steps}</div>`;
      }

      function renderLot(session) {
        const lot = session.lots[session.lotIdx];
        if (!lot) return '';
        const view = lotView(lot);
        const leader = session.highestBidder === 'player'
          ? (state.player.name || '你')
          : (session.bidders.find((row) => row.id === session.highestBidder) || {}).name || '尚无';
        const tags = [];
        if (view.skill) {
          const bm = tagMeta(view.buildTag);
          if (view.buildTag) tags.push(chipHtml(`流派·${bm.name}`, bm.color));
          if (view.slot) tags.push(`<span class="lot-slot-tag">${esc(SLOT_LABEL[view.slot] || view.slot)}</span>`);
        }
        if (view.affix) {
          const am = tagMeta(view.affix.tag);
          tags.push(chipHtml(`词条·${view.affix.name}`, am.color));
        }
        const affixNote = view.affix && view.affix.desc
          ? `<div class="lot-affix-desc">${esc(view.affix.desc)}</div>`
          : '';
        return `
          <div class="auction-lot" data-testid="auction-lot">
            <img class="auction-lot-img" src="${esc(view.icon)}" alt="${esc(view.name)}" />
            <div class="auction-lot-main">
              <div class="auction-lot-name">
                <span class="${rarityClass(view.rarity)}">${esc(view.name)}</span>
                <span class="lot-rarity ${rarityClass(view.rarity)}">${esc(RARITY_LABEL[view.rarity] || '')}</span>
                ${view.qty > 1 ? `<span class="lot-qty num">×${view.qty}</span>` : ''}
              </div>
              ${tags.length ? `<div class="lot-tags">${tags.join('')}</div>` : ''}
              <div class="auction-lot-desc">${esc(view.desc)}</div>
              ${affixNote}
            </div>
          </div>
          <div class="auction-price-line">
            <span>当前价 <b class="num cinnabar" data-testid="auction-current-bid">${Number(session.currentBid) || 0}</b> 文</span>
            <span>领跑：<b>${esc(leader)}</b></span>
            <span class="muted">底价 <span class="num">${Number(lot.basePrice) || 0}</span> 文</span>
          </div>
        `;
      }

      function renderBidders(session) {
        if (!session.bidders || session.bidders.length === 0) {
          return '<div class="muted small" style="padding:6px 0;">台下一圈空座，今夜没人跟你争。</div>';
        }
        const cards = session.bidders.map((bidder) => {
          const isLeader = session.highestBidder === bidder.id;
          const cls = [
            'auction-bidder',
            isLeader ? ' leader' : '',
            bidder.active ? '' : ' out',
            bidder.daunted ? ' daunted' : '',
          ].join('');
          const flags = [];
          if (!bidder.active) flags.push('<span class="bidder-tag out">已收牌</span>');
          else if (isLeader) flags.push('<span class="bidder-tag leader">领跑</span>');
          if (bidder.daunted) flags.push('<span class="bidder-tag daunted">被压住</span>');
          if (bidder.scoutReveal) {
            flags.push(`<span class="bidder-tag scout" data-testid="auction-scout-${esc(bidder.id)}">余地·${esc(bidder.scoutReveal.label || bidder.scoutReveal.range || '')}</span>`);
          }
          const line = bidder.lastLine || (bidder.scoutReveal ? bidder.scoutReveal.desc : '');
          return `
            <div class="${cls}" data-testid="auction-bidder-${esc(bidder.id)}">
              <img class="auction-bidder-avatar" src="${esc(bidder.avatar)}" alt="${esc(bidder.name)}" />
              <div class="auction-bidder-name">${esc(bidder.name)}</div>
              <div class="auction-bidder-flags">${flags.join('')}</div>
              ${line ? `<div class="auction-bubble">${esc(line)}</div>` : '<div class="auction-bubble muted">抱着袖子不吭声</div>'}
            </div>
          `;
        }).join('');
        return `
          <div class="auction-sec-label">在场竞价人</div>
          <div class="auction-bidders" data-testid="auction-bidders">${cards}</div>
        `;
      }

      function renderSoldPanel(session) {
        const winner = session.winner;
        const pending = session.pendingPursue;
        const parts = [];
        if (ui.error) parts.push(`<div class="action-result error"><div class="line">${esc(ui.error)}</div></div>`);
        if (ui.notice) parts.push(`<div class="action-result"><div class="line">${esc(ui.notice)}</div></div>`);

        if (winner && winner.kind === 'player') {
          const viaNote = winner.via === 'negotiate' ? '散场尾随求让，总算把它让到了你手里。' : '';
          parts.push(`
            <div class="auction-win" data-testid="auction-win">
              <div class="auction-win-title">落槌 · 得手喜报</div>
              <div class="auction-win-text">「${esc(winner.lotName)}」归了${esc(winner.name || state.player.name)}，成交价 <b class="num">${Number(winner.price) || 0}</b> 文。${esc(viaNote)}</div>
            </div>
          `);
          parts.push(`
            <div class="btn-row" style="margin-top:10px;">
              <button type="button" class="btn btn-primary btn-block" data-testid="auction-next">${session.lotIdx + 1 >= session.lots.length ? '散场离席' : '下一件拍品'}</button>
            </div>
          `);
          return parts.join('');
        }

        if (winner && winner.kind === 'npc' && pending) {
          const offerHint = Math.ceil((Number(pending.price) || 1) * 1.14);
          parts.push(`
            <div class="auction-npc-win" data-testid="auction-npc-win">
              <div class="auction-win-title lose">落槌 · 被人拍走</div>
              <div class="auction-win-text">「${esc(pending.lotName)}」被${esc(winner.name)}以 <b class="num">${Number(winner.price) || 0}</b> 文拍走。人还没走远，东西也还揣在怀里。</div>
            </div>
          `);
          parts.push(`
            <div class="auction-pursue" data-testid="auction-pursue">
              <button type="button" class="auction-action-btn" data-testid="auction-pursue-negotiate">
                <span>散场尾随求让</span>
                <small>带足 ${offerHint} 文上下，看交情成不成</small>
              </button>
              <button type="button" class="auction-action-btn danger" data-testid="auction-pursue-ambush">
                <span>城外截胡</span>
                <small>直接拦路动手，抢不抢得下看本事</small>
              </button>
              <button type="button" class="auction-action-btn ghost" data-testid="auction-pursue-give-up">
                <span>认栽走人</span>
                <small>这件就当与你没缘分</small>
              </button>
            </div>
          `);
          return parts.join('');
        }

        if (winner && winner.kind === 'npc' && !pending) {
          parts.push(`
            <div class="auction-npc-win" data-testid="auction-pursue-done">
              <div class="auction-win-title lose">这一件已有归属</div>
              <div class="auction-win-text">「${esc(winner.lotName)}」被${esc(winner.name)}以 <b class="num">${Number(winner.price) || 0}</b> 文拍走。</div>
            </div>
          `);
        } else if (!winner) {
          parts.push(`
            <div class="auction-npc-win" data-testid="auction-passed">
              <div class="auction-win-title">流拍</div>
              <div class="auction-win-text">三声落槌，台下没人接价，台上把这件东西又收了回去。</div>
            </div>
          `);
        }

        parts.push(`
          <div class="btn-row" style="margin-top:10px;">
            <button type="button" class="btn btn-primary btn-block" data-testid="auction-next">${session.lotIdx + 1 >= session.lots.length ? '散场离席' : '下一件拍品'}</button>
          </div>
        `);
        return parts.join('');
      }

      function renderBiddingPanel(session) {
        const player = state.player;
        const money = Number(player.money) || 0;
        const mp = Number(player.mp) || 0;
        const cur = Number(session.currentBid) || 1;
        const next10 = nextBidOf(cur, 10);
        const next25 = nextBidOf(cur, 25);
        const bluffDisabled = Boolean(session.bluffUsed);
        const scoutDisabled = mp < 8 || Boolean(session.bidders.every((row) => !row.active));
        const activeBidders = session.bidders.filter((row) => row.active).length;
        const playerLeading = session.highestBidder === 'player';
        const logEntries = Array.isArray(session.logEntries) ? session.logEntries.slice(-5) : [];
        const logHtml = logEntries.length > 0
          ? `<div class="auction-log" data-testid="auction-log">${logEntries.map((row) => `<div class="auction-log-line">${esc(row.text || '')}</div>`).join('')}</div>`
          : '';

        let actionsInner = '';
        if (playerLeading) {
          const nextLabel = HAMMER_LABELS[Math.min(3, (Number(session.hammerStage) || 0) + 1)];
          const holdBtn = activeBidders === 0
            ? `<button type="button" class="auction-action-btn solid span2" data-testid="auction-hold">
                <span>落槌成交</span>
                <small class="num">全场已收牌 · 以 ${cur} 文拿下此物</small>
              </button>`
            : `<button type="button" class="auction-action-btn solid span2" data-testid="auction-hold">
                <span>稳坐等槌（${esc(nextLabel)}）</span>
                <small class="num">当前你以 ${cur} 文领跑，无需自己加价</small>
              </button>`;
          const extraBtns = activeBidders > 0
            ? `
              <button type="button" class="auction-action-btn" data-testid="auction-bluff" ${bluffDisabled ? 'disabled' : ''}>
                <span>抬价试探</span>
                <small>${bluffDisabled ? '这一件已用过' : '每件限一次'}</small>
              </button>
              <button type="button" class="auction-action-btn" data-testid="auction-scout" ${scoutDisabled ? 'disabled' : ''}>
                <span>探底 (8灵力)</span>
                <small>${scoutDisabled ? (mp < 8 ? '灵力不足' : '台下无人') : `现有灵力 ${mp}`}</small>
              </button>
            `
            : '';
          actionsInner = `${holdBtn}${extraBtns}`;
        } else {
          actionsInner = `
            <button type="button" class="auction-action-btn primary" data-testid="auction-bid-10" ${money < next10 ? 'disabled' : ''}>
              <span>加价 +10%</span>
              <small class="num">${next10}文${money < next10 ? ' · 钱袋不够' : ''}</small>
            </button>
            <button type="button" class="auction-action-btn" data-testid="auction-bid-25" ${money < next25 ? 'disabled' : ''}>
              <span>强压 +25%</span>
              <small class="num">${next25}文${money < next25 ? ' · 钱袋不够' : ''}</small>
            </button>
            <button type="button" class="auction-action-btn" data-testid="auction-bluff" ${bluffDisabled ? 'disabled' : ''}>
              <span>抬价试探</span>
              <small>${bluffDisabled ? '这一件已用过' : '每件限一次'}</small>
            </button>
            <button type="button" class="auction-action-btn" data-testid="auction-scout" ${scoutDisabled ? 'disabled' : ''}>
              <span>探底 (8灵力)</span>
              <small>${scoutDisabled ? (mp < 8 ? '灵力不足' : '台下无人') : `现有灵力 ${mp}`}</small>
            </button>
            <button type="button" class="auction-action-btn ghost span2" data-testid="auction-pass">
              <span>弃拍</span>
              <small>${activeBidders > 0 ? '收起牌子，看花落谁家' : '没人接价就流拍'}</small>
            </button>
          `;
        }

        return `
          ${ui.error ? `<div class="action-result error"><div class="line">${esc(ui.error)}</div></div>` : ''}
          ${ui.notice ? `<div class="action-result"><div class="line">${esc(ui.notice)}</div></div>` : ''}
          ${logHtml}
          <div class="auction-actions" data-testid="auction-actions">
            ${actionsInner}
          </div>
        `;
      }

      function renderClosed(session) {
        const results = Array.isArray(session.results) ? session.results : [];
        const rows = results.map((row) => {
          const winText = row.winner === 'player'
            ? `归了你${row.via === 'negotiate' ? '（求让）' : ''}`
            : (row.winner === 'npc' ? `归了${row.winnerName}` : '流拍');
          return `
            <div class="auction-result-row">
              <span class="ar-name">${esc(row.lotName)}</span>
              <span class="ar-win">${esc(winText)} · <span class="num">${Number(row.price) || 0}</span>文</span>
            </div>
          `;
        }).join('') || '<div class="muted small">这一场没拍出什么东西。</div>';
        return `
          <div class="auction-closed" data-testid="auction-closed">
            <div class="auction-win-title">拍会散了</div>
            <div class="muted small" style="margin:4px 0 8px;">棚子里的灯一盏盏吹灭，拍师把惊堂木收进袖里。</div>
            <div class="auction-results">${rows}</div>
            <div class="btn-row" style="margin-top:12px;">
              <button type="button" class="btn btn-primary btn-block" data-testid="auction-close-summary">合上</button>
            </div>
          </div>
        `;
      }

      function render() {
        const session = ui.session;
        if (!session) return;
        const header = renderHeader(session);
        if (session.status === 'closed') {
          body.innerHTML = `${header}${renderClosed(session)}`;
          bind();
          return;
        }
        const hammer = renderHammer(session);
        const lotHtml = renderLot(session);
        const biddersHtml = renderBidders(session);
        const panelHtml = session.status === 'sold' ? renderSoldPanel(session) : renderBiddingPanel(session);
        body.innerHTML = `
          ${header}
          ${hammer}
          ${lotHtml}
          ${biddersHtml}
          ${panelHtml}
        `;
        bind();
      }

      render();
    },
  });
}
