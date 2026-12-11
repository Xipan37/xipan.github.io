const Store = (function () {
  const KEY = "mengjiao.letter.v1";
  let root = null;
  let active = null;

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function defaultGroups() {
    return [
      { id: "none", name: "未分组" },
      { id: "g_say", name: "日常碎碎念" },
      { id: "g_night", name: "晚安系列" },
      { id: "g_miss", name: "想你系列" }
    ];
  }

  function toCard(text, group) {
    return { text: String(text), group: group || "none" };
  }

  function defaultMomentGroups() {
    return [
      { id: "none", name: "未分组" },
      { id: "mg_daily", name: "日常" },
      { id: "mg_mood", name: "心情" },
      { id: "mg_share", name: "分享" }
    ];
  }

  const REMOVED_MOMENT_PREFIXES = [
    "今天在录音棚练习新歌",
    "颜料又用完了",
    "昨晚尝试了一家新开的素食餐厅",
    "最近幸城古玩街的夜市又要整顿了"
  ];

  function isRemovedMomentText(t) {
    const text = typeof t === "string" ? t : t && t.text != null ? t.text : "";
    const s = String(text).trim();
    return REMOVED_MOMENT_PREFIXES.some(p => s.indexOf(p) === 0);
  }

  function cleanRemovedMomentTexts(conv) {
    if (!conv || !Array.isArray(conv.momentTexts)) return;
    conv.momentTexts = conv.momentTexts.filter(t => !isRemovedMomentText(t));
  }

  function normalizeMomentTexts(saved, groups) {
    const list = Array.isArray(saved) ? saved : [];
    const seen = new Set();
    const out = [];
    list.forEach(t => {
      let text = "";
      let group = "none";
      if (typeof t === "string") text = t;
      else if (t && typeof t === "object") {
        text = t.text != null ? t.text : t.content;
        group = t.group || "none";
      }
      text = String(text == null ? "" : text).trim();
      if (!text) return;
      if (seen.has(text)) return;
      seen.add(text);
      if (!groups.some(g => g.id === group)) group = "none";
      out.push({ text: text.slice(0, 200), group: group });
    });
    if (!out.length) return DATA.DEFAULT_MOMENTS.map(t => ({ text: t, group: "none" }));
    return out;
  }

  function defaultSettings() {
    return {
      replyMin: 3,
      replyMax: 300,
      replyChance: 0.75,
      autoScroll: true,
      combine: false,
      combineMin: 1,
      combineMax: 3,
      patChance: 0.12,
      patReplyChance: 0.7,
      patMinePhrase: false,
      stickerChance: 0.14,
      quoteChance: 0.25,
      proactiveOn: true,
      proactiveMin: 1,
      proactiveMax: 15,
      proactiveChance: 0.6,
      callOn: true,
      callMin: 3,
      callMax: 20,
      callChance: 0.45,
      aiAnswerChance: 0.7,
      peerHangupChance: 0.05,
      callType: "voice",
      letterReplyMin: 1,
      letterReplyMax: 720,
      letterOn: true,
      letterMin: 60,
      letterMax: 1440,
      letterChance: 0.6,
      letterSentMin: 3,
      letterSentMax: 15,
      letterBreakChance: 0.6,
      letterParaMax: 2,
      quizSkipChance: 0.12,
      quizReplyMin: 5,
      quizReplyMax: 720,
      moodHours: 1,
      moodChange: 0.7,
      momentAutoOn: true,
      momentMin: 10,
      momentMax: 1440,
      momentChance: 0.6,
      momentInteractMin: 0.1,
      momentInteractMax: 5,
      momentLikeChance: 0.4,
      momentCommentChance: 0.45,
      momentReplyMin: 0.1,
      momentReplyMax: 5,
      momentReplyChance: 0.72,
      opening: true,
      openingStyle: "orb",
      openingGlow: "#e79bb4",
      openingBg: "#241a26",
      openingText: "#f6e9ee",
      openingStar: "#ffffff",
      openingDot: "#f0a6c0",
      openingStars: 46,
      openingSky: true,
      theme: "sky",
      primary: "#3f8cff",
      myBubble: "#3f8cff",
      aiBubble: "#ffffff",
      bubbleStyle: "round",
      chatColor: "#f2f5fa",
      chatImage: "",
      fontSize: 16,
      font: "system",
      timeStyle: "time",
      showUserAvatar: true,
      favicon: "moon"
    };
  }

  function cloneEmojis(src) {
    const out = {};
    Object.keys(src).forEach(function (k) {
      out[k] = src[k].slice();
    });
    return out;
  }

  function normalizeCards(cards) {
    if (!Array.isArray(cards) || !cards.length) return DATA.DEFAULT_CARDS.map(t => toCard(t, "none"));
    return cards
      .map(c => {
        if (typeof c === "string") return toCard(c, "none");
        if (c && typeof c.text === "string" && c.text.trim()) return { text: c.text.trim(), group: c.group || "none" };
        return null;
      })
      .filter(Boolean);
  }

  const EMOJI_KEEP = ["常用", "笑脸", "手势", "符号", "天气", "文字", "颜表情"];
  function pruneEmojis(saved) {
    const out = {};
    EMOJI_KEEP.forEach(function (g) {
      out[g] = (saved && Array.isArray(saved[g]) && saved[g].length ? saved[g].slice() : DATA.EMOJI_GROUPS[g].slice());
    });
    if (saved) {
      Object.keys(saved).forEach(function (g) {
        if (EMOJI_KEEP.indexOf(g) < 0 && Array.isArray(saved[g]) && saved[g].length) out[g] = saved[g].slice();
      });
    }
    return out;
  }

  function conversationDefaults(meta) {
    meta = meta || {};
    return {
      id: meta.id || uid(),
      createdAt: meta.createdAt || Date.now(),
      peer: {
        name: meta.name || "梦角",
        avatar: meta.avatar || "",
        emoji: meta.emoji || "🌙"
      },
      groups: defaultGroups(),
      cards: DATA.DEFAULT_CARDS.map(t => toCard(t, "none")),
      momentGroups: defaultMomentGroups(),
      momentTexts: DATA.DEFAULT_MOMENTS.map(t => ({ text: t, group: "none" })),
      atmo: { opening: DATA.DEFAULT_ATMOSPHERE.slice(), pat: DATA.DEFAULT_PAT.slice() },
      patDecor: { mine: "◆", peer: "★", mineAct: "拍了拍", peerAct: "拍了拍" },
      customStickers: [],
      images: [],
      messages: [],
      letters: [],
      dates: [],
      quizzes: [],
      mood: { emoji: "🌙", status: ["在发呆，等你"], ts: Date.now() },
      moodLog: [],
      dayFlags: {},
      timers: {},
      callPos: null,
      unread: 0,
      lastReadTs: Date.now(),
      settings: defaultSettings()
    };
  }

  function defaultsRoot() {
    const conv = conversationDefaults({});
    return {
      version: 3,
      user: { name: "我", avatar: "", emoji: "🌸" },
      emojis: cloneEmojis(DATA.EMOJI_GROUPS),
      conversations: [conv],
      activeId: conv.id,
      moments: [],
      interactions: [],
      momentCleanup: true
    };
  }

  function normalizeConv(saved) {
    saved = saved && typeof saved === "object" ? saved : {};
    const base = conversationDefaults({
      id: saved.id,
      createdAt: saved.createdAt,
      name: saved.peer && saved.peer.name,
      avatar: saved.peer && saved.peer.avatar,
      emoji: saved.peer && saved.peer.emoji
    });
    const merged = Object.assign({}, base, saved);
    [
      "version",
      "user",
      "emojis",
      "moments",
      "interactions",
      "conversations",
      "activeId"
    ].forEach(function (k) {
      delete merged[k];
    });
    merged.id = base.id;
    merged.createdAt = base.createdAt;
    merged.peer = Object.assign({}, base.peer, saved.peer || {});
    merged.peer.emoji = merged.peer.emoji || base.peer.emoji;
    merged.settings = Object.assign({}, base.settings, saved.settings || {});
    if (merged.settings.bubbleStyle === "outline") merged.settings.bubbleStyle = "round";
    merged.timers = saved.timers && typeof saved.timers === "object" ? saved.timers : {};
    merged.groups = Array.isArray(saved.groups) && saved.groups.length ? saved.groups : defaultGroups();
    if (!merged.groups.some(g => g.id === "none")) merged.groups.unshift({ id: "none", name: "未分组" });
    merged.cards = normalizeCards(saved.cards);
    merged.momentGroups = Array.isArray(saved.momentGroups) && saved.momentGroups.length
      ? saved.momentGroups
          .filter(g => g && g.name)
          .map(g => ({
            id: g.id || "mg_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
            name: String(g.name).slice(0, 20)
          }))
      : defaultMomentGroups();
    const seenGroupIds = {};
    merged.momentGroups = merged.momentGroups.filter(g => {
      if (seenGroupIds[g.id]) return false;
      seenGroupIds[g.id] = true;
      return true;
    });
    if (!merged.momentGroups.some(g => g.id === "none")) merged.momentGroups.unshift({ id: "none", name: "未分组" });
    merged.momentTexts = normalizeMomentTexts(saved.momentTexts, merged.momentGroups);
    if (!merged.atmo || typeof merged.atmo !== "object") {
      const legacy = Array.isArray(saved.atmosphere) ? saved.atmosphere : DATA.DEFAULT_ATMOSPHERE.slice();
      merged.atmo = { opening: legacy.slice(), pat: (DATA.DEFAULT_PAT || legacy).slice() };
    }
    if (!Array.isArray(merged.atmo.opening) || !merged.atmo.opening.length) merged.atmo.opening = DATA.DEFAULT_ATMOSPHERE.slice();
    if (!Array.isArray(merged.atmo.pat) || !merged.atmo.pat.length) merged.atmo.pat = (DATA.DEFAULT_PAT || DATA.DEFAULT_ATMOSPHERE).slice();
    if (!merged.patDecor || typeof merged.patDecor !== "object") merged.patDecor = { mine: "◆", peer: "★", mineAct: "拍了拍", peerAct: "拍了拍" };
    if (!merged.patDecor.mine) merged.patDecor.mine = "◆";
    if (!merged.patDecor.peer) merged.patDecor.peer = "★";
    if (!merged.patDecor.mineAct) merged.patDecor.mineAct = "拍了拍";
    if (!merged.patDecor.peerAct) merged.patDecor.peerAct = "拍了拍";
    merged.messages = Array.isArray(saved.messages) ? saved.messages : [];
    merged.letters = Array.isArray(saved.letters) ? saved.letters : [];
    merged.dates = (Array.isArray(saved.dates) ? saved.dates : [])
      .filter(d => d && d.date && d.title)
      .map(d => ({
        id: d.id || uid(),
        title: String(d.title).slice(0, 24),
        date: String(d.date),
        type: d.type === "countdown" ? "countdown" : "anniv"
      }));
    merged.quizzes = (Array.isArray(saved.quizzes) ? saved.quizzes : [])
      .filter(q => q && q.question && Array.isArray(q.options) && q.options.length)
      .map(q => ({
        id: q.id || uid(),
        question: String(q.question).slice(0, 60),
        options: q.options.map(o => String(o).slice(0, 24)).slice(0, 8),
        createdAt: q.createdAt || Date.now(),
        status: ["pending", "answered", "skipped"].indexOf(q.status) >= 0 ? q.status : "pending",
        answer: typeof q.answer === "number" ? q.answer : -1,
        comment: typeof q.comment === "string" ? q.comment : "",
        ts: q.ts || 0,
        read: !!q.read,
        replyMin: typeof q.replyMin === "number" && q.replyMin > 0 ? q.replyMin : 5,
        replyMax: typeof q.replyMax === "number" && q.replyMax > 0 ? q.replyMax : 720,
        skipChance: typeof q.skipChance === "number" ? Math.min(1, Math.max(0, q.skipChance)) : 0.12
      }));
    merged.mood = merged.mood && typeof merged.mood === "object" ? merged.mood : base.mood;
    if (!merged.mood.emoji) merged.mood.emoji = "🌙";
    if (!Array.isArray(merged.mood.status) || !merged.mood.status.length) merged.mood.status = ["在发呆，等你"];
    merged.moodLog = Array.isArray(saved.moodLog) ? saved.moodLog : [];
    merged.dayFlags = saved.dayFlags && typeof saved.dayFlags === "object" ? saved.dayFlags : {};
    merged.customStickers = Array.isArray(saved.customStickers) ? saved.customStickers : [];
    merged.images = Array.isArray(saved.images) ? saved.images : [];
    merged.callPos = saved.callPos || null;
    merged.unread = Number(saved.unread) > 0 ? Math.floor(Number(saved.unread)) : 0;
    merged.lastReadTs = Number(saved.lastReadTs) || merged.createdAt;

    merged.messages.forEach(m => {
      if (m && m.kind === "note" && typeof m.text === "string" && m.text.indexOf("拍了拍") >= 0) {
        m.kind = "pat";
        m.mine = m.text.indexOf("你 拍了拍") === 0 || m.text.indexOf("你拍了拍") === 0;
        if (!m.text || !m.text.trim()) m.text = "";
      }
    });
    return merged;
  }

  function normalizeMoment(m) {
    return {
      id: m.id || uid(),
      authorId: m.authorId || "me",
      name: String(m.name || ""),
      avatar: m.avatar || "",
      emoji: m.emoji || "",
      text: String(m.text == null ? "" : m.text),
      img: typeof m.img === "string" ? m.img : "",
      mediaKind: m.mediaKind === "sticker" ? "sticker" : m.img ? "image" : "",
      ts: m.ts || Date.now(),
      likes: Array.isArray(m.likes)
        ? m.likes
            .filter(l => l && l.name)
            .map(l => ({ id: l.id || "me", name: String(l.name) }))
        : [],
      comments: Array.isArray(m.comments)
        ? m.comments
            .filter(c => c && c.text)
            .map(c => ({
              id: c.id || uid(),
              by: c.by || "",
              name: c.name || "",
              avatar: c.avatar || "",
              emoji: c.emoji || "",
              text: String(c.text),
              ts: c.ts || Date.now(),
              parentId: c.parentId || ""
            }))
        : [],
      read: m.read !== false
    };
  }

  function normalizeInteraction(x) {
    return {
      id: x.id || uid(),
      ts: x.ts || Date.now(),
      convId: x.convId || "",
      name: x.name || "",
      avatar: x.avatar || "",
      emoji: x.emoji || "",
      title: x.title || "有一条新互动",
      body: x.body || "",
      momentId: x.momentId || "",
      read: !!x.read
    };
  }

  function normalizeRoot(saved) {
    saved = saved && typeof saved === "object" ? saved : {};
    const user = Object.assign({ name: "我", avatar: "", emoji: "🌸" }, saved.user || {});
    user.emoji = user.emoji || "🌸";
    let convs = Array.isArray(saved.conversations) ? saved.conversations.map(normalizeConv) : [];
    if (!convs.length) convs = [conversationDefaults({})];
    const ids = convs.map(c => c.id);
    let activeId = saved.activeId;
    if (ids.indexOf(activeId) < 0) activeId = convs[convs.length - 1].id;
    const moments = Array.isArray(saved.moments) ? saved.moments.filter(m => m && (m.text != null || m.img)).map(normalizeMoment) : [];
    const interactions = Array.isArray(saved.interactions)
      ? saved.interactions.filter(x => x && x.ts).map(normalizeInteraction)
      : [];
    if (!saved.momentCleanup) convs.forEach(cleanRemovedMomentTexts);
    return {
      version: 3,
      user: user,
      emojis: pruneEmojis(saved.emojis),
      conversations: convs,
      activeId: activeId,
      moments: moments,
      interactions: interactions,
      momentCleanup: true
    };
  }

  function migrate(old) {
    const convSaved = Object.assign({}, old);
    ["version", "user", "emojis", "moments", "interactions", "conversations", "activeId"].forEach(function (k) {
      delete convSaved[k];
    });
    const conv = normalizeConv(convSaved);
    cleanRemovedMomentTexts(conv);
    return {
      version: 3,
      user: Object.assign({ name: "我", avatar: "", emoji: "🌸" }, old.user || {}),
      emojis: pruneEmojis(old.emojis),
      conversations: [conv],
      activeId: conv.id,
      moments: [],
      interactions: [],
      momentCleanup: true
    };
  }

  function load() {
    let saved = null;
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) saved = JSON.parse(raw);
    } catch (e) {
      saved = null;
    }
    if (!saved || typeof saved !== "object") return defaultsRoot();
    if (Array.isArray(saved.conversations)) return normalizeRoot(saved);
    return migrate(saved);
  }

  function bindAccessors(conv) {
    if (conv._root === root) return conv;
    try {
      Object.defineProperty(conv, "_root", { value: root, enumerable: false, configurable: true, writable: true });
    } catch (e) {}
    ["user", "emojis", "moments", "interactions"].forEach(function (k) {
      try {
        Object.defineProperty(conv, k, {
          enumerable: false,
          configurable: true,
          get: function () {
            return root[k];
          },
          set: function (v) {
            root[k] = v;
          }
        });
      } catch (e) {}
    });
    return conv;
  }

  function ensureActive() {
    if (!root) root = load();
    if (!active || root.conversations.indexOf(active) < 0) {
      let conv = root.conversations.filter(c => c.id === root.activeId)[0];
      if (!conv) {
        conv = conversationDefaults({});
        root.conversations.push(conv);
        root.activeId = conv.id;
      }
      active = bindAccessors(conv);
    }
    return active;
  }

  function buildRootForSave() {
    ensureActive();
    root.conversations.forEach(c => {
      if (c.messages && c.messages.length > 800) c.messages = c.messages.slice(-800);
    });
    if (root.moments.length > 300) root.moments = root.moments.slice(-300);
    if (root.interactions.length > 500) root.interactions = root.interactions.slice(-500);
    return root;
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(buildRootForSave()));
      return true;
    } catch (e) {
      console.warn("保存失败", e);
      return false;
    }
  }

  ensureActive();

  return {
    get: function () {
      return ensureActive();
    },
    getRoot: function () {
      ensureActive();
      return root;
    },
    all: function () {
      ensureActive();
      return root.conversations;
    },
    activeId: function () {
      ensureActive();
      return root.activeId;
    },
    setActive: function (id) {
      ensureActive();
      if (root.conversations.some(c => c.id === id)) {
        root.activeId = id;
        active = null;
        ensureActive();
        save();
      }
      return active;
    },
    addConversation: function (meta) {
      ensureActive();
      const conv = conversationDefaults(meta || {});
      if (active && active.settings) {
        const s = active.settings;
        [
          "theme",
          "primary",
          "myBubble",
          "aiBubble",
          "bubbleStyle",
          "chatColor",
          "chatImage",
          "fontSize",
          "font",
          "timeStyle",
          "favicon",
          "showUserAvatar",
          "opening",
          "openingStyle",
          "openingGlow",
          "openingBg",
          "openingText",
          "openingStar",
          "openingDot",
          "openingStars",
          "openingSky"
        ].forEach(function (k) {
          if (s[k] !== undefined) conv.settings[k] = s[k];
        });
      }
      root.conversations.push(conv);
      root.activeId = conv.id;
      active = null;
      ensureActive();
      save();
      return conv;
    },
    removeConversation: function (id) {
      ensureActive();
      if (root.conversations.length <= 1) return false;
      root.conversations = root.conversations.filter(c => c.id !== id);
      if (!root.conversations.length) root.conversations.push(conversationDefaults({}));
      if (!root.conversations.some(c => c.id === root.activeId)) {
        root.activeId = root.conversations[root.conversations.length - 1].id;
      }
      active = null;
      ensureActive();
      save();
      return true;
    },
    replaceRoot: function (data) {
      if (data && Array.isArray(data.conversations)) root = normalizeRoot(data);
      else if (data && typeof data === "object") root = normalizeRoot(migrate(data));
      else root = defaultsRoot();
      active = null;
      ensureActive();
      save();
      return root;
    },
    save: save,
    clear: function () {
      localStorage.removeItem(KEY);
    },
    reload: function () {
      root = load();
      active = null;
      return ensureActive();
    },
    resetAll: function () {
      localStorage.removeItem(KEY);
      root = defaultsRoot();
      active = null;
      return ensureActive();
    },
    resetSettingDefaults: function (keep) {
      const base = defaultSettings();
      if (keep) {
        const patch = {};
        Object.keys(keep).forEach(function (k) {
          patch[k] = keep[k];
        });
        return Object.assign(base, patch);
      }
      return base;
    },
    defaultState: function () {
      return active;
    },
    defaultCards: function () {
      return DATA.DEFAULT_CARDS.map(t => toCard(t, "none"));
    },
    defaultAtmosphere: function () {
      return DATA.DEFAULT_ATMOSPHERE.slice();
    },
    defaultEmojis: function () {
      return cloneEmojis(DATA.EMOJI_GROUPS);
    },
    defaultMomentGroups: function () {
      return defaultMomentGroups();
    },
    defaultMomentTexts: function () {
      return DATA.DEFAULT_MOMENTS.map(t => ({ text: t, group: "none" }));
    },
    cardText: function (c) {
      return typeof c === "string" ? c : c.text;
    }
  };
})();
