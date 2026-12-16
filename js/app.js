/* 学びの絵札 ～知識のダンジョン～ — app.js
   静的サイト・ビルド不要。データは data/*.json（スタンドアロン版は window.__INLINE_DATA__）。 */
(() => {
  'use strict';

  const SAVE_KEY = 'manabi-ehuda-v1';
  const appEl = document.getElementById('app');
  const modalEl = document.getElementById('modal-root');
  const toastEl = document.getElementById('toast-root');

  const ICON = {
    coin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v9M9.2 10.2h5.6M9.2 13.8h5.6"/></svg>',
    stone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5 18 8.5 12 20.5 6 8.5Z"/><path d="M6 8.5h12"/></svg>',
    cards: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="4" width="11" height="15" rx="2"/><path d="M5 7v11a2 2 0 0 0 2 2h9"/></svg>',
    dungeon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 20V9.5a7 7 0 0 1 14 0V20"/><path d="M3 20h18"/><path d="M10 20v-4a2 2 0 0 1 4 0v4"/></svg>',
    gacha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9Z"/><path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z"/></svg>',
    deposit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18"/><path d="M16.5 14.5h1.5"/></svg>'
  };

  const D = { questions: [], qMap: {}, subjects: [], subjectMap: {}, cards: [], cardMap: {}, cardsCfg: null, game: null };
  let state = null;
  let battle = null;
  let view = 'cards';
  let modal = null;
  let ui = { filter: 'all' };
  let notice = null;
  let resetScroll = false;
  let toastTimer = null;
  const CHAR = { normal: false, happy: false, sad: false };
  const CHAR_SRC = { normal: 'assets/character/girl-normal.png', happy: 'assets/character/girl-happy.png', sad: 'assets/character/girl-sad.png' };

  /* ---------------- utils ---------------- */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function todayKey() { const d = new Date(); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }
  function fmtDateTime(ts) {
    const d = new Date(ts);
    const w = ['日', '月', '火', '水', '木', '金', '土'][d.getDay()];
    return `${d.getMonth() + 1}/${d.getDate()}(${w}) ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }
  function fmtRemain(ms) {
    if (ms <= 0) return '0分';
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    if (h >= 24) { const d = Math.floor(h / 24); const hh = h % 24; return `${d}日${hh ? `と${hh}時間` : ''}`; }
    if (h > 0) return `${h}時間${m ? `${m}分` : ''}`;
    return `${Math.max(1, m)}分`;
  }

  /* ---------------- data & state ---------------- */
  async function init() {
    try {
      if (window.__INLINE_DATA__) {
        const d = window.__INLINE_DATA__;
        setupData(d.questions, d.cards, d.game);
      } else {
        const d = await loadFiles();
        setupData(d.q, d.c, d.g);
      }
    } catch (err) {
      appEl.innerHTML = '<div class="loading"><p>問題データを読み込めませんでした。<br>このページは HTTP サーバー経由で開いてください（例: <code>python3 -m http.server</code>）。<br>GitHub Pages ではそのまま動きます。</p></div>';
      return;
    }
    await probeCharacter();
    loadState();
    checkDepositExpiry();
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && modal) closeModal();
    });
    render();
  }

  async function probeCharacter() {
    const inline = window.__INLINE_DATA__ && window.__INLINE_DATA__.character;
    const moods = ['normal', 'happy', 'sad'];
    if (inline) {
      moods.forEach(m => { if (inline[m]) { CHAR[m] = true; CHAR_SRC[m] = inline[m]; } });
      return;
    }
    await Promise.all(moods.map(async m => {
      try {
        const r = await fetch(CHAR_SRC[m], { method: 'HEAD', cache: 'no-store' });
        CHAR[m] = r.ok;
      } catch (e) { CHAR[m] = false; }
    }));
  }

  async function loadFiles() {
    const [q, c, g] = await Promise.all([
      fetch('data/questions.json').then(r => { if (!r.ok) throw new Error('questions'); return r.json(); }),
      fetch('data/cards.json').then(r => { if (!r.ok) throw new Error('cards'); return r.json(); }),
      fetch('data/game.json').then(r => { if (!r.ok) throw new Error('game'); return r.json(); })
    ]);
    return { q, c, g };
  }

  function setupData(q, c, g) {
    D.questions = q.questions || [];
    D.subjects = q.subjects || [];
    D.subjectMap = {}; D.subjects.forEach(s => { D.subjectMap[s.id] = s; });
    D.qMap = {}; D.questions.forEach(x => { D.qMap[x.id] = x; });
    D.cards = c.cards || [];
    D.cardsCfg = c;
    D.cardMap = {}; D.cards.forEach(x => { D.cardMap[x.id] = x; });
    D.game = g;
  }

  function defaultState() {
    const s = D.game.start;
    const owned = {};
    Object.keys(s.owned).forEach(id => { owned[id] = { level: s.owned[id], exp: 0 }; });
    return {
      v: 1, coins: s.coins, stones: s.stones, owned, deck: [...s.deck],
      unlockedFloor: 1, cleared: {}, deposit: null, depositHistory: [],
      stats: {}, review: [], daily: '', seenTutorial: false
    };
  }
  function loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s && s.v === 1) { state = Object.assign(defaultState(), s); return; }
      }
    } catch (e) { /* ignore broken save */ }
    state = defaultState();
  }
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* quota/private mode */ } }

  /* ---------------- game helpers ---------------- */
  function cardDef(id) { return D.cardMap[id]; }
  function cardPower(def, level) { return Math.round(def.power * (1 + D.cardsCfg.levelPowerStep * (level - 1))); }
  function ownedPower(id) { const def = cardDef(id); const own = state.owned[id]; return own ? cardPower(def, own.level) : 0; }
  function deckMax() { return D.game.start.deckBonusSlots; }
  function subjectSetComplete(subject) { return D.cards.filter(c => c.subject === subject).every(c => !!state.owned[c.id]); }
  function cracksOfSubject(subject) { return state.review.filter(id => D.qMap[id] && D.qMap[id].subject === subject).length; }
  function planName(id) { const p = D.game.depositPlans.find(x => x.id === id); return p ? p.name : '預金'; }
  function expNeeded(level) { return level + 1; }

  function gainExp(cardId) {
    const own = state.owned[cardId];
    if (!own) return null;
    if (own.level >= D.cardsCfg.maxLevel) return { leveled: false, maxed: true, newLevel: own.level };
    own.exp += 1;
    if (own.exp >= expNeeded(own.level)) { own.level += 1; own.exp = 0; return { leveled: true, maxed: false, newLevel: own.level }; }
    return { leveled: false, maxed: false, newLevel: own.level };
  }

  function grantCard(def) {
    const own = state.owned[def.id];
    const r = { cardId: def.id, isNew: false, leveled: false, newLevel: null, stonesBack: 0 };
    if (!own) { state.owned[def.id] = { level: 1, exp: 0 }; r.isNew = true; }
    else if (own.level < D.cardsCfg.maxLevel) { own.level += 1; own.exp = 0; r.leveled = true; r.newLevel = own.level; }
    else { const n = D.game.gacha.dupMaxStones; state.stones += n; r.stonesBack = n; }
    return r;
  }

  function pickQuestionForSubject(subject, used) {
    let pool = D.questions.filter(q => q.subject === subject && !used.has(q.id));
    if (!pool.length) { used.clear(); pool = D.questions.filter(q => q.subject === subject); }
    const q = pick(pool);
    used.add(q.id);
    return q;
  }

  function applyCorrect(q, opts = {}) {
    const out = { stones: 1, deposit: null, reviewCleared: false };
    state.stones += 1;
    const st = state.stats[q.id] || (state.stats[q.id] = { right: 0, wrong: 0 });
    st.right += 1;
    if (state.review.includes(q.id)) {
      state.review = state.review.filter(id => id !== q.id);
      out.reviewCleared = true;
    }
    const dep = state.deposit;
    if (dep) {
      if (Date.now() > dep.deadline) {
        expireDeposit();
      } else {
        dep.progress += 1;
        const refund = Math.min(dep.perCorrect, Math.max(0, dep.amount - dep.returned));
        dep.returned += refund;
        let extra = 0;
        if (dep.collateral) {
          const cd = cardDef(dep.collateral);
          if (cd && cd.subject === q.subject) extra = D.game.depositCollateralBonus;
        }
        dep.collateralGot = (dep.collateralGot || 0) + extra;
        state.coins += refund + extra;
        const ev = { refund, extra, progress: dep.progress, goal: dep.goal };
        if (dep.progress >= dep.goal) {
          state.coins += dep.bonus;
          ev.completed = true; ev.bonus = dep.bonus;
          state.depositHistory.unshift({
            planId: dep.planId, name: planName(dep.planId), amount: dep.amount, returned: dep.amount,
            bonus: dep.bonus, status: 'complete', date: Date.now()
          });
          state.deposit = null;
        }
        out.deposit = ev;
      }
    }
    return out;
  }

  function applyWrong(q) {
    const st = state.stats[q.id] || (state.stats[q.id] = { right: 0, wrong: 0 });
    st.wrong += 1;
    if (!state.review.includes(q.id)) state.review.push(q.id);
  }

  /* ---------------- deposit ---------------- */
  function expireDeposit() {
    const d = state.deposit;
    if (!d) return;
    const lost = Math.max(0, d.amount - d.returned);
    state.depositHistory.unshift({
      planId: d.planId, name: planName(d.planId), amount: d.amount, returned: d.returned,
      bonus: 0, status: 'expired', date: Date.now(), lost
    });
    state.deposit = null;
    notice = `預金の期限が切れました。残りの${lost}コインは戻りませんでした。`;
    save();
  }
  function checkDepositExpiry() {
    const d = state.deposit;
    if (d && Date.now() > d.deadline) expireDeposit();
  }
  function startDeposit(planId, collateralId) {
    const plan = D.game.depositPlans.find(p => p.id === planId);
    if (!plan) return;
    if (state.coins < plan.amount) { toast('コインが足りません'); return; }
    state.coins -= plan.amount;
    state.deposit = {
      planId, amount: plan.amount, goal: plan.goal,
      perCorrect: Math.floor(plan.amount / plan.goal), bonus: plan.bonus,
      progress: 0, returned: 0, collateralGot: 0, collateral: collateralId || null,
      startedAt: Date.now(), deadline: Date.now() + plan.days * 86400000
    };
    state.seenTutorial = true;
    modal = null;
    save();
    view = 'deposit'; resetScroll = true;
    render();
    toast('預金を預けました');
  }

  /* ---------------- gacha ---------------- */
  function drawCardDef(forceRarity) {
    let rarity = forceRarity;
    if (!rarity) {
      const rt = D.game.gacha.rates;
      const r = Math.random();
      rarity = r < rt.SR ? 'SR' : r < rt.SR + rt.R ? 'R' : 'N';
    }
    return pick(D.cards.filter(c => c.rarity === rarity));
  }
  function handlePull(n) {
    const g = D.game.gacha;
    const cost = n === 10 ? g.tenCost : g.singleCost;
    if (state.stones < cost) { toast(`知識の石が足りません（あと${cost - state.stones}個）`); return; }
    state.stones -= cost;
    const draws = [];
    for (let i = 0; i < n; i++) draws.push(drawCardDef(null));
    if (n >= 10 && !draws.some(d => d.rarity === 'SR')) draws[draws.length - 1] = drawCardDef('SR');
    const results = draws.map(d => grantCard(d));
    save();
    modal = { type: 'gacha', results };
    render();
  }

  /* ---------------- battles ---------------- */
  function floorDef(n) {
    const fixed = D.game.floors.find(f => f.floor === n);
    if (fixed) return JSON.parse(JSON.stringify(fixed));
    const t = D.game.tower;
    const k = Math.max(0, n - t.startFloor);
    return {
      floor: n,
      name: t.namePattern || '知識の塔',
      theme: null,
      rooms: t.rooms.map(r => ({ name: r.name, glyph: r.glyph, hp: r.hpBase + r.hpStep * k, atk: r.atkBase + r.atkStep * k, boss: !!r.boss })),
      rewards: { coins: t.coinsBase + t.coinsStep * k, stones: t.stonesBase + t.stonesStep * k }
    };
  }

  function startBattle(cfg) {
    const g = D.game.player;
    const deck = state.deck.filter(id => state.owned[id]);
    if (!deck.length) { toast('デッキに絵札がありません'); return; }
    const rooms = cfg.rooms.map(r => Object.assign({}, r, { maxHp: r.hp }));
    battle = {
      kind: cfg.kind, setup: cfg.setup, floor: cfg.floor || null, title: cfg.title, theme: cfg.theme || null,
      rooms, roomIndex: 0,
      player: { hp: g.maxHp, maxHp: g.maxHp }, combo: 0,
      drawPile: shuffle(deck), discard: [], hand: [], usedQuestions: new Set(),
      reviewQueue: cfg.reviewQueue ? [...cfg.reviewQueue] : null,
      rewards: cfg.rewards || { coins: 0, stones: 0 }, firstClearCard: cfg.firstClearCard || null,
      phase: 'choose', stats: { correct: 0, wrong: 0 }, note: '', hitFx: false, result: null
    };
    refillHand();
    modal = null;
    view = 'battle'; resetScroll = true;
    render();
  }

  function refillHand() {
    const maxHand = Math.min(D.game.player.handSize, state.deck.length);
    while (battle.hand.length < maxHand) {
      if (!battle.drawPile.length) {
        if (!battle.discard.length) break;
        battle.drawPile = shuffle(battle.discard);
        battle.discard = [];
      }
      battle.hand.push(battle.drawPile.pop());
    }
  }
  function curEnemy() { return battle.rooms[battle.roomIndex]; }

  function startFloorBattle(n) {
    if (n > state.unlockedFloor) { toast('前の階を踏破すると開放されます'); return; }
    const f = floorDef(n);
    startBattle({
      kind: 'floor', floor: n, setup: { kind: 'floor', floor: n },
      title: `第${n}階 ・ ${f.name}`, theme: f.theme || null,
      rooms: f.rooms, rewards: f.rewards, firstClearCard: f.firstClearCard || null
    });
  }
  function startDailyBattle() {
    if (state.daily === todayKey()) { toast('今日の日替わりダンジョンは踏破済みです'); return; }
    const dd = D.game.daily;
    startBattle({
      kind: 'daily', setup: { kind: 'daily' }, title: dd.name, theme: null,
      rooms: [{ name: dd.enemy.name, glyph: dd.enemy.glyph, hp: dd.enemy.hp, atk: dd.enemy.atk }],
      rewards: Object.assign({}, dd.rewards)
    });
  }
  function startReviewBattle(subject) {
    let qids = state.review.filter(id => D.qMap[id] && (!subject || D.qMap[id].subject === subject));
    if (!qids.length) { toast('復習する問題はありません'); return; }
    qids = shuffle(qids);
    const rc = D.game.review;
    const hp = rc.hpBase + rc.hpPerQuestion * qids.length;
    const title = subject ? `${D.subjectMap[subject].name}の復習ダンジョン` : rc.name;
    startBattle({
      kind: 'review', setup: { kind: 'review', subject: subject || null }, title, theme: null,
      rooms: [{ name: '復習の亡霊', glyph: rc.enemyGlyph, hp: Math.max(1, hp), atk: rc.atk }],
      reviewQueue: qids, rewards: Object.assign({}, rc.rewards)
    });
  }

  function chooseBattleCard(cardId) {
    if (!battle || battle.phase !== 'choose') return;
    if (!battle.hand.includes(cardId)) return;
    const def = cardDef(cardId);
    let q;
    if (battle.reviewQueue && battle.reviewQueue.length) {
      q = D.qMap[battle.reviewQueue.pop()];
    } else {
      q = pickQuestionForSubject(def.subject, battle.usedQuestions);
    }
    battle.phase = 'question';
    modal = { type: 'question', mode: 'battle', cardId, q, chosen: null, outcome: null };
    render();
  }

  function handleAnswer(idx) {
    if (!modal || modal.type !== 'question' || modal.chosen != null) return;
    const m = modal, q = m.q;
    const correct = idx === q.answer;
    m.chosen = idx;

    if (m.mode === 'battle') {
      const def = cardDef(m.cardId);
      const own = state.owned[m.cardId];
      if (correct) {
        const g = D.game.player;
        const base = cardPower(def, own ? own.level : 1);
        const comboMult = 1 + Math.min(battle.combo * g.comboStep, g.comboCap);
        const themeHit = !!(battle.theme && def.subject === battle.theme);
        const setHit = subjectSetComplete(def.subject);
        const crit = Math.random() < ((D.cardsCfg.rarities[def.rarity] || {}).crit || 0);
        const mult = comboMult * (themeHit ? 1 + g.themeBonus : 1) * (setHit ? 1 + g.setBonus : 1) * (crit ? 2 : 1);
        const dmg = Math.max(1, Math.round(base * mult));
        const enemy = curEnemy();
        enemy.hp = Math.max(0, enemy.hp - dmg);
        battle.combo += 1;
        battle.stats.correct += 1;
        const rc = applyCorrect(q, { cardId: m.cardId });
        let expGain = null;
        if (rc.reviewCleared) expGain = gainExp(m.cardId);
        m.outcome = { correct: true, dmg, crit, themeHit, setHit, deposit: rc.deposit, reviewCleared: rc.reviewCleared, expGain };
      } else {
        const enemy = curEnemy();
        const dmg = enemy.atk;
        battle.combo = 0;
        battle.stats.wrong += 1;
        battle.player.hp = Math.max(0, battle.player.hp - dmg);
        applyWrong(q);
        m.outcome = { correct: false, dmg, answerText: q.choices[q.answer] };
      }
      save();
      render();
      return;
    }

    if (m.mode === 'training') {
      if (correct) {
        const rc = applyCorrect(q, { cardId: m.cardId });
        const g = gainExp(m.cardId);
        m.outcome = { correct: true, deposit: rc.deposit, reviewCleared: rc.reviewCleared, gain: g, expGain: null };
      } else {
        applyWrong(q);
        m.outcome = { correct: false, answerText: q.choices[q.answer] };
      }
      save();
      render();
    }
  }

  function handleContinueQuestion() {
    if (!modal || modal.type !== 'question' || modal.chosen == null) return;

    if (modal.mode === 'battle') {
      const cardId = modal.cardId;
      modal = null;
      battle.hand = battle.hand.filter(id => id !== cardId);
      battle.discard.push(cardId);
      refillHand();
      const enemy = curEnemy();
      if (battle.player.hp <= 0) { battle.phase = 'defeat'; battle.note = ''; render(); return; }
      if (enemy.hp <= 0) {
        if (battle.roomIndex >= battle.rooms.length - 1) { finishVictory(); render(); return; }
        battle.roomIndex += 1;
        battle.combo = 0;
        battle.player.hp = Math.min(battle.player.maxHp, battle.player.hp + D.game.player.healBetweenRooms);
        battle.note = `つぎの部屋へ。HPが${D.game.player.healBetweenRooms}回復した。`;
        battle.phase = 'choose';
        render();
        return;
      }
      battle.phase = 'choose';
      battle.note = '';
      battle.hitFx = true;
      render();
      return;
    }

    if (modal.mode === 'training') {
      const cardId = modal.cardId;
      modal = { type: 'card', cardId };
      render();
    }
  }

  function finishVictory() {
    battle.phase = 'victory';
    battle.combo = 0;
    const res = { coins: 0, stones: 0, card: null, firstClear: false, nextFloor: null };
    if (battle.kind === 'floor') {
      const f = floorDef(battle.floor);
      res.firstClear = !state.cleared[battle.floor];
      res.coins = battle.rewards.coins; res.stones = battle.rewards.stones;
      state.cleared[battle.floor] = (state.cleared[battle.floor] || 0) + 1;
      if (res.firstClear && battle.firstClearCard) res.card = grantCard(cardDef(battle.firstClearCard));
      state.unlockedFloor = Math.max(state.unlockedFloor, battle.floor + 1);
      res.nextFloor = battle.floor + 1;
    } else if (battle.kind === 'daily') {
      res.coins = battle.rewards.coins; res.stones = battle.rewards.stones;
      state.daily = todayKey();
    } else if (battle.kind === 'review') {
      res.coins = battle.rewards.coins; res.stones = battle.rewards.stones;
    }
    state.coins += res.coins;
    state.stones += res.stones;
    battle.result = res;
    save();
  }

  function retryBattle() {
    if (!battle || !battle.setup) return;
    const s = battle.setup;
    if (s.kind === 'floor') startFloorBattle(s.floor);
    else if (s.kind === 'daily') startDailyBattle();
    else if (s.kind === 'review') startReviewBattle(s.subject || null);
  }
  function fleeBattle() {
    if (!battle) return;
    if (!window.confirm('ダンジョンから退きますか？')) return;
    battle = null;
    view = 'dungeon'; resetScroll = true;
    render();
  }

  /* ---------------- deck / modal actions ---------------- */
  function toggleDeck(id) {
    if (!state.owned[id]) return;
    const idx = state.deck.indexOf(id);
    if (idx >= 0) {
      if (state.deck.length <= 1) { toast('デッキは1枚以上必要です'); return; }
      state.deck.splice(idx, 1);
    } else {
      if (state.deck.length >= deckMax()) { toast(`デッキに入れられるのは${deckMax()}枚までです`); return; }
      state.deck.push(id);
    }
    save();
    render();
  }
  function openCard(id) {
    if (!D.cardMap[id]) return;
    modal = { type: 'card', cardId: id };
    render();
  }
  function startTraining(cardId) {
    if (!state.owned[cardId]) return;
    const def = cardDef(cardId);
    const q = pickQuestionForSubject(def.subject, new Set());
    modal = { type: 'question', mode: 'training', cardId, q, chosen: null, outcome: null };
    render();
  }
  function setCollateralOnDeposit(cardId) {
    if (!state.deposit || !state.owned[cardId]) return;
    state.deposit.collateral = cardId;
    save();
    toast('担保をこの札に変えました');
    render();
  }
  function confirmDeposit() {
    if (!modal || modal.type !== 'collateral') return;
    if (!modal.selected) { toast('担保にする絵札を選んでください'); return; }
    startDeposit(modal.planId, modal.selected);
  }
  function handleReset() {
    if (!window.confirm('セーブデータをすべて消して、最初からにしますか？')) return;
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
    state = defaultState();
    notice = null; modal = null; battle = null; view = 'cards'; resetScroll = true;
    save();
    render();
  }
  function closeModal() {
    if (!modal) return;
    if (modal.type === 'question' && modal.chosen == null) {
      if (modal.mode === 'battle' && battle) { battle.phase = 'choose'; modal = null; render(); return; }
      if (modal.mode === 'training') { modal = null; render(); return; }
      return;
    }
    if (modal.type === 'question') return; // answered: use つづける
    modal = null;
    render();
  }

  /* ---------------- events ---------------- */
  function onClick(e) {
    const t = e.target.closest('[data-action]');
    if (!t) return;
    const action = t.dataset.action;
    switch (action) {
      case 'tab': go(t.dataset.tab); break;
      case 'backdrop':
        if (e.target === t && modal && modal.type !== 'question') closeModal();
        break;
      case 'close-modal': closeModal(); break;
      case 'filter': ui.filter = t.dataset.filter; render(); break;
      case 'open-card': openCard(t.dataset.id); break;
      case 'open-deck': modal = { type: 'deck' }; render(); break;
      case 'deck-toggle': toggleDeck(t.dataset.id); break;
      case 'train': startTraining(t.dataset.id); break;
      case 'review-card': startReviewBattle(t.dataset.subject); break;
      case 'collateral-set': setCollateralOnDeposit(t.dataset.id); break;
      case 'open-collateral': modal = { type: 'collateral', planId: t.dataset.plan, selected: null }; render(); break;
      case 'select-collateral': if (modal) { modal.selected = t.dataset.id; render(); } break;
      case 'confirm-deposit': confirmDeposit(); break;
      case 'start-floor': startFloorBattle(parseInt(t.dataset.floor, 10)); break;
      case 'start-daily': startDailyBattle(); break;
      case 'start-review': startReviewBattle(null); break;
      case 'play-card': chooseBattleCard(t.dataset.id); break;
      case 'answer': handleAnswer(parseInt(t.dataset.idx, 10)); break;
      case 'continue-question': handleContinueQuestion(); break;
      case 'flee': fleeBattle(); break;
      case 'retry-battle': retryBattle(); break;
      case 'go-dungeon': go('dungeon'); break;
      case 'go-cards': go('cards'); break;
      case 'next-floor': startFloorBattle(parseInt(t.dataset.floor, 10)); break;
      case 'pull': handlePull(parseInt(t.dataset.n, 10)); break;
      case 'dismiss-tutorial': state.seenTutorial = true; save(); render(); break;
      case 'dismiss-notice': notice = null; render(); break;
      case 'reset': handleReset(); break;
      default: break;
    }
  }
  function go(v) {
    if (!['cards', 'dungeon', 'gacha', 'deposit'].includes(v)) return;
    battle = null;
    view = v; resetScroll = true;
    render();
  }

  /* ---------------- toast ---------------- */
  function toast(msg) {
    toastEl.innerHTML = `<div class="toast">${esc(msg)}</div>`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.innerHTML = ''; }, 2400);
  }

  /* ---------------- render ---------------- */
  function paint() {
    const sheet = modalEl.querySelector('.sheet');
    const sheetScroll = sheet ? sheet.scrollTop : 0;
    if (view === 'battle' && battle) {
      appEl.innerHTML = battleHTML();
    } else {
      let body = '';
      if (view === 'cards') body = homeHTML();
      else if (view === 'dungeon') body = dungeonHTML();
      else if (view === 'gacha') body = gachaHTML();
      else if (view === 'deposit') body = depositHTML();
      appEl.innerHTML = headerHTML() + `<main class="main">${body}</main>` + tabbarHTML();
    }
    renderModal();
    const sheet2 = modalEl.querySelector('.sheet');
    if (sheet2 && sheetScroll) sheet2.scrollTop = sheetScroll;
  }
  function render() {
    const y = window.scrollY;
    paint();
    window.scrollTo(0, resetScroll ? 0 : y);
    resetScroll = false;
    if (battle) battle.hitFx = false;
  }
  function renderModal() {
    if (!modal) { modalEl.innerHTML = ''; document.body.classList.remove('modal-open'); return; }
    document.body.classList.add('modal-open');
    let html = '';
    switch (modal.type) {
      case 'card': html = cardModalHTML(modal); break;
      case 'deck': html = deckModalHTML(); break;
      case 'question': html = questionModalHTML(modal); break;
      case 'collateral': html = collateralModalHTML(modal); break;
      case 'gacha': html = gachaResultHTML(modal); break;
      default: break;
    }
    modalEl.innerHTML = `<div class="modal-backdrop" data-action="backdrop">${html}</div>`;
  }

  function headerHTML() {
    return `<header class="app-header">
      <div class="brand">
        <span class="brand__seal" aria-hidden="true">札</span>
        <div><h1 class="brand__name">学びの絵札</h1><span class="brand__sub">知識のダンジョン</span></div>
      </div>
      <div class="resources">
        <span class="pill pill--coin" aria-label="コイン ${state.coins}">${ICON.coin}<span>${state.coins}</span></span>
        <span class="pill pill--stone" aria-label="知識の石 ${state.stones}">${ICON.stone}<span>${state.stones}</span></span>
      </div>
    </header>`;
  }

  function tabbarHTML() {
    const tabs = [['cards', '絵札', ICON.cards], ['dungeon', 'ダンジョン', ICON.dungeon], ['gacha', '召喚', ICON.gacha], ['deposit', '預金', ICON.deposit]];
    return `<nav class="tabbar" aria-label="メインメニュー"><div class="tabbar__inner">` +
      tabs.map(([id, label, icon]) => `<button type="button" class="tab ${view === id ? 'is-active' : ''}" data-action="tab" data-tab="${id}" ${view === id ? 'aria-current="page"' : ''}>${icon}<span>${label}</span></button>`).join('') +
      `</div></nav>`;
  }

  function ehudaHTML(cardOrDef, opts = {}) {
    const d = typeof cardOrDef === 'string' ? D.cardMap[cardOrDef] : cardOrDef;
    if (!d) return '';
    const own = state.owned[d.id];
    const locked = opts.locked !== undefined ? opts.locked : !own;
    const subj = D.subjectMap[d.subject];
    const inDeck = state.deck.includes(d.id);
    const cracks = cracksOfSubject(d.subject);
    const classes = ['ehuda', 'ehuda--' + d.rarity.toLowerCase(), 'sub-' + d.subject];
    if (locked) classes.push('is-locked');
    if (own && inDeck && !opts.noDeckMark && !opts.lg) classes.push('is-in-deck');
    if (opts.selected) classes.push('is-selected');
    if (opts.lg) classes.push('ehuda--lg');
    const isBtn = opts.asButton !== false;
    const tag = isBtn ? 'button' : 'div';
    const action = opts.action !== undefined ? opts.action : `data-action="open-card" data-id="${d.id}"`;
    const attrs = [];
    if (isBtn) attrs.push('type="button"', action);
    if (opts.i !== undefined) attrs.push(`style="--i:${opts.i}"`);
    const label = locked ? `${d.hint}（未所持）` : `${d.name} Lv.${own.level} 攻撃力${cardPower(d, own.level)}`;
    if (isBtn) attrs.push(`aria-label="${esc(label)}"`);
    const glyph = locked ? '？' : d.glyph;
    const name = locked ? d.hint : d.name;
    const foot = locked ? '<span>未所持</span>' : `<span>Lv.${own.level}</span><span>・</span><span>攻${cardPower(d, own.level)}</span>`;
    const crackBadge = (!locked && cracks > 0) ? `<span class="ehuda__crack" title="復習待ちのひび">ひび${cracks}</span>` : '';
    return `<${tag} class="${classes.join(' ')}" ${attrs.join(' ')}>
      <span class="ehuda__top"><span class="ehuda__sub">${esc(subj.short)}</span><span class="ehuda__rar">${locked ? '？' : d.rarity}</span></span>
      <span class="ehuda__glyphwrap"><span class="ehuda__glyph">${esc(glyph)}</span></span>
      <span class="ehuda__name">${esc(name)}</span>
      <span class="ehuda__foot">${foot}</span>
      ${crackBadge}
    </${tag}>`;
  }

  /* ---------------- home (絵札帖) ---------------- */
  function girlState() {
    const d = state.deposit;
    const rv = state.review.length;
    if (notice) return { line: '期限が切れちゃった…こんどは期限内にいっしょにクリアしようね。', mood: 'sad' };
    if (d) {
      const rem = d.goal - d.progress;
      const left = d.deadline - Date.now();
      if (rem <= 1) return { line: 'あと1問で預金がぜんぶ戻るよ！あの一問、いっしょに答えよう。', mood: 'happy' };
      if (left < 6 * 3600 * 1000) return { line: `預金の期限まであと${fmtRemain(left)}。残り${rem}問、いそごう。`, mood: 'sad' };
      if (rem <= 3) return { line: `あと${rem}問で預金がぜんぶ戻るよ。`, mood: 'happy' };
      return { line: `いま${d.progress}問正解。マイペースでいこうね。`, mood: 'normal' };
    }
    if (rv > 0) return { line: `ひびのついた問題が${rv}問あるよ。復習でなおしてあげて。`, mood: 'normal' };
    if (state.stones >= D.game.gacha.singleCost) return { line: `知識の石が${state.stones}個たまったよ。召喚してみる？`, mood: 'happy' };
    if (!state.seenTutorial) return { line: 'はじめまして。まずは預金を預けて、ダンジョンへいっしょに行こう。', mood: 'normal' };
    return { line: 'おかえりなさい。今日もいっしょにがんばろうね。', mood: 'normal' };
  }

  function tutorialHTML() {
    return `<section class="tutorial" aria-label="はじめかた">
      <ol class="tutorial__steps">
        <li><span class="tutorial__num">1</span><div><b>預金する</b>コインを預けて、正解するたびに返してもらおう。</div></li>
        <li><span class="tutorial__num">2</span><div><b>ダンジョンへ</b>絵札をえらぶと問題が出る。正解で攻撃、まちがえると被ダメージ。</div></li>
        <li><span class="tutorial__num">3</span><div><b>札を育てる</b>正解で石が貯まり、召喚で新しい絵札が仲間に。</div></li>
      </ol>
      <button type="button" class="btn btn--gold btn--block" data-action="dismiss-tutorial">わかった、はじめる</button>
    </section>`;
  }

  function deckStripHTML() {
    const max = deckMax();
    let slots = '';
    for (let i = 0; i < max; i++) {
      const id = state.deck[i];
      if (id) {
        const def = cardDef(id);
        slots += `<button type="button" class="deck-mini sub-${def.subject}" data-action="open-card" data-id="${id}" aria-label="${esc(def.name)} Lv.${state.owned[id].level}"><span class="deck-mini__g">${esc(def.glyph)}</span><span class="deck-mini__n">${esc(def.name)}</span></button>`;
      } else {
        slots += `<span class="deck-mini deck-mini--empty" aria-hidden="true">＋</span>`;
      }
    }
    const power = state.deck.reduce((s, id) => s + ownedPower(id), 0);
    return `<section class="deck-strip" aria-label="デッキ">
      <div class="deck-strip__label"><b>デッキ</b>${state.deck.length}/${max} 枚</div>
      <div class="deck-strip__slots">${slots}</div>
      <div class="deck-strip__power"><span>攻撃力</span><b>${power}</b></div>
      <button type="button" class="btn btn--sm" data-action="open-deck">組む</button>
    </section>`;
  }

  function filterChipsHTML() {
    const counts = {};
    D.cards.forEach(c => {
      if (!counts[c.subject]) counts[c.subject] = { owned: 0, total: 0 };
      counts[c.subject].total++;
      if (state.owned[c.id]) counts[c.subject].owned++;
    });
    const ownedAll = Object.keys(state.owned).length;
    let html = `<div class="filters" role="group" aria-label="教科で絞り込む">`;
    html += `<button type="button" class="filter ${ui.filter === 'all' ? 'is-active' : ''}" data-action="filter" data-filter="all">すべて<small>${ownedAll}/${D.cards.length}</small></button>`;
    D.subjects.forEach(s => {
      const c = counts[s.id] || { owned: 0, total: 0 };
      html += `<button type="button" class="filter ${ui.filter === s.id ? 'is-active' : ''}" data-action="filter" data-filter="${s.id}">${esc(s.name)}<small>${c.owned}/${c.total}</small></button>`;
    });
    return html + `</div>`;
  }

  function homeHTML() {
    const gs = girlState();
    const d = state.deposit;
    const ownedCount = Object.keys(state.owned).length;
    const fallback = '<div class="char-fallback"><span>絵札師の立ち絵<br>（画像をお待ち中）</span></div>';
    const mood = CHAR[gs.mood] ? gs.mood : (CHAR.normal ? 'normal' : null);
    const chars = mood
      ? `<div class="hero__char">
          <img src="${CHAR_SRC[mood]}" alt="絵札師の女の子" onerror="this.parentNode.classList.add('is-empty');this.remove();">
          ${fallback}
        </div>`
      : `<div class="hero__char is-empty">${fallback}</div>`;
    let depositMini;
    if (d) {
      const pct = Math.round(d.progress / d.goal * 100);
      depositMini = `<button type="button" class="mini-bar" data-action="tab" data-tab="deposit">
        <span class="mini-bar__row"><span>預け中 <b>${d.amount}</b> コイン</span><span>あと <b>${d.goal - d.progress}</b> 問</span></span>
        <span class="bar"><span class="bar__fill" style="width:${pct}%"></span></span>
      </button>`;
    } else {
      depositMini = `<button type="button" class="btn btn--sm btn--ghost" data-action="tab" data-tab="deposit">学習預金を預ける</button>`;
    }
    const list = D.cards.filter(c => ui.filter === 'all' || c.subject === ui.filter);
    return `
      <section class="hero" aria-label="絵札師の部屋">
        <div class="hero__text">
          <span class="hero__kicker">絵札師の部屋</span>
          <p class="hero__title">学びの絵札</p>
          <span class="hero__sub">知識のダンジョン</span>
          <div class="bubble">${esc(gs.line)}</div>
          ${depositMini}
        </div>
        ${chars}
      </section>
      ${notice ? `<div class="notice"><span>${esc(notice)}</span><button type="button" class="btn btn--sm btn--ghost" data-action="dismiss-notice">とじる</button></div>` : ''}
      ${!state.seenTutorial ? tutorialHTML() : ''}
      <div class="section-head"><h2>絵札帖</h2><span class="section-head__sub">所持 ${ownedCount}/${D.cards.length} ・ 札をタップで修行やデッキ編成</span></div>
      ${deckStripHTML()}
      <div style="height:14px"></div>
      ${filterChipsHTML()}
      <div class="cards-grid">${list.map((c, i) => ehudaHTML(c.id, { i })).join('')}</div>
      <p class="foot-note">問題と絵札は data/ のJSONで差し替えられます。</p>
      <div class="settings-row"><button type="button" class="link-btn" data-action="reset">セーブデータを消して最初から</button></div>
    `;
  }

  /* ---------------- dungeon ---------------- */
  function dungeonHTML() {
    const cards = [];
    for (let f = 1; f <= state.unlockedFloor; f++) {
      const fd = floorDef(f);
      const cleared = state.cleared[f] || 0;
      const themeChip = fd.theme
        ? `<span class="chip sub-${fd.theme}">${esc(D.subjectMap[fd.theme].name)}の札 +${Math.round(D.game.player.themeBonus * 100)}%</span>`
        : `<span class="chip chip--plain">5教科ミックス</span>`;
      cards.push(`<button type="button" class="floor-card" data-action="start-floor" data-floor="${f}">
        <span class="floor-card__num">${f <= 5 ? `第${f}階` : '塔'}<small>${f <= 5 ? '' : `第${f}階`}</small></span>
        <span class="floor-card__body">
          <span class="floor-card__name">${esc(fd.name)}</span>
          <span class="floor-card__meta">${themeChip}<span>${cleared ? `踏破 ${cleared}回` : '未踏破'}</span><span>報酬 コイン${fd.rewards.coins}・石${fd.rewards.stones}</span></span>
        </span>
        <span class="floor-card__go">潜る</span>
      </button>`);
    }
    const nf = floorDef(state.unlockedFloor + 1);
    cards.push(`<div class="floor-card is-locked">
      <span class="floor-card__num">${state.unlockedFloor + 1 <= 5 ? `第${state.unlockedFloor + 1}階` : '塔'}<small>${state.unlockedFloor + 1 <= 5 ? '' : `第${state.unlockedFloor + 1}階`}</small></span>
      <span class="floor-card__body">
        <span class="floor-card__name">${esc(nf.name)}</span>
        <span class="floor-card__meta"><span>いまの階を踏破すると開放</span></span>
      </span>
      <span class="floor-card__go">未開放</span>
    </div>`);

    const dailyDone = state.daily === todayKey();
    const daily = `<button type="button" class="floor-card" data-action="start-daily" ${dailyDone ? 'disabled' : ''}>
      <span class="floor-card__num">日替わり<small>1日1回</small></span>
      <span class="floor-card__body">
        <span class="floor-card__name">${esc(D.game.daily.name)}</span>
        <span class="floor-card__meta"><span>敵 ${esc(D.game.daily.enemy.name)}</span><span>報酬 コイン${D.game.daily.rewards.coins}・石${D.game.daily.rewards.stones}</span></span>
      </span>
      <span class="floor-card__go">${dailyDone ? '今日は済み' : '挑む'}</span>
    </button>`;
    const rvCount = state.review.length;
    const review = `<button type="button" class="floor-card" data-action="start-review" ${rvCount === 0 ? 'disabled' : ''}>
      <span class="floor-card__num">復習<small>ひび ${rvCount}問</small></span>
      <span class="floor-card__body">
        <span class="floor-card__name">${esc(D.game.review.name)}</span>
        <span class="floor-card__meta">${rvCount ? `<span>まちがえた問題 ${rvCount}問</span><span>正解するとひびが消えて札が育つ</span>` : `<span>まちがえた問題がたまると挑戦できます</span>`}</span>
      </span>
      <span class="floor-card__go">${rvCount ? '挑む' : '問題なし'}</span>
    </button>`;

    return `<div class="section-head"><h2>ダンジョン</h2><span class="section-head__sub">部屋ごとに敵がでます</span></div>
      <div class="floor-list">${cards.join('')}</div>
      <div class="section-head"><h2>特別なダンジョン</h2></div>
      <div class="floor-list">${daily}${review}</div>
      <p class="foot-note">階ごとに得意な教科があります。同じ教科の絵札はダメージが上がります。</p>`;
  }

  /* ---------------- deposit tab ---------------- */
  function depositHTML() {
    const d = state.deposit;
    let top;
    if (d) {
      const pct = Math.round(d.progress / d.goal * 100);
      const leftMs = d.deadline - Date.now();
      const col = d.collateral ? cardDef(d.collateral) : null;
      top = `<section class="deposit-panel" aria-label="預け中の学習預金">
        <div class="deposit-panel__head">
          <span class="deposit-panel__name">${esc(planName(d.planId))}</span>
          <span class="deposit-panel__amount">${d.amount}<small>コインを預け中</small></span>
        </div>
        <div class="deposit-panel__row"><span>返還まで あと <b>${d.goal - d.progress}</b> 問</span><span>期限 <b>${fmtDateTime(d.deadline)}</b>（のこり ${fmtRemain(leftMs)}）</span></div>
        <div class="bar"><div class="bar__fill" style="width:${pct}%"></div></div>
        <div class="deposit-panel__grid">
          <div class="deposit-stat">正解数<b>${d.progress} / ${d.goal} 問</b></div>
          <div class="deposit-stat">返戻済み<b>${d.returned} コイン</b></div>
          <div class="deposit-stat">達成ボーナス<b>+${d.bonus} コイン</b></div>
          <div class="deposit-stat">担保ボーナス累計<b>+${d.collateralGot || 0} コイン</b></div>
        </div>
        <p class="deposit-panel__foot">${col
          ? `担保の絵札：<b>${esc(col.name)}</b>（${esc(D.subjectMap[col.subject].name)}）。${esc(D.subjectMap[col.subject].name)}の問題に正解するごとに、返戻とは別に +${D.game.depositCollateralBonus} コイン。<br>`
          : ''}期限内に目標の ${d.goal} 問に届くと、残り全額とボーナスが戻ります。届かないと残りは戻りません。</p>
      </section>`;
    } else {
      top = `<div class="plan-list">` + D.game.depositPlans.map(p => {
        const affordable = state.coins >= p.amount;
        const per = Math.floor(p.amount / p.goal);
        return `<section class="plan">
          <div class="plan__head"><h3 class="plan__name">${esc(p.name)}</h3><span class="plan__amount">${p.amount}<small>コイン</small></span></div>
          <p class="plan__desc">${esc(p.desc)}</p>
          <ul class="plan__nums">
            <li>目標 <b>${p.goal}問正解</b></li>
            <li>期限 <b>${p.days}日</b></li>
            <li>1問ごとに <b>${per}コイン</b> 戻る</li>
            <li>達成ボーナス <b>+${p.bonus}コイン</b></li>
          </ul>
          <button type="button" class="btn btn--gold btn--block" data-action="open-collateral" data-plan="${p.id}" ${affordable ? '' : 'disabled'}>${affordable ? 'このプランで預ける' : `コインが足りません（あと${p.amount - state.coins}）`}</button>
        </section>`;
      }).join('') + `</div>`;
    }
    const hist = state.depositHistory.length
      ? `<div class="section-head"><h2>これまでの預金</h2></div><ul class="history">` + state.depositHistory.slice(0, 8).map(h => `<li>
          <span><b>${esc(h.name)}</b> ・ ${fmtDateTime(h.date)}</span>
          <span class="${h.status === 'complete' ? 'ok' : 'ng'}">${h.status === 'complete' ? `達成 +${h.bonus}コイン` : `期限切れ ・ ${h.lost || 0}コイン没収`}</span>
        </li>`).join('') + `</ul>`
      : '';
    return `<div class="section-head"><h2>学習預金</h2><span class="section-head__sub">コイン ${state.coins}</span></div>
      ${top}
      <p class="deposit-note"><b>学習預金のしくみ</b><br>ゲーム内コインを先に預けます。問題に正解するごとに預けた分が少しずつ戻り、期限内に目標問数に届くと全額＋ボーナスで戻ります。届かずに期限を過ぎると、残りのコインは戻りません。実際のお金は一切使いません。</p>
      ${hist}
      <div class="settings-row"><button type="button" class="link-btn" data-action="reset">セーブデータを消して最初から</button></div>`;
  }

  /* ---------------- gacha tab ---------------- */
  function gachaHTML() {
    const g = D.game.gacha;
    const ownedCount = Object.keys(state.owned).length;
    const can1 = state.stones >= g.singleCost;
    const can10 = state.stones >= g.tenCost;
    return `<div class="section-head"><h2>絵札師の工房</h2><span class="section-head__sub">所持 ${ownedCount}/${D.cards.length}</span></div>
      <section class="gacha-panel">
        <h3 class="gacha-panel__title">絵札召喚</h3>
        <p class="gacha-panel__sub">知識の石で、新しい絵札を召喚します。同じ絵札はレベルアップになります。</p>
        <div class="rates">
          <span><b class="r-sr">SR</b> ${Math.round(g.rates.SR * 100)}%</span>
          <span><b class="r-r">R</b> ${Math.round(g.rates.R * 100)}%</span>
          <span><b class="r-n">N</b> ${Math.round(g.rates.N * 100)}%</span>
        </div>
        <div class="gacha-actions">
          <button type="button" class="btn btn--block" data-action="pull" data-n="1" ${can1 ? '' : 'disabled'}>1回召喚<span class="cost">${ICON.stone} ${g.singleCost}</span></button>
          <button type="button" class="btn btn--gold btn--block" data-action="pull" data-n="10" ${can10 ? '' : 'disabled'}>10連召喚<span class="cost">${ICON.stone} ${g.tenCost} ・ SR以上1枚確定</span></button>
        </div>
        <p class="deposit-note">正解するたびに知識の石が1個たまります。10連召喚にはSR以上が1枚以上入ります。</p>
      </section>
      <p class="foot-note">いま持っている知識の石：<b>${state.stones}</b> 個</p>`;
  }

  /* ---------------- battle view ---------------- */
  function battleHTML() {
    if (battle.phase === 'victory') return resultHTML(true);
    if (battle.phase === 'defeat') return resultHTML(false);
    const enemy = curEnemy();
    const g = D.game.player;
    const dots = battle.rooms.map((r, i) => `<i class="${i < battle.roomIndex ? 'is-done' : i === battle.roomIndex ? 'is-now' : ''}"></i>`).join('');
    const themeChip = battle.theme ? `<span class="chip sub-${battle.theme}">${esc(D.subjectMap[battle.theme].name)}の札 +${Math.round(g.themeBonus * 100)}%</span>` : '';
    const hpPct = Math.max(0, Math.min(100, Math.round(enemy.hp / enemy.maxHp * 100)));
    const phpPct = Math.max(0, Math.min(100, Math.round(battle.player.hp / battle.player.maxHp * 100)));
    const comboMult = 1 + Math.min(battle.combo * g.comboStep, g.comboCap);
    const handHTML = battle.hand.map((id, i) => ehudaHTML(id, { i, noDeckMark: true, action: `data-action="play-card" data-id="${id}"` })).join('');
    return `<div class="battle">
      <div class="battle__top">
        <button type="button" class="btn btn--sm btn--ghost" data-action="flee">← にげる</button>
        <div class="battle__title">${esc(battle.title)}</div>
        <div class="room-dots" aria-label="部屋 ${battle.roomIndex + 1} / ${battle.rooms.length}">${dots}</div>
      </div>
      <div class="battle__stage">
        <div class="seal ${enemy.boss ? 'seal--boss' : ''} ${battle.hitFx ? 'is-hit' : ''}"><span>${esc(enemy.glyph)}</span></div>
        <div class="enemy__name">${esc(enemy.name)}</div>
        <div class="enemy__tags">${enemy.boss ? '<span class="boss-tag">ボス</span>' : ''}${themeChip}</div>
        <div class="hpwrap">
          <div class="hpbar"><div class="hpbar__fill" style="width:${hpPct}%"></div></div>
          <div class="battle__hpnum">HP ${enemy.hp} / ${enemy.maxHp}</div>
        </div>
        <div class="battle__note">${battle.note ? esc(battle.note) : ''}</div>
      </div>
      <div class="player-row">
        <div class="player-row__hp"><span>自分</span><div class="hpbar hpbar--player"><div class="hpbar__fill" style="width:${phpPct}%"></div></div><span>${battle.player.hp}/${battle.player.maxHp}</span></div>
        <span class="combo-badge ${battle.combo > 0 ? '' : 'is-none'}">${battle.combo > 0 ? `${battle.combo}連続正解 ×${comboMult.toFixed(1)}` : '連続正解 0'}</span>
      </div>
      <div class="hand">${handHTML}</div>
      <p class="hand-hint">使う絵札をタップすると、その札の問題が出ます</p>
    </div>`;
  }

  function resultHTML(win) {
    if (!win) {
      return `<div class="result result--defeat">
        <span class="result__label">力尽きた</span>
        <h2>${esc(battle.title)}</h2>
        <p class="result__summary">まちがえた問題は復習ダンジョンに「ひび」として残ります。絵札を育てて、もう一度いどもう。</p>
        <div class="result__actions">
          <button type="button" class="btn btn--gold" data-action="retry-battle">もう一度挑戦</button>
          <button type="button" class="btn" data-action="go-dungeon">ダンジョンへもどる</button>
          <button type="button" class="btn btn--ghost" data-action="go-cards">絵札帖を見る</button>
        </div>
      </div>`;
    }
    const res = battle.result || { coins: 0, stones: 0, card: null, firstClear: false };
    const correct = battle.stats.correct, total = battle.stats.correct + battle.stats.wrong;
    const lines = [];
    lines.push(`<li><span>コイン</span><b>+${res.coins}</b></li>`);
    lines.push(`<li><span>知識の石</span><b>+${res.stones}</b></li>`);
    if (res.card) {
      const def = cardDef(res.card.cardId);
      if (res.card.isNew) lines.push(`<li class="reward-new"><span>新しい絵札「${esc(def.name)}」</span><b>GET</b></li>`);
      else if (res.card.leveled) lines.push(`<li class="reward-new"><span>「${esc(def.name)}」が Lv.${res.card.newLevel} に強化</span><b>絵札強化</b></li>`);
      else if (res.card.stonesBack) lines.push(`<li class="reward-new"><span>「${esc(def.name)}」は最大レベル</span><b>お守り石 +${res.card.stonesBack}</b></li>`);
    }
    lines.push(`<li><span>正解 ${correct} / ${total} 問${res.firstClear ? '・初踏破' : ''}</span></li>`);

    const actions = [];
    if (battle.kind === 'floor') {
      const next = battle.floor + 1;
      const nfd = floorDef(next);
      actions.push(`<button type="button" class="btn btn--gold" data-action="next-floor" data-floor="${next}">つぎの階へ（第${next}階 ${esc(nfd.name)}）</button>`);
    }
    actions.push(`<button type="button" class="btn" data-action="go-dungeon">ダンジョンへもどる</button>`);
    actions.push(`<button type="button" class="btn btn--ghost" data-action="go-cards">絵札帖を見る</button>`);
    return `<div class="result">
      <span class="result__label">踏破</span>
      <h2>${esc(battle.title)}</h2>
      <ul class="reward-list">${lines.join('')}</ul>
      <div class="result__actions">${actions.join('')}</div>
    </div>`;
  }

  /* ---------------- modals ---------------- */
  function cardModalHTML(m) {
    const def = D.cardMap[m.cardId];
    if (!def) return '';
    const own = state.owned[m.cardId];
    const subj = D.subjectMap[def.subject];
    const rar = D.cardsCfg.rarities[def.rarity] || { crit: 0 };
    const inDeck = state.deck.includes(def.id);
    const cracks = cracksOfSubject(def.subject);
    const setDone = subjectSetComplete(def.subject);
    let body;
    if (!own) {
      body = `<div class="card-detail">
          ${ehudaHTML(def.id, { lg: true, action: '', asButton: false, locked: true })}
          <div class="card-detail__info">
            <h2 class="card-detail__name">${esc(def.hint)}</h2>
            <div class="card-detail__stats"><span class="chip sub-${def.subject}">${esc(subj.name)}</span><span class="chip chip--plain">未所持</span></div>
            <p class="card-detail__flavor">まだ手に入れていない絵札です。絵札召喚、または階層の初踏破報酬で手に入ります。</p>
          </div>
        </div>
        <div class="sheet__close-row"><button type="button" class="btn btn--block btn--ghost" data-action="close-modal">とじる</button></div>`;
    } else {
      const pw = cardPower(def, own.level);
      const nextPw = own.level < D.cardsCfg.maxLevel ? cardPower(def, own.level + 1) : null;
      const need = expNeeded(own.level);
      const expPct = Math.min(100, Math.round(own.exp / need * 100));
      const activeDep = state.deposit && state.deposit.collateral === def.id;
      const depActive = !!state.deposit;
      const actions = [];
      actions.push(`<button type="button" class="btn btn--block ${inDeck ? '' : 'btn--gold'}" data-action="deck-toggle" data-id="${def.id}">${inDeck ? 'デッキから外す' : 'デッキに入れる'}</button>`);
      actions.push(`<button type="button" class="btn btn--block" data-action="train" data-id="${def.id}">修行する（正解で経験値+1）</button>`);
      if (cracks > 0) actions.push(`<button type="button" class="btn btn--block" data-action="review-card" data-subject="${def.subject}">${esc(subj.name)}の復習ダンジョンへ（ひび ${cracks}問）</button>`);
      if (depActive) {
        actions.push(activeDep
          ? `<span class="chip chip--gold" style="align-self:flex-start">いま預金の担保中 ・ ${esc(subj.name)}に正解ごと +${D.game.depositCollateralBonus}コイン</span>`
          : `<button type="button" class="btn btn--block" data-action="collateral-set" data-id="${def.id}">預金の担保にする</button>`);
      }
      body = `<div class="card-detail">
          ${ehudaHTML(def.id, { lg: true, action: '', asButton: false })}
          <div class="card-detail__info">
            <h2 class="card-detail__name">${esc(def.name)}</h2>
            <div class="card-detail__stats">
              <span class="chip sub-${def.subject}">${esc(subj.name)}</span>
              <span class="chip ${def.rarity === 'SR' ? 'chip--gold' : 'chip--plain'}">${def.rarity}</span>
              <span class="chip chip--plain">会心 ${Math.round((rar.crit || 0) * 100)}%</span>
            </div>
            <p class="card-detail__flavor">${esc(def.flavor)}</p>
            <div class="card-detail__note">攻撃力 <b style="color:var(--gold-strong)">${pw}</b>${nextPw ? `（次のLvで ${nextPw}）` : '（最大Lv）'} ・ Lv.${own.level}/${D.cardsCfg.maxLevel}</div>
            <div class="exp-row"><span>経験値 ${own.exp}/${need}</span><div class="bar"><div class="bar__fill" style="width:${expPct}%"></div></div></div>
            <p class="card-detail__note">${setDone ? `図鑑コンプ（${esc(subj.name)}の3枚）達成：この教科の絵札の攻撃 +${Math.round(D.game.player.setBonus * 100)}%` : `${esc(subj.name)}の札を3枚集めると図鑑コンプで攻撃 +${Math.round(D.game.player.setBonus * 100)}%`}${cracks ? ` ・ ひび ${cracks}問` : ''}</p>
          </div>
        </div>
        <div class="action-stack">${actions.join('')}</div>
        <p class="action-note">修行はこの札の教科（${esc(subj.name)}）の問題に正解すると経験値が入り、溜まるとレベルアップ。まちがえた問題はこの教科の札に「ひび」として残り、復習で正解すると消えます。</p>
        <div class="sheet__close-row"><button type="button" class="btn btn--block btn--ghost" data-action="close-modal">とじる</button></div>`;
    }
    return `<div class="sheet" role="dialog" aria-modal="true" aria-label="絵札の詳細">
      <div class="sheet__head"><span class="sheet__title">絵札</span><button type="button" class="icon-btn" data-action="close-modal" aria-label="とじる">×</button></div>
      ${body}
    </div>`;
  }

  function deckModalHTML() {
    const max = deckMax();
    const ownedCards = D.cards.filter(c => state.owned[c.id]);
    const power = state.deck.reduce((s, id) => s + ownedPower(id), 0);
    return `<div class="sheet" role="dialog" aria-modal="true" aria-label="デッキ編成">
      <div class="sheet__head"><h2 class="sheet__title">デッキ編成</h2><button type="button" class="icon-btn" data-action="close-modal" aria-label="とじる">×</button></div>
      <div class="deck-summary"><span>${state.deck.length} / ${max} 枚 ・ タップで入れ替え</span><span>攻撃力合計 <b>${power}</b></span></div>
      <p class="collateral-summary">持っている札から最大${max}枚。デッキに入れた札がバトルの手札になります。</p>
      <div class="deck-grid">${ownedCards.map((c, i) => ehudaHTML(c.id, { i, action: `data-action="deck-toggle" data-id="${c.id}"` })).join('')}</div>
      <div class="sheet__close-row"><button type="button" class="btn btn--block btn--gold" data-action="close-modal">つづける</button></div>
    </div>`;
  }

  function collateralModalHTML(m) {
    const plan = D.game.depositPlans.find(p => p.id === m.planId);
    if (!plan) return '';
    const ownedCards = D.cards.filter(c => state.owned[c.id]).sort((a, b) => ownedPower(b.id) - ownedPower(a.id));
    if (!m.selected) m.selected = ownedCards[0] ? ownedCards[0].id : null;
    const selDef = m.selected ? cardDef(m.selected) : null;
    return `<div class="sheet" role="dialog" aria-modal="true" aria-label="預金の担保を選ぶ">
      <div class="sheet__head"><h2 class="sheet__title">担保の絵札を選ぶ</h2><button type="button" class="icon-btn" data-action="close-modal" aria-label="とじる">×</button></div>
      <p class="collateral-summary"><b>${esc(plan.name)}</b>：${plan.amount}コインを預けて、${plan.days}日以内に${plan.goal}問正解で全額返還＋ボーナス${plan.bonus}コイン。<br>担保に選んだ札の教科に正解すると、返戻とは別に <b>+${D.game.depositCollateralBonus}コイン</b> がもらえます。</p>
      <div class="collateral-grid">${ownedCards.map(c => ehudaHTML(c.id, { selected: c.id === m.selected, action: `data-action="select-collateral" data-id="${c.id}"` })).join('')}</div>
      <button type="button" class="btn btn--gold btn--block" data-action="confirm-deposit" ${m.selected ? '' : 'disabled'}>${plan.amount}コインを預ける${selDef ? `（担保：${esc(selDef.name)}）` : ''}</button>
      <div class="sheet__close-row"><button type="button" class="btn btn--block btn--ghost" data-action="close-modal">やめる</button></div>
    </div>`;
  }

  function gachaResultHTML(m) {
    const items = m.results.map((r, i) => {
      const def = cardDef(r.cardId);
      let tag = '';
      if (r.isNew) tag = `<span class="gacha-res__tag">新札</span>`;
      else if (r.leveled) tag = `<span class="gacha-res__tag gacha-res__tag--up">Lv.${r.newLevel}へ</span>`;
      else if (r.stonesBack) tag = `<span class="gacha-res__tag gacha-res__tag--stone">石+${r.stonesBack}</span>`;
      return `<div class="gacha-res">${tag}${ehudaHTML(def.id, { i, asButton: false, action: '' })}</div>`;
    }).join('');
    return `<div class="sheet" role="dialog" aria-modal="true" aria-label="召喚結果">
      <div class="sheet__head"><h2 class="sheet__title">召喚結果</h2><button type="button" class="icon-btn" data-action="close-modal" aria-label="とじる">×</button></div>
      <div class="gacha-result-grid">${items}</div>
      <button type="button" class="btn btn--gold btn--block" data-action="close-modal">とじる</button>
    </div>`;
  }

  function questionModalHTML(m) {
    const q = m.q;
    const def = D.cardMap[m.cardId];
    const subj = D.subjectMap[q.subject];
    const chosen = m.chosen;
    const answered = chosen != null;
    const out = m.outcome;
    const choices = q.choices.map((c, i) => {
      let cls = 'choice';
      if (answered) {
        if (i === q.answer) cls += ' is-correct';
        else if (i === chosen) cls += ' is-wrong';
      }
      return `<button type="button" class="${cls}" data-action="answer" data-idx="${i}" ${answered ? 'disabled' : ''}><span class="choice__key">${'ABCD'[i]}</span><span>${esc(c)}</span></button>`;
    }).join('');
    let feedback = '';
    if (answered) {
      const lines = [];
      if (out.correct) {
        if (m.mode === 'battle') {
          const noteBits = [];
          if (out.themeHit) noteBits.push('教科一致+30%');
          if (out.setHit) noteBits.push('図鑑コンプ+10%');
          lines.push(`<li><span>${out.crit ? '会心の一撃！' : esc(def.name) + 'の一撃'}${noteBits.length ? `（${noteBits.join('・')}）` : ''}</span><b class="plus">${out.dmg} ダメージ</b></li>`);
        }
        lines.push(`<li><span>知識の石</span><b class="plus">+1</b></li>`);
        if (out.deposit) {
          const d = out.deposit;
          lines.push(`<li><span>学習預金 ${d.progress}/${d.goal}問</span><b class="plus">+${d.refund} コイン</b></li>`);
          if (d.extra) lines.push(`<li><span>担保ボーナス</span><b class="plus">+${d.extra} コイン</b></li>`);
          if (d.completed) lines.push(`<li><span>預金 達成！ボーナス</span><b class="plus">+${d.bonus} コイン</b></li>`);
        }
        if (out.reviewCleared) lines.push(`<li><span>ひびが1つ消えた</span><b class="plus">復習クリア</b></li>`);
        if (m.mode === 'battle' && out.expGain) lines.push(`<li><span>絵札の経験値</span><b class="plus">+1${out.expGain.leveled ? ` → Lv.${out.expGain.newLevel}` : out.expGain.maxed ? '（最大Lv）' : ''}</b></li>`);
        if (m.mode === 'training' && out.gain) lines.push(`<li><span>絵札の経験値</span><b class="plus">+1${out.gain.leveled ? ` → Lv.${out.gain.newLevel} に上がった！` : out.gain.maxed ? '（最大Lv）' : ''}</b></li>`);
      } else {
        if (m.mode === 'battle') lines.push(`<li><span>敵の攻撃</span><b class="minus">${out.dmg} ダメージ</b></li>`);
        lines.push(`<li><span>正解</span><b>${esc(out.answerText)}</b></li>`);
        lines.push(`<li><span>この問題は復習に追加</span><b class="minus">ひび +1</b></li>`);
      }
      feedback = `<div class="feedback">
        <p class="feedback__head ${out.correct ? 'is-correct' : 'is-wrong'}">${out.correct ? '正解！' : 'ざんねん…'}</p>
        <ul class="feedback__lines">${lines.join('')}</ul>
        <p class="feedback__explain">${esc(q.explain)}</p>
        <button type="button" class="btn btn--gold btn--block" data-action="continue-question">つづける</button>
      </div>`;
    }
    return `<div class="sheet" role="dialog" aria-modal="true" aria-label="問題">
      <div class="qhead">
        <span class="chip sub-${q.subject}">${esc(subj.name)}</span>
        <span class="qhead__card">${m.mode === 'battle' ? `${esc(def.name)}の問い` : `${esc(def.name)}の修行`}</span>
        ${!answered ? `<button type="button" class="icon-btn" style="margin-left:auto" data-action="close-modal" aria-label="とじる">×</button>` : ''}
      </div>
      <p class="qtext">${esc(q.q)}</p>
      <div class="choices">${choices}</div>
      ${feedback}
    </div>`;
  }

  init();
})();
