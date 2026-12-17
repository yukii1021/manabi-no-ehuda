/* 学びの絵札 ～知識のダンジョン～ — app.js
   静的サイト・ビルド不要。データは data/*.json（スタンドアロン版は window.__INLINE_DATA__）。 */
(() => {
  'use strict';

  const SAVE_KEY = 'manabi-ehuda-v2';
  const appEl = document.getElementById('app');
  const modalEl = document.getElementById('modal-root');
  const toastEl = document.getElementById('toast-root');
  const bgRootEl = document.getElementById('bg-root') || (() => {
    const el = document.createElement('div');
    el.id = 'bg-root'; el.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(el, appEl);
    return el;
  })();

  const ICON = {
    stone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5 18 8.5 12 20.5 6 8.5Z"/><path d="M6 8.5h12"/></svg>',
    cards: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="4" width="11" height="15" rx="2"/><path d="M5 7v11a2 2 0 0 0 2 2h9"/></svg>',
    dungeon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 20V9.5a7 7 0 0 1 14 0V20"/><path d="M3 20h18"/><path d="M10 20v-4a2 2 0 0 1 4 0v4"/></svg>',
    gacha: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9Z"/><path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11.2 12 5l8 6.2"/><path d="M6.2 10.2v8.8h11.6v-8.8"/><path d="M10 19v-4.5h4V19"/></svg>'
  };

  const D = { questions: [], qMap: {}, subjects: [], subjectMap: {}, cards: [], cardMap: {}, cardsCfg: null, game: null };
  const ASSETS = { character: {}, cardArt: {}, homeBg: null, icons: {} };
  let state = null;
  let battle = null;
  let view = 'home';
  let modal = null;
  let ui = { filter: 'all' };
  let resetScroll = false;
  let toastTimer = null;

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

  /* ---------------- data & assets & state ---------------- */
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
    await loadAssets();
    loadState();
    if (!state.seenTutorial) modal = { type: 'tutorial' };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && modal) closeModal(); });
    render();
  }

  async function loadFiles() {
    const [q, c, g] = await Promise.all([
      fetch('data/questions.json').then(r => { if (!r.ok) throw new Error('questions'); return r.json(); }),
      fetch('data/cards.json').then(r => { if (!r.ok) throw new Error('cards'); return r.json(); }),
      fetch('data/game.json').then(r => { if (!r.ok) throw new Error('game'); return r.json(); })
    ]);
    return { q, c, g };
  }

  async function loadAssets() {
    const inline = window.__INLINE_DATA__;
    if (inline) {
      Object.assign(ASSETS.character, inline.character || {});
      Object.assign(ASSETS.cardArt, inline.cardArt || {});
      Object.assign(ASSETS.icons, inline.icons || {});
      if (inline.homeBg) ASSETS.homeBg = inline.homeBg;
      return;
    }
    try {
      const m = await fetch('assets/character/manifest.json').then(r => r.ok ? r.json() : {});
      ['normal', 'happy', 'sad'].forEach(k => { if (m && m[k]) ASSETS.character[k] = `assets/character/${m[k]}`; });
    } catch (e) { /* no character art yet */ }
    try {
      const m = await fetch('assets/cards/manifest.json').then(r => r.ok ? r.json() : {});
      Object.entries(m || {}).forEach(([id, files]) => {
        const arr = Array.isArray(files) ? files : [files];
        ASSETS.cardArt[id] = arr.filter(Boolean).map(f => `assets/cards/${f}`);
        if (!ASSETS.cardArt[id].length) delete ASSETS.cardArt[id];
      });
    } catch (e) { /* no card art yet */ }
    try {
      const m = await fetch('assets/home/manifest.json').then(r => r.ok ? r.json() : {});
      if (m && m.bg) ASSETS.homeBg = `assets/home/${m.bg}`;
    } catch (e) { /* no home bg yet */ }
    try {
      const m = await fetch('assets/icons/manifest.json').then(r => r.ok ? r.json() : {});
      Object.entries(m || {}).forEach(([k, f]) => { if (f) ASSETS.icons[k] = `assets/icons/${f}`; });
    } catch (e) { /* no icons yet */ }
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
      v: 2, stones: s.stones, owned, deck: [...s.deck],
      unlockedFloor: 1, cleared: {}, stats: {}, review: [], daily: '', seenTutorial: false
    };
  }
  function loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s && (s.v === 2 || s.v === 1)) {
          const base = defaultState();
          state = Object.assign(base, s, { v: 2 });
          delete state.coins; delete state.deposit; delete state.depositHistory;
          if (Array.isArray(state.review)) {
            const known = new Set(D.questions.map(q => q.id));
            state.review = state.review.filter(id => known.has(id));
          }
          return;
        }
      }
    } catch (e) { /* ignore broken save */ }
    state = defaultState();
  }
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* quota/private mode */ } }

  /* ---------------- game helpers ---------------- */
  function cardDef(id) { return D.cardMap[id]; }
  function ownLevelOf(id) { return state.owned[id] ? state.owned[id].level : 1; }
  function cardPower(def, level) { return Math.round(def.power * (1 + D.cardsCfg.levelPowerStep * (level - 1))); }
  function ownedPower(id) { const def = cardDef(id); const own = state.owned[id]; return own ? cardPower(def, own.level) : 0; }
  function deckMax() { return D.game.start.deckBonusSlots; }
  function subjectSetComplete(subject) { return D.cards.filter(c => c.subject === subject).every(c => !!state.owned[c.id]); }
  function cracksOfSubject(subject) { return state.review.filter(id => D.qMap[id] && D.qMap[id].subject === subject).length; }
  function expNeeded(level) { return Math.max(1, Math.ceil(level / 10)); }
  function difficultyRangeOfRarity(rarity) {
    return rarity === 'SR' ? { min: 6, max: 6 } : rarity === 'R' ? { min: 5, max: 5 } : { min: 4, max: 4 };
  }
  function difficultyOfRarity(rarity) {
    return difficultyRangeOfRarity(rarity).min;
  }

  function artStageOf(level) {
    const levels = D.cardsCfg.evolveLevels || [1];
    let idx = 0;
    for (let i = 0; i < levels.length; i++) if (level >= levels[i]) idx = i;
    return idx;
  }
  function cardArtOf(def, level) {
    const entry = ASSETS.cardArt[def.id];
    if (!entry) return null;
    if (Array.isArray(entry)) return entry[Math.min(artStageOf(level || 1), entry.length - 1)] || entry[0] || null;
    if (typeof entry === 'string') return entry;
    return null;
  }

  function gainExp(cardId) {
    const own = state.owned[cardId];
    if (!own) return null;
    if (own.level >= D.cardsCfg.maxLevel) return { leveled: false, maxed: true, newLevel: own.level, evolved: false };
    const beforeStage = artStageOf(own.level);
    own.exp += 1;
    if (own.exp >= expNeeded(own.level)) {
      own.level += 1; own.exp = 0;
      const evolved = artStageOf(own.level) > beforeStage;
      return { leveled: true, maxed: false, newLevel: own.level, evolved };
    }
    return { leveled: false, maxed: false, newLevel: own.level, evolved: false };
  }

  function grantCard(def) {
    const own = state.owned[def.id];
    const r = { cardId: def.id, isNew: false, leveled: false, newLevel: null, stonesBack: 0 };
    if (!own) { state.owned[def.id] = { level: 1, exp: 0 }; r.isNew = true; }
    else if (own.level < D.cardsCfg.maxLevel) { own.level += 1; own.exp = 0; r.leveled = true; r.newLevel = own.level; }
    else { const n = D.game.gacha.dupMaxStones; state.stones += n; r.stonesBack = n; }
    return r;
  }

  function pickQuestionForSubject(subject, used, difficulty) {
    const d = difficulty || 1;
    let pool = D.questions.filter(q => q.subject === subject && (q.difficulty || 1) === d && !used.has(q.id));
    if (!pool.length) pool = D.questions.filter(q => q.subject === subject && (q.difficulty || 1) === d);
    if (!pool.length) {
      // その難易度帯に問題が無い場合は、近い難易度から選ぶ
      const all = D.questions.filter(q => q.subject === subject);
      const best = all.reduce((m, q) => Math.min(m, Math.abs((q.difficulty || 1) - d)), 99);
      pool = all.filter(q => Math.abs((q.difficulty || 1) - d) === best);
    }
    if (!pool.length) { used.clear(); pool = D.questions.filter(q => q.subject === subject); }
    const fresh = pool.filter(q => !used.has(q.id));
    if (fresh.length) pool = fresh; else used.clear();
    const q = pick(pool);
    used.add(q.id);
    return q;
  }

  function applyCorrect(q) {
    const out = { stones: 1, reviewCleared: false };
    state.stones += 1;
    const st = state.stats[q.id] || (state.stats[q.id] = { right: 0, wrong: 0 });
    st.right += 1;
    if (state.review.includes(q.id)) {
      state.review = state.review.filter(id => id !== q.id);
      out.reviewCleared = true;
    }
    return out;
  }

  function applyWrong(q) {
    const st = state.stats[q.id] || (state.stats[q.id] = { right: 0, wrong: 0 });
    st.wrong += 1;
    if (!state.review.includes(q.id)) state.review.push(q.id);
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
    const cost = n >= 10 ? g.tenCost : g.singleCost;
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
      rewards: { stones: t.stonesBase + t.stonesStep * k }
    };
  }

  function startBattle(cfg) {
    const g = D.game.player;
    const deck = state.deck.filter(id => state.owned[id]);
    if (!deck.length) { toast('デッキに絵札がありません'); return; }
    const rooms = cfg.rooms.map(r => Object.assign({}, r, { maxHp: r.hp }));
    const cardHp = {};
    deck.forEach(id => { const d = cardDef(id); cardHp[id] = (d && d.hp) || 20; });
    battle = {
      kind: cfg.kind, setup: cfg.setup, floor: cfg.floor || null, title: cfg.title, theme: cfg.theme || null,
      rooms, roomIndex: 0,
      player: { hp: g.maxHp, maxHp: g.maxHp }, combo: 0,
      drawPile: shuffle(deck), discard: [], hand: [], usedQuestions: new Set(),
      cardHp, broken: new Set(),
      reviewQueue: cfg.reviewQueue ? [...cfg.reviewQueue] : null,
      rewards: cfg.rewards || { stones: 0 }, firstClearCard: cfg.firstClearCard || null,
      phase: 'choose', stats: { correct: 0, wrong: 0 }, note: '',
      hitFx: false, float: null, pendingFloat: null, result: null
    };
    refillHand();
    modal = null;
    view = 'battle'; resetScroll = true;
    render();
  }

  function refillHand() {
    const maxHand = Math.min(D.game.player.handSize, state.deck.length);
    while (battle.hand.length < maxHand) {
      let next = null;
      while (battle.drawPile.length) {
        const id = battle.drawPile.pop();
        if (!battle.broken.has(id)) { next = id; break; }
      }
      if (!next) {
        if (!battle.discard.length) break;
        battle.drawPile = shuffle(battle.discard);
        battle.discard = [];
        continue;
      }
      battle.hand.push(next);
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
    if (battle.reviewQueue && battle.reviewQueue.length) q = D.qMap[battle.reviewQueue.pop()];
    else q = pickQuestionForSubject(def.subject, battle.usedQuestions, difficultyOfRarity(def.rarity));
    battle.phase = 'question';
    battle.float = null;
    modal = { type: 'question', mode: 'battle', cardId, q, chosen: null, outcome: null };
    render();
  }

  // 手札の絵札をタップしたら、まずレベルと能力を見せてから問題へ進む
  function openBattleCard(cardId) {
    if (!battle || battle.phase !== 'choose') return;
    if (!battle.hand.includes(cardId)) return;
    modal = { type: 'card', cardId, battle: true };
    render();
  }
  function confirmBattleCard(cardId) {
    if (!battle || battle.phase !== 'choose') return;
    if (!battle.hand.includes(cardId)) return;
    modal = null;
    chooseBattleCard(cardId);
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
        const rc = applyCorrect(q);
        const expGain = gainExp(m.cardId);
        battle.pendingFloat = { amount: dmg, crit };
        m.outcome = { correct: true, dmg, crit, themeHit, setHit, reviewCleared: rc.reviewCleared, expGain };
      } else {
        const enemy = curEnemy();
        const dmg = enemy.atk;
        battle.combo = 0;
        battle.stats.wrong += 1;
        battle.player.hp = Math.max(0, battle.player.hp - dmg);
        // 使った札の体力も敵の攻撃で減る。0になると「撃破」されてこのバトルでは使えない
        const before = battle.cardHp[m.cardId] != null ? battle.cardHp[m.cardId] : (def.hp || 20);
        const after = Math.max(0, before - dmg);
        battle.cardHp[m.cardId] = after;
        const cardDown = after <= 0;
        if (cardDown) battle.broken.add(m.cardId);
        applyWrong(q);
        battle.pendingFloat = null;
        m.outcome = { correct: false, dmg, answerText: q.choices[q.answer], cardDown, cardHpAfter: after };
      }
      save();
      render();
      return;
    }

    if (m.mode === 'training') {
      if (correct) {
        const rc = applyCorrect(q);
        const g = gainExp(m.cardId);
        m.outcome = { correct: true, reviewCleared: rc.reviewCleared, gain: g };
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
      const pf = battle.pendingFloat;
      battle.pendingFloat = null;
      modal = null;
      battle.hand = battle.hand.filter(id => id !== cardId);
      if (!battle.broken.has(cardId)) battle.discard.push(cardId);
      refillHand();
      const enemy = curEnemy();
      if (battle.player.hp <= 0) { battle.phase = 'defeat'; battle.note = ''; battle.float = null; render(); return; }
      if (!battle.hand.length) { battle.phase = 'defeat'; battle.note = '使える絵札がなくなった…'; battle.float = null; render(); return; }
      if (enemy.hp <= 0) {
        if (battle.roomIndex >= battle.rooms.length - 1) { finishVictory(); render(); return; }
        battle.roomIndex += 1;
        battle.combo = 0;
        battle.player.hp = Math.min(battle.player.maxHp, battle.player.hp + D.game.player.healBetweenRooms);
        battle.note = `つぎの部屋へ。HPが${D.game.player.healBetweenRooms}回復した。`;
        battle.phase = 'choose';
        battle.float = null;
        render();
        return;
      }
      battle.phase = 'choose';
      battle.note = '';
      battle.float = pf;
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
    battle.float = null;
    const res = { stones: 0, card: null, firstClear: false, nextFloor: null };
    if (battle.kind === 'floor') {
      res.firstClear = !state.cleared[battle.floor];
      res.stones = battle.rewards.stones || 0;
      state.cleared[battle.floor] = (state.cleared[battle.floor] || 0) + 1;
      if (res.firstClear && battle.firstClearCard) res.card = grantCard(cardDef(battle.firstClearCard));
      state.unlockedFloor = Math.max(state.unlockedFloor, battle.floor + 1);
      res.nextFloor = battle.floor + 1;
    } else if (battle.kind === 'daily') {
      res.stones = battle.rewards.stones || 0;
      state.daily = todayKey();
    } else if (battle.kind === 'review') {
      res.stones = battle.rewards.stones || 0;
    }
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
    const q = pickQuestionForSubject(def.subject, new Set(), difficultyOfRarity(def.rarity));
    modal = { type: 'question', mode: 'training', cardId, q, chosen: null, outcome: null };
    render();
  }
  function handleReset() {
    if (!window.confirm('セーブデータをすべて消して、最初からにしますか？')) return;
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
    state = defaultState();
    battle = null; view = 'home'; resetScroll = true;
    modal = { type: 'tutorial' };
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
    if (modal.type === 'tutorial') { state.seenTutorial = true; save(); }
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
      case 'backdrop': if (e.target === t && modal && modal.type !== 'question') closeModal(); break;
      case 'close-modal': closeModal(); break;
      case 'filter': ui.filter = t.dataset.filter; render(); break;
      case 'open-card': openCard(t.dataset.id); break;
      case 'open-deck': modal = { type: 'deck' }; render(); break;
      case 'deck-toggle': toggleDeck(t.dataset.id); break;
      case 'train': startTraining(t.dataset.id); break;
      case 'review-card': startReviewBattle(t.dataset.subject); break;
      case 'start-floor': startFloorBattle(parseInt(t.dataset.floor, 10)); break;
      case 'start-daily': startDailyBattle(); break;
      case 'start-review': startReviewBattle(null); break;
      case 'play-card': openBattleCard(t.dataset.id); break;
      case 'play-card-confirm': confirmBattleCard(t.dataset.id); break;
      case 'answer': handleAnswer(parseInt(t.dataset.idx, 10)); break;
      case 'continue-question': handleContinueQuestion(); break;
      case 'flee': fleeBattle(); break;
      case 'retry-battle': retryBattle(); break;
      case 'go-dungeon': go('dungeon'); break;
      case 'go-cards': go('cards'); break;
      case 'next-floor': startFloorBattle(parseInt(t.dataset.floor, 10)); break;
      case 'pull': handlePull(parseInt(t.dataset.n, 10)); break;
      case 'dismiss-tutorial': state.seenTutorial = true; modal = null; save(); render(); break;
      case 'reset': handleReset(); break;
      default: break;
    }
  }
  function go(v) {
    if (!['home', 'cards', 'dungeon', 'gacha'].includes(v)) return;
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
    let photo = null;
    if (view === 'battle' && battle) {
      appEl.innerHTML = battleHTML();
    } else {
      let body = '';
      if (view === 'home') { body = homeHTML(); photo = homePhoto(); }
      else if (view === 'cards') body = cardsHTML();
      else if (view === 'dungeon') body = dungeonHTML();
      else if (view === 'gacha') body = gachaHTML();
      appEl.innerHTML = headerHTML() + `<main class="main">${body}</main>` + tabbarHTML();
    }
    bgRootEl.innerHTML = photo ? `<div class="home-bg"><img src="${photo}" alt=""></div>` : '';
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
      case 'gacha': html = gachaResultHTML(modal); break;
      case 'tutorial': html = tutorialModalHTML(); break;
      default: break;
    }
    modalEl.innerHTML = `<div class="modal-backdrop" data-action="backdrop">${html}</div>`;
  }

  function assetIcon(name) { return ASSETS.icons[name] || null; }
  function tabIconHTML(kind, label) {
    if (kind === 'home' && ASSETS.character.normal) return `<img class="tab__img" src="${ASSETS.character.normal}" alt="">`;
    const map = { home: null, cards: 'cards', dungeon: 'dungeon', gacha: 'summon' };
    const src = assetIcon(map[kind]);
    return src ? `<img class="tab__img" src="${src}" alt="">` : ICON[kind];
  }
  function lobbyIconHTML(name, glyph, label, attrs) {
    const src = assetIcon(name);
    const inner = src ? `<img src="${src}" alt="">` : esc(glyph);
    return `<button type="button" class="lobby-icon" ${attrs}><span class="lobby-icon__b ${src ? 'has-img' : ''}">${inner}</span><span class="lobby-icon__l">${esc(label)}</span></button>`;
  }

  function headerHTML() {
    return `<header class="app-header">
      <div class="brand">
        <span class="brand__seal" aria-hidden="true">札</span>
        <div><h1 class="brand__name">学びの絵札</h1><span class="brand__sub">知識のダンジョン</span></div>
      </div>
      <div class="resources">
        <span class="pill pill--stone" aria-label="知識の石 ${state.stones}">${ICON.stone}<span>${state.stones}</span></span>
      </div>
    </header>`;
  }

  function tabbarHTML() {
    const tabs = [['home', 'ホーム', ICON.home], ['cards', '絵札帖', ICON.cards], ['dungeon', 'ダンジョン', ICON.dungeon], ['gacha', '召喚', ICON.gacha]];
    return `<nav class="tabbar" aria-label="メインメニュー"><div class="tabbar__inner">` +
      tabs.map(([id, label, icon]) => `<button type="button" class="tab ${view === id ? 'is-active' : ''}" data-action="tab" data-tab="${id}" ${view === id ? 'aria-current="page"' : ''}>${tabIconHTML(id, label)}<span>${label}</span></button>`).join('') +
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
    const art = cardArtOf(d, own ? own.level : 1);
    const classes = ['ehuda', 'ehuda--' + d.rarity.toLowerCase(), 'sub-' + d.subject];
    if (art) classes.push('has-art');
    if (locked) classes.push('is-locked');
    if (own && inDeck && !opts.noDeckMark && !opts.lg) classes.push('is-in-deck');
    if (opts.lg) classes.push('ehuda--lg');
    const isBtn = opts.asButton !== false;
    const tag = isBtn ? 'button' : 'div';
    const action = opts.action !== undefined ? opts.action : `data-action="open-card" data-id="${d.id}"`;
    const attrs = [];
    if (isBtn) attrs.push('type="button"', action);
    if (opts.i !== undefined) attrs.push(`style="--i:${opts.i}"`);
    const name = locked ? d.hint : d.name;
    const pw = own ? cardPower(d, own.level) : null;
    const hpMax = d.hp || 0;
    const hpVal = opts.hp !== undefined ? opts.hp : hpMax;
    const hpHurt = opts.hp !== undefined && opts.hp < hpMax;
    const label = locked ? `${d.hint}（未所持）` : `${d.name} Lv.${own.level} 攻撃力${cardPower(d, own.level)} 体力${hpVal}`;
    if (isBtn) attrs.push(`aria-label="${esc(label)}"`);
    const stars = '★'.repeat(d.rarity === 'SR' ? 3 : d.rarity === 'R' ? 2 : 1);
    const artHTML = art
      ? `<img src="${art}" alt="" loading="lazy">`
      : `<span class="ehuda__medallion"><span class="ehuda__glyph">${esc(locked ? '？' : d.glyph)}</span></span>`;
    return `<${tag} class="${classes.join(' ')}" ${attrs.join(' ')}>
      <span class="ehuda__art" aria-hidden="true">${artHTML}</span>
      <span class="ehuda__shade" aria-hidden="true"></span>
      <span class="ehuda__ribbon" aria-hidden="true">${locked ? '☆' : stars}</span>
      <span class="ehuda__badge sub-${d.subject}" aria-hidden="true"><i>${esc(subj.short)}</i></span>
      <span class="ehuda__rar">${locked ? '？' : d.rarity}</span>
      ${(own && inDeck && !opts.lg && !opts.noDeckMark) ? '<span class="ehuda__deckmark">デッキ</span>' : ''}
      ${(!locked && cracks > 0) ? `<span class="ehuda__crack">ひび${cracks}</span>` : ''}
      <span class="ehuda__vname">${esc(name)}</span>
      ${own ? `<span class="ehuda__emblem" aria-hidden="true">${esc(d.glyph)}</span>
      <span class="ehuda__stats" aria-hidden="true">
        <span class="ehuda__stat ehuda__stat--atk"><small>攻</small><b>${pw}</b></span>
        <span class="ehuda__stat ehuda__stat--hp${hpHurt ? ' is-hurt' : ''}"><small>体</small><b>${hpVal}</b></span>
      </span>` : ''}
    </${tag}>`;
  }

  /* ---------------- home (絵札帖) ---------------- */
  function girlState() {
    const rv = state.review.length;
    if (!state.seenTutorial) return { line: 'はじめまして。絵札をえらんで、いっしょに問題をといていこう。', mood: 'normal' };
    if (rv > 0) return { line: `ひびのついた問題が${rv}問あるよ。復習でなおしてあげて。`, mood: 'normal' };
    if (state.stones >= D.game.gacha.singleCost) return { line: `知識の石が${state.stones}個たまったよ。召喚してみる？`, mood: 'happy' };
    if (state.unlockedFloor > 1 && !state.cleared[state.unlockedFloor]) return { line: 'つぎの階の扉が開いてるよ。いってみる？', mood: 'normal' };
    return { line: 'おかえりなさい。今日もいっしょにがんばろうね。', mood: 'normal' };
  }

  function tutorialModalHTML() {
    return `<div class="sheet sheet--tutorial" role="dialog" aria-modal="true" aria-label="はじめかた">
      <div class="sheet__head"><h2 class="sheet__title">はじめかた</h2><button type="button" class="icon-btn" data-action="dismiss-tutorial" aria-label="とじる">×</button></div>
      <ol class="tutorial__steps">
        <li><span class="tutorial__num">1</span><div><b>絵札で出陣</b>ダンジョンで札をタップすると問題が出る。正解で攻撃、まちがえると被ダメージ。</div></li>
        <li><span class="tutorial__num">2</span><div><b>踏破で仲間を増やす</b>階をクリアすると知識の石と新しい絵札が手に入る。</div></li>
        <li><span class="tutorial__num">3</span><div><b>育てて組む</b>正解で経験値が入り、最大Lv.60まで強化。レア度が高い札ほど難しい問題が出る（Nは難関、Rは超難関、SRは最難関）。デッキを組んで次の階へ。</div></li>
      </ol>
      <button type="button" class="btn btn--gold btn--block" data-action="dismiss-tutorial">わかった、はじめる</button>
    </div>`;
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

  function homePhoto() {
    const gs = girlState();
    const moodKey = ASSETS.character[gs.mood] ? gs.mood : (ASSETS.character.normal ? 'normal' : null);
    return moodKey ? ASSETS.character[moodKey] : null;
  }

  function homeHTML() {
    const gs = girlState();
    const ownedCount = Object.keys(state.owned).length;
    const photo = homePhoto();
    const fallback = '<div class="char-fallback"><span>絵札師の立ち絵<br><small>画像をお待ち中</small></span></div>';
    const rv = state.review.length;
    const dailyDone = state.daily === todayKey();
    const nf = floorDef(state.unlockedFloor);
    const bgImg = ASSETS.homeBg ? `<img class="lobby__bgimg" src="${ASSETS.homeBg}" alt="">` : '';
    const avatar = ASSETS.character.normal ? `<img src="${ASSETS.character.normal}" alt="">` : '<span class="profile__seal" aria-hidden="true">札</span>';
    const charHTML = photo ? '' : `<div class="lobby__char is-empty">${fallback}</div>`;
    return `<section class="lobby${photo ? ' lobby--photo' : ''}" aria-label="絵札師の部屋">
      <div class="lobby__bg" aria-hidden="true">${bgImg}</div>
      <div class="lobby__top">
        <div class="profile">
          <span class="profile__av">${avatar}</span>
          <span class="profile__text"><span class="profile__name">絵札師</span><span class="profile__sub">絵札 ${ownedCount}/${D.cards.length} ・ 第${state.unlockedFloor}階</span></span>
        </div>
        <button type="button" class="quest" data-action="start-floor" data-floor="${state.unlockedFloor}">
          <span class="quest__tag">つぎの挑戦</span>
          <span class="quest__main">第${state.unlockedFloor}階 ・ ${esc(nf.name)}</span>
          <span class="quest__go" aria-hidden="true">›</span>
        </button>
      </div>
      <div class="lobby__side lobby__side--left">
        ${lobbyIconHTML('dungeon', '塔', 'ダンジョン', 'data-action="tab" data-tab="dungeon"')}
        ${lobbyIconHTML('review', '復', '復習', `data-action="start-review" ${rv === 0 ? 'disabled' : ''}`).replace('</span><span class="lobby-icon__l">', (rv > 0 ? `<span class="lobby-icon__badge">${rv}</span></span><span class="lobby-icon__l">` : '</span><span class="lobby-icon__l">'))}
        ${lobbyIconHTML('daily', '日', dailyDone ? '日替わり済み' : '日替わり', `data-action="start-daily" ${dailyDone ? 'disabled' : ''}`)}
      </div>
      <div class="lobby__side lobby__side--right">
        ${lobbyIconHTML('cards', '札', '絵札帖', 'data-action="tab" data-tab="cards"')}
        ${lobbyIconHTML('deck', '組', 'デッキ', 'data-action="open-deck"')}
        ${lobbyIconHTML('summon', '召', '召喚', 'data-action="tab" data-tab="gacha"')}
      </div>
      ${charHTML}
      <div class="lobby__bubble"><span class="lobby__bubble-name">絵札師</span><p>${esc(gs.line)}</p></div>
    </section>`;
  }

  function cardsHTML() {
    const ownedCount = Object.keys(state.owned).length;
    const list = D.cards.filter(c => ui.filter === 'all' || c.subject === ui.filter);
    return `<div class="section-head"><h2>絵札帖</h2><span class="section-head__sub">所持 ${ownedCount}/${D.cards.length} ・ 札をタップで能力・修行・デッキ編成</span></div>
      ${deckStripHTML()}
      <div style="height:16px"></div>
      ${filterChipsHTML()}
      <div class="cards-grid">${list.map((c, i) => ehudaHTML(c.id, { i })).join('')}</div>
      <p class="foot-note">問題と絵札は data/ のJSONで差し替えられます。</p>
      <div class="settings-row"><button type="button" class="link-btn" data-action="reset">セーブデータを消して最初から</button></div>`;
  }

  /* ---------------- dungeon ---------------- */
  function floorFoesHTML(fd) {
    return `<span class="floor-card__foes" aria-hidden="true">${fd.rooms.map(r => `<i class="${r.boss ? 'is-boss' : ''}">${esc(r.glyph)}</i>`).join('')}</span>`;
  }

  function dungeonHTML() {
    const cards = [];
    const fixedFloors = D.game.floors.length;
    for (let f = 1; f <= state.unlockedFloor; f++) {
      const fd = floorDef(f);
      const cleared = state.cleared[f] || 0;
      const themeChip = fd.theme
        ? `<span class="chip sub-${fd.theme}">${esc(D.subjectMap[fd.theme].name)}の札 +${Math.round(D.game.player.themeBonus * 100)}%</span>`
        : `<span class="chip chip--plain">6教科ミックス</span>`;
      cards.push(`<button type="button" class="floor-card" data-action="start-floor" data-floor="${f}">
        <span class="floor-card__num">${f <= fixedFloors ? `第${f}階` : '塔'}<small>${f <= fixedFloors ? '' : `第${f}階`}</small></span>
        <span class="floor-card__body">
          <span class="floor-card__name">${esc(fd.name)}</span>
          <span class="floor-card__meta">${themeChip}<span>${cleared ? `踏破 ${cleared}回` : '未踏破'}</span><span>報酬 石${fd.rewards.stones}</span></span>
        </span>
        ${floorFoesHTML(fd)}
        <span class="floor-card__go">潜る</span>
      </button>`);
    }
    const nf = floorDef(state.unlockedFloor + 1);
    cards.push(`<div class="floor-card is-locked">
      <span class="floor-card__num">${state.unlockedFloor + 1 <= fixedFloors ? `第${state.unlockedFloor + 1}階` : '塔'}<small>${state.unlockedFloor + 1 <= fixedFloors ? '' : `第${state.unlockedFloor + 1}階`}</small></span>
      <span class="floor-card__body">
        <span class="floor-card__name">${esc(nf.name)}</span>
        <span class="floor-card__meta"><span>いまの階を踏破すると開放</span></span>
      </span>
      ${floorFoesHTML(nf)}
      <span class="floor-card__go">未開放</span>
    </div>`);

    const dailyDone = state.daily === todayKey();
    const daily = `<button type="button" class="floor-card" data-action="start-daily" ${dailyDone ? 'disabled' : ''}>
      <span class="floor-card__num">日替わり<small>1日1回</small></span>
      <span class="floor-card__body">
        <span class="floor-card__name">${esc(D.game.daily.name)}</span>
        <span class="floor-card__meta"><span>敵 ${esc(D.game.daily.enemy.name)}</span><span>報酬 石${D.game.daily.rewards.stones}</span></span>
      </span>
      <span class="floor-card__foes" aria-hidden="true"><i>${esc(D.game.daily.enemy.glyph)}</i></span>
      <span class="floor-card__go">${dailyDone ? '今日は済み' : '挑む'}</span>
    </button>`;
    const rvCount = state.review.length;
    const review = `<button type="button" class="floor-card" data-action="start-review" ${rvCount === 0 ? 'disabled' : ''}>
      <span class="floor-card__num">復習<small>ひび ${rvCount}問</small></span>
      <span class="floor-card__body">
        <span class="floor-card__name">${esc(D.game.review.name)}</span>
        <span class="floor-card__meta">${rvCount ? `<span>まちがえた問題 ${rvCount}問</span><span>正解するとひびが消えて札が育つ</span>` : `<span>まちがえた問題がたまると挑戦できます</span>`}</span>
      </span>
      <span class="floor-card__foes" aria-hidden="true"><i>${esc(D.game.review.enemyGlyph)}</i></span>
      <span class="floor-card__go">${rvCount ? '挑む' : '問題なし'}</span>
    </button>`;

    return `<div class="section-head"><h2>ダンジョン</h2><span class="section-head__sub">部屋ごとに敵がでます</span></div>
      <div class="floor-list">${cards.join('')}</div>
      <div class="section-head"><h2>特別なダンジョン</h2></div>
      <div class="floor-list">${daily}${review}</div>
      <p class="foot-note">階ごとに得意な教科があります。同じ教科の絵札はダメージが上がります。</p>`;
  }

  /* ---------------- gacha tab ---------------- */
  function gachaHTML() {
    const g = D.game.gacha;
    const ownedCount = Object.keys(state.owned).length;
    const can1 = state.stones >= g.singleCost;
    const can10 = state.stones >= g.tenCost;
    return `<div class="section-head"><h2>絵札師の工房</h2><span class="section-head__sub">所持 ${ownedCount}/${D.cards.length}</span></div>
      <section class="gacha-panel">
        <span class="gacha-panel__kanji" aria-hidden="true">召</span>
        <h3 class="gacha-panel__title">絵札召喚</h3>
        <p class="gacha-panel__sub">知識の石で、新しい絵札を召喚します。同じ絵札はレベルアップになります。</p>
        <div class="rates">
          <span class="rate rate--sr"><b>SR</b> ${Math.round(g.rates.SR * 100)}%</span>
          <span class="rate rate--r"><b>R</b> ${Math.round(g.rates.R * 100)}%</span>
          <span class="rate rate--n"><b>N</b> ${Math.round(g.rates.N * 100)}%</span>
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
    const handHTML = battle.hand.map((id, i) => ehudaHTML(id, { i, noDeckMark: true, hp: battle.cardHp[id], action: `data-action="play-card" data-id="${id}"` })).join('');
    const floatHTML = battle.float
      ? `<span class="float-num ${battle.float.crit ? 'is-crit' : ''}" aria-hidden="true">-${battle.float.amount}</span>`
      : '';
    const stageBg = ASSETS.homeBg ? `<div class="battle__backdrop" style="background-image:url('${ASSETS.homeBg}')" aria-hidden="true"></div>` : '';
    const monsterNames = ['monster-goblin', 'monster-slime', 'monster-ghost', 'monster-dragon', 'monster-mage'];
    const monsterKey = enemy.boss ? 'monster-boss' : monsterNames[(battle.roomIndex + (battle.floor || 1)) % monsterNames.length];
    const monsterImg = assetIcon(monsterKey);
    const sealInner = monsterImg ? `<img class="seal__img" src="${monsterImg}" alt="">` : `<span>${esc(enemy.glyph)}</span>`;
    return `<div class="battle">
      <div class="battle__top">
        <button type="button" class="btn btn--sm btn--ghost" data-action="flee">← にげる</button>
        <div class="battle__title">${esc(battle.title)}</div>
        <div class="room-dots" aria-label="部屋 ${battle.roomIndex + 1} / ${battle.rooms.length}">${dots}</div>
      </div>
      <div class="battle__stage">
        ${stageBg}
        ${floatHTML}
        <div class="seal ${enemy.boss ? 'seal--boss' : ''} ${monsterImg ? 'seal--art' : ''} ${battle.hitFx ? 'is-hit' : ''}">${sealInner}</div>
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
      <p class="hand-hint">絵札をタップするとレベルと能力が見られます。そのまま問題へ進めます</p>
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
    const res = battle.result || { stones: 0, card: null, firstClear: false };
    const correct = battle.stats.correct, total = battle.stats.correct + battle.stats.wrong;
    const lines = [];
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
    if (m.battle) return battleCardModalHTML(def);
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
      const diffRange = difficultyRangeOfRarity(def.rarity);
      const actions = [];
      actions.push(`<button type="button" class="btn btn--block btn--gold" data-action="train" data-id="${def.id}">問題を解く（修行・正解で経験値+1）</button>`);
      actions.push(`<button type="button" class="btn btn--block" data-action="deck-toggle" data-id="${def.id}">${inDeck ? 'デッキから外す' : 'デッキに入れる'}</button>`);
      if (cracks > 0) actions.push(`<button type="button" class="btn btn--block" data-action="review-card" data-subject="${def.subject}">${esc(subj.name)}の復習ダンジョンへ（ひび ${cracks}問）</button>`);
      body = `<div class="card-detail">
          ${ehudaHTML(def.id, { lg: true, action: '', asButton: false })}
          <div class="card-detail__info">
            <h2 class="card-detail__name">${esc(def.name)}</h2>
            <div class="card-detail__stats">
              <span class="chip sub-${def.subject}">${esc(subj.name)}</span>
              <span class="chip ${def.rarity === 'SR' ? 'chip--gold' : 'chip--plain'}">${def.rarity}</span>
              <span class="chip chip--gold">Lv.${own.level}</span>
              <span class="chip chip--plain">会心 ${Math.round((rar.crit || 0) * 100)}%</span>
            </div>
            ${abilityBoxHTML(def)}
            <p class="card-detail__flavor">${esc(def.flavor)}</p>
            <div class="ability-grid">
              <span><small>攻撃力</small><b>${pw}</b></span>
              <span><small>体力</small><b>${def.hp || 0}</b></span>
              <span><small>レベル</small><b>Lv.${own.level}</b></span>
              <span><small>出題難易度</small><b>${diffRange.min}/6</b></span>
            </div>
            <div class="card-detail__note">攻撃力 <b style="color:var(--gold-strong)">${pw}</b>${nextPw ? `（次のLvで ${nextPw}）` : '（最大Lv）'} ・ Lv.${own.level}/${D.cardsCfg.maxLevel}</div>
            <div class="exp-row"><span>経験値 ${own.exp}/${need}</span><div class="bar"><div class="bar__fill" style="width:${expPct}%"></div></div></div>
            <p class="card-detail__note">${setDone ? `図鑑コンプ（${esc(subj.name)}の6枚）達成：この教科の絵札の攻撃 +${Math.round(D.game.player.setBonus * 100)}%` : `${esc(subj.name)}の札を6枚集めると図鑑コンプで攻撃 +${Math.round(D.game.player.setBonus * 100)}%`}${cracks ? ` ・ ひび ${cracks}問` : ''}<br>出題難易度 ${diffRange.min === diffRange.max ? diffRange.min : `${diffRange.min}〜${diffRange.max}`}/6（${def.rarity}の札）</p>
          </div>
        </div>
        <div class="action-stack">${actions.join('')}</div>
        <p class="action-note">問題を解いて正解すると経験値が入り、溜まるとレベルアップ。まちがえた問題はこの教科の札に「ひび」として残り、復習で正解すると消えます。バトルでまちがえると、使った札の体力も敵の攻撃ぶん減り、0になるとそのバトルでは使えなくなります。</p>
        <div class="sheet__close-row"><button type="button" class="btn btn--block btn--ghost" data-action="close-modal">とじる</button></div>`;
    }
    return `<div class="sheet" role="dialog" aria-modal="true" aria-label="絵札の詳細">
      <div class="sheet__head"><span class="sheet__title">絵札</span><button type="button" class="icon-btn" data-action="close-modal" aria-label="とじる">×</button></div>
      ${body}
    </div>`;
  }

  function abilityBoxHTML(def) {
    return `<div class="ability-box">
      <span class="ability-box__label">能力</span>
      <p class="ability-box__text">${esc(def.ability || '—')}</p>
    </div>`;
  }

  // バトルで手札の絵札をタップしたときのカード画面（レベルと能力を見せて、それから問題へ）
  function battleCardModalHTML(def) {
    const own = state.owned[def.id];
    const subj = D.subjectMap[def.subject];
    const pw = cardPower(def, own ? own.level : 1);
    const hpMax = def.hp || 0;
    const hpNow = (battle && battle.cardHp && battle.cardHp[def.id] != null) ? battle.cardHp[def.id] : hpMax;
    const diffRange = difficultyRangeOfRarity(def.rarity);
    return `<div class="sheet card-play" role="dialog" aria-modal="true" aria-label="絵札">
      <div class="sheet__head"><span class="sheet__title">絵札</span><button type="button" class="icon-btn" data-action="close-modal" aria-label="とじる">×</button></div>
      <div class="card-detail">
        ${ehudaHTML(def.id, { lg: true, action: '', asButton: false, hp: hpNow })}
        <div class="card-detail__info">
          <h2 class="card-detail__name">${esc(def.name)}</h2>
          <div class="card-detail__stats">
            <span class="chip sub-${def.subject}">${esc(subj.name)}</span>
            <span class="chip ${def.rarity === 'SR' ? 'chip--gold' : 'chip--plain'}">${def.rarity}</span>
            <span class="chip chip--gold">Lv.${own ? own.level : 1}</span>
          </div>
          ${abilityBoxHTML(def)}
          <div class="ability-grid">
            <span><small>攻撃力</small><b>${pw}</b></span>
            <span><small>体力</small><b>${hpNow}${hpNow < hpMax ? `/${hpMax}` : ''}</b></span>
            <span><small>レベル</small><b>Lv.${own ? own.level : 1}</b></span>
            <span><small>出題難易度</small><b>${diffRange.min}/6</b></span>
          </div>
          <p class="card-detail__note">正解するとこの攻撃力で攻撃。まちがえると敵の攻撃でこの札の体力も減り、0になるとこのバトルでは使えなくなります。</p>
        </div>
      </div>
      <div class="action-stack">
        <button type="button" class="btn btn--gold btn--block" data-action="play-card-confirm" data-id="${def.id}">問題を解く</button>
        <button type="button" class="btn btn--block btn--ghost" data-action="close-modal">やめる</button>
      </div>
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

  function gachaResultHTML(m) {
    const items = m.results.map((r, i) => {
      const def = cardDef(r.cardId);
      let tag = '';
      if (r.isNew) tag = `<span class="gacha-res__tag">新札</span>`;
      else if (r.leveled) tag = `<span class="gacha-res__tag gacha-res__tag--up">Lv.${r.newLevel}へ</span>`;
      else if (r.stonesBack) tag = `<span class="gacha-res__tag gacha-res__tag--stone">石+${r.stonesBack}</span>`;
      return `<div class="gacha-res">${tag}${ehudaHTML(def.id, { i, asButton: false, action: '', noDeckMark: true })}</div>`;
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
        if (out.reviewCleared) lines.push(`<li><span>ひびが1つ消えた</span><b class="plus">復習クリア</b></li>`);
        if (m.mode === 'battle' && out.expGain) lines.push(`<li><span>絵札の経験値</span><b class="plus">+1${out.expGain.leveled ? ` → Lv.${out.expGain.newLevel}` : out.expGain.maxed ? '（最大Lv）' : ''}${out.expGain.evolved ? ' ・ 姿が変わった！' : ''}</b></li>`);
        if (m.mode === 'training' && out.gain) lines.push(`<li><span>絵札の経験値</span><b class="plus">+1${out.gain.leveled ? ` → Lv.${out.gain.newLevel} に上がった！${out.gain.evolved ? ' 姿が変わった！' : ''}` : out.gain.maxed ? '（最大Lv）' : ''}</b></li>`);
      } else {
        if (m.mode === 'battle') {
          lines.push(`<li><span>敵の攻撃</span><b class="minus">${out.dmg} ダメージ</b></li>`);
          lines.push(`<li><span>「${esc(def.name)}」の体力</span><b class="minus">${out.cardDown ? `${out.dmg} ダメージ → 撃破` : `${out.dmg} ダメージ（残り ${out.cardHpAfter}）`}</b></li>`);
        }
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
        <span class="qhead__card">${m.mode === 'battle' ? `${esc(def.name)}の問い` : `${esc(def.name)}の修行`}</span><span class="chip chip--plain">難易度 ${q.difficulty || 1}/6</span>
        ${!answered ? `<button type="button" class="icon-btn" style="margin-left:auto" data-action="close-modal" aria-label="とじる">×</button>` : ''}
      </div>
      <p class="qtext">${esc(q.q)}</p>
      <div class="choices">${choices}</div>
      ${feedback}
    </div>`;
  }

  init();
})();
