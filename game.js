/* ==========================================================================
   FENER — Kanlı Ada Nöbeti
   Oyun mantığı, canvas sahneleri, prosedürel ses ve arayüz
   ========================================================================== */
(() => {
  'use strict';

  // ------------------------------------------------------------------------
  // Yardımcılar
  // ------------------------------------------------------------------------
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const chance = (p) => Math.random() < p;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const fmt = (n) => Math.round(n).toLocaleString('tr-TR');
  const $ = (id) => document.getElementById(id);
  const pad2 = (n) => String(n).padStart(2, '0');

  function mmss(sec) {
    const s = Math.max(0, Math.ceil(sec));
    return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60);
  }
  function rgba(hex, a) {
    const h = hex.replace('#', '');
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    const num = parseInt(full, 16);
    return `rgba(${(num >> 16) & 255},${(num >> 8) & 255},${num & 255},${a})`;
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function storeGet(key) {
    try { return window.localStorage.getItem(key); } catch (err) { return null; }
  }
  function storeSet(key, val) {
    try { window.localStorage.setItem(key, val); } catch (err) { /* yoksay */ }
  }
  function angDiff(a, b) {
    let d = a - b;
    while (d > Math.PI) d -= TAU;
    while (d < -Math.PI) d += TAU;
    return d;
  }
  function seeded(i) {
    const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  // ------------------------------------------------------------------------
  // Oyun verileri
  // ------------------------------------------------------------------------
  const WORLD_H = 680;
  const ATTACK_R = 0.32;
  const BLACKOUT_TIME = 3.2;

  const NIGHTS = [
    {
      tag: 'I. GECE', title: 'Kıyıdaki Ayak Sesleri', duration: 55,
      spawnFrom: 2.35, spawnTo: 1.35, drain: 1.8, maxEnemies: 4, pool: [['drowned', 1]], bossAt: null,
      intro: 'İlk gece. Deniz sakindi; ta ki ıslak ayak sesleri camın ardında belirene kadar.',
      hint: 'Fenere tıkla, fitili körükle. Gölgeye tıkla, onu ışınla.',
      outroTitle: 'Şafak söktü.',
      outro: 'Ayak izleri kumda değil, buğulanmış camın üzerindeydi. Kandil hâlâ yanıyor. Bu gecelik yeter.'
    },
    {
      tag: 'II. GECE', title: 'Suda Bir Şey Kıpırdıyor', duration: 60,
      spawnFrom: 1.72, spawnTo: 0.96, drain: 2.05, maxEnemies: 5, pool: [['drowned', 0.56], ['crawler', 0.44]], bossAt: null,
      intro: 'Bu gece suyun yüzeyi çizildi. Bir şey emekleyerek kıyıya vurdu.',
      hint: 'Sürünenler hızlıdır. Işını geciktirirsen kandile çabuk ulaşırlar.',
      outroTitle: 'Sabaha daha çok var.',
      outro: 'Sürünenleri püskürttün ama pencerenin buğusunda yeni bir el izi var. Fener her gece biraz daha aç kalıyor.'
    },
    {
      tag: 'III. GECE', title: 'Fısıltılar', duration: 65,
      spawnFrom: 1.52, spawnTo: 0.84, drain: 2.3, maxEnemies: 6, pool: [['drowned', 0.42], ['crawler', 0.28], ['whisperer', 0.3]], bossAt: null,
      intro: 'Rüzgâr dindi. Ama fenerin çevresinde bir şeyler fısıldıyor.',
      hint: 'Fısıldayan yaşadıkça ışığı emer. Önce onu vur.',
      outroTitle: 'Şafak söktü.',
      outro: 'Fısıltılar kesildiğinde kulaklarında hâlâ bir isim vardı. Seninki değildi. Yine de kandil yanıyor.'
    },
    {
      tag: 'IV. GECE', title: 'Kör Denizci', duration: 68,
      spawnFrom: 1.4, spawnTo: 0.72, drain: 2.5, maxEnemies: 7, pool: [['drowned', 0.32], ['crawler', 0.23], ['whisperer', 0.18], ['sailor', 0.27]], bossAt: null,
      intro: 'Sisin içinden bir çapa sesi geldi. Sonra ağır, ıslak adımlar.',
      hint: 'Kör Denizci kalın derilidir; bol kor bırakır. Hüzmeni boşa harcama.',
      outroTitle: 'Çapa sustu.',
      outro: 'Kör denizci geri çekildi ama denizde bir yerde bir gemi hâlâ çan çalıyor. Bu gece çanın sesi daha yakındı.'
    },
    {
      tag: 'V. GECE', title: 'İkizler', duration: 72,
      spawnFrom: 1.3, spawnTo: 0.62, drain: 2.7, maxEnemies: 8, pool: [['drowned', 0.23], ['crawler', 0.25], ['whisperer', 0.17], ['sailor', 0.13], ['twin', 0.22]], bossAt: null,
      intro: 'Bu gece hep ikişer ikişer geldiler. Aynı yüz, aynı nefes, aynı sessizlik.',
      hint: 'İkiz ölünce iki sürünene ayrılır. Çatallı Alev yanındakileri de yakalar.',
      outroTitle: 'Şafak söktü.',
      outro: 'İkizlerden biri geri döndüğünde diğerinin yüzü artık yoktu. Sen yine de kandili yakık tuttun. Yarın son iki gece.'
    },
    {
      tag: 'VI. GECE', title: 'Yedi Mum', duration: 78,
      spawnFrom: 1.2, spawnTo: 0.54, drain: 2.9, maxEnemies: 9, pool: [['drowned', 0.18], ['crawler', 0.22], ['whisperer', 0.18], ['sailor', 0.18], ['twin', 0.24]], bossAt: null,
      intro: 'Fenerin çevresinde yedi mum diziliydi. Hiçbirini sen yakmadın.',
      hint: 'Bu gece her şeyden biraz var. Korlarını atölyede harcamayı unutma.',
      outroTitle: 'Altı mum söndü.',
      outro: 'Yedincisi hâlâ yanıyor ve alevi sana doğru eğiliyor. Deniz yarın için hazırlanıyor. Bu son gece.'
    },
    {
      tag: 'VII. GECE · SON NÖBET', title: 'Boğulan Kaptan', duration: 96,
      spawnFrom: 1.12, spawnTo: 0.47, drain: 3.1, maxEnemies: 10, pool: [['drowned', 0.16], ['crawler', 0.22], ['whisperer', 0.18], ['sailor', 0.16], ['twin', 0.20]], bossAt: 0.58,
      intro: 'Deniz yarıldı. Yedi gecenin sahibi geldi: Boğulan Kaptan. Şafak, o geri püskürtülmeden sökmeyecek.',
      hint: 'Kaptan öfkelendikçe yanına sürünen çağırır. Gözün kandilde olsun.',
      outroTitle: 'Şafak söktü.',
      outro: 'Kaptan suya karıştı. Kandil söndü. Kıyıya yedi gecelik ilk ışık vuruyor.'
    }
  ];

  // Hit yarıçapları yerel birimlerdedir; çizim ölçeğiyle çarpılır.
  const ENEMIES = {
    drowned: {
      name: 'Boğulmuş', hp: 4, speed: 0.05, dmg: 16, reward: 7, lightGain: 2,
      size: 1.0, hitRadius: 62, glow: '#9fe0d1', tip: 'Ağır ama inatçı. Birkaç vuruş ister.'
    },
    crawler: {
      name: 'Sürünen', hp: 1.8, speed: 0.078, dmg: 12, reward: 5, lightGain: 1,
      size: 0.78, hitRadius: 76, glow: '#c9e6a6', tip: 'Hızlıdır; kandile değmeden durdur.'
    },
    whisperer: {
      name: 'Fısıldayan', hp: 6.5, speed: 0.044, dmg: 14, reward: 12, lightGain: 2,
      size: 1.06, hitRadius: 58, glow: '#cbb6ff', drain: 1.1, tip: 'Yaşadıkça kandili kemirir. Önce onu vur.'
    },
    sailor: {
      name: 'Kör Denizci', hp: 15, speed: 0.036, dmg: 24, reward: 30, lightGain: 4,
      size: 1.24, hitRadius: 64, glow: '#f2c07a', tip: 'Kalın derili; bol kor bırakır.'
    },
    twin: {
      name: 'İkiz', hp: 6, speed: 0.047, dmg: 15, reward: 14, lightGain: 2,
      size: 1.02, hitRadius: 66, glow: '#8fcfe6', tip: 'Ölünce iki sürünene ayrılır.'
    },
    captain: {
      name: 'Boğulan Kaptan', hp: 76, speed: 0.028, dmg: 48, reward: 160, lightGain: 14,
      size: 1.8, hitRadius: 78, glow: '#ff8c63', boss: true, tip: 'Yedinci gecenin sahibi.'
    }
  };

  const ICONS = {
    wick: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8c3.8 3.6 6.3 6.8 6.3 10.7a6.3 6.3 0 0 1-12.6 0c0-2.5 1.2-4.2 3-5.8.1 1.7.8 2.6 2 3.1-.3-3 .2-5.2 1.3-8Z"/><path d="M12 13.6c1.4 1.2 2.1 2.2 2.1 3.5a2.1 2.1 0 0 1-4.2 0c0-1.2.6-2 1.5-3 .1.6.3.9.6 1 0-.5 0-1 0-1.5Z"/></svg>',
    lens: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.8"/><circle cx="12" cy="12" r="1.2"/><path d="M12 1.8v2M12 20.2v2M1.8 12h2M20.2 12h2"/></svg>',
    oil: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2c3.6 4.3 5.8 7.4 5.8 10.6a5.8 5.8 0 0 1-11.6 0c0-3.2 2.2-6.3 5.8-10.6Z"/><path d="M9.4 14.4a2.8 2.8 0 0 0 2.3 3.1"/></svg>',
    salt: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.6" stroke-dasharray="2.6 3.6"/><circle cx="12" cy="12" r="4.4"/><path d="M12 3.4v2.2M12 18.4v2.2M3.4 12h2.2M18.4 12h2.2"/></svg>',
    beam: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="2.4"/><path d="M12 2.2v3.4M12 18.4v3.4M2.2 12h3.4M18.4 12h3.4M5.1 5.1l2.4 2.4M16.5 16.5l2.4 2.4M18.9 5.1l-2.4 2.4M7.5 16.5l-2.4 2.4"/></svg>',
    fork: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21V9M6 3.5v4.2a3.2 3.2 0 0 0 6.4 0V3.5M17.6 3.5v4.2a3.2 3.2 0 0 0-5.6 2.1V12M4 21h16"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.8"/><path d="M12 7.2V12l3.2 2M9 2.5h6M12 2.2v1.6M19.2 5.2l1.4-1.4"/></svg>'
  };

  const forkPct = (lvl) => (lvl <= 0 ? 0 : 18 + (lvl - 1) * 8);
  const clockInt = (lvl) => [0, 1.5, 0.85, 0.5][clamp(lvl, 0, 3)];
  const clockText = (lvl) => (lvl <= 0 ? 'Kapalı' : lvl === 1 ? '1.50 sn' : lvl === 2 ? '0.85 sn' : '0.50 sn');
  const critText = (lvl) => `%${(lvl * 3.5).toFixed(1).replace('.0', '')}`;
  const slowPct = (lvl) => Math.round((1 - Math.pow(0.92, lvl)) * 100);

  const UPGRADES = [
    {
      id: 'wick', name: 'Kalın Fitil', max: 10, base: 15, growth: 2.15,
      desc: 'Fenere her dokunuş daha çok Kor ve Işık kazandırır.',
      effect: (l) => `+${1 + l} Kor · +${4 + l} Işık`,
      next: (l) => `+${2 + l} Kor · +${5 + l} Işık`
    },
    {
      id: 'lens', name: 'Pirinç Mercek', max: 10, base: 35, growth: 2.05,
      desc: 'Mercek, kandilin ışığını kendiliğinden toplar.',
      effect: (l) => `+${(l * 0.6).toFixed(1)} Işık/sn`,
      next: (l) => `+${((l + 1) * 0.6).toFixed(1)} Işık/sn`
    },
    {
      id: 'oil', name: 'Ziftli Yağ', max: 8, base: 45, growth: 2.05,
      desc: 'Daha büyük hazne, daha uzun süre yanan bir kandil. Alınca +25 Işık.',
      effect: (l) => `Maks. ${100 + 25 * l} Işık`,
      next: (l) => `Maks. ${125 + 25 * l} Işık`
    },
    {
      id: 'salt', name: 'Tuz Halkası', max: 7, base: 45, growth: 2.0,
      desc: 'Tuz halkası gölgelerin adımlarını ağırlaştırır.',
      effect: (l) => `%${slowPct(l)} yavaşlama`,
      next: (l) => `%${slowPct(l + 1)} yavaşlama`
    },
    {
      id: 'beam', name: 'Odaklanmış Hüzme', max: 12, base: 30, growth: 2.35,
      desc: 'Işın her vuruşta daha çok hasar verir; kritik şansı artar.',
      effect: (l) => `Hasar ${1 + l} · Kritik ${critText(l)}`,
      next: (l) => `Hasar ${2 + l} · Kritik ${critText(l + 1)}`
    },
    {
      id: 'fork', name: 'Çatallı Alev', max: 4, base: 70, growth: 2.35,
      desc: 'Işın, hedefin yanındaki gölgelere de sıçrar.',
      effect: (l) => (l <= 0 ? 'Yan hasar: kapalı' : `Yan hasar %${forkPct(l)}`),
      next: (l) => `Yakındaki gölgelere %${forkPct(l + 1)} yan hasar`
    },
    {
      id: 'clock', name: 'Kurmalı Düzenek', max: 3, base: 130, growth: 2.4,
      desc: 'Fenere senin yerine ışık verir; Kor kazandırmaz. Her seviye düzeneği hızlandırır.',
      effect: (l) => (l <= 0 ? 'Otomatik: kapalı' : `Her ${clockText(l)} körükleme`),
      next: (l) => `Her ${clockText(l + 1)} otomatik körükleme`
    }
  ];

  const UPGRADE_MAP = {};
  UPGRADES.forEach((u) => { UPGRADE_MAP[u.id] = u; });
  const costOf = (u, lvl) => Math.round(u.base * Math.pow(u.growth, lvl));

  const SIGILS = {
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5v14M15.5 5v14"/></svg>',
    dawn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 16.5a5.5 5.5 0 0 1 11 0M3 20h18M12 4v3M4.8 8.6l2 2M19.2 8.6l-2 2M2.5 13.4h2.5M19 13.4h2.5"/></svg>',
    skull: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a7.2 7.2 0 0 0-7.2 7.2c0 2.5 1.1 4.3 3 5.6V19h8.4v-3.2c1.9-1.3 3-3.1 3-5.6A7.2 7.2 0 0 0 12 3Z"/><circle cx="8.8" cy="10.8" r="1.5" fill="currentColor" stroke="none"/><circle cx="15.2" cy="10.8" r="1.5" fill="currentColor" stroke="none"/><path d="M10.4 16.6h3.2"/></svg>'
  };

  const PAUSE_ICON = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.5v13M15.5 5.5v13"/></svg>';
  const PLAY_ICON = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2 18.5 12 8 18.8V5.2Z"/></svg>';

  // ------------------------------------------------------------------------
  // DOM
  // ------------------------------------------------------------------------
  const dom = {
    titleScreen: $('titleScreen'), endingScreen: $('endingScreen'),
    startBtn: $('startBtn'), howBtn: $('howBtn'), titleSoundBtn: $('titleSoundBtn'), titleSoundLabel: $('titleSoundLabel'),
    game: $('game'), topbar: document.querySelector('.topbar'),
    nightNum: $('nightNum'), nightTitle: $('nightTitle'), nightFill: $('nightFill'), bossMarker: $('bossMarker'),
    helpBtn: $('helpBtn'), soundBtn: $('soundBtn'), pauseBtn: $('pauseBtn'),
    stage: $('stage'), canvas: $('scene'),
    korVal: $('korVal'), sideKorVal: $('sideKorVal'), korRate: $('korRate'), lightHud: $('lightHud'), lightBar: $('lightBar'), lightFill: $('lightFill'),
    lightPct: $('lightPct'), lightRate: $('lightRate'), lightBlackout: $('lightBlackout'),
    comboChip: $('comboChip'), comboVal: $('comboVal'), comboFill: $('comboFill'),
    stageBanner: $('stageBanner'), bannerKicker: $('bannerKicker'), bannerTitle: $('bannerTitle'),
    warning: $('warning'), warningText: $('warningText'),
    waveInfo: $('waveInfo'), bossHud: $('bossHud'), bossFill: $('bossFill'), bossHpText: $('bossHpText'),
    stageModal: $('stageModal'), modalCard: document.querySelector('.modal-card'), modalSigil: $('modalSigil'),
    modalEyebrow: $('modalEyebrow'), modalTitle: $('modalTitle'), modalText: $('modalText'), modalStats: $('modalStats'),
    modalPrimary: $('modalPrimary'), modalPrimaryLabel: $('modalPrimaryLabel'), modalSecondary: $('modalSecondary'), modalFoot: $('modalFoot'),
    shopCount: $('shopCount'), upgradeList: $('upgradeList'), journalEntries: $('journalEntries'), journalClock: $('journalClock'),
    howModal: $('howModal'), howClose: $('howClose'), howOk: $('howOk'), howCard: document.querySelector('.how-card'),
    jumpscare: $('jumpscare'), damageVignette: $('damageVignette'),
    newRunBtn: $('newRunBtn'), endingHomeBtn: $('endingHomeBtn'), endingStats: $('endingStats')
  };

  const view = {
    canvas: dom.canvas, ctx: null, pxW: 0, pxH: 0, raf: 0
  };

  // ------------------------------------------------------------------------
  // Durum
  // ------------------------------------------------------------------------
  function freshUpgrades() {
    return { wick: 0, lens: 0, oil: 0, salt: 0, beam: 0, fork: 0, clock: 0 };
  }
  function freshStats() {
    return { kills: 0, clicks: 0, crits: 0, spent: 0, attacks: 0, korEarned: 0, damage: 0, deaths: 0 };
  }

  const state = {
    phase: 'title', // title | playing | paused | dying | dead | between | won
    soundOn: true,
    time: 0, beamAngle: 0.6,
    nightIndex: 0, elapsed: 0, duration: NIGHTS[0].duration,
    kor: 0, light: 100, lightMax: 100, combo: 0, comboTimer: 0,
    upgrades: freshUpgrades(),
    enemies: [], particles: [], beams: [], floaters: [], rings: [],
    spawnTimer: 0, autoTimer: 0,
    bossSpawned: false, bossKilled: false,
    blackoutTimer: 0, heartTimer: 0,
    shake: 0, hurtFlash: 0, lampPulse: 0,
    lightning: 0, lightningTimer: 5.5, lightningBolt: [],
    hover: { x: -999, y: -999, active: false, kind: 'none', target: null },
    stats: freshStats(),
    nightStats: { kills: 0, korEarned: 0, attacks: 0, clicks: 0 },
    snapshot: null,
    seenTypes: new Set(),
    journal: [], journalId: 0,
    whisperDrain: 0, slowFactor: 1, drainNow: 0, passiveNow: 0, netLightRate: 0, progress: 0,
    modalKind: null,
    deathTimer: 0,
    howOpen: false, howPrevFocus: null, resumeAfterHow: false,
    lastScare: -10, bannerTimer: 0,
    enemySeq: 0
  };

  const ui = {
    kor: -1, lightW: '', lightPct: -1, low: null, rate: '', sub: '', comboKey: '', progress: '', waveKey: '', waveBoss: null,
    warnOn: null, warnKey: '', clock: '', affordTimer: 0, vignette: -1, bossKey: '', cards: {}, lastKor: -1, lastBuyPhase: null
  };

  let layout = {
    W: 960, H: WORLD_H, s: 1, cx: 480, cy: 330, orbitRx: 430, orbitRy: 250,
    lampR: 116, lampHitR: 168, winX: 480, winY: 288, winR: 256
  };

  // ------------------------------------------------------------------------
  // Ses motoru (Web Audio, tamamen prosedürel)
  // ------------------------------------------------------------------------
  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.volume = 0.72;
      this.noiseBuffer = null;
      this.master = null;
      this.sfx = null;
      this.amb = null;
      this.paused = false;
    }
    get ok() { return !!(this.ctx && this.enabled); }
    init() {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        const c = new AC();
        this.ctx = c;
        this.master = c.createGain();
        this.master.gain.value = this.enabled ? this.volume : 0;
        const comp = c.createDynamicsCompressor();
        comp.threshold.value = -18; comp.knee.value = 22; comp.ratio.value = 5;
        comp.attack.value = 0.004; comp.release.value = 0.22;
        this.master.connect(comp); comp.connect(c.destination);

        this.sfx = c.createGain(); this.sfx.gain.value = 0.92; this.sfx.connect(this.master);

        const len = Math.floor(c.sampleRate * 2);
        const buf = c.createBuffer(1, len, c.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        this.noiseBuffer = buf;

        // Ortam sesi: alçak drone + dalga + rüzgâr + ince yağmur
        this.amb = c.createGain(); this.amb.gain.value = 0; this.amb.connect(this.master);

        const o1 = c.createOscillator(); o1.type = 'sine'; o1.frequency.value = 49;
        const o2 = c.createOscillator(); o2.type = 'triangle'; o2.frequency.value = 73.5; o2.detune.value = 7;
        const og = c.createGain(); og.gain.value = 0.05;
        const olp = c.createBiquadFilter(); olp.type = 'lowpass'; olp.frequency.value = 170;
        o1.connect(olp); o2.connect(olp); olp.connect(og); og.connect(this.amb);
        const lfo = c.createOscillator(); lfo.frequency.value = 0.07;
        const lg = c.createGain(); lg.gain.value = 0.018; lfo.connect(lg); lg.connect(og.gain);
        o1.start(); o2.start(); lfo.start();

        const mkNoise = (type, freq, q, gain) => {
          const src = c.createBufferSource(); src.buffer = this.noiseBuffer; src.loop = true;
          const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
          const g = c.createGain(); g.gain.value = gain;
          src.connect(f); f.connect(g); g.connect(this.amb); src.start();
          return { src, f, g };
        };
        const waves = mkNoise('bandpass', 430, 0.55, 0.075);
        mkNoise('lowpass', 250, 0.4, 0.035);
        mkNoise('highpass', 3200, 0.5, 0.007);
        const wlfo = c.createOscillator(); wlfo.frequency.value = 0.09;
        const wlg = c.createGain(); wlg.gain.value = 0.036; wlfo.connect(wlg); wlg.connect(waves.g.gain); wlfo.start();
      } catch (err) {
        this.ctx = null;
      }
    }
    ensure() {
      if (!this.ctx) this.init();
      if (this.ctx && this.ctx.state === 'suspended') { this.ctx.resume().catch(() => {}); }
    }
    setEnabled(on) {
      this.enabled = on;
      if (this.master && this.ctx) {
        const t = this.ctx.currentTime;
        this.master.gain.cancelScheduledValues(t);
        this.master.gain.setTargetAtTime(on ? (this.paused ? this.volume * 0.22 : this.volume) : 0, t, 0.05);
      }
    }
    setPaused(paused) {
      this.paused = paused;
      if (!this.master || !this.ctx) return;
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(this.enabled ? (paused ? this.volume * 0.2 : this.volume) : 0, t, 0.12);
    }
    setAmbient(level) {
      if (this.amb && this.ctx) this.amb.gain.setTargetAtTime(level, this.ctx.currentTime, 1.1);
    }
    tone(freq, dur, type, vol, opts = {}) {
      if (!this.ok) return;
      try {
        const c = this.ctx, t = c.currentTime + (opts.delay || 0);
        const o = c.createOscillator(), g = c.createGain();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(Math.max(1, freq), t);
        if (opts.to) o.frequency.exponentialRampToValueAtTime(Math.max(1, opts.to), t + dur);
        g.gain.setValueAtTime(0.0001, t);
        if (opts.attack) { g.gain.linearRampToValueAtTime(Math.max(0.0002, vol), t + opts.attack); }
        else { g.gain.linearRampToValueAtTime(Math.max(0.0002, vol), t + 0.008); }
        if (opts.hold) g.gain.setValueAtTime(Math.max(0.0002, vol), t + opts.hold);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(this.sfx);
        o.start(t); o.stop(t + dur + 0.05);
      } catch (err) { /* yoksay */ }
    }
    noise(dur, vol, type, freq, opts = {}) {
      if (!this.ok || !this.noiseBuffer) return;
      try {
        const c = this.ctx, t = c.currentTime + (opts.delay || 0);
        const src = c.createBufferSource(); src.buffer = this.noiseBuffer; src.loop = true;
        const f = c.createBiquadFilter(); f.type = type || 'bandpass';
        f.frequency.setValueAtTime(Math.max(20, freq), t);
        if (opts.to) f.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), t + dur);
        f.Q.value = opts.q || 0.8;
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(Math.max(0.0002, vol), t + (opts.attack || 0.006));
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        src.connect(f); f.connect(g); g.connect(this.sfx);
        src.start(t); src.stop(t + dur + 0.05);
      } catch (err) { /* yoksay */ }
    }
    click(combo, auto) {
      if (!this.ok) return;
      const v = auto ? 0.34 : 1;
      const p = 1 + Math.min(combo || 0, 40) * 0.012;
      this.tone(430 * p, 0.06, 'triangle', 0.05 * v, { to: 620 * p });
      this.tone(920 * p, 0.045, 'sine', 0.022 * v, { to: 1180 * p });
      this.noise(0.055, 0.024 * v, 'highpass', 2000, { q: 0.7 });
    }
    strike(crit) {
      if (!this.ok) return;
      this.tone(820, 0.13, 'sawtooth', 0.055, { to: 150 });
      this.noise(0.12, crit ? 0.085 : 0.06, 'bandpass', 2300, { to: 420, q: 1.3 });
      if (crit) {
        this.tone(1480, 0.28, 'sine', 0.045, { to: 2100 });
        this.noise(0.1, 0.035, 'highpass', 4200, { q: 0.6 });
      }
    }
    kill(size) {
      if (!this.ok) return;
      const s = clamp(size || 1, 0.7, 2.2);
      this.tone(150, 0.26 * s, 'sawtooth', 0.075, { to: 44 });
      this.noise(0.3 * s, 0.065, 'lowpass', 560, { to: 110, q: 0.7 });
      if (s > 1.15) this.tone(70, 0.42, 'sine', 0.11, { to: 38 });
    }
    buy() {
      this.tone(659, 0.22, 'sine', 0.055);
      this.tone(988, 0.3, 'sine', 0.045, { delay: 0.07 });
      this.tone(1319, 0.36, 'triangle', 0.025, { delay: 0.14 });
      this.noise(0.08, 0.02, 'highpass', 3200);
    }
    hurt(big) {
      if (!this.ok) return;
      this.tone(96, 0.58, 'sine', big ? 0.42 : 0.27, { to: 33 });
      this.noise(0.5, big ? 0.2 : 0.13, 'lowpass', 430, { to: 80, q: 0.7 });
      this.tone(146, big ? 0.75 : 0.5, 'sawtooth', 0.05, { to: 104 });
      this.tone(138, big ? 0.75 : 0.5, 'sawtooth', 0.045, { to: 96, delay: 0.018 });
    }
    roar() {
      if (!this.ok) return;
      this.tone(64, 1.0, 'sawtooth', 0.21, { to: 34 });
      this.tone(47, 1.2, 'triangle', 0.16, { to: 27 });
      this.noise(1.0, 0.14, 'bandpass', 230, { to: 90, q: 0.55 });
    }
    death() {
      if (!this.ok) return;
      this.tone(62, 1.7, 'sine', 0.5, { to: 23 });
      this.tone(108, 1.25, 'sawtooth', 0.09, { to: 42 });
      this.tone(218, 0.8, 'triangle', 0.08, { to: 52 });
      this.noise(1.6, 0.22, 'lowpass', 1000, { to: 60, q: 0.6 });
    }
    bell() {
      if (!this.ok) return;
      const base = 146.8;
      const parts = [[1, 0.065, 3.4], [2.01, 0.036, 2.7], [2.98, 0.022, 2.1], [4.18, 0.012, 1.5]];
      parts.forEach((p) => this.tone(base * p[0], p[2], 'sine', p[1], { attack: 0.012 }));
      this.noise(1.3, 0.016, 'bandpass', 600, { q: 0.6 });
    }
    dawn() {
      if (!this.ok) return;
      const notes = [146.8, 220, 293.7, 370, 440, 587.3];
      notes.forEach((f, i) => {
        this.tone(f, 3.8 + i * 0.25, 'sine', 0.05 - i * 0.004, { attack: 0.7, delay: i * 0.16, hold: 0.6 });
        this.tone(f * 2, 2.8, 'triangle', 0.016, { attack: 0.9, delay: i * 0.16 + 0.08 });
      });
    }
    heartbeat(strength) {
      if (!this.ok) return;
      const s = clamp(strength, 0.3, 1);
      this.tone(64, 0.16, 'sine', 0.17 * s, { to: 40 });
      this.tone(52, 0.15, 'sine', 0.11 * s, { to: 34, delay: 0.19 });
    }
  }

  const audio = new AudioEngine();

  // ------------------------------------------------------------------------
  // Canvas geometrisi
  // ------------------------------------------------------------------------
  function resizeCanvas() {
    if (!view.ctx) return;
    const rect = dom.stage.getBoundingClientRect();
    const w = Math.max(1, rect.width), h = Math.max(1, rect.height);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    view.pxW = Math.round(w * dpr);
    view.pxH = Math.round(h * dpr);
    view.canvas.width = view.pxW;
    view.canvas.height = view.pxH;

    const aspect = w / h;
    const W = WORLD_H * aspect;
    const s = clamp(W / 900, 0.64, 1.1);
    const winR = clamp(252 * s, 164, 262);
    const orbitRy = 246 * clamp(s / 0.95, 0.82, 1.04);
    layout = {
      W, H: WORLD_H, s,
      cx: W / 2, cy: 332,
      orbitRx: Math.min(W * 0.452, 500) * (W < 640 ? 0.9 : 1), orbitRy,
      lampR: 116 * s, lampHitR: 116 * s * 1.45,
      winX: W / 2, winY: 290, winR
    };
    syncAllEnemies();
  }

  function flamePoint() {
    return { x: layout.cx, y: layout.cy - 6 * layout.s };
  }

  function computeEnemyPose(e) {
    const L = layout;
    const k = e.r;
    const x = L.cx + Math.cos(e.angle) * L.orbitRx * k;
    const y = L.cy + Math.sin(e.angle) * L.orbitRy * k;
    const miniF = e.mini ? 0.72 : 1;
    const perspective = 0.9 + 0.22 * (1 - k);
    const pop = 0.88 + 0.12 * easeOut(clamp(e.spawnT || 0, 0, 1));
    const scale = L.s * e.def.size * miniF * perspective * pop;
    return { x, y, scale, hitR: e.def.hitRadius * scale };
  }
  function syncEnemy(e) {
    const p = computeEnemyPose(e);
    e.x = p.x; e.y = p.y; e.scale = p.scale; e.hitR = p.hitR;
  }
  function syncAllEnemies() {
    for (const e of state.enemies) syncEnemy(e);
  }

  function toLogical(clientX, clientY) {
    const rect = view.canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) / Math.max(1, rect.width) * layout.W,
      y: (clientY - rect.top) / Math.max(1, rect.height) * layout.H
    };
  }

  // ------------------------------------------------------------------------
  // Hedef bulma
  // ------------------------------------------------------------------------
  function resolveTarget(x, y) {
    const L = layout;
    const fp = flamePoint();
    const fd = Math.hypot(x - fp.x, y - fp.y);
    // Yalnızca alevin tam üstü her zaman "fener" sayılır; gölgeler kandile
    // sokulsa bile kendi gövdelerine tıklanabilir.
    const inCore = fd <= L.lampR * 0.58;
    if (!inCore) {
      const list = state.enemies.filter((e) => !e.dead).sort((a, b) => a.r - b.r);
      for (const e of list) {
        if (Math.hypot(x - e.x, y - e.y) <= e.hitR * 1.06) return { kind: 'enemy', enemy: e };
      }
    }
    if (fd <= L.lampHitR) return { kind: 'lamp' };
    return { kind: 'none' };
  }

  function updateHoverState() {
    const h = state.hover;
    if (state.phase !== 'playing' || !h.active) {
      h.kind = 'none'; h.target = null;
      if (view.canvas.style.cursor !== 'default') view.canvas.style.cursor = 'default';
      return;
    }
    const t = resolveTarget(h.x, h.y);
    h.kind = t.kind;
    h.target = t.kind === 'enemy' ? t.enemy : null;
    const cur = t.kind === 'none' ? 'crosshair' : 'pointer';
    if (view.canvas.style.cursor !== cur) view.canvas.style.cursor = cur;
  }

  // ------------------------------------------------------------------------
  // Parçacık & efekt yardımcıları
  // ------------------------------------------------------------------------
  function pushParticle(p) {
    if (state.particles.length >= 360) state.particles.splice(0, state.particles.length - 358);
    state.particles.push(p);
  }
  function addFloater(text, x, y, color, size, opts = {}) {
    if (state.floaters.length >= 48) state.floaters.shift();
    state.floaters.push({
      text, x, y, vy: opts.vy != null ? opts.vy : -42, vx: opts.vx || 0,
      life: opts.life || 0.9, maxLife: opts.life || 0.9,
      color: color || '#ffe1a6', size: size || 14, font: opts.font || 'ui', weight: opts.weight || 800
    });
  }
  function addRing(x, y, r, vr, life, color, width, squash = 0.86, add = true) {
    if (state.rings.length > 32) state.rings.shift();
    state.rings.push({ x, y, r, vr, life, maxLife: life, color, width: width || 2, squash, add });
  }
  function addBeamSpark(x1, y1, x2, y2, scale = 1) {
    state.beams.push({
      x1, y1, x2, y2, life: 0.13, maxLife: 0.13,
      width: 1.4 * Math.max(0.8, scale), jag: 10 * layout.s,
      color: '#ffe6b4', glow: '#ffb24f', seed: Math.random() * 1000, crit: false
    });
  }
  function addSmokeBurst(x, y, scale, count, rgb, alpha = 0.34, spread = 1) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, TAU), sp = rand(14, 80) * scale * spread;
      pushParticle({
        type: 'smoke', x: x + Math.cos(a) * rand(0, 20) * scale, y: y + Math.sin(a) * rand(0, 20) * scale,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - rand(10, 50) * scale,
        life: rand(0.55, 1.25), maxLife: 1.25, size: rand(18, 40) * scale * spread,
        color: rgb, alpha, drag: 0.955, grow: rand(1.2, 1.9)
      });
    }
  }
  function addSparkBurst(x, y, scale, count, colors, speedMin = 60, speedMax = 230, lifeMin = 0.35, lifeMax = 0.8) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, TAU), sp = rand(speedMin, speedMax) * scale;
      pushParticle({
        type: chance(0.55) ? 'ember' : 'spark', x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - rand(10, 60) * scale,
        life: rand(lifeMin, lifeMax), maxLife: lifeMax,
        size: rand(1.3, 3.2) * Math.max(0.7, scale), color: pick(colors),
        grav: chance(0.5) ? 170 : -28, drag: 0.972
      });
    }
  }
  function spawnDeathFX(e, small = false) {
    const sc = Math.max(0.6, e.scale);
    const def = e.def;
    addSmokeBurst(e.x, e.y, sc * (def.boss ? 1.9 : 1), small ? 4 : 9, '52,70,68', 0.38, def.boss ? 1.6 : 1);
    addSmokeBurst(e.x, e.y, sc * (def.boss ? 1.8 : 0.9), small ? 2 : 4, '26,34,36', 0.5, 1.2);
    addSparkBurst(e.x, e.y, sc * (def.boss ? 1.6 : 1), small ? 5 : (def.boss ? 42 : 14), [def.glow, '#ffe1a6', '#ffffff'], 50, def.boss ? 440 : 230, 0.35, def.boss ? 1.2 : 0.85);
    addRing(e.x, e.y, 16 * sc, (def.boss ? 380 : 170) * sc, def.boss ? 0.65 : 0.42, rgba(def.glow, 0.85), def.boss ? 4 : 2.2, 1, true);
    if (def.boss) {
      addRing(e.x, e.y, 30 * sc, 520 * sc, 0.85, 'rgba(255,225,170,.75)', 6, 0.75, true);
      addSmokeBurst(e.x, e.y, sc * 2.4, 16, '110,90,72', 0.28, 1.8);
    }
  }

  // ------------------------------------------------------------------------
  // Oyun mantığı
  // ------------------------------------------------------------------------
  function comboMult() {
    return 1 + Math.min(state.combo, 40) * 0.015;
  }
  function addKor(n) {
    state.kor += n;
    state.stats.korEarned += n;
    state.nightStats.korEarned += n;
  }
  function gameClock() {
    const total = 21 * 60 + (state.nightIndex + clamp(state.elapsed / Math.max(1, state.duration), 0, 1)) * 64;
    const m = ((Math.floor(total) % 1440) + 1440) % 1440;
    return pad2(Math.floor(m / 60)) + ':' + pad2(m % 60);
  }

  function logEvent(text, tone = 'normal') {
    state.journal.unshift({ id: ++state.journalId, text, tone, clock: gameClock() });
    if (state.journal.length > 6) state.journal.length = 6;
    renderJournal();
  }
  function renderJournal() {
    const list = state.journal.slice(0, 4);
    dom.journalEntries.innerHTML = list.map((entry, i) =>
      `<div class="journal-entry tone-${entry.tone}${i === 0 ? ' is-new' : ''}"><span class="j-time">${escapeHtml(entry.clock)}</span><p>${escapeHtml(entry.text)}</p></div>`
    ).join('');
  }

  function showBanner(kicker, title, tone = 'gold', duration = 2400) {
    dom.bannerKicker.textContent = kicker;
    dom.bannerTitle.textContent = title;
    dom.stageBanner.dataset.tone = tone;
    dom.stageBanner.classList.add('show');
    clearTimeout(state.bannerTimer);
    state.bannerTimer = setTimeout(() => { dom.stageBanner.classList.remove('show'); }, duration);
  }
  function hideBannerNow() {
    clearTimeout(state.bannerTimer);
    dom.stageBanner.classList.remove('show');
  }

  function showJumpscare(kind) {
    const el = dom.jumpscare;
    el.classList.remove('show', 'soft', 'hard');
    // yeniden başlatmak için tarayıcının stili yeniden hesaplamasını sağla
    void el.offsetWidth;
    el.classList.add('show', kind === 'hard' ? 'hard' : 'soft');
  }

  function clickLamp(auto = false) {
    if (state.phase !== 'playing') return;
    const u = state.upgrades;
    const L = layout, fp = flamePoint();
    const lightGain = 4 + u.wick;

    if (!auto) {
      if (state.comboTimer <= 0) state.combo = 0;
      state.combo = Math.min(60, state.combo + 1);
      state.comboTimer = 1.7;
      const mult = comboMult();
      const gained = Math.max(1, Math.round((1 + u.wick) * mult));
      addKor(gained);
      state.stats.clicks++;
      state.nightStats.clicks++;
      addFloater(`+${gained}`, fp.x + rand(-36, 36) * L.s, fp.y - 66 * L.s, '#ffe2a8', 15, { vy: -48, life: 0.72, font: 'display', weight: 700 });
    }

    state.light = Math.min(state.lightMax, state.light + lightGain);
    if (state.light > 0) state.blackoutTimer = 0;
    state.lampPulse = Math.min(1.35, state.lampPulse + (auto ? 0.34 : 0.62));

    addRing(fp.x, fp.y, 40 * L.s + state.lampPulse * 10, rand(190, 245) * L.s, 0.42, auto ? 'rgba(255,205,130,.3)' : 'rgba(255,218,145,.58)', 2, 0.86, true);
    const count = auto ? 5 : 10;
    for (let i = 0; i < count; i++) {
      const a = rand(0, TAU), sp = rand(42, 165) * L.s;
      pushParticle({
        type: 'ember', x: fp.x + Math.cos(a) * rand(5, 24) * L.s, y: fp.y + Math.sin(a) * rand(4, 20) * L.s,
        vx: Math.cos(a) * sp + rand(-22, 22), vy: Math.sin(a) * sp - rand(45, 130),
        life: rand(0.35, 0.8), maxLife: 0.8, size: rand(1.1, 3.1) * Math.max(0.75, L.s),
        color: pick(['#ffd27d', '#ffb554', '#ffe6b0', '#ff9f45']), grav: -34, drag: 0.975
      });
    }
    audio.click(state.combo, auto);
  }

  function bossAlive() {
    return state.enemies.some((e) => e.type === 'captain' && !e.dead);
  }
  function getBoss() {
    return state.enemies.find((e) => e.type === 'captain' && !e.dead) || null;
  }

  function spawnSmokeAt(e) {
    addSmokeBurst(e.x, e.y + 12 * e.scale, e.scale, e.def.boss ? 12 : 5, '54,72,70', 0.34, e.def.boss ? 1.6 : 1);
    addRing(e.x, e.y, 14 * e.scale, 90 * e.scale, 0.45, rgba(e.def.glow, 0.28), 1.6, 1, true);
  }

  function spawnEnemy(type, angle, r = 1.01, opts = {}) {
    const def = ENEMIES[type];
    const n = state.nightIndex;
    let hp;
    if (def.boss) hp = def.hp * (1 + 0.25 * n + 0.02 * n * n);
    else if (opts.mini) hp = Math.max(1, 1.5 * (1 + 0.3 * n + 0.015 * n * n));
    else hp = def.hp * (1 + 0.45 * n + 0.022 * n * n);
    const e = {
      id: ++state.enemySeq, type, def, angle, r: (opts.r != null ? opts.r : r),
      hp, maxHp: hp, mini: !!opts.mini, seed: Math.random(), spawnT: opts.spawnT != null ? opts.spawnT : 0.0, age: 0,
      hitFlash: 0, dead: false, rageMask: 0, x: 0, y: 0, scale: 1, hitR: 50
    };
    state.enemies.push(e);
    syncEnemy(e);
    if (!opts.silent) {
      spawnSmokeAt(e);
      if (def.boss) {
        // boss çağrıları spawnBoss içinde yapılır
      } else if (!state.seenTypes.has(type)) {
        state.seenTypes.add(type);
        if (type !== 'drowned' && type !== 'crawler') {
          logEvent(`Yeni gölge: ${def.name} — ${def.tip}`, 'warn');
          showBanner('YENİ GÖLGE', def.name, 'warn', 2300);
        } else if (type === 'crawler') {
          logEvent(`Yeni gölge: ${def.name} — ${def.tip}`, 'warn');
        }
      }
    }
    return e;
  }

  function findSpawnAngle(minSep = 0.56) {
    const lo = -0.66, hi = 3.8; // üstteki HUD şeridini ve fener başlığını boş bırak
    for (let tries = 0; tries < 24; tries++) {
      const a = rand(lo, hi);
      let ok = true;
      for (const e of state.enemies) {
        if (e.dead) continue;
        if (Math.abs(angDiff(a, e.angle)) < (e.def.boss ? 0.9 : minSep)) { ok = false; break; }
      }
      if (ok) return a;
    }
    return rand(lo, hi);
  }

  function weightedPick(pool) {
    let total = 0;
    for (const item of pool) total += item[1];
    let roll = Math.random() * total;
    for (const item of pool) {
      roll -= item[1];
      if (roll <= 0) return item[0];
    }
    return pool[pool.length - 1][0];
  }

  function spawnFromPool(night, progress) {
    const type = weightedPick(night.pool);
    spawnEnemy(type, findSpawnAngle(), 1.01);
  }

  function spawnBoss() {
    state.bossSpawned = true;
    state.spawnTimer = Math.max(state.spawnTimer, 2.2);
    // Dar ekranlarda Kaptan alttan gelir ki silüeti kadraja sığsın.
    const bossAngle = layout.W < 640 ? Math.PI * 0.55 : 2.42;
    const e = spawnEnemy('captain', bossAngle, 1.0, { silent: true });
    spawnSmokeAt(e);
    state.shake = Math.max(state.shake, 0.85);
    state.lightning = 1;
    state.lightningTimer = Math.max(state.lightningTimer, 6);
    state.lightningBolt = makeBolt();
    showBanner('YEDİNCİ GECE · SON DÜŞMAN', 'BOĞULAN KAPTAN', 'danger', 3200);
    logEvent('Deniz yarıldı. Boğulan Kaptan, çapasıyla kandile doğru yürüyor.', 'danger');
    audio.roar();
    audio.bell();
  }

  function bossEnrage(e) {
    e.r = Math.min(1, e.r + 0.038);
    syncEnemy(e);
    state.shake = Math.max(state.shake, 0.95);
    audio.roar();
    if (state.time - state.lastScare > 0.5) { showJumpscare('soft'); state.lastScare = state.time; }
    const second = (e.rageMask & 2) !== 0;
    showBanner('KAPTAN ÖFKELENDİ', second ? 'Çapası kandile çarpıyor.' : 'Yanına sürünenleri çağırıyor.', 'danger', 1900);
    logEvent(second ? 'Kaptan yeniden haykırdı; sürünenler kıyıya vurdu.' : 'Kaptan öfkelendi; iki sürünen daha belirdi.', 'danger');
    const r = Math.min(0.86, e.r + 0.08);
    for (let i = 0; i < 2; i++) {
      const en = spawnEnemy('crawler', e.angle + (i === 0 ? -0.5 : 0.5), r, { mini: true, silent: true, spawnT: 0.55 });
      addSmokeBurst(en.x, en.y, en.scale, 4, '60,78,72', 0.34, 1);
    }
    addRing(e.x, e.y, 40 * e.scale, 320 * e.scale, 0.55, 'rgba(255,140,99,.65)', 4, 1, true);
  }

  function damageEnemy(e, dmg, meta = {}) {
    if (!e || e.dead || state.phase !== 'playing') return;
    e.hp -= dmg;
    e.hitFlash = 0.13;
    state.stats.damage += dmg;
    if (meta.crit) state.stats.crits++;
    if (e.def.boss && e.hp > 0) {
      const p = e.hp / e.maxHp;
      if (p <= 0.66 && !(e.rageMask & 1)) { e.rageMask |= 1; bossEnrage(e); }
      if (p <= 0.33 && !(e.rageMask & 2)) { e.rageMask |= 2; bossEnrage(e); }
    }
    if (e.hp <= 1e-6) killEnemy(e, meta);
  }

  function awardKill(e, reward) {
    addKor(reward);
    const lightGain = e.mini ? 0 : (e.def.lightGain || 0);
    if (lightGain > 0) state.light = Math.min(state.lightMax, state.light + lightGain);
    state.stats.kills++;
    state.nightStats.kills++;
  }

  function killEnemy(e, meta = {}) {
    if (!e || e.dead) return;
    e.dead = true;
    const def = e.def, n = state.nightIndex;
    const reward = Math.max(1, Math.round((e.mini ? 3 : def.reward) * (1 + 0.08 * n)));
    awardKill(e, reward);
    state.combo = Math.min(60, state.combo + 2);
    state.lampPulse = Math.min(1.4, state.lampPulse + 0.22);

    if (def.boss) {
      killBossFinisher(e, reward);
      return;
    }
    addFloater(`+${reward} KOR`, e.x, e.y - 42 * e.scale, '#ffdd9d', 15, { vy: -44, life: 1.0, font: 'display', weight: 700 });
    spawnDeathFX(e);
    audio.kill(def.size || 1);

    if (e.type === 'twin' && !e.mini) {
      const spawnR = Math.min(1, Math.max(0.56, e.r + 0.08));
      for (let i = 0; i < 2; i++) {
        const child = spawnEnemy('crawler', e.angle + (i === 0 ? -0.25 : 0.25), spawnR, { mini: true, silent: true, spawnT: 0.55 });
        addSmokeBurst(child.x, child.y, child.scale, 4, '60,78,72', 0.34, 1);
      }
      logEvent('İkiz ikiye ayrıldı; iki sürünen kandile yöneldi.', 'warn');
    }
  }

  function killBossFinisher(e, reward) {
    const n = state.nightIndex;
    state.bossKilled = true;
    state.shake = Math.max(state.shake, 1.25);
    state.lampPulse = 1.45;
    addFloater(`+${reward} KOR`, e.x, e.y - 60 * e.scale, '#ffe2a8', 24, { vy: -38, life: 1.5, font: 'display', weight: 800 });
    spawnDeathFX(e);

    // Kaptanla birlikte kalan sürüyü de söndür
    const others = state.enemies.filter((o) => o !== e && !o.dead);
    let bonus = 0;
    for (const o of others) {
      o.dead = true;
      const rw = Math.max(1, Math.round((o.mini ? 3 : o.def.reward) * (1 + 0.08 * n)));
      bonus += rw;
      awardKill(o, rw);
      spawnDeathFX(o, true);
    }
    state.enemies.forEach((o) => { o.dead = true; });
    if (bonus > 0) {
      addKor(bonus);
      const fp = flamePoint();
      addFloater(`+${bonus} KOR`, fp.x, fp.y + 46 * layout.s, '#ffe2a8', 18, { vy: -34, life: 1.35, font: 'display', weight: 800 });
    }
    state.combo = Math.min(60, state.combo + 10);
    showBanner('KAPTAN GERİ ÇEKİLDİ', 'Kandil hâlâ yanıyor.', 'gold', 3000);
    logEvent('Boğulan Kaptan’ın gövdesi köpüğe karıştı. Deniz birden sustu.', 'gold');
    audio.kill(2.2);
    audio.roar();
    audio.bell();
    cleanupEnemies();
  }

  function cleanupEnemies() {
    if (state.enemies.some((e) => e.dead)) state.enemies = state.enemies.filter((e) => !e.dead);
  }

  function strikeEnemy(e, px, py) {
    if (!e || e.dead || state.phase !== 'playing') return;
    const u = state.upgrades;
    const critChance = u.beam * 0.035;
    const crit = Math.random() < critChance;
    const dmg = (1 + u.beam) * (crit ? 2.5 : 1);
    const fp = flamePoint();
    const tx = e.x, ty = e.y - (e.type === 'crawler' ? 6 * e.scale : 10 * e.scale);

    state.beams.push({
      x1: fp.x, y1: fp.y, x2: tx, y2: ty, life: 0.17, maxLife: 0.17,
      width: (crit ? 3.4 : 2.3) + Math.min(1.4, u.beam * 0.08),
      jag: (crit ? 28 : 20) * layout.s, color: crit ? '#fff3cf' : '#ffe0a0', glow: crit ? '#ffcf70' : '#ffa544',
      seed: Math.random() * 1000, crit
    });
    if (!e.def.boss) e.r = Math.min(1.01, e.r + (crit ? 0.024 : 0.012));
    if (!e.mini) state.shake = Math.min(1, state.shake + (crit ? 0.08 : 0.035));

    addSparkBurst(tx, ty, Math.max(0.7, e.scale), crit ? 12 : 7, ['#ffe4ae', '#ffc06a', '#ffffff', e.def.glow], 50, 230, 0.25, 0.55);
    addFloater(crit ? `${Math.round(dmg * 10) / 10} KRİTİK` : `${Math.round(dmg * 10) / 10}`, tx + rand(-12, 12), ty - 26 * e.scale, crit ? '#fff0c2' : '#ffe6c0', crit ? 19 : 14, { vy: -58, life: crit ? 0.9 : 0.65, font: crit ? 'display' : 'ui', weight: 800 });
    damageEnemy(e, dmg, { crit });

    const sp = forkPct(u.fork) / 100;
    if (sp > 0 && state.phase === 'playing') {
      // Çatallı Alev en fazla iki yakın gölgeye sıçrar; kalabalığı tek vuruşta silmez.
      const reach = 140 * layout.s;
      const secondaries = state.enemies
        .filter((o) => o !== e && !o.dead && Math.hypot(o.x - tx, o.y - ty) <= reach)
        .sort((a, b) => Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty))
        .slice(0, 2);
      for (const o of secondaries) {
        addSparkBurst(o.x, o.y, Math.max(0.6, o.scale), 4, ['#ffcf7d', '#ffe9bf'], 40, 150, 0.25, 0.45);
        addBeamSpark(tx, ty, o.x, o.y, o.scale);
        damageEnemy(o, dmg * sp, { splash: true });
      }
      if (secondaries.length) addRing(tx, ty, 20 * layout.s, 300 * layout.s, 0.28, 'rgba(255,196,110,.36)', 2, 1, true);
    }
    audio.strike(crit);
    cleanupEnemies();
  }

  function enemyAttack(e) {
    if (e.dead) return;
    e.dead = true;
    state.stats.attacks++;
    state.nightStats.attacks++;
    const dmg = e.def.dmg;
    state.light = Math.max(0, state.light - dmg);
    state.combo = Math.max(0, state.combo - 8);
    state.shake = Math.min(1.5, state.shake + (e.def.boss ? 1.15 : 0.58));
    state.hurtFlash = Math.max(state.hurtFlash, e.def.boss ? 1 : 0.85);

    addSmokeBurst(e.x, e.y, e.scale, e.def.boss ? 14 : 7, '50,66,64', 0.4, e.def.boss ? 1.6 : 1);
    addRing(e.x, e.y, 24 * e.scale, 300 * e.scale, 0.46, 'rgba(233,104,79,.8)', e.def.boss ? 5 : 3, 0.86, false);
    addFloater(`-${dmg} IŞIK`, e.x, e.y - 36 * e.scale, '#ff9a7d', e.def.boss ? 22 : 16, { vy: -36, life: 1.15, font: 'display', weight: 800 });

    if (e.def.boss) {
      logEvent(`Kaptan kandili söndürdü (-${dmg} Işık) ve suya karıştı.`, 'danger');
      state.bossKilled = false;
      showBanner('KAPTAN GERİ ÇEKİLDİ', 'Kandil hâlâ yanıyor. Uyanık kal.', 'danger', 2500);
      for (let i = 0; i < 2; i++) {
        const a = rand(-0.5, 3.6);
        const r = Math.min(0.95, e.r + 0.16);
        spawnEnemy('crawler', a, r, { mini: true, silent: true, spawnT: 0.4 });
      }
    } else {
      logEvent(`${e.def.name} kandili emdi (-${dmg} Işık).`, 'danger');
    }
    if (state.time - state.lastScare > 0.42) {
      showJumpscare(e.def.boss || state.light <= 0 ? 'hard' : 'soft');
      state.lastScare = state.time;
    }
    audio.hurt(!!e.def.boss);
  }

  // ------------------------------------------------------------------------
  // Gece akışı
  // ------------------------------------------------------------------------
  function restoreSnapshot() {
    if (!state.snapshot) return;
    state.upgrades = Object.assign(freshUpgrades(), state.snapshot.upgrades);
    state.kor = state.snapshot.kor;
    state.stats = Object.assign(freshStats(), state.snapshot.stats);
  }

  function invalidateUICache() {
    ui.kor = -1; ui.lightW = ''; ui.lightPct = -1; ui.low = null; ui.rate = ''; ui.sub = '';
    ui.comboKey = ''; ui.progress = ''; ui.waveKey = ''; ui.waveBoss = null; ui.warnOn = null; ui.warnKey = '';
    ui.clock = ''; ui.vignette = -1; ui.bossKey = ''; ui.lastKor = -1; ui.lastBuyPhase = null;
  }

  function beginNight(retry = false) {
    const night = NIGHTS[state.nightIndex];
    if (retry && state.snapshot) restoreSnapshot();

    state.lightMax = 100 + 25 * state.upgrades.oil;
    state.light = state.lightMax;
    state.elapsed = 0;
    state.duration = night.duration;
    state.progress = 0;
    state.enemies = [];
    state.particles = [];
    state.beams = [];
    state.floaters = [];
    state.rings = [];
    state.combo = 0;
    state.comboTimer = 0;
    state.spawnTimer = Math.max(1.5, night.spawnFrom * 0.95);
    state.autoTimer = 0;
    state.bossSpawned = false;
    state.bossKilled = false;
    state.blackoutTimer = 0;
    state.heartTimer = 0;
    state.shake = 0; state.hurtFlash = 0; state.lampPulse = 0;
    state.lightning = 0; state.lightningTimer = rand(5, 10); state.lightningBolt = [];
    state.whisperDrain = 0;
    state.slowFactor = Math.pow(0.92, state.upgrades.salt);
    state.drainNow = night.drain;
    state.passiveNow = state.upgrades.lens * 0.6;
    state.netLightRate = state.passiveNow - state.drainNow;
    state.hover.active = false; state.hover.kind = 'none'; state.hover.target = null;
    state.nightStats = { kills: 0, korEarned: 0, attacks: 0, clicks: 0 };
    state.deathTimer = 0;
    state.resumeAfterHow = false;
    state.lastScare = -10;
    state.modalKind = null;

    if (!retry || !state.snapshot) {
      state.snapshot = { upgrades: Object.assign({}, state.upgrades), kor: state.kor, stats: Object.assign({}, state.stats) };
    }

    state.journal = [];
    state.journalId = 0;
    logEvent(night.intro, 'normal');
    logEvent(night.hint, 'warn');

    state.phase = 'playing';

    // Arayüz
    closeStageModal();
    dom.howModal.hidden = true;
    state.howOpen = false;
    hideBannerNow();
    dom.nightNum.textContent = String(state.nightIndex + 1);
    dom.nightTitle.textContent = night.title;
    if (night.bossAt != null) {
      dom.bossMarker.hidden = false;
      dom.bossMarker.style.left = (night.bossAt * 100) + '%';
    } else {
      dom.bossMarker.hidden = true;
    }
    setPauseBtn(false);
    invalidateUICache();
    refreshCards();
    updateHUD();

    audio.ensure();
    audio.setPaused(false);
    audio.setAmbient(0.86);
    if (!retry) audio.bell();

    showBanner(night.tag, night.title, night.bossAt != null ? 'gold' : 'gold', 2400);
  }

  function startNewRun() {
    dom.titleScreen.classList.add('is-hidden');
    dom.titleScreen.setAttribute('aria-hidden', 'true');
    dom.endingScreen.classList.add('is-hidden');
    dom.endingScreen.setAttribute('aria-hidden', 'true');
    dom.game.setAttribute('aria-hidden', 'false');
    document.body.classList.remove('on-ending');
    state.upgrades = freshUpgrades();
    state.kor = 0;
    state.stats = freshStats();
    state.seenTypes = new Set();
    state.snapshot = null;
    state.nightIndex = 0;
    state.lightMax = 100;
    state.light = 100;
    ui.lastKor = -1;
    ui.lastBuyPhase = null;
    audio.ensure();
    audio.setPaused(false);
    beginNight(false);
    try { window.scrollTo(0, 0); dom.startBtn.blur(); dom.newRunBtn.blur(); } catch (err) { /* yoksay */ }
  }

  function advanceNight() {
    closeStageModal();
    if (state.nightIndex + 1 >= NIGHTS.length) { winGame(); return; }
    state.nightIndex++;
    beginNight(false);
  }

  function retryNight() {
    closeStageModal();
    audio.setPaused(false);
    audio.setAmbient(0.86);
    beginNight(true);
  }

  function completeNight() {
    if (state.phase !== 'playing') return;
    const isLast = state.nightIndex >= NIGHTS.length - 1;
    const night = NIGHTS[state.nightIndex];
    if (isLast) { winGame(); return; }

    // Kalan gölgeler şafakla dağılır
    for (const e of state.enemies) {
      if (!e.dead) spawnDeathFX(e, true);
    }
    state.enemies = [];
    state.particles = [];
    state.beams = [];
    state.floaters = [];
    state.rings = [];
    state.hover.active = false;
    state.combo = 0;
    state.phase = 'between';
    setPauseBtn(false);
    hideBannerNow();
    audio.setAmbient(0.28);
    audio.dawn();

    const pct = Math.round(clamp(state.light / state.lightMax, 0, 1) * 100);
    openStageModal({
      kind: 'next', tone: '', sigil: 'dawn',
      eyebrow: `${night.tag} TAMAMLANDI`,
      title: night.outroTitle,
      text: night.outro,
      stats: [
        ['Püskürtülen', fmt(state.nightStats.kills)],
        ['Kor Kazancı', fmt(state.nightStats.korEarned)],
        ['Kalan Işık', `%${pct}`]
      ],
      primary: 'Sonraki Gece',
      secondary: '',
      foot: 'Atölye açık: Korlarını Bakım Defteri’nden harcayabilirsin.'
    });
  }

  function die() {
    if (state.phase !== 'playing') return;
    state.phase = 'dying';
    state.deathTimer = 1.0;
    state.light = 0;
    state.blackoutTimer = 0;
    state.stats.deaths++;
    state.shake = 1.3;
    state.hurtFlash = 1;
    state.combo = 0;
    setPauseBtn(false);
    hideBannerNow();
    showJumpscare('hard');
    audio.death();
    audio.setAmbient(0.14);
  }

  function openDeadModal() {
    const night = NIGHTS[state.nightIndex];
    const pct = Math.round(clamp(state.elapsed / state.duration, 0, 1) * 100);
    openStageModal({
      kind: 'dead', tone: 'danger', sigil: 'skull',
      eyebrow: `${night.tag} · KANDİL SÖNDÜ`,
      title: 'Karanlık seni aldı.',
      text: 'Kandil sönmeden önce son gördüğün şey kendi silüetindi. O da artık camın öbür tarafında.',
      stats: [
        ['İlerleme', `%${pct}`],
        ['Püskürtülen', fmt(state.nightStats.kills)],
        ['Kor', fmt(state.kor)]
      ],
      primary: 'Aynı Geceyi Dene',
      secondary: 'Baştan Başla',
      foot: 'Bu gecede harcadığın Kor ve yükseltmeler geri sarılır.'
    });
  }

  function winGame() {
    if (state.phase === 'won') return;
    state.phase = 'won';
    setPauseBtn(false);
    hideBannerNow();
    closeStageModal();
    dom.howModal.hidden = true;
    state.howOpen = false;
    state.hover.active = false;
    audio.setPaused(false);
    audio.setAmbient(0.06);
    audio.dawn();
    audio.bell();

    dom.endingStats.innerHTML = [
      ['Püskürtülen Gölge', fmt(state.stats.kills)],
      ['Fener Tıklaması', fmt(state.stats.clicks)],
      ['Kritik Vuruş', fmt(state.stats.crits)],
      ['Harcanan Kor', fmt(state.stats.spent)]
    ].map((s) => `<div><span>${s[0]}</span><strong>${s[1]}</strong></div>`).join('');

    dom.endingScreen.classList.remove('is-hidden');
    dom.endingScreen.setAttribute('aria-hidden', 'false');
    dom.endingScreen.scrollTop = 0;
    document.body.classList.add('on-ending');
    setTimeout(() => {
      if (state.phase === 'won') {
        try { dom.newRunBtn.focus({ preventScroll: true }); } catch (err) { /* yoksay */ }
      }
    }, 800);
  }

  function goHome() {
    state.phase = 'title';
    closeStageModal();
    dom.howModal.hidden = true;
    state.howOpen = false;
    hideBannerNow();
    dom.endingScreen.classList.add('is-hidden');
    dom.endingScreen.setAttribute('aria-hidden', 'true');
    dom.titleScreen.classList.remove('is-hidden');
    dom.titleScreen.setAttribute('aria-hidden', 'false');
    dom.titleScreen.scrollTop = 0;
    dom.game.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('on-ending');
    audio.setPaused(false);
    audio.setAmbient(0.18);
    setPauseBtn(false);
    state.enemies = [];
    state.particles = [];
    state.lightning = 0;
    state.light = 100; state.lightMax = 100; state.elapsed = 0;
    state.combo = 0; state.hover.active = false;
    invalidateUICache();
    try { window.scrollTo(0, 0); dom.startBtn.focus({ preventScroll: true }); } catch (err) { /* yoksay */ }
  }

  // ------------------------------------------------------------------------
  // Duraklatma, modallar, nasıl oynanır
  // ------------------------------------------------------------------------
  function openStageModal(cfg) {
    state.modalKind = cfg.kind;
    dom.modalCard.dataset.tone = cfg.tone || '';
    dom.modalSigil.innerHTML = SIGILS[cfg.sigil] || SIGILS.dawn;
    dom.modalEyebrow.textContent = cfg.eyebrow || '';
    dom.modalTitle.textContent = cfg.title || '';
    dom.modalText.textContent = cfg.text || '';
    dom.modalText.hidden = !cfg.text;
    dom.modalStats.innerHTML = cfg.stats && cfg.stats.length
      ? cfg.stats.map((s) => `<div><span>${escapeHtml(s[0])}</span><strong>${escapeHtml(s[1])}</strong></div>`).join('')
      : '';
    dom.modalPrimaryLabel.textContent = cfg.primary || 'Devam Et';
    dom.modalSecondary.textContent = cfg.secondary || '';
    dom.modalSecondary.hidden = !cfg.secondary;
    dom.modalFoot.textContent = cfg.foot || '';
    dom.modalFoot.hidden = !cfg.foot;
    dom.stageModal.hidden = false;
    requestAnimationFrame(() => {
      try { dom.modalPrimary.focus({ preventScroll: true }); } catch (err) { /* yoksay */ }
    });
  }
  function closeStageModal() {
    dom.stageModal.hidden = true;
    state.modalKind = null;
  }

  function setPauseBtn(paused) {
    dom.pauseBtn.innerHTML = paused ? PLAY_ICON : PAUSE_ICON;
    dom.pauseBtn.setAttribute('aria-label', paused ? 'Nöbete devam et' : 'Nöbeti duraklat');
    dom.pauseBtn.title = paused ? 'Devam et (Esc)' : 'Duraklat (Esc)';
  }

  function pauseGame(silent = false) {
    if (state.phase !== 'playing') return;
    state.phase = 'paused';
    state.hover.active = false;
    audio.setPaused(true);
    setPauseBtn(true);
    if (!silent) {
      openStageModal({
        kind: 'resume', tone: '', sigil: 'pause',
        eyebrow: 'NÖBET DURAKLATILDI',
        title: 'Kandil seni bekliyor.',
        text: 'Karanlık acele etmez. Hazır olduğunda kaldığın yerden devam et.',
        stats: [],
        primary: 'Devam Et',
        secondary: 'Bu Geceyi Baştan Al',
        foot: 'Esc ile de devam edebilirsin. Atölye açık kalmaya devam eder.'
      });
    }
  }

  function resumeGame() {
    if (state.phase !== 'paused') return;
    dom.howModal.hidden = true;
    state.howOpen = false;
    closeStageModal();
    state.phase = 'playing';
    audio.setPaused(false);
    audio.setAmbient(0.86);
    setPauseBtn(false);
    state.hover.active = false;
    try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (err) { /* yoksay */ }
  }

  function togglePause() {
    if (state.phase === 'playing') pauseGame();
    else if (state.phase === 'paused') resumeGame();
  }

  function openHow() {
    if (state.howOpen) return;
    state.howPrevFocus = document.activeElement;
    state.howOpen = true;
    state.resumeAfterHow = false;
    if (state.phase === 'playing') {
      state.resumeAfterHow = true;
      pauseGame(true);
    }
    dom.howModal.hidden = false;
    requestAnimationFrame(() => {
      try { dom.howOk.focus({ preventScroll: true }); } catch (err) { /* yoksay */ }
    });
  }
  function closeHow() {
    if (!state.howOpen) return;
    state.howOpen = false;
    dom.howModal.hidden = true;
    if (state.resumeAfterHow && state.phase === 'paused') {
      state.resumeAfterHow = false;
      resumeGame();
      return;
    }
    const prev = state.howPrevFocus;
    if (prev && prev.focus) {
      try { prev.focus({ preventScroll: true }); } catch (err) { /* yoksay */ }
    }
  }

  // ------------------------------------------------------------------------
  // Atölye arayüzü
  // ------------------------------------------------------------------------
  function buildUpgradeCards() {
    dom.upgradeList.innerHTML = UPGRADES.map((u, i) => `
      <article class="upgrade-card" role="listitem" data-id="${u.id}">
        <div class="u-icon" aria-hidden="true">${ICONS[u.id]}</div>
        <div class="u-body">
          <div class="u-top"><h3>${escapeHtml(u.name)}</h3><span class="u-level" data-role="level">Sv. 0</span></div>
          <p class="u-desc" data-role="desc"></p>
          <p class="u-effect" data-role="effect"></p>
        </div>
        <button class="buy-btn" type="button" data-action="buy" data-id="${u.id}" aria-label="${escapeHtml(u.name)} yükseltmesini satın al">
          <span class="cost"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8c4.3 4 7 7.4 7 11.7a7 7 0 0 1-14 0c0-2.7 1.3-4.6 3.3-6.3.1 1.8.8 2.8 2.2 3.3-.4-3.2.2-5.6 1.5-8.7Z"/></svg><b data-role="cost">0</b></span>
          <span class="buy-label" data-role="buyLabel">AL · ${i + 1}</span>
        </button>
      </article>
    `).join('');
    ui.cards = {};
    dom.upgradeList.querySelectorAll('.upgrade-card').forEach((card) => {
      const id = card.dataset.id;
      ui.cards[id] = {
        card, level: card.querySelector('[data-role="level"]'), desc: card.querySelector('[data-role="desc"]'),
        effect: card.querySelector('[data-role="effect"]'), btn: card.querySelector('.buy-btn'),
        cost: card.querySelector('[data-role="cost"]'), label: card.querySelector('[data-role="buyLabel"]'),
        lastCost: null, lastAffordable: null, lastMax: null, lastLevel: null
      };
    });
  }

  function refreshCards() {
    let totalLvl = 0;
    for (const u of UPGRADES) {
      const ref = ui.cards[u.id];
      if (!ref) continue;
      const lvl = state.upgrades[u.id];
      totalLvl += lvl;
      const maxed = lvl >= u.max;
      const cost = maxed ? 0 : costOf(u, lvl);
      ref.lastCost = cost;
      ref.lastLevel = lvl;
      if (ref.level.textContent !== `Sv. ${lvl}`) ref.level.textContent = `Sv. ${lvl}`;
      const desc = maxed ? 'En yüksek seviyeye ulaştı. Bu düzenek artık tam güçte.' : u.desc;
      if (ref.desc.textContent !== desc) ref.desc.textContent = desc;
      const effect = maxed ? u.effect(lvl) + ' · TAM GÜÇ' : u.effect(lvl);
      if (ref.effect.textContent !== effect) ref.effect.textContent = effect;
      const effectTitle = maxed ? 'En yüksek seviye' : `Sonraki seviye: ${u.next(lvl)}`;
      if (ref.effect.title !== effectTitle) ref.effect.title = effectTitle;
      if (ref.desc.title !== u.desc) ref.desc.title = u.desc;
      const costText = maxed ? 'TAM' : fmt(cost);
      if (ref.cost.textContent !== costText) ref.cost.textContent = costText;
      const label = maxed ? 'MAKS' : `AL · ${UPGRADES.indexOf(u) + 1}`;
      if (ref.label.textContent !== label) ref.label.textContent = label;
      ref.btn.classList.toggle('is-max', maxed);
      ref.btn.setAttribute('aria-label', maxed ? `${u.name}: en yüksek seviye` : `${u.name} yükseltmesini satın al, ${fmt(cost)} Kor`);
      ref.btn.title = maxed ? 'En yüksek seviye' : `${fmt(cost)} Kor · Sonraki seviye: ${u.next(lvl)}`;
      ref.maxed = maxed;
      // erişilebilirlik açıklaması
      ref.card.setAttribute('aria-label', `${u.name}, seviye ${lvl}. ${effect}`);
    }
    dom.shopCount.textContent = `${totalLvl} seviye`;
    dom.korRate.textContent = `+${1 + state.upgrades.wick} / tık`;
    refreshAffordability();
  }

  function refreshAffordability() {
    if (!ui.cards || !ui.cards.wick) return;
    const korNow = Math.floor(state.kor);
    const canBuyNow = state.phase === 'playing' || state.phase === 'between' || state.phase === 'paused';
    if (ui.lastKor === korNow && ui.lastBuyPhase === state.phase) return;
    ui.lastKor = korNow;
    ui.lastBuyPhase = state.phase;
    for (const u of UPGRADES) {
      const ref = ui.cards[u.id];
      if (!ref) continue;
      const maxed = !!ref.maxed;
      const affordable = canBuyNow && !maxed && state.kor >= ref.lastCost;
      if (ref.lastAffordable !== affordable || ref.lastMax !== maxed) {
        ref.lastAffordable = affordable;
        ref.lastMax = maxed;
        ref.card.classList.toggle('is-affordable', affordable);
        ref.btn.classList.toggle('is-poor', (!affordable && !maxed) || !canBuyNow);
        ref.btn.disabled = maxed || !affordable;
        ref.btn.setAttribute('aria-disabled', (maxed || !affordable) ? 'true' : 'false');
      }
    }
  }

  function buyUpgrade(id) {
    if (!(state.phase === 'playing' || state.phase === 'between' || state.phase === 'paused')) return;
    const u = UPGRADE_MAP[id];
    if (!u) return;
    const lvl = state.upgrades[id];
    if (lvl >= u.max) return;
    const cost = costOf(u, lvl);
    if (state.kor < cost) return;
    state.kor -= cost;
    state.stats.spent += cost;
    state.upgrades[id] = lvl + 1;
    if (id === 'oil') {
      state.lightMax = 100 + 25 * state.upgrades.oil;
      state.light = Math.min(state.lightMax, state.light + 25);
    }
    if (id === 'clock') {
      state.autoTimer = Math.min(state.autoTimer, clockInterval(state.upgrades.clock));
    }
    if (id === 'lens' && state.phase === 'playing') {
      // net ışık hızı bir sonraki karede güncellenir
    }
    ui.lastKor = -1;
    refreshCards();
    const ref = ui.cards[id];
    if (ref) {
      ref.btn.classList.remove('is-flash');
      void ref.btn.offsetWidth;
      ref.btn.classList.add('is-flash');
    }
    audio.buy();
  }

  function clockInterval(lvl) {
    return lvl <= 0 ? 9999 : clockInt(lvl);
  }

  // ------------------------------------------------------------------------
  // Güncelleme
  // ------------------------------------------------------------------------
  function makeBolt() {
    const pts = [];
    let u = rand(0.32, 0.68);
    const n = 9;
    for (let i = 0; i <= n; i++) {
      const v = i / n;
      u += rand(-0.085, 0.085) * (i === 0 ? 0.3 : 1);
      u = clamp(u, 0.06, 0.94);
      pts.push([u, v]);
    }
    return pts;
  }

  function updateAmbient(dt) {
    state.lightningTimer -= dt;
    if (state.lightningTimer <= 0) {
      state.lightningTimer = rand(7, 16);
      state.lightning = 1;
      state.lightningBolt = makeBolt();
    }
    if (state.lightning > 0) state.lightning = Math.max(0, state.lightning - dt * 4.2);
  }

  function updateEffects(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) { state.particles[i] = state.particles[state.particles.length - 1]; state.particles.pop(); continue; }
      const drag = Math.pow(p.drag || 1, dt * 60);
      p.vx *= drag; p.vy *= drag;
      p.vy += (p.grav || 0) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
    }
    for (let i = state.rings.length - 1; i >= 0; i--) {
      const r = state.rings[i];
      r.life -= dt;
      if (r.life <= 0) { state.rings.splice(i, 1); continue; }
      r.r += r.vr * dt;
    }
    for (let i = state.beams.length - 1; i >= 0; i--) {
      const b = state.beams[i];
      b.life -= dt;
      if (b.life <= 0) state.beams.splice(i, 1);
    }
    for (let i = state.floaters.length - 1; i >= 0; i--) {
      const f = state.floaters[i];
      f.life -= dt;
      if (f.life <= 0) { state.floaters.splice(i, 1); continue; }
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vy *= Math.pow(0.955, dt * 60);
    }
  }

  function updatePlaying(dt) {
    const night = NIGHTS[state.nightIndex];
    const L = layout;

    state.elapsed = Math.min(state.duration, state.elapsed + dt);
    const progress = clamp(state.elapsed / state.duration, 0, 1);
    state.progress = progress;

    // Alevci sayacı
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) { state.comboTimer = 0; state.combo = 0; }
    }

    // Kurmalı düzenek
    const clockLvl = state.upgrades.clock;
    if (clockLvl > 0) {
      state.autoTimer -= dt;
      if (state.autoTimer <= 0) {
        state.autoTimer = clockInterval(clockLvl);
        clickLamp(true);
      }
    }

    // Kaptan çağrısı
    if (!state.bossSpawned && night.bossAt != null && progress >= night.bossAt) spawnBoss();

    // Gölge doğuşu
    const bossUp = bossAlive();
    const normalAlive = state.enemies.reduce((acc, e) => acc + (!e.dead && e.type !== 'captain' ? 1 : 0), 0);
    if (progress < 1) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        if (normalAlive < night.maxEnemies) {
          spawnFromPool(night, progress);
          const base = lerp(night.spawnFrom, night.spawnTo, progress);
          state.spawnTimer = base * rand(0.86, 1.16) * (bossUp ? 1.14 : 1);
        } else {
          state.spawnTimer = 0.35;
        }
      }
    } else {
      state.spawnTimer = 1.5;
    }

    // Gölgelerin yaklaşması
    state.whisperDrain = 0;
    const slowFactor = Math.pow(0.92, state.upgrades.salt);
    state.slowFactor = slowFactor;
    const timeBoost = 1 + 0.2 * progress;
    for (const e of state.enemies) {
      if (e.dead) continue;
      e.spawnT = Math.min(1, e.spawnT + dt * 4.5);
      e.age += dt;
      e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.def.drain) state.whisperDrain += e.def.drain;
      const speed = e.def.speed * (e.mini ? 1.12 : 1) * slowFactor * timeBoost * (state.light <= 0 ? 1.25 : 1);
      e.r -= speed * dt;
      syncEnemy(e);
      if (e.r <= ATTACK_R) enemyAttack(e);
    }
    cleanupEnemies();

    // Işık dengesi
    let drain = night.drain * (1 + 0.28 * progress);
    if (progress >= 1) drain *= 0.55;
    const passive = state.upgrades.lens * 0.6;
    const net = passive - drain - state.whisperDrain;
    state.drainNow = drain;
    state.passiveNow = passive;
    state.netLightRate = net;
    state.light = clamp(state.light + net * dt, 0, state.lightMax);

    // Karanlığa teslim
    if (state.light <= 0) {
      state.light = 0;
      state.blackoutTimer += dt;
      if (state.blackoutTimer >= BLACKOUT_TIME) { die(); return; }
    } else {
      state.blackoutTimer = 0;
    }

    // Efekt sönümü
    state.shake = Math.max(0, state.shake - dt * 2.3);
    state.hurtFlash = Math.max(0, state.hurtFlash - dt * 2.5);
    state.lampPulse = Math.max(0, state.lampPulse - dt * 2.9);

    // Kalp atışı
    const frac = state.light / state.lightMax;
    if (frac < 0.3 || state.light <= 0) {
      state.heartTimer -= dt;
      if (state.heartTimer <= 0) {
        const sev = clamp(1 - frac / 0.3, 0, 1);
        audio.heartbeat(0.35 + 0.65 * sev);
        state.heartTimer = lerp(1.08, 0.44, sev);
      }
    } else {
      state.heartTimer = 0;
    }

    // Gece bitti mi?
    if (progress >= 1) {
      if (state.bossSpawned && bossAlive()) {
        // Kaptan hâlâ ayakta: şafak onu beklemez, sen bekle
      } else {
        completeNight();
      }
    }
  }

  function update(dt) {
    if (state.phase === 'paused') return;
    state.time += dt;
    state.beamAngle += dt * 0.2;
    updateAmbient(dt);

    if (state.phase === 'playing') {
      updatePlaying(dt);
      updateEffects(dt);
    } else if (state.phase === 'dying') {
      state.deathTimer -= dt;
      state.shake = Math.max(0, state.shake - dt * 1.5);
      state.hurtFlash = Math.max(0, state.hurtFlash - dt * 1.4);
      state.lampPulse = Math.max(0, state.lampPulse - dt * 3);
      updateEffects(dt);
      if (state.deathTimer <= 0) {
        state.phase = 'dead';
        openDeadModal();
      }
    } else {
      state.shake = Math.max(0, state.shake - dt * 2.2);
      state.hurtFlash = Math.max(0, state.hurtFlash - dt * 2.5);
      state.lampPulse = Math.max(0, state.lampPulse - dt * 2.8);
      if (state.phase !== 'title' && state.phase !== 'won') updateEffects(dt);
    }
  }

  // ------------------------------------------------------------------------
  // HUD güncelleme
  // ------------------------------------------------------------------------
  function updateHUD() {
    const frac = clamp(state.light / state.lightMax, 0, 1);
    const pct = Math.round(frac * 100);

    const korInt = Math.floor(state.kor);
    if (ui.kor !== korInt) {
      ui.kor = korInt;
      const korText = fmt(korInt);
      dom.korVal.textContent = korText;
      dom.sideKorVal.textContent = korText;
    }

    const wStr = (frac * 100).toFixed(1) + '%';
    if (ui.lightW !== wStr) { ui.lightW = wStr; dom.lightFill.style.width = wStr; }
    if (ui.lightPct !== pct) {
      ui.lightPct = pct; dom.lightPct.textContent = '%' + pct;
      dom.lightBar.setAttribute('aria-valuenow', String(pct));
    }
    const low = frac <= 0.3;
    if (ui.low !== low) { ui.low = low; dom.lightHud.classList.toggle('is-low', low); }

    const rateText = `Denge: ${state.netLightRate >= 0 ? '+' : ''}${state.netLightRate.toFixed(1)} Işık/sn`;
    if (ui.rate !== rateText) { ui.rate = rateText; dom.lightRate.textContent = rateText; }

    let sub = '';
    if (state.phase === 'playing' && state.light <= 0) sub = `Karanlık: ${Math.max(0, BLACKOUT_TIME - state.blackoutTimer).toFixed(1)} sn`;
    else if (state.whisperDrain > 0.05 && (state.phase === 'playing' || state.phase === 'paused')) sub = `Fısıldayan: -${state.whisperDrain.toFixed(1)}/sn`;
    if (ui.sub !== sub) { ui.sub = sub; dom.lightBlackout.textContent = sub; }

    const mult = comboMult();
    const comboKey = mult.toFixed(2) + '|' + Math.min(state.combo, 40) + '|' + (state.combo >= 5) + '|' + (state.combo >= 40);
    if (ui.comboKey !== comboKey) {
      ui.comboKey = comboKey;
      dom.comboVal.textContent = 'x' + mult.toFixed(2);
      dom.comboFill.style.width = (Math.min(state.combo, 40) / 40 * 100).toFixed(1) + '%';
      dom.comboChip.classList.toggle('is-active', state.combo >= 5);
      dom.comboChip.classList.toggle('is-hot', state.combo >= 40);
    }

    const progress = clamp(state.elapsed / Math.max(1, state.duration), 0, 1);
    const pStr = progress.toFixed(4);
    if (ui.progress !== pStr) { ui.progress = pStr; dom.nightFill.style.transform = `scaleX(${pStr})`; }

    const boss = getBoss();
    const remaining = Math.max(0, state.duration - state.elapsed);
    let wave;
    const bossMode = !!(state.bossSpawned && boss);
    if (bossMode) {
      wave = remaining > 0.05 ? `KAPTAN · Kalan ${mmss(remaining)}` : 'KAPTAN’I PÜSKÜRT!';
    } else if (remaining > 0.02) {
      const count = state.enemies.filter((e) => !e.dead).length;
      wave = `Kalan ${mmss(remaining)} · ${count} gölge`;
    } else {
      wave = 'Şafak sürüyor…';
    }
    const waveKey = wave + '|' + bossMode;
    if (ui.waveKey !== waveKey || ui.waveBoss !== bossMode) {
      ui.waveKey = waveKey; ui.waveBoss = bossMode;
      dom.waveInfo.textContent = wave;
      dom.waveInfo.classList.toggle('is-boss', bossMode);
    }

    if (boss) {
      const bp = clamp(boss.hp / boss.maxHp, 0, 1);
      const key = Math.round(bp * 1000) + '|' + boss.id;
      if (ui.bossKey !== key) {
        ui.bossKey = key;
        dom.bossHud.hidden = false;
        dom.bossFill.style.width = (bp * 100).toFixed(1) + '%';
        dom.bossHpText.textContent = '%' + Math.ceil(bp * 100);
      }
    } else if (!dom.bossHud.hidden) {
      dom.bossHud.hidden = true;
      ui.bossKey = '';
    }

    let warnOn = false, warnKey = '';
    if (state.phase === 'playing') {
      if (state.light <= 0) { warnOn = true; warnKey = 'blackout|Karanlık içeri sızıyor — fitili körükle!'; }
      else if (frac <= 0.25) { warnOn = true; warnKey = 'low|Işık tükeniyor — fitili körükle'; }
    }
    if (ui.warnOn !== warnOn || ui.warnKey !== warnKey) {
      ui.warnOn = warnOn; ui.warnKey = warnKey;
      dom.warning.classList.toggle('show', warnOn);
      dom.warning.classList.toggle('is-blackout', warnOn && state.light <= 0);
      dom.warningText.textContent = warnKey ? warnKey.split('|')[1] : '';
    }

    const clock = gameClock();
    if (ui.clock !== clock) { ui.clock = clock; dom.journalClock.textContent = clock; }

    const vig = Math.round(clamp(state.hurtFlash, 0, 1) * 100) / 100;
    if (ui.vignette !== vig) { ui.vignette = vig; dom.damageVignette.style.opacity = String(vig); }
  }

  // ------------------------------------------------------------------------
  // Çizim yardımcıları
  // ------------------------------------------------------------------------
  function softEllipse(ctx, x, y, rx, ry, rgb, alpha) {
    if (alpha <= 0.002 || rx <= 0 || ry <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, `rgba(${rgb},${alpha})`);
    g.addColorStop(0.55, `rgba(${rgb},${alpha * 0.52})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function glowDot(ctx, x, y, r, color, alpha = 1) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (ctx.globalAlpha !== 1) ctx.globalAlpha = ctx.globalAlpha * alpha; else ctx.globalAlpha = alpha;
    const rr = r * 3.4;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rr);
    g.addColorStop(0, 'rgba(255,255,255,.98)');
    g.addColorStop(0.24, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, rr, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function limb(ctx, pts, w, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i];
      if (p.length === 4) ctx.quadraticCurveTo(p[0], p[1], p[2], p[3]);
      else ctx.lineTo(p[0], p[1]);
    }
    ctx.stroke();
  }

  // ------------------------------------------------------------------------
  // Arka plan: gökyüzü, pencere, deniz, zemin, huzmeler
  // ------------------------------------------------------------------------
  function drawBackdrop(ctx, L, t, bright) {
    const W = L.W, H = L.H, cx = L.cx, cy = L.cy;
    const bg = ctx.createLinearGradient(0, -80, 0, H + 80);
    bg.addColorStop(0, '#06141a');
    bg.addColorStop(0.42, '#071113');
    bg.addColorStop(1, '#020607');
    ctx.fillStyle = bg;
    ctx.fillRect(-90, -90, W + 180, H + 180);

    // Fenerin duvardaki sıcak yansıması
    softEllipse(ctx, cx, cy - 10, L.winR * 2.35, L.winR * 1.85, '226,136,64', 0.17 * bright + state.lampPulse * 0.025);
    softEllipse(ctx, cx, cy + L.orbitRy * 0.95, L.orbitRx * 1.25, L.orbitRy * 0.62, '212,132,66', 0.1 * bright);

    // Duvar panelleri (pencerenin dışında kalan kısımlar)
    ctx.save();
    ctx.lineWidth = 1;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const x = cx + side * (L.winR + 30 * L.s + i * 104 * L.s);
        if (x < -40 || x > W + 40) continue;
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, 'rgba(160,180,168,.09)');
        grad.addColorStop(0.55, 'rgba(160,180,168,.03)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.strokeStyle = grad;
        ctx.beginPath();
        ctx.moveTo(x, -20);
        ctx.lineTo(x + side * 10 * L.s, H + 20);
        ctx.stroke();
      }
    }
    ctx.restore();

    drawWindow(ctx, L, t, bright);
    drawFloor(ctx, L, t, bright);
    drawBeams(ctx, L, t, bright);
  }

  function drawWindow(ctx, L, t, bright) {
    const wx = L.winX, wy = L.winY, R = L.winR, s = L.s;
    ctx.save();
    ctx.beginPath(); ctx.arc(wx, wy, R, 0, TAU); ctx.clip();

    // Gece göğü
    const sky = ctx.createLinearGradient(0, wy - R, 0, wy + R);
    sky.addColorStop(0, '#041015');
    sky.addColorStop(0.42, '#0d2429');
    sky.addColorStop(0.68, '#233b3c');
    sky.addColorStop(0.82, '#44564f');
    sky.addColorStop(1, '#1b3032');
    ctx.fillStyle = sky;
    ctx.fillRect(wx - R - 2, wy - R - 2, R * 2 + 4, R * 2 + 4);

    const horizon = wy + R * 0.2;

    // Ay ve hâlesi
    const mx = wx + R * 0.36, my = wy - R * 0.46;
    const flick = state.lightning > 0 ? state.lightning : 0;
    softEllipse(ctx, mx, my, R * 0.72, R * 0.72, '174,204,190', 0.22 + flick * 0.25);
    const moonGrad = ctx.createRadialGradient(mx - R * 0.05, my - R * 0.06, R * 0.01, mx, my, R * 0.14);
    moonGrad.addColorStop(0, '#f3f0dd');
    moonGrad.addColorStop(0.7, '#cdd7c6');
    moonGrad.addColorStop(1, '#a5b9ae');
    ctx.fillStyle = moonGrad;
    ctx.beginPath(); ctx.arc(mx, my, R * 0.125, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(125,148,139,.42)';
    ctx.beginPath(); ctx.arc(mx - R * 0.035, my - R * 0.025, R * 0.026, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + R * 0.03, my + R * 0.035, R * 0.036, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + R * 0.045, my - R * 0.04, R * 0.015, 0, TAU); ctx.fill();

    // Bulutlar (yavaşça sürüklenir)
    const cloudDefs = [
      { x: 0.12, y: -0.62, rx: 0.86, ry: 0.2, rgb: '7,21,26', a: 0.86, sp: 0.05, ph: 0.2 },
      { x: 0.62, y: -0.3, rx: 0.68, ry: 0.16, rgb: '12,31,36', a: 0.7, sp: 0.04, ph: 1.7 },
      { x: -0.2, y: -0.1, rx: 0.74, ry: 0.13, rgb: '23,48,51', a: 0.55, sp: 0.055, ph: 3.1 },
      { x: 0.5, y: -0.74, rx: 0.56, ry: 0.16, rgb: '18,42,46', a: 0.62, sp: 0.07, ph: 4.4 },
      { x: 0.05, y: -0.3, rx: 0.48, ry: 0.09, rgb: '58,82,80', a: 0.24, sp: 0.04, ph: 5.2 }
    ];
    const drift = Math.sin(t * 0.045) * R * 0.16;
    for (const c of cloudDefs) {
      softEllipse(ctx, wx + c.x * R + Math.sin(t * c.sp + c.ph) * R * 0.07 + drift * (c.ph > 2 ? -0.6 : 0.6), wy + c.y * R, c.rx * R, c.ry * R, c.rgb, c.a);
    }
    // bulutların ayı yalayan aydınlık kenarı
    softEllipse(ctx, mx - R * 0.04, my + R * 0.03, R * 0.5, R * 0.18, '170,196,184', 0.07 + 0.22 * flick);

    // Deniz
    ctx.save();
    ctx.beginPath(); ctx.rect(wx - R, horizon, R * 2, wy + R - horizon + 2); ctx.clip();
    const sea = ctx.createLinearGradient(0, horizon, 0, wy + R);
    sea.addColorStop(0, '#274246');
    sea.addColorStop(0.16, '#163236');
    sea.addColorStop(0.55, '#0a2125');
    sea.addColorStop(1, '#041013');
    ctx.fillStyle = sea;
    ctx.fillRect(wx - R, horizon, R * 2, R * 2);
    ctx.fillStyle = 'rgba(213,225,212,.28)';
    ctx.fillRect(wx - R, horizon - 1, R * 2, 1.4);
    // ayın suya vuran titrek yansıması
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 7; i++) {
      const yy = horizon + R * (0.035 + i * 0.058);
      const ww = R * (0.12 - i * 0.011) * (0.75 + 0.25 * Math.sin(t * 2.1 + i * 1.7));
      const off = Math.sin(t * 1.4 + i * 2.2) * R * 0.02;
      ctx.fillStyle = `rgba(226,229,208,${0.36 - i * 0.032})`;
      ctx.beginPath();
      ctx.ellipse(mx + off, yy, Math.max(1, ww), Math.max(1, 1.8 * s), 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    // dalga çizgileri
    ctx.lineWidth = Math.max(1, 1.3 * s);
    for (let row = 0; row < 6; row++) {
      const yy = horizon + R * (0.08 + row * 0.075);
      ctx.strokeStyle = `rgba(128,160,156,${0.2 - row * 0.018})`;
      ctx.beginPath();
      for (let x = -R; x <= R; x += 14 * s) {
        const px = wx + x;
        const py = yy + Math.sin(x * 0.036 + t * (0.9 + row * 0.12) + row * 1.7) * (2 + row * 0.8) * s + Math.sin(x * 0.011 - t * 0.5) * 2 * s;
        if (x === -R) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();

    // Yağmur (pencere içinde)
    ctx.strokeStyle = 'rgba(205,228,222,.3)';
    ctx.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      const bx = wx + (seeded(i + 1) * 2 - 1) * R * 1.05;
      const speed = 0.55 + seeded(i + 31) * 0.5;
      const yy = wy - R + ((seeded(i + 17) + t * speed) % 1) * R * 2;
      const len = (8 + seeded(i + 7) * 15) * s;
      const a = 0.12 + seeded(i + 41) * 0.24;
      ctx.strokeStyle = `rgba(205,228,222,${a})`;
      ctx.lineWidth = (0.8 + seeded(i + 51) * 0.9) * s;
      ctx.beginPath();
      ctx.moveTo(bx, yy);
      ctx.lineTo(bx - 2.4 * s, yy + len);
      ctx.stroke();
    }

    // Şimşek
    if (state.lightning > 0 && state.lightningBolt && state.lightningBolt.length > 1) {
      const pts = state.lightningBolt;
      const boltY = (v) => (wy - R * 0.95) + v * R * 1.1;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      for (let pass = 0; pass < 2; pass++) {
        ctx.beginPath();
        pts.forEach((p, i) => {
          const px = wx + (p[0] * 2 - 1) * R * 0.95 + (i > 0 ? Math.sin(i * 3.3) * 4 * s : 0);
          const py = boltY(p[1]);
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.strokeStyle = pass === 0 ? `rgba(200,228,230,${0.42 * state.lightning})` : `rgba(246,250,244,${0.9 * state.lightning})`;
        ctx.lineWidth = (pass === 0 ? 9 : 2.2) * s;
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(205,228,230,${0.24 * state.lightning})`;
      ctx.fillRect(wx - R, wy - R, R * 2, R * 2);
      ctx.restore();
    }
    ctx.restore(); // pencere clip bitti

    // Pencere kasnağı
    ctx.save();
    const ringGrad = ctx.createLinearGradient(0, wy - R, 0, wy + R);
    ringGrad.addColorStop(0, '#3f3a2e');
    ringGrad.addColorStop(0.35, '#2a2117');
    ringGrad.addColorStop(0.72, '#5a4124');
    ringGrad.addColorStop(1, '#1a120b');
    ctx.strokeStyle = ringGrad;
    ctx.lineWidth = 21 * s;
    ctx.beginPath(); ctx.arc(wx, wy, R + 9 * s, 0, TAU); ctx.stroke();

    ctx.strokeStyle = 'rgba(8,12,12,.92)';
    ctx.lineWidth = 7 * s;
    ctx.beginPath(); ctx.arc(wx, wy, R + 23 * s, 0, TAU); ctx.stroke();

    // iç altın bilezik
    ctx.strokeStyle = `rgba(213,168,96,${0.22 + 0.28 * bright})`;
    ctx.lineWidth = 2.2 * s;
    ctx.beginPath(); ctx.arc(wx, wy, R + 0.5 * s, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,220,156,.28)';
    ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.arc(wx, wy, R + 9 * s, Math.PI * 1.06, Math.PI * 1.6); ctx.stroke();
    ctx.beginPath(); ctx.arc(wx, wy, R + 9 * s, Math.PI * 0.14, Math.PI * 0.36); ctx.stroke();

    // çapraz kayıtlar (sadece kenarlarda)
    for (let i = 0; i < 8; i++) {
      const a = Math.PI / 8 + i * Math.PI / 4;
      const x1 = wx + Math.cos(a) * (R - 30 * s), y1 = wy + Math.sin(a) * (R - 30 * s);
      const x2 = wx + Math.cos(a) * (R + 24 * s), y2 = wy + Math.sin(a) * (R + 24 * s);
      ctx.strokeStyle = 'rgba(7,12,13,.9)';
      ctx.lineWidth = 7 * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = 'rgba(170,150,112,.2)';
      ctx.lineWidth = 1.4 * s;
      ctx.beginPath(); ctx.moveTo(x1 - 2 * s, y1 - 2 * s); ctx.lineTo(x2 - 2 * s, y2 - 2 * s); ctx.stroke();
    }
    // perçinler
    for (let i = 245; i < 245 + 20; i++) {
      const a = i * 0.32 + 0.1;
      const rx = wx + Math.cos(a) * (R + 9 * s), ry = wy + Math.sin(a) * (R + 9 * s);
      ctx.fillStyle = 'rgba(15,11,7,.9)';
      ctx.beginPath(); ctx.arc(rx, ry, 2.4 * s, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(220,178,112,.28)';
      ctx.beginPath(); ctx.arc(rx - 0.7 * s, ry - 0.7 * s, 1 * s, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawFloor(ctx, L, t, bright) {
    const W = L.W, H = L.H, cx = L.cx, cy = L.cy, s = L.s;
    const fy = cy + L.orbitRy * 0.72;
    const fg = ctx.createLinearGradient(0, fy - 50, 0, H);
    fg.addColorStop(0, 'rgba(4,9,10,0)');
    fg.addColorStop(0.3, 'rgba(4,10,11,.8)');
    fg.addColorStop(1, '#020607');
    ctx.fillStyle = fg;
    ctx.fillRect(-90, fy - 50, W + 180, H - fy + 130);

    // Kandilin zemindeki sıcak ışık havuzu
    ctx.save();
    ctx.translate(cx, cy + 150 * s);
    ctx.scale(1, 0.34);
    const pool = ctx.createRadialGradient(0, 0, 10, 0, 0, 330 * s);
    pool.addColorStop(0, `rgba(255,182,88,${0.34 * bright + state.lampPulse * 0.04})`);
    pool.addColorStop(0.42, `rgba(210,122,52,${0.14 * bright})`);
    pool.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pool;
    ctx.beginPath(); ctx.arc(0, 0, 330 * s, 0, TAU); ctx.fill();
    ctx.restore();

    // Zemin tahtaları (perspektif çizgileri)
    ctx.save();
    ctx.beginPath(); ctx.rect(0, fy + 4, W, H - fy); ctx.clip();
    ctx.lineWidth = 1;
    for (let i = -10; i <= 10; i++) {
      const xb = cx + i * 130 * s;
      const xt = cx + i * 22 * s;
      const grad = ctx.createLinearGradient(0, fy, 0, H);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.35, 'rgba(2,6,7,.5)');
      grad.addColorStop(1, 'rgba(0,0,0,.3)');
      ctx.strokeStyle = grad;
      ctx.beginPath(); ctx.moveTo(xt, fy); ctx.lineTo(xb, H); ctx.stroke();
    }
    ctx.restore();

    // Islak zemin yansımaları
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.strokeStyle = `rgba(255,190,105,${0.1 * bright})`;
    ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.ellipse(cx, cy + 168 * s, 112 * s, 17 * s, 0, Math.PI * 0.08, Math.PI * 0.92); ctx.stroke();
    ctx.strokeStyle = `rgba(255,205,135,${0.07 * bright})`;
    ctx.beginPath(); ctx.ellipse(cx, cy + 186 * s, 152 * s, 20 * s, 0, Math.PI * 0.14, Math.PI * 0.86); ctx.stroke();
    ctx.restore();
  }

  function drawBeams(ctx, L, t, bright) {
    const fp = flamePoint(), cx = L.cx, cy = L.cy;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let k = 0; k < 2; k++) {
      const a = state.beamAngle + k * Math.PI;
      const half = 0.105 + 0.02 * bright;
      const far = Math.max(L.W, L.H) * 1.55;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a - half) * far, cy + Math.sin(a - half) * far);
      ctx.lineTo(cx + Math.cos(a + half) * far, cy + Math.sin(a + half) * far);
      ctx.closePath();
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 680 * L.s);
      g.addColorStop(0, `rgba(255,218,155,${0.2 * bright})`);
      g.addColorStop(0.42, `rgba(255,196,120,${0.06 * bright})`);
      g.addColorStop(1, 'rgba(255,196,120,0)');
      ctx.fillStyle = g;
      ctx.fill();
      // ince iç hüzme
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a - half * 0.32) * far, cy + Math.sin(a - half * 0.32) * far);
      ctx.lineTo(cx + Math.cos(a + half * 0.32) * far, cy + Math.sin(a + half * 0.32) * far);
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.globalAlpha = 0.45;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  // ------------------------------------------------------------------------
  // Fener (Fresnel lambası)
  // ------------------------------------------------------------------------
  function drawLamp(ctx, L, t, bright) {
    const cx = L.cx, cy = L.cy, s = L.s;
    const pulse = state.lampPulse;

    // 1) Kaide + cam gövde
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(s, s);
    ctx.globalAlpha = 0.62 + 0.38 * bright;

    // kaide gölgesi
    softEllipse(ctx, 0, 166, 118, 30, '0,0,0', 0.6);
    const brass = ctx.createLinearGradient(-58, 0, 58, 0);
    brass.addColorStop(0, '#1a1009'); brass.addColorStop(0.26, '#65411d'); brass.addColorStop(0.5, '#c18a44');
    brass.addColorStop(0.72, '#6b4720'); brass.addColorStop(1, '#160e08');

    // taban katmanları
    ctx.fillStyle = '#0d0906';
    ctx.beginPath(); ctx.ellipse(0, 163, 88, 17, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(170,124,66,.35)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(0, 163, 88, 17, 0, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#24170d';
    ctx.beginPath(); ctx.ellipse(0, 154, 70, 13, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = brass;
    ctx.beginPath(); ctx.ellipse(0, 146, 54, 10, 0, 0, TAU); ctx.fill();

    // baluster gövde
    ctx.fillStyle = brass;
    ctx.beginPath();
    ctx.moveTo(-22, 94); ctx.bezierCurveTo(-30, 108, -30, 130, -42, 142);
    ctx.lineTo(42, 142); ctx.bezierCurveTo(30, 130, 30, 108, 22, 94);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(38,24,12,.85)'; ctx.lineWidth = 2.4;
    for (const [yy, rx] of [[103, 31], [114, 34], [124, 31], [136, 42], [146, 54]]) {
      ctx.fillStyle = '#1d130b';
      ctx.beginPath(); ctx.ellipse(0, yy, rx + 2, 7.5, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = brass;
      ctx.beginPath(); ctx.ellipse(0, yy - 2.2, rx, 6.2, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,214,148,.33)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(0, yy - 2.2, rx, 6.2, 0, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
    }
    // gövde üzerinde ince altın çizgi
    ctx.strokeStyle = 'rgba(255,214,148,.22)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-8, 100); ctx.quadraticCurveTo(-15, 122, -24, 140); ctx.stroke();

    // cam küre içi
    ctx.save();
    ctx.beginPath(); ctx.arc(0, -8, 86, 0, TAU); ctx.clip();
    const gg = ctx.createRadialGradient(0, -16, 4, 0, -8, 88);
    gg.addColorStop(0, `rgba(255,240,202,${0.5 * bright + 0.15})`);
    gg.addColorStop(0.34, `rgba(255,195,108,${0.3 * bright + 0.08})`);
    gg.addColorStop(0.74, `rgba(184,108,48,${0.14 * bright + 0.05})`);
    gg.addColorStop(1, 'rgba(6,12,12,.62)');
    ctx.fillStyle = gg;
    ctx.beginPath(); ctx.arc(0, -8, 86, 0, TAU); ctx.fill();

    // Fresnel halkaları (dört yönde kesintili yaylar)
    const radii = [27, 41, 55, 69, 82];
    const segs = [[0.28, 1.03], [2.11, 2.87], [3.41, 4.17], [5.25, 6.0]];
    for (let ri = 0; ri < radii.length; ri++) {
      const r = radii[ri];
      ctx.lineWidth = ri === 2 ? 2.3 : 1.4;
      ctx.strokeStyle = `rgba(255,240,204,${0.1 + 0.32 * bright})`;
      for (const seg of segs) {
        ctx.beginPath(); ctx.arc(0, -8, r, seg[0], seg[1]); ctx.stroke();
      }
    }
    // cam üstünde çapraz ince parlama
    ctx.strokeStyle = `rgba(255,250,235,${0.2 * bright})`;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, -8, 73, Math.PI * 1.08, Math.PI * 1.3); ctx.stroke();
    ctx.restore();
    ctx.restore();

    // 2) Alev (additive, parlaklıktan bağımsız)
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(s, s);
    const glow = clamp(bright * (0.94 + 0.06 * Math.sin(t * 11.3)) + pulse * 0.15, 0.15, 1.35);
    const fscale = (0.7 + 0.34 * clamp(bright, 0, 1)) * (1 + pulse * 0.15 + Math.sin(t * 9.2) * 0.015);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    let fg = ctx.createRadialGradient(0, -8, 0, 0, -8, 62 * fscale);
    fg.addColorStop(0, `rgba(255,248,226,${0.95 * clamp(glow, 0, 1)})`);
    fg.addColorStop(0.2, `rgba(255,218,136,${0.7 * clamp(glow, 0, 1)})`);
    fg.addColorStop(0.52, `rgba(255,162,68,${0.27 * clamp(glow, 0, 1)})`);
    fg.addColorStop(1, 'rgba(255,140,50,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(0, -8, 62 * fscale, 0, TAU); ctx.fill();
    ctx.restore();

    const sway = Math.sin(t * 5.7) * 4.2;
    const tipY = -52 * fscale + Math.sin(t * 7.3) * 2.6;
    ctx.globalAlpha = clamp(0.68 + 0.32 * bright, 0, 1);
    ctx.beginPath();
    ctx.moveTo(0, 23 * fscale);
    ctx.bezierCurveTo(-22 * fscale, 17 * fscale, -21 * fscale, -12 * fscale, sway * 0.45, tipY);
    ctx.bezierCurveTo(21 * fscale, -14 * fscale, 23 * fscale, 15 * fscale, 0, 23 * fscale);
    ctx.closePath();
    fg = ctx.createLinearGradient(0, tipY, 0, 24 * fscale);
    fg.addColorStop(0, '#ffe09a'); fg.addColorStop(0.42, '#ffb54e'); fg.addColorStop(1, '#ff8a2c');
    ctx.fillStyle = fg; ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, 17 * fscale);
    ctx.bezierCurveTo(-10 * fscale, 13 * fscale, -9.5 * fscale, -6 * fscale, sway * 0.2, -29 * fscale);
    ctx.bezierCurveTo(9.5 * fscale, -6 * fscale, 10 * fscale, 13 * fscale, 0, 17 * fscale);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,248,228,.96)'; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 3 * fscale, 7.6 * fscale, 0, TAU); ctx.fillStyle = 'rgba(255,255,242,.92)'; ctx.fill();
    ctx.globalAlpha = 1;
    ctx.restore();

    // 3) Pirinç kafes, halka, külah ve bilezik
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(s, s);
    ctx.globalAlpha = 0.62 + 0.38 * bright;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    // yan kafes kolları
    for (const side of [-1, 1]) {
      ctx.strokeStyle = '#2a1b0e'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(side * 12, -103); ctx.bezierCurveTo(side * 76, -86, side * 96, -18, side * 68, 70); ctx.stroke();
      ctx.strokeStyle = 'rgba(224,176,104,.42)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(side * 15, -101); ctx.bezierCurveTo(side * 73, -84, side * 92, -18, side * 65, 67); ctx.stroke();
    }

    // üst külah
    ctx.fillStyle = '#1c1209';
    ctx.beginPath(); ctx.ellipse(0, -103, 48, 13, 0, 0, TAU); ctx.fill();
    const roofGrad = ctx.createLinearGradient(-44, 0, 44, 0);
    roofGrad.addColorStop(0, '#1b1109'); roofGrad.addColorStop(0.42, '#6c4821'); roofGrad.addColorStop(0.6, '#a47640'); roofGrad.addColorStop(1, '#1a1109');
    ctx.fillStyle = roofGrad;
    ctx.beginPath(); ctx.moveTo(-43, -105); ctx.quadraticCurveTo(-27, -127, 0, -132); ctx.quadraticCurveTo(27, -127, 43, -105); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(236,190,118,.38)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-42, -105); ctx.quadraticCurveTo(-27, -126, 0, -131); ctx.quadraticCurveTo(27, -126, 42, -105); ctx.stroke();
    ctx.fillStyle = '#3a2816';
    ctx.beginPath(); ctx.ellipse(0, -135, 7, 4, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#6f4b23'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -138); ctx.lineTo(0, -150); ctx.stroke();
    ctx.fillStyle = '#c69657';
    ctx.beginPath(); ctx.arc(0, -151.5, 3.3, 0, TAU); ctx.fill();

    // alt bilezik
    ctx.fillStyle = '#1a1009';
    ctx.beginPath(); ctx.ellipse(0, 86, 47, 12, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = brass;
    ctx.beginPath(); ctx.moveTo(-47, 84); ctx.quadraticCurveTo(0, 104, 47, 84); ctx.lineTo(53, 97); ctx.quadraticCurveTo(0, 117, -53, 97); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,148,.27)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-49, 88); ctx.quadraticCurveTo(0, 107, 49, 88); ctx.stroke();

    // ana pirinç halka
    ctx.strokeStyle = brass; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.arc(0, -8, 94, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(8,12,12,.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -8, 100, 0, TAU); ctx.stroke();

    // halka üzerindeki sıcak yansıma yayları
    ctx.strokeStyle = `rgba(255,224,164,${0.3 + 0.35 * bright})`; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, -8, 91, Math.PI * 1.04, Math.PI * 1.62); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -8, 91, Math.PI * 0.12, Math.PI * 0.38); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,224,164,.2)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, -8, 97, Math.PI * 1.2, Math.PI * 1.72); ctx.stroke();

    // perçinler
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12 + 0.26;
      const rx = Math.cos(a) * 94, ry = -8 + Math.sin(a) * 94;
      ctx.fillStyle = '#2a1b0e';
      ctx.beginPath(); ctx.arc(rx, ry, 2.9, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,214,148,.45)';
      ctx.beginPath(); ctx.arc(rx - 0.8, ry - 0.8, 1.1, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawLampBloom(ctx, L, t, bright) {
    const cx = L.cx, cy = L.cy, s = L.s, fp = flamePoint();
    const glow = clamp(0.35 + 0.65 * bright + state.lampPulse * 0.25, 0, 1.5);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const R = Math.max(L.W, L.H) * 0.9;
    const g = ctx.createRadialGradient(fp.x, fp.y, 8 * s, fp.x, fp.y, R);
    g.addColorStop(0, `rgba(255,226,162,${0.2 * glow})`);
    g.addColorStop(0.16, `rgba(255,186,98,${0.11 * glow})`);
    g.addColorStop(0.45, `rgba(224,126,52,${0.04 * glow})`);
    g.addColorStop(1, 'rgba(224,126,52,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-80, -80, L.W + 160, L.H + 160);

    // süzülen kıvılcımlar
    for (let i = 0; i < 14; i++) {
      const ph = (t * (0.045 + (i % 4) * 0.012) + seeded(i + 90)) % 1;
      const baseX = cx + Math.sin(i * 7.3 + t * 0.45) * L.orbitRx * (0.6 + seeded(i + 3) * 0.5) + Math.sin(t * 0.8 + i) * 14;
      const x = baseX + Math.sin(ph * 5 + i) * 18 * s;
      const y = cy + L.orbitRy * 0.55 - ph * L.orbitRy * 1.75;
      const a = Math.sin(ph * Math.PI) * (0.28 + 0.36 * glow) * (0.5 + seeded(i + 12) * 0.5);
      const r = (1 + seeded(i + 23) * 1.9) * s;
      ctx.fillStyle = `rgba(255,206,130,${clamp(a, 0, 0.8)})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  // ------------------------------------------------------------------------
  // Gölge çizimleri
  // ------------------------------------------------------------------------
  function drawDrowned(ctx, o) {
    const { fill, rim, t, seed } = o;
    const sway = Math.sin(t * 1.5 + seed * 8) * 0.04;
    ctx.save();
    ctx.rotate(sway);
    ctx.fillStyle = fill; ctx.strokeStyle = fill; ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    limb(ctx, [[-17, -36], [-36, -18, -39, 8], [-35, 26]], 9, fill);
    limb(ctx, [[-35, 26], [-43, 34]], 2.6, fill); limb(ctx, [[-35, 26], [-37, 39]], 2.4, fill); limb(ctx, [[-35, 26], [-29, 35]], 2.4, fill);
    limb(ctx, [[16, -36], [34, -22, 37, 2], [33, 18]], 9, fill);
    limb(ctx, [[33, 18], [42, 25]], 2.6, fill); limb(ctx, [[33, 18], [35, 30]], 2.4, fill); limb(ctx, [[33, 18], [28, 27]], 2.4, fill);

    ctx.beginPath();
    ctx.moveTo(-17, -42);
    ctx.quadraticCurveTo(-27, -20, -25, 8);
    ctx.lineTo(-31, 46); ctx.lineTo(-20, 39); ctx.lineTo(-12, 51); ctx.lineTo(-2, 41);
    ctx.lineTo(8, 53); ctx.lineTo(17, 41); ctx.lineTo(27, 47);
    ctx.quadraticCurveTo(27, 0, 17, -42);
    ctx.quadraticCurveTo(0, -48, -17, -42);
    ctx.closePath(); ctx.fill();

    limb(ctx, [[-14, 12], [-21, 30, -18, 43]], 3.2, fill);
    limb(ctx, [[6, 8], [12, 24, 8, 39]], 3, fill);

    ctx.save();
    ctx.translate(-2, -61); ctx.rotate(-0.22 + sway * 1.6);
    ctx.beginPath(); ctx.ellipse(0, 0, 13.5, 17.5, 0, 0, TAU); ctx.fill();
    ctx.restore();

    ctx.strokeStyle = rim; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-17, -41); ctx.quadraticCurveTo(-27, -20, -25, 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18, -40); ctx.quadraticCurveTo(27, 0, 27, 45); ctx.stroke();
    ctx.beginPath(); ctx.arc(-2, -61, 13.5, Math.PI * 0.95, Math.PI * 1.72); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-38, -12); ctx.quadraticCurveTo(-42, 8, -36, 24); ctx.stroke();
    ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-5, -53); ctx.quadraticCurveTo(-2, -51, 1, -53); ctx.stroke();

    glowDot(ctx, -8, -64, 2.0, o.glow, 0.95);
    glowDot(ctx, 3, -63, 1.6, o.glow, 0.82);
    ctx.restore();
  }

  function drawCrawler(ctx, o) {
    const { fill, rim, t, seed } = o;
    const s1 = Math.sin(t * 5 + seed * 9), s2 = Math.cos(t * 4.4 + seed * 6);
    ctx.fillStyle = fill; ctx.strokeStyle = fill; ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    // arka bacaklar
    limb(ctx, [[-14, 8], [-36, 20 + s1 * 3, -54, 40]], 7, fill);
    limb(ctx, [[-54, 40], [-68, 44 + s1 * 2]], 4, fill);
    limb(ctx, [[-54, 40], [-60, 49]], 3, fill);
    limb(ctx, [[14, 8], [36, 20 - s1 * 3, 54, 40]], 7, fill);
    limb(ctx, [[54, 40], [68, 44 - s1 * 2]], 4, fill);
    limb(ctx, [[54, 40], [60, 49]], 3, fill);

    // uzun ön kollar
    limb(ctx, [[-16, -4], [-42, 6 + s2 * 4, -64, 26]], 8, fill);
    limb(ctx, [[-64, 26], [-84, 31 + s2 * 3]], 5, fill);
    limb(ctx, [[-84, 31], [-92, 38]], 3, fill); limb(ctx, [[-84, 31], [-86, 42]], 3, fill); limb(ctx, [[-84, 31], [-78, 40]], 3, fill);
    limb(ctx, [[16, -4], [42, 6 - s2 * 4, 64, 26]], 8, fill);
    limb(ctx, [[64, 26], [84, 31 - s2 * 3]], 5, fill);
    limb(ctx, [[84, 31], [92, 38]], 3, fill); limb(ctx, [[84, 31], [86, 42]], 3, fill); limb(ctx, [[84, 31], [78, 40]], 3, fill);

    // gövde
    ctx.beginPath(); ctx.ellipse(0, 8, 25, 20, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-10, -4, 10, 8, -0.4, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(10, -3, 9, 7, 0.4, 0, TAU); ctx.fill();

    // kafa ve çene
    ctx.beginPath(); ctx.ellipse(0, -21, 16, 13.5, 0, 0, TAU); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-12, -14); ctx.lineTo(-8, -4); ctx.lineTo(-3, -12); ctx.lineTo(2, -3); ctx.lineTo(7, -12); ctx.lineTo(12, -5); ctx.lineTo(12, -16);
    ctx.closePath(); ctx.fill();

    ctx.strokeStyle = rim; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 8, 25, 20, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -21, 16, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-58, 22); ctx.lineTo(-70, 29); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(58, 22); ctx.lineTo(70, 29); ctx.stroke();

    glowDot(ctx, -10, -25, 1.5, o.glow, 0.95);
    glowDot(ctx, -3.5, -28, 1.25, o.glow, 0.8);
    glowDot(ctx, 4, -28, 1.25, o.glow, 0.8);
    glowDot(ctx, 10.5, -25, 1.5, o.glow, 0.95);
  }

  function drawWhisperer(ctx, o) {
    const { fill, rim, t, seed } = o;
    const sway = Math.sin(t * 1.3 + seed * 8);
    ctx.fillStyle = fill; ctx.strokeStyle = fill; ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    // yükselen kollar
    limb(ctx, [[-13, -36], [-34, -46, -46, -68 + sway * 3]], 7, fill);
    limb(ctx, [[-46, -68 + sway * 3], [-52, -86 + sway * 3]], 3, fill);
    limb(ctx, [[-46, -68], [-43, -91]], 2.6, fill);
    limb(ctx, [[-46, -68], [-59, -78]], 2.6, fill);
    limb(ctx, [[13, -36], [34, -46, 46, -68 - sway * 3]], 7, fill);
    limb(ctx, [[46, -68 - sway * 3], [52, -86 - sway * 3]], 3, fill);
    limb(ctx, [[46, -68], [43, -91]], 2.6, fill);
    limb(ctx, [[46, -68], [59, -78]], 2.6, fill);

    // elbise
    ctx.beginPath();
    ctx.moveTo(-11, -43);
    ctx.quadraticCurveTo(-24, -22, -27, 2);
    ctx.quadraticCurveTo(-36, 32, -34, 50);
    ctx.quadraticCurveTo(-22, 44, -14, 53);
    ctx.quadraticCurveTo(-4, 45, 5, 54);
    ctx.quadraticCurveTo(16, 44, 25, 52);
    ctx.quadraticCurveTo(36, 32, 27, 2);
    ctx.quadraticCurveTo(24, -22, 11, -43);
    ctx.closePath(); ctx.fill();
    limb(ctx, [[-24, 36], [-37, 44 + sway * 2]], 3, fill);
    limb(ctx, [[18, 38], [34, 46 - sway * 2]], 3, fill);

    // boyun
    ctx.fillRect(-4, -55, 8, 15);

    // kafa
    ctx.save();
    ctx.translate(0, -65); ctx.rotate(sway * 0.06);
    ctx.beginPath(); ctx.ellipse(0, 0, 12.5, 19, 0, 0, TAU); ctx.fill();
    // parlayan ağız
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const mg = ctx.createRadialGradient(0, 7, 0, 0, 7, 15);
    mg.addColorStop(0, 'rgba(255,255,255,.55)');
    mg.addColorStop(0.3, o.glow);
    mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.ellipse(0, 7, 7, 12, 0, 0, TAU); ctx.fill();
    ctx.restore();
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.ellipse(0, 7, 3.4, 8, 0, 0, TAU); ctx.fill();
    ctx.restore();

    // dış çizgiler
    ctx.strokeStyle = rim; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-11, -42); ctx.quadraticCurveTo(-24, -22, -27, 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, -42); ctx.quadraticCurveTo(24, -22, 27, 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -65, 12.5, Math.PI * 0.92, Math.PI * 1.68); ctx.stroke();

    glowDot(ctx, -4.6, -69, 1.3, o.glow, 0.92);
    glowDot(ctx, 4.6, -69, 1.3, o.glow, 0.92);

    // fısıltı halkaları
    ctx.save();
    ctx.strokeStyle = o.glow; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const rr = 25 + i * 9 + Math.sin(t * 2 + i) * 2;
      const dir = i % 2 ? -1 : 1;
      const start = t * 0.8 * dir + i * 1.8;
      ctx.globalAlpha = 0.16 + 0.12 * Math.sin(t * 3 + i * 1.3 + seed * 10);
      ctx.beginPath(); ctx.arc(0, -63, rr, start, start + 1.45); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -63, rr, start + Math.PI, start + Math.PI + 1.45); ctx.stroke();
    }
    ctx.restore();
  }

  function drawSailor(ctx, o) {
    const { fill, rim, t, glint, seed } = o;
    const glintColor = glint;
    const sway = Math.sin(t * 1.1 + seed * 8) * 0.025;
    ctx.save();
    ctx.rotate(sway);
    ctx.fillStyle = fill; ctx.strokeStyle = fill; ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    // bacaklar / çizmeler
    limb(ctx, [[-18, 40], [-20, 60]], 15, fill);
    limb(ctx, [[18, 40], [22, 60]], 15, fill);
    limb(ctx, [[-30, 63], [-8, 63]], 9, fill);
    limb(ctx, [[12, 63], [34, 63]], 9, fill);

    // palto
    ctx.beginPath();
    ctx.moveTo(-36, -40);
    ctx.quadraticCurveTo(-52, -10, -47, 48);
    ctx.lineTo(-18, 52); ctx.lineTo(0, 46); ctx.lineTo(20, 52); ctx.lineTo(47, 48);
    ctx.quadraticCurveTo(52, -10, 36, -40);
    ctx.quadraticCurveTo(0, -56, -36, -40);
    ctx.closePath(); ctx.fill();

    // sol kol
    limb(ctx, [[-32, -32], [-52, -8, -54, 20]], 13, fill);
    limb(ctx, [[-54, 20], [-52, 34]], 9, fill);
    limb(ctx, [[-52, 34], [-60, 44]], 3.5, fill); limb(ctx, [[-52, 34], [-48, 46]], 3.5, fill); limb(ctx, [[-52, 34], [-42, 42]], 3, fill);

    // sağ kol + kanca
    limb(ctx, [[32, -32], [52, -14, 58, 8]], 13, fill);
    ctx.strokeStyle = fill; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(58, 16, 12, -1.1, 3.3); ctx.stroke();

    // kafa
    ctx.beginPath(); ctx.ellipse(0, -60, 18, 19, 0, 0, TAU); ctx.fill();
    // sakal
    ctx.beginPath();
    ctx.moveTo(-16, -52); ctx.quadraticCurveTo(-23, -12, -8, 7); ctx.quadraticCurveTo(-2, -4, 2, 9);
    ctx.quadraticCurveTo(8, -2, 12, 6); ctx.quadraticCurveTo(22, -18, 16, -52);
    ctx.closePath(); ctx.fill();
    // kasket
    ctx.beginPath(); ctx.ellipse(0, -73, 27, 7, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-19, -74); ctx.lineTo(-16, -91); ctx.quadraticCurveTo(0, -96, 16, -91); ctx.lineTo(19, -74); ctx.closePath(); ctx.fill();

    // dış çizgiler
    ctx.strokeStyle = rim; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-35, -40); ctx.quadraticCurveTo(-51, -10, -47, 40); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(36, -40); ctx.quadraticCurveTo(51, -10, 47, 40); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-17, -73); ctx.lineTo(-15, -90); ctx.quadraticCurveTo(0, -95, 15, -90); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-36, -40); ctx.quadraticCurveTo(0, -55, 36, -40); ctx.stroke();
    ctx.save();
    ctx.strokeStyle = rim; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(58, 16, 12, -1.1, 3.3); ctx.stroke();
    ctx.restore();

    // gözler: içi boş parlak yarıklar
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = glintColor; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-10, -62); ctx.lineTo(-3, -62); ctx.moveTo(4, -62); ctx.lineTo(11, -62); ctx.stroke();
    glowDot(ctx, -6.5, -62, 1.0, glintColor, 0.85);
    glowDot(ctx, 7.5, -62, 1.0, glintColor, 0.85);
    ctx.restore();
    ctx.restore();
  }

  function drawTwin(ctx, o) {
    const { fill, rim, t, seed } = o;
    const sway = Math.sin(t * 1.2 + seed * 8) * 0.03;
    ctx.save();
    ctx.rotate(sway * 0.5);
    ctx.fillStyle = fill; ctx.strokeStyle = fill; ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    // dış kollar
    limb(ctx, [[-15, -34], [-33, -16, -37, 10]], 6.5, fill);
    limb(ctx, [[-37, 10], [-35, 27]], 4.5, fill); limb(ctx, [[-35, 27], [-41, 35]], 2.2, fill); limb(ctx, [[-35, 27], [-31, 36]], 2.2, fill);
    limb(ctx, [[15, -34], [33, -16, 37, 10]], 6.5, fill);
    limb(ctx, [[37, 10], [35, 27]], 4.5, fill); limb(ctx, [[35, 27], [41, 35]], 2.2, fill); limb(ctx, [[35, 27], [31, 36]], 2.2, fill);
    // birleşen iç kollar
    limb(ctx, [[-9, -31], [-18, -9, 0, 2]], 5.5, fill);
    limb(ctx, [[9, -31], [18, -9, 0, 2]], 5.5, fill);

    // elbise
    ctx.beginPath();
    ctx.moveTo(-15, -40); ctx.quadraticCurveTo(-23, -10, -25, 42);
    ctx.quadraticCurveTo(-15, 48, -7, 43); ctx.quadraticCurveTo(0, 50, 8, 43);
    ctx.quadraticCurveTo(16, 48, 25, 42); ctx.quadraticCurveTo(23, -10, 15, -40);
    ctx.closePath(); ctx.fill();

    // uzun saçlar
    ctx.beginPath(); ctx.moveTo(-24, -62); ctx.quadraticCurveTo(-42, -30, -33, 27); ctx.quadraticCurveTo(-27, 35, -22, 24); ctx.quadraticCurveTo(-30, -12, -13, -48); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(24, -62); ctx.quadraticCurveTo(42, -30, 33, 27); ctx.quadraticCurveTo(27, 35, 22, 24); ctx.quadraticCurveTo(30, -12, 13, -48); ctx.closePath(); ctx.fill();

    // iki kafa
    ctx.beginPath(); ctx.ellipse(-12, -54, 12.5, 15.5, -0.08, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(12, -54, 12.5, 15.5, 0.08, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -40, 16, 10, 0, 0, TAU); ctx.fill();

    // dış çizgiler
    ctx.strokeStyle = rim; ctx.lineWidth = 1.9;
    ctx.beginPath(); ctx.arc(-12, -54, 12.5, Math.PI * 0.85, Math.PI * 1.7); ctx.stroke();
    ctx.beginPath(); ctx.arc(12, -54, 12.5, Math.PI * 1.3, Math.PI * 2.15); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-39, -24); ctx.quadraticCurveTo(-42, -4, -33, 24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(39, -24); ctx.quadraticCurveTo(42, -4, 33, 24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-16, -12); ctx.quadraticCurveTo(-23, 10, -25, 40); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, -12); ctx.quadraticCurveTo(23, 10, 25, 40); ctx.stroke();

    glowDot(ctx, -17.5, -57, 1.3, o.glow, 0.92);
    glowDot(ctx, -8, -57, 1.2, o.glow, 0.82);
    glowDot(ctx, 8, -57, 1.2, o.glow, 0.82);
    glowDot(ctx, 17.5, -57, 1.3, o.glow, 0.92);
    ctx.restore();
  }

  function drawCaptain(ctx, o) {
    const { fill, rim, t, seed } = o;
    const sway = Math.sin(t * 0.9 + seed * 4) * 0.022;
    ctx.save();
    ctx.rotate(sway);
    ctx.fillStyle = fill; ctx.strokeStyle = fill; ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    // yırtık palto
    ctx.beginPath();
    ctx.moveTo(-36, -70);
    ctx.quadraticCurveTo(-60, -36, -68, 30);
    ctx.quadraticCurveTo(-84, 70, -74, 96);
    ctx.quadraticCurveTo(-58, 82, -46, 98);
    ctx.quadraticCurveTo(-30, 84, -18, 100);
    ctx.quadraticCurveTo(-2, 86, 10, 100);
    ctx.quadraticCurveTo(26, 84, 40, 98);
    ctx.quadraticCurveTo(56, 82, 72, 96);
    ctx.quadraticCurveTo(84, 62, 66, 26);
    ctx.quadraticCurveTo(60, -36, 36, -70);
    ctx.quadraticCurveTo(0, -90, -36, -70);
    ctx.closePath(); ctx.fill();

    // omuz dikenleri
    ctx.beginPath(); ctx.moveTo(-40, -66); ctx.lineTo(-64, -88); ctx.lineTo(-54, -58); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-60, -54); ctx.lineTo(-88, -63); ctx.lineTo(-64, -42); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(40, -66); ctx.lineTo(64, -88); ctx.lineTo(54, -58); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(60, -54); ctx.lineTo(88, -63); ctx.lineTo(64, -42); ctx.closePath(); ctx.fill();

    // sol kol + pençe
    limb(ctx, [[-48, -46], [-80, -22, -92, 16]], 18, fill);
    limb(ctx, [[-92, 16], [-88, 46]], 12, fill);
    limb(ctx, [[-88, 46], [-102, 58]], 4.5, fill); limb(ctx, [[-88, 46], [-88, 63]], 4.5, fill); limb(ctx, [[-88, 46], [-75, 58]], 4.5, fill);

    // sağ kol
    limb(ctx, [[48, -46], [80, -24, 88, 8]], 18, fill);
    limb(ctx, [[88, 8], [92, 34]], 12, fill);

    // çapa
    limb(ctx, [[104, -128], [84, 74]], 8, fill);
    limb(ctx, [[78, -106], [128, -94]], 7, fill);
    ctx.strokeStyle = fill; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(88, -128, 9, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(58, 52); ctx.quadraticCurveTo(78, 98, 132, 56); ctx.stroke();
    limb(ctx, [[58, 52], [46, 74]], 6, fill); limb(ctx, [[58, 52], [72, 72]], 6, fill);
    limb(ctx, [[132, 56], [140, 76]], 6, fill); limb(ctx, [[132, 56], [122, 74]], 6, fill);

    // kafa
    ctx.beginPath(); ctx.ellipse(0, -96, 25, 26, 0, 0, TAU); ctx.fill();
    // sakal / dokunaçlar
    limb(ctx, [[-16, -84], [-26, -58, -14, -34]], 8, fill);
    limb(ctx, [[0, -80], [8, -50, -2, -28]], 9, fill);
    limb(ctx, [[16, -84], [28, -60, 16, -38]], 8, fill);

    // kaptan şapkası
    ctx.beginPath();
    ctx.moveTo(-54, -112); ctx.quadraticCurveTo(-24, -126, 0, -122);
    ctx.quadraticCurveTo(24, -126, 54, -112); ctx.quadraticCurveTo(38, -102, 24, -106);
    ctx.quadraticCurveTo(0, -98, -24, -106); ctx.quadraticCurveTo(-38, -102, -54, -112);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-30, -113); ctx.quadraticCurveTo(-34, -146, 0, -148); ctx.quadraticCurveTo(34, -146, 30, -113); ctx.quadraticCurveTo(0, -106, -30, -113); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-52, -112); ctx.lineTo(-40, -138); ctx.lineTo(-26, -116); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(52, -112); ctx.lineTo(40, -138); ctx.lineTo(26, -116); ctx.closePath(); ctx.fill();

    // dış çizgiler
    ctx.strokeStyle = rim; ctx.lineWidth = 2.7;
    ctx.beginPath(); ctx.moveTo(-37, -68); ctx.quadraticCurveTo(-59, -36, -67, 28); ctx.quadraticCurveTo(-80, 62, -74, 92); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(38, -68); ctx.quadraticCurveTo(59, -36, 66, 26); ctx.quadraticCurveTo(80, 62, 72, 92); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-30, -113); ctx.quadraticCurveTo(-33, -145, 0, -147); ctx.quadraticCurveTo(33, -145, 30, -113); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-52, -112); ctx.lineTo(-40, -137); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(52, -112); ctx.lineTo(40, -137); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-18, -84); ctx.quadraticCurveTo(-25, -61, -15, -37); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18, -84); ctx.quadraticCurveTo(25, -61, 15, -39); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-40, -66); ctx.lineTo(-62, -86); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(40, -66); ctx.lineTo(62, -86); ctx.stroke();

    ctx.save();
    ctx.strokeStyle = rim; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(102, -126); ctx.lineTo(82, 70); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(58, 52); ctx.quadraticCurveTo(78, 96, 130, 57); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(78, -105); ctx.lineTo(126, -94); ctx.stroke();
    ctx.restore();

    // yosun / midye benekleri
    ctx.fillStyle = rim;
    for (const d of [[-52, -46], [-44, -30], [50, -40], [42, -58], [-22, 58], [28, 62], [-10, 74]]) {
      ctx.beginPath(); ctx.arc(d[0], d[1], 2.1, 0, TAU); ctx.fill();
    }

    // gözler
    glowDot(ctx, -9, -98, 3.4, o.glow, 0.98);
    glowDot(ctx, 10, -98, 2.7, o.glow, 0.9);
    // ağız
    ctx.save();
    ctx.strokeStyle = o.glow; ctx.globalAlpha = 0.72; ctx.lineWidth = 2; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, -79); ctx.lineTo(-8, -74.5); ctx.lineTo(-2, -79); ctx.lineTo(4, -74.5); ctx.lineTo(10, -79); ctx.lineTo(15, -76);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  const ENEMY_DRAWERS = {
    drowned: drawDrowned, crawler: drawCrawler, whisperer: drawWhisperer,
    sailor: drawSailor, twin: drawTwin, captain: drawCaptain
  };

  function drawEnemy(ctx, e, t) {
    if (e.dead || !e.def) return;
    const sc = e.scale;
    const def = e.def;
    const flash = e.hitFlash > 0;
    const fill = flash ? 'rgba(255,244,220,.97)' : '#04090b';
    const rim = flash ? 'rgba(255,255,255,.16)' : rgba(def.glow, 0.44);

    // zemin gölgesi
    ctx.save();
    ctx.translate(e.x, e.y + 50 * sc);
    ctx.scale(1, 0.27);
    const sg = ctx.createRadialGradient(0, 0, 2, 0, 0, 50 * sc);
    sg.addColorStop(0, 'rgba(0,0,0,.56)');
    sg.addColorStop(0.65, 'rgba(0,0,0,.24)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(0, 0, 50 * sc, 0, TAU); ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.scale(sc, sc);
    const drawer = ENEMY_DRAWERS[e.type] || drawDrowned;
    drawer(ctx, { fill, rim, t, glow: def.glow, glint: def.glow, seed: e.seed, mini: e.mini });
    ctx.restore();
  }

  // ------------------------------------------------------------------------
  // Efekt ve ön plan çizimleri
  // ------------------------------------------------------------------------
  function drawEffects(ctx, L, t) {
    // halkalar
    for (const r of state.rings) {
      const a = clamp(r.life / r.maxLife, 0, 1);
      ctx.save();
      if (r.add) ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.pow(a, 0.8);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = Math.max(0.4, r.width * (0.4 + 0.6 * a));
      ctx.beginPath(); ctx.ellipse(r.x, r.y, Math.max(0.1, r.r), Math.max(0.1, r.r * r.squash), 0, 0, TAU); ctx.stroke();
      ctx.restore();
    }

    // duman (önce)
    for (const p of state.particles) {
      if (p.type !== 'smoke') continue;
      const k = clamp(p.life / p.maxLife, 0, 1);
      const grow = p.grow || 1.5;
      const rad = p.size * (1 + (grow - 1) * (1 - k));
      const alpha = p.alpha * Math.sin(Math.min(1, k * 1.5) * Math.PI * 0.5) * k;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
      g.addColorStop(0, `rgba(${p.color},${alpha})`);
      g.addColorStop(0.55, `rgba(${p.color},${alpha * 0.5})`);
      g.addColorStop(1, `rgba(${p.color},0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, TAU); ctx.fill();
    }

    // kıvılcım ve korlar (additive)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (const p of state.particles) {
      if (p.type === 'smoke') continue;
      const k = clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = clamp(k * 1.4, 0, 1);
      if (p.type === 'spark') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(0.6, p.size * (0.5 + 0.5 * k));
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); ctx.stroke();
      } else {
        const rad = Math.max(0.4, p.size * (0.45 + 0.55 * k));
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, rad, 0, TAU); ctx.fill();
        // korun arkasında hafif iz
        ctx.globalAlpha *= 0.35;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
        ctx.lineWidth = rad * 1.6; ctx.strokeStyle = p.color; ctx.stroke();
      }
    }
    ctx.restore();

    // hüzmeler
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const b of state.beams) {
      const k = clamp(b.life / b.maxLife, 0, 1);
      const a = Math.pow(k, 0.6);
      const dx = b.x2 - b.x1, dy = b.y2 - b.y1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const segs = 9;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      for (let i = 1; i < segs; i++) {
        const f = i / segs;
        const jag = Math.sin(b.seed + i * 2.37 + state.time * 42) * b.jag * (1 - Math.abs(f - 0.5) * 0.6);
        ctx.lineTo(b.x1 + dx * f + nx * jag, b.y1 + dy * f + ny * jag);
      }
      ctx.lineTo(b.x2, b.y2);

      // dış hâle
      ctx.strokeStyle = rgba(b.glow, 0.34 * a);
      ctx.lineWidth = (b.width + 7) * L.s;
      ctx.stroke();
      // orta parlaklık
      ctx.strokeStyle = rgba(b.glow, 0.62 * a);
      ctx.lineWidth = (b.width + 2.4) * L.s;
      ctx.stroke();
      // beyaz çekirdek
      ctx.strokeStyle = b.color;
      ctx.globalAlpha = a;
      ctx.lineWidth = b.width * L.s * 0.72;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // çarpma parlaması
      const fx = b.x2, fy = b.y2;
      const fr = (b.crit ? 52 : 38) * L.s * (0.6 + 0.6 * a);
      const fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, fr);
      fg.addColorStop(0, `rgba(255,255,244,${0.85 * a})`);
      fg.addColorStop(0.3, rgba(b.glow, 0.5 * a));
      fg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(fx, fy, fr, 0, TAU); ctx.fill();
      ctx.strokeStyle = b.color; ctx.globalAlpha = 0.6 * a; ctx.lineWidth = 1.6 * L.s;
      for (let i = 0; i < 4; i++) {
        const ang = i * Math.PI / 4 + b.seed;
        ctx.beginPath();
        ctx.moveTo(fx - Math.cos(ang) * fr * 0.85, fy - Math.sin(ang) * fr * 0.85);
        ctx.lineTo(fx + Math.cos(ang) * fr * 0.85, fy + Math.sin(ang) * fr * 0.85);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // yüzen yazılar
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const f of state.floaters) {
      const k = clamp(f.life / f.maxLife, 0, 1);
      const appear = clamp((1 - k) * 9, 0, 1);
      const alpha = Math.min(1, k * 2.2) * appear;
      const size = f.size * (0.82 + 0.18 * easeOut(appear)) * clamp(L.W / 900, 0.86, 1.1);
      ctx.globalAlpha = alpha;
      ctx.font = `${f.weight || 800} ${size}px ${f.font === 'display' ? "'Cinzel', Georgia, serif" : "'Manrope', sans-serif"}`;
      ctx.lineWidth = Math.max(2.5, size * 0.2);
      ctx.strokeStyle = 'rgba(2,6,7,.72)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
  }

  function drawFrontFog(ctx, L, t) {
    const W = L.W, H = L.H;
    softEllipse(ctx, W * 0.24 + Math.sin(t * 0.065) * 66, H * 0.93, W * 0.44, 88, '120,148,140', 0.12);
    softEllipse(ctx, W * 0.8 + Math.cos(t * 0.055) * 74, H * 0.89, W * 0.38, 78, '98,128,121', 0.1);
    softEllipse(ctx, W * 0.5 + Math.sin(t * 0.04 + 2) * 50, H * 0.075, W * 0.4, 66, '8,16,18', 0.36);
  }

  function drawVignette(ctx, L, t, bright) {
    const W = L.W, H = L.H, cx = L.cx, cy = L.cy;
    const vg = ctx.createRadialGradient(cx, cy, Math.min(W, H) * 0.27, cx, cy, Math.max(W, H) * 0.73);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(0.6, 'rgba(0,0,0,.24)');
    vg.addColorStop(1, 'rgba(1,4,5,.9)');
    ctx.fillStyle = vg;
    ctx.fillRect(-90, -90, W + 180, H + 180);

    const dark = clamp(1 - bright, 0, 1);
    if (dark > 0.01) {
      ctx.fillStyle = `rgba(1,4,7,${(dark * 0.52).toFixed(3)})`;
      ctx.fillRect(-90, -90, W + 180, H + 180);
      if (state.phase === 'playing' && state.light <= 0) {
        const a = 0.12 + 0.1 * Math.sin(t * 7);
        ctx.fillStyle = `rgba(90,10,6,${Math.max(0, a)})`;
        ctx.fillRect(-90, -90, W + 180, H + 180);
      }
    }
    if (state.hurtFlash > 0.01) {
      const hg = ctx.createRadialGradient(cx, cy, Math.min(W, H) * 0.25, cx, cy, Math.max(W, H) * 0.72);
      hg.addColorStop(0, 'rgba(150,20,10,0)');
      hg.addColorStop(0.7, `rgba(170,25,12,${0.26 * state.hurtFlash})`);
      hg.addColorStop(1, `rgba(90,6,3,${0.6 * state.hurtFlash})`);
      ctx.fillStyle = hg;
      ctx.fillRect(-90, -90, W + 180, H + 180);
    }
  }

  function drawHover(ctx, L, t) {
    if (state.phase !== 'playing') return;
    const h = state.hover;
    if (!h.active) return;
    if (h.kind === 'enemy' && h.target && !h.target.dead) {
      const e = h.target;
      const R = e.hitR * 1.1;
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(t * 0.35);
      ctx.strokeStyle = 'rgba(255,226,172,.64)';
      ctx.lineWidth = 1.8;
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2 + Math.PI / 4;
        ctx.beginPath(); ctx.arc(0, 0, R, a - 0.3, a + 0.3); ctx.stroke();
      }
      ctx.restore();
    } else if (h.kind === 'lamp') {
      const fp = flamePoint();
      const R = L.lampR * 1.06;
      ctx.save();
      ctx.translate(fp.x, fp.y);
      ctx.rotate(-t * 0.25);
      ctx.strokeStyle = 'rgba(255,228,178,.34)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        const a = i * Math.PI / 2;
        ctx.beginPath(); ctx.arc(0, 0, R, a - 0.25, a + 0.25); ctx.stroke();
      }
      ctx.restore();
    }
  }

  // ------------------------------------------------------------------------
  // Ana çizim
  // ------------------------------------------------------------------------
  function render() {
    const ctx = view.ctx;
    if (!ctx) return;
    const L = layout, W = L.W, H = L.H, t = state.time;
    const scale = view.pxW / W;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.fillStyle = '#020607';
    ctx.fillRect(0, 0, W, H);

    const frac = clamp(state.light / state.lightMax, 0, 1);
    const bright = clamp(0.16 + 0.84 * clamp(frac / 0.5, 0, 1), 0.16, 1) + (state.light > 0 ? 0 : 0);

    ctx.save();
    if (state.shake > 0.01) {
      const amp = Math.min(15, state.shake * 12) * clamp(L.s, 0.8, 1.05);
      ctx.translate(rand(-amp, amp), rand(-amp, amp));
      ctx.translate(L.cx, L.cy);
      ctx.rotate(rand(-1, 1) * 0.004 * state.shake);
      ctx.translate(-L.cx, -L.cy);
    }

    drawBackdrop(ctx, L, t, bright);
    drawLamp(ctx, L, t, bright);

    // tüm gölgeler fenere göre uzaklığa göre sıralanır (uzak önce)
    const list = state.enemies.filter((e) => !e.dead).sort((a, b) => b.r - a.r);
    for (const e of list) drawEnemy(ctx, e, t);

    drawLampBloom(ctx, L, t, bright);
    drawEffects(ctx, L, t);
    drawFrontFog(ctx, L, t);
    drawVignette(ctx, L, t, bright);
    ctx.restore();

    drawHover(ctx, L, t);
  }

  // ------------------------------------------------------------------------
  // Girdi olayları
  // ------------------------------------------------------------------------
  function onPointerDown(ev) {
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    if (state.phase !== 'playing') return;
    ev.preventDefault();
    const p = toLogical(ev.clientX, ev.clientY);
    if (ev.pointerType !== 'touch') {
      state.hover.x = p.x; state.hover.y = p.y; state.hover.active = true;
    }
    const target = resolveTarget(p.x, p.y);
    if (target.kind === 'enemy') {
      strikeEnemy(target.enemy, p.x, p.y);
    } else if (target.kind === 'lamp') {
      clickLamp(false);
    } else {
      const L = layout;
      addRing(p.x, p.y, 3, 64 * L.s, 0.28, 'rgba(190,210,200,.22)', 1.5, 1, false);
    }
  }
  function onPointerMove(ev) {
    const p = toLogical(ev.clientX, ev.clientY);
    if (ev.pointerType === 'touch') { state.hover.active = false; return; }
    state.hover.x = p.x; state.hover.y = p.y; state.hover.active = true;
  }
  function onPointerLeave(ev) {
    if (ev.pointerType === 'touch') return;
    state.hover.active = false; state.hover.kind = 'none'; state.hover.target = null;
  }

  function toggleSound() {
    state.soundOn = !state.soundOn;
    storeSet('fener_sound', state.soundOn ? 'on' : 'off');
    audio.setEnabled(state.soundOn);
    if (state.soundOn) audio.ensure();
    updateSoundUI();
  }
  function updateSoundUI() {
    dom.titleSoundBtn.classList.toggle('is-muted', !state.soundOn);
    dom.titleSoundBtn.setAttribute('aria-pressed', state.soundOn ? 'true' : 'false');
    dom.titleSoundLabel.textContent = state.soundOn ? 'Ses Açık' : 'Ses Kapalı';
    dom.soundBtn.classList.toggle('is-muted', !state.soundOn);
    dom.soundBtn.setAttribute('aria-pressed', state.soundOn ? 'true' : 'false');
    dom.soundBtn.title = state.soundOn ? 'Sesi kapat' : 'Sesi aç';
    dom.soundBtn.setAttribute('aria-label', state.soundOn ? 'Sesi kapat' : 'Sesi aç');
  }

  function onModalPrimary() {
    const kind = state.modalKind;
    if (kind === 'resume') resumeGame();
    else if (kind === 'next') advanceNight();
    else if (kind === 'dead') retryNight();
  }
  function onModalSecondary() {
    const kind = state.modalKind;
    if (kind === 'resume') retryNight();
    else if (kind === 'dead') { closeStageModal(); startNewRun(); }
  }

  function onKeyDown(ev) {
    const key = ev.key;
    if (key === 'Escape') {
      if (state.howOpen) { ev.preventDefault(); closeHow(); return; }
      if (state.phase === 'playing') { ev.preventDefault(); pauseGame(); return; }
      if (state.phase === 'paused') { ev.preventDefault(); resumeGame(); return; }
      return;
    }
    if (state.howOpen) return;

    if (ev.code === 'Space' || key === ' ') {
      if (state.phase === 'playing') {
        ev.preventDefault();
        clickLamp(false);
      }
      return;
    }
    if (key >= '1' && key <= '7' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      if (state.phase === 'playing' || state.phase === 'between' || state.phase === 'paused') {
        const idx = Number(key) - 1;
        if (UPGRADES[idx]) { ev.preventDefault(); buyUpgrade(UPGRADES[idx].id); }
      }
      return;
    }
    if (key === 'p' || key === 'P') {
      if (state.phase === 'playing') { ev.preventDefault(); pauseGame(); }
      else if (state.phase === 'paused') { ev.preventDefault(); resumeGame(); }
    }
  }

  function bindEvents() {
    dom.startBtn.addEventListener('click', startNewRun);
    dom.newRunBtn.addEventListener('click', startNewRun);
    dom.endingHomeBtn.addEventListener('click', goHome);
    dom.titleSoundBtn.addEventListener('click', toggleSound);
    dom.soundBtn.addEventListener('click', toggleSound);
    dom.pauseBtn.addEventListener('click', togglePause);
    dom.helpBtn.addEventListener('click', openHow);
    dom.howBtn.addEventListener('click', openHow);
    dom.howClose.addEventListener('click', closeHow);
    dom.howOk.addEventListener('click', closeHow);
    dom.howModal.addEventListener('pointerdown', (ev) => { if (ev.target === dom.howModal) closeHow(); });
    dom.modalPrimary.addEventListener('click', onModalPrimary);
    dom.modalSecondary.addEventListener('click', onModalSecondary);

    dom.upgradeList.addEventListener('click', (ev) => {
      const btn = ev.target.closest ? ev.target.closest('button[data-action="buy"]') : null;
      if (!btn) return;
      buyUpgrade(btn.dataset.id);
    });

    const canvas = dom.canvas;
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerleave', onPointerLeave);
    canvas.addEventListener('pointercancel', onPointerLeave);
    canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', () => { state.hover.active = false; });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && state.phase === 'playing' && !state.howOpen) pauseGame();
    });

    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => resizeCanvas());
      ro.observe(dom.stage);
    }
    window.addEventListener('resize', () => { resizeCanvas(); });
    window.addEventListener('orientationchange', () => { setTimeout(resizeCanvas, 120); });
  }

  // ------------------------------------------------------------------------
  // Başlatma & ana döngü
  // ------------------------------------------------------------------------
  let lastFrame = 0;

  function frame(now) {
    view.raf = requestAnimationFrame(frame);
    let dt = (now - lastFrame) / 1000;
    lastFrame = now;
    if (!(dt > 0)) dt = 0;
    dt = Math.min(dt, 0.05);

    update(dt);
    updateHoverState();
    render();
    updateHUD();

    // Satın alınabilirlik durumunu seyrek tazele
    ui.affordTimer -= dt;
    if (ui.affordTimer <= 0) {
      ui.affordTimer = 0.12;
      refreshAffordability();
    }
  }

  function init() {
    view.ctx = dom.canvas.getContext('2d', { alpha: false });
    if (!view.ctx) view.ctx = dom.canvas.getContext('2d');

    // Ses tercihi
    const saved = storeGet('fener_sound');
    state.soundOn = saved !== 'off';
    audio.enabled = state.soundOn;
    updateSoundUI();

    buildUpgradeCards();
    refreshCards();
    invalidateUICache();
    resizeCanvas();
    bindEvents();
    updateHUD();

    lastFrame = performance.now();
    view.raf = requestAnimationFrame(frame);
  }

  // Test / hata ayıklama için küçük bir köprü (oyuncu deneyimini etkilemez)
  window.__FENER__ = {
    state, NIGHTS, ENEMIES, UPGRADES, layout: () => layout, audio,
    clickLamp, buyUpgrade, strikeEnemy, killEnemy, spawnEnemy, advanceNight, startNewRun, beginNight,
    pauseGame, resumeGame, retryNight, goHome, winGame, completeNight, die, resolveTarget, costOf,
    update: (dt) => { update(dt); updateHUD(); refreshCards(); }, refreshCards
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

})();
