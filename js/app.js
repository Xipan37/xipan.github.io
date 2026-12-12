(function () {
  "use strict";

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pickOne = arr => arr[randInt(0, arr.length - 1)];
  const pickN = (arr, n) => {
    const copy = arr.slice();
    const out = [];
    for (let i = 0; i < n && copy.length; i++) out.push(copy.splice(randInt(0, copy.length - 1), 1)[0]);
    return out;
  };
  const esc = s =>
    String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const pad = n => String(n).padStart(2, "0");
  const fmtTime = ts => {
    const d = new Date(ts);
    return pad(d.getHours()) + ":" + pad(d.getMinutes());
  };
  const dateKey = ts => {
    const d = new Date(ts);
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  };
  const fmtDate = ts => {
    const d = new Date(ts);
    return d.getFullYear() + "年" + (d.getMonth() + 1) + "月" + d.getDate() + "日";
  };
  const sameDay = (a, b) => dateKey(a) === dateKey(b);
  const fmtDur = ms => {
    const s = Math.max(0, Math.round(ms / 1000));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return h ? h + ":" + pad(m) + ":" + pad(sec) : pad(m) + ":" + pad(sec);
  };
  const weekName = ts => "周" + "日一二三四五六"[new Date(ts).getDay()];

  let state = Store.get();
  const S = () => state.settings;
  const persist = () => Store.save();

  let chatOpen = false;
  let homeTab = "chat";
  let momentDraft = "";
  let momentDraftMedia = null;
  let momentMediaPane = null;
  let detailMomentId = null;
  let detailCommentDraft = "";
  let detailReplyTo = null;
  let detailShowAll = false;
  let detailMenuOpen = false;
  let detailUnread = false;
  let newConvDraft = null;
  let suppressHomeTapUntil = 0;

  const handles = {};
  let typingOn = false;
  let quoteRef = null;
  let attachRef = null;
  let attachKind = "image";
  let calls = [];
  let focusCallId = null;
  let toastTimer = null;
  let patTimer = null;
  let setTab = "reply";
  let diaryDay = Date.now();
  let letterView = null;
  let letterTab = "out";
  let letterCompose = false;
  let dateForm = null;
  let dateType = "anniv";
  let quizForm = null;
  let quizDraft = null;
  let quizSettingsOpen = false;
  const atmPick = { opening: {}, pat: {} };
  const atmBatch = { opening: false, pat: false };
  let atmEdit = null;
  let emojiFilter = "";
  let cardSearch = "";
  let cardGroup = "all";
  let momentSearch = "";
  let momentGroup = "all";
  let momentBatch = false;
  let momentPick = {};
  let momentEditing = null;
  let momentAddGroup = "none";
  let cardBatch = false;
  let cardPick = {};
let editingCard = null;
  let addGroup = "none";
  let emojiBatch = false;
  let emojiPick = {};
  let stickerBatch = false;
  let stickerPick = {};
  let faviconPick = null;
let decorDraft = null;
let emojiAddGroup = null;

  const PAIR_KEYS = [
    ["replyMin", "replyMax"],
    ["combineMin", "combineMax"],
    ["proactiveMin", "proactiveMax"],
    ["callMin", "callMax"],
    ["letterReplyMin", "letterReplyMax"],
    ["letterSentMin", "letterSentMax"],
    ["letterMin", "letterMax"],
    ["quizReplyMin", "quizReplyMax"],
    ["momentMin", "momentMax"],
    ["momentInteractMin", "momentInteractMax"],
    ["momentReplyMin", "momentReplyMax"]
  ];

  const APPEARANCE_KEYS = ["theme", "primary", "myBubble", "aiBubble", "bubbleStyle", "chatColor", "chatImage", "fontSize", "font", "timeStyle", "favicon", "openingStyle", "openingGlow", "openingBg", "openingText", "openingStar", "openingDot", "openingStars", "openingSky"];
const RERENDER_KEYS = ["bubbleStyle", "font", "timeStyle", "showUserAvatar", "theme", "primary", "myBubble", "aiBubble", "favicon"];

  const el = {
    app: $("#app"),
    home: $("#home"),
    homeHead: $(".home-head"),
    homeTitle: $("#homeTitle"),
    homeBody: $("#homeBody"),
    homeAdd: $("#btnHomeAdd"),
    momentComposeBtn: $("#btnMomentCompose"),
    momentDetail: $("#momentDetail"),
    chatNavTitle: $("#chatNavTitle"),
    opening: $("#opening"),
    openingText: $("#openingText"),
    openingSub: $("#openingSub"),
    openingEnter: $("#openingEnter"),
    sky: $("#openingSky"),
    peerAvatar: $("#peerAvatar"),
    peerLabel: $("#peerLabel"),
    peerStatus: $("#peerStatus"),
    peerBox: $("#peerBox"),
    myAvatarBtn: $("#myAvatarBtn"),
    myAvatarBox: $("#myAvatarBox"),
    myLabel: $("#myLabel"),
    quickBar: $("#quickBar"),
    favBadge: $("#favBadge"),
    letterBadge: $("#letterBadge"),
    quizBadge: $("#quizBadge"),
    chat: $("#chatList"),
    input: $("#input"),
    send: $("#btnSend"),
    imageBtn: $("#btnImage"),
    stickerBtn: $("#btnSticker"),
    moreBtn: $("#btnMore"),
    cardsBtn: $("#btnCards"),
    stickerPanel: $("#stickerPanel"),
    emojiPane: $("#emojiPane"),
    customPane: $("#customPane"),
    imagePane: $("#imagePane"),
    emojiGrid: $("#emojiGrid"),
    customGrid: $("#customGrid"),
    imageGrid: $("#imageGrid"),
    emojiSearch: $("#emojiSearch"),
    quoteBar: $("#quoteBar"),
    quoteText: $("#quoteText"),
    attachBar: $("#attachBar"),
    attachImg: $("#attachImg"),
    attachTxt: $("#attachTxt"),
    modal: $("#modal"),
    modalTitle: $("#modalTitle"),
    modalBody: $("#modalBody"),
    toast: $("#toast"),
    patHint: $("#patHint"),
    callOverlay: $("#callOverlay"),
    callName: $("#callName"),
    callSub: $("#callSub"),
    callTimer: $("#callTimer"),
    callAvaWrap: $("#callAvaWrap"),
    callAvatar: $("#callAvatar"),
    callZoom: $("#callZoom"),
    selfPreview: $("#selfPreview"),
    selfPreviewImg: $("#selfPreviewImg"),
    btnAnswer: $("#btnAnswer"),
    hangupLabel: $("#hangupLabel"),
    btnMute: $("#btnMute"),
    btnSpeaker: $("#btnSpeaker"),
    btnVideo: $("#btnVideo"),
    callBubbles: $("#callBubbles"),
    cropper: $("#cropper"),
    cropStage: $("#cropStage"),
    cropRect: $("#cropRect"),
    cropImg: $("#cropImg"),
    cropOk: $("#cropOk"),
    cropCancel: $("#cropCancel"),
    todayPopup: $("#todayPopup"),
    todayDate: $("#todayDate"),
    todayEmo: $("#todayEmo"),
    todaySt: $("#todaySt"),
    faviconLink: $("#faviconLink")
  };

  function toast(text) {
    el.toast.textContent = text;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.hidden = true;
    }, 2200);
  }

  function patHint(text) {
    el.patHint.innerHTML = text;
    el.patHint.hidden = false;
    clearTimeout(patTimer);
    patTimer = setTimeout(() => {
      el.patHint.hidden = true;
    }, 2600);
  }

  function openingLine() {
    const list = state.atmo.opening.length ? state.atmo.opening : Store.defaultAtmosphere();
    return pickOne(list);
  }

  function patLine() {
    const clean = arr =>
      (arr || []).filter(t => t && String(t).replace(/[\s\u200b-\u200d\ufeff]/g, "").length > 0).map(t => String(t).replace(/[\u200b-\u200d\ufeff]/g, "").trim());
    const list = clean(state.atmo.pat);
    const pool = list.length ? list : clean(DATA.DEFAULT_PAT);
    const line = pool.length ? pickOne(pool) : "";
    return line || clean(DATA.DEFAULT_PAT)[0] || "歪头对着屏幕轻轻眨眼";
  }

  function patText(m) {
    const t = m && m.text != null ? String(m.text).replace(/[\u200b-\u200d\ufeff]/g, "").trim() : "";
    return t || patLine();
  }

  function cardText(c) {
    return typeof c === "string" ? c : c.text;
  }

  function pickCards(n) {
    const pool = state.cards.length ? state.cards.map(cardText) : Store.defaultCards().map(cardText);
    const got = pickN(pool, n);
    return got.length ? got : ["……"];
  }

  function timeLabel(ts) {
    const style = S().timeStyle || "time";
    if (style === "none") return "";
    if (style === "time") return fmtTime(ts);
    if (style === "date") return fmtDate(ts);
    if (style === "datetime") return fmtDate(ts) + " " + fmtTime(ts);
    if (style === "relative") {
      const d = Date.now() - ts;
      if (d < 60000) return "刚刚";
      if (d < 3600000) return Math.floor(d / 60000) + " 分钟前";
      if (sameDay(ts, Date.now())) return fmtTime(ts);
      if (d < 172800000) return "昨天 " + fmtTime(ts);
      return fmtDate(ts);
    }
    return fmtTime(ts);
  }

  /* ===================== 消息 ===================== */

  function pushMsg(msg) {
    return pushMsgTo(state, msg);
  }

  function findMsg(id) {
    return state.messages.filter(m => m.id === id)[0];
  }

  function avatarHTML(person, cls, fallback) {
    if (person.avatar) return '<img class="avatar ' + cls + '" src="' + esc(person.avatar) + '" alt="" />';
    return (
      '<span class="avatar txt ' + cls + '">' + esc(person.emoji || fallback || "🌙") + "</span>"
    );
  }

  function msgHTML(m) {
if (m.kind === "pat") {
      const decor = state.patDecor;
      const d = m.mine ? decor.mine : decor.peer;
      const act = (m.mine ? decor.mineAct : decor.peerAct) || "拍了拍";
      const showPhrase = m.mine ? S().patMinePhrase === true : true;
      const who = m.mine ? state.user.name : state.peer.name;
      const to = m.mine ? state.peer.name : state.user.name;
      const deco = d ? '<span class="pd">' + esc(d) + "</span> " : "";
      const decoEnd = d ? ' <span class="pd">' + esc(d) + "</span>" : "";
      const phrase = showPhrase && m.text ? " 【" + esc(m.text) + "】" : "";
      return (
        '<div class="sys-pat" data-id="' + m.id + '"><i class="pl"></i>' +
        '<span class="ptxt">' + deco + esc(who) + " " + esc(act) + " " + esc(to) + phrase + decoEnd + "</span>" +
        '<i class="pr"></i></div>'
      );
    }
    if (m.kind === "note") {
      return '<div class="sys-msg" data-id="' + m.id + '"><span>' + esc(m.text) + "</span></div>";
    }
    if (m.kind === "letter") {
      const l = state.letters.filter(x => x.id === m.letterId)[0];
      if (!l) return "";
      const who = m.role === "me" ? "我写给" + state.peer.name : state.peer.name + "的回信";
      const preview = (l.content || "").split("\n").filter(Boolean).slice(0, 2).join(" ");
      return (
        '<div class="msg ' + m.role + '" data-id="' + m.id + '">' +
        (showAva(m.role) ? avatarHTML(m.role === "me" ? state.user : state.peer, "sm") : "") +
        '<div class="letter-card" data-letter="' + l.id + '">' +
        "<h4>✉️ " + esc(l.title) + "</h4>" +
        "<div class='meta-line' style='font-size:.72em;color:var(--sub)'>" + esc(who) + "</div>" +
        "<p>" + esc(preview) + "</p>" +
        '<div class="lfoot"><span>' + fmtDate(l.ts) + " " + fmtTime(l.ts) + "</span><span>点开阅读 ›</span></div>" +
        "</div></div>"
      );
    }

    const person = m.role === "me" ? state.user : state.peer;
    const bs = S().bubbleStyle || "round";
    const styleCls = ["card", "sharp", "tail", "pill", "grad", "paper", "glass"].indexOf(bs) >= 0 ? " " + bs : "";
    let body = "";
    let timeText = timeLabel(m.ts);
    if (m.recalled) {
      body = '<div class="recalled">' + (m.role === "me" ? "你" : esc(state.peer.name)) + " 撤回了一条消息</div>";
    } else {
      let inner = "";
      if (m.quote) {
        inner +=
          '<div class="quote-box"><span class="qn">' + esc(m.quote.name || "") + '</span><span class="qt">' +
          esc(m.quote.text || "（内容已删除）") + "</span></div>";
      }
      const hasText = !!(m.text && String(m.text).trim());
      if (m.kind === "sticker" || m.kind === "image") {
        if (hasText) inner += '<div class="msg-text">' + renderText(m.text) + "</div>";
        inner += '<img class="media-img" src="' + esc(m.img) + '" alt="" />';
      } else if (m.kind === "emoji") inner += '<span style="font-size:2.3em;line-height:1.2">' + esc(m.text) + "</span>";
      else inner += renderText(m.text);
      body = "<div>" + inner + "</div>";
    }
    const isMedia = m.kind === "sticker" || m.kind === "image";
    const hasMediaText = isMedia && !!(m.text && String(m.text).trim());
    const bubbleCls = "bubble" + styleCls + (isMedia ? (hasMediaText ? " media-with-text" : " sticker") : "");
    const parts = [];
    if (timeText) parts.push("<span>" + esc(timeText) + "</span>");
    if (m.role === "me" && !m.recalled) parts.push('<span class="tick">' + (isRead(m) ? "✓✓" : "✓") + "</span>");
    if (m.fav) parts.push('<span class="fav-star">★</span>');
    const meta = parts.length ? '<div class="meta">' + parts.join("") + "</div>" : "";
    const hideAva = !showAva(m.role);
    return (
      '<div class="msg ' + m.role + (hideAva ? " hide-ava" : "") + '" data-id="' + m.id + '" data-role="' + m.role + '">' +
      (hideAva ? "" : avatarHTML(person, "sm")) +
      '<div class="msg-col">' +
      '<div class="' + bubbleCls + '" data-menu="' + m.id + '">' + body + "</div>" +
      meta +
      "</div></div>"
    );
  }

  function showAva(role) {
    if (role === "me") return S().showUserAvatar !== false;
    return true;
  }

  function isRead(m) {
    const list = state.messages;
    const i = list.indexOf(m);
    if (i < 0) return true;
    for (let k = i + 1; k < list.length; k++) {
      const r = list[k];
      if (r.role === "ai" || r.role === "sys") return true;
    }
    return false;
  }

  function renderChat(force) {
    const scroller = el.chat;
    const nearBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 120;
    const oldTop = scroller.scrollTop;
    const list = state.messages.slice(-400);
    let html = "";
    let last = null;
    list.forEach(m => {
      if (!sameDay(last, m.ts)) {
        html += '<div class="day-sep"><span>' + fmtDate(m.ts) + " " + weekName(m.ts) + "</span></div>";
        last = m.ts;
      }
      html += msgHTML(m);
    });
    if (typingOn) {
      html +=
        '<div class="typing">' +
        avatarHTML(state.peer, "sm") +
        '<span class="tn">' + esc(state.peer.name) + " 正在输入</span>" +
        '<span class="dots"><i></i><i></i><i></i></span>' +
        "</div>";
    }
    scroller.innerHTML = html;
    const follow = S().autoScroll !== false;
    if (follow && (force || nearBottom)) jumpChatToEnd(scroller);
    else jumpScroll(scroller, oldTop);
  }

  function jumpScroll(scroller, top) {
    const prev = scroller.style.scrollBehavior;
    scroller.style.scrollBehavior = "auto";
    scroller.scrollTop = top;
    scroller.style.scrollBehavior = prev;
  }

  function jumpChatToEnd(scroller) {
    jumpScroll(scroller, scroller.scrollHeight);
  }

  function scrollChatToEnd(force) {
    if (S().autoScroll === false) return;
    const scroller = el.chat;
    if (!scroller) return;
    if (!force && scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight > 160) return;
    jumpChatToEnd(scroller);
  }

  function renderBadges() {
    const favs = state.messages.filter(m => m.fav).length;
    el.favBadge.hidden = favs === 0;
    el.favBadge.textContent = favs;
    const unread = state.letters.filter(
      l => (l.dir === "in" && !l.read) || (l.replies || []).some(r => r.role === "ai" && r.read === false)
    ).length;
    el.letterBadge.hidden = unread === 0;
    el.letterBadge.textContent = unread;
    const qUnread = (state.quizzes || []).filter(q => !q.read && q.status !== "pending").length;
    if (el.quizBadge) {
      el.quizBadge.hidden = qUnread === 0;
      el.quizBadge.textContent = qUnread;
    }
    updateHomeBadges();
  }

  function renderTop() {
    const p = state.peer;
    el.peerAvatar.outerHTML = p.avatar
      ? '<img id="peerAvatar" class="avatar ava-lg" src="' + esc(p.avatar) + '" alt="梦角头像" />'
      : '<span id="peerAvatar" class="avatar txt ava-lg">' + esc(p.emoji) + "</span>";
    el.peerAvatar = $("#peerAvatar");
    el.peerLabel.textContent = "在线";
    el.peerStatus.textContent = p.name + " · " + (state.mood.status || []).join(" · ");
    const u = state.user;
    el.myAvatarBox.outerHTML = u.avatar
      ? '<img id="myAvatarBox" class="avatar ava-lg" src="' + esc(u.avatar) + '" alt="我的头像" />'
      : '<span id="myAvatarBox" class="avatar txt ava-lg">' + esc(u.emoji) + "</span>";
    el.myAvatarBox = $("#myAvatarBox");
    el.myLabel.textContent = u.name;
    el.myAvatarBtn.classList.toggle("off", S().showUserAvatar === false);
    if (el.chatNavTitle) el.chatNavTitle.textContent = p.name;
    applyFavicon();
  }

  function applyFavicon() {
    const v = S().favicon;
    if (!v) return;
    if (typeof v === "string" && v.indexOf("data:") === 0) {
      el.faviconLink.href = v;
      return;
    }
    const item = DATA.FAVICONS.filter(f => f.id === v)[0];
    if (item) el.faviconLink.href = item.url;
  }

  function openMyInfo() {
    const u = state.user;
    const html =
      '<div class="card-box"><div class="avatar-edit">' + avatarHTML(u, "edit", "🌸") +
      '<div style="flex:1;min-width:0">' +
      '<button class="btn tiny" data-act="userAvatarUpload">上传头像</button> ' +
      '<button class="btn tiny ghost" data-act="userAvatarReset">恢复默认</button>' +
      '<div class="field" style="margin:10px 0 0"><input type="text" data-profile="user.name" value="' + esc(u.name) + '" placeholder="我的昵称"></div>' +
      '<div class="field" style="margin:8px 0 0"><input type="text" data-profile="user.emoji" maxlength="4" value="' + esc(u.emoji) + '" placeholder="默认头像 Emoji"></div>' +
      "</div></div>" +
      '<div class="row"><label>聊天页显示头像</label><span class="switch"><input type="checkbox" data-set="showUserAvatar"' + (S().showUserAvatar !== false ? " checked" : "") + "><i></i></span></div>" +
      '<div class="note">关闭后，聊天页面里的自己的消息不再显示头像；顶栏的小头像仍会保留。</div>' +
      '<div class="row"><label>时间戳样式</label><div class="grow">' + timeStyleSelect() + "</div></div>" +
      '<div class="note">时间戳显示在气泡下方。</div>' +
      "</div>";
    openModal("我的信息", html);
  }

  function timeStyleSelect() {
    const opts = [
      ["none", "不显示"],
      ["time", "只显示时间"],
      ["date", "只显示日期"],
      ["datetime", "日期 + 时间"],
      ["relative", "相对时间"]
    ];
    const cur = S().timeStyle || "time";
    return (
      '<select data-set="timeStyle">' +
      opts.map(o => '<option value="' + o[0] + '"' + (o[0] === cur ? " selected" : "") + ">" + o[1] + "</option>").join("") +
      "</select>"
    );
  }

  function renderAll(force) {
    renderTop();
    renderBadges();
    renderChat(force);
  }

  /* ===================== 定时调度 ===================== */

  /* ===================== 定时调度 ===================== */

  /* ===================== 重要日 ===================== */

  function dayStamp(ts) {
    const d = new Date(ts);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  }

  function parseDay(s) {
    const p = String(s || "")
      .split("-")
      .map(v => Number(v));
    if (p.length < 3 || !p[0] || !p[1] || !p[2]) return NaN;
    return new Date(p[0], p[1] - 1, p[2]).getTime();
  }

  function daysToDay(s) {
    const t = parseDay(s);
    if (isNaN(t)) return null;
    return Math.round((dayStamp(t) - dayStamp(Date.now())) / 86400000);
  }

  function dateStat(d) {
    const diff = daysToDay(d.date);
    if (diff === null) return { n: 0, text: "日期无效", today: false, past: true };
    if (d.type === "countdown") {
      if (diff >= 0) return { n: diff, text: diff === 0 ? "就是今天" : "还剩 " + diff + " 天", today: diff === 0, past: false };
      return { n: -diff, text: "已经过去 " + -diff + " 天", today: false, past: true };
    }
    const passed = -diff;
    if (passed >= 0) return { n: passed, text: passed === 0 ? "就是今天" : "已经 " + passed + " 天", today: passed === 0, past: true };
    return { n: -passed, text: "还有 " + -passed + " 天", today: false, past: false };
  }

  function importantOn(ts) {
    return (state.dates || []).filter(d => {
      const t = parseDay(d.date);
      if (isNaN(t)) return false;
      if (d.type === "countdown") return dayStamp(t) === dayStamp(ts);
      const src = new Date(t);
      const now = new Date(ts);
      return src.getMonth() === now.getMonth() && src.getDate() === now.getDate();
    });
  }

  function openDates() {
    dateForm = null;
    openModal("重要日", datesHTML());
  }

  function datesHTML() {
    if (dateForm) return dateFormHTML();
    const list = (state.dates || []).slice().sort((a, b) => (parseDay(a.date) || 0) - (parseDay(b.date) || 0));
    const items = list
      .map(d => {
        const st = dateStat(d);
        const big = st.today ? "今天" : st.n + " 天";
        return (
          '<div class="imp-day ' + d.type + (st.today ? " hit" : "") + '">' +
          '<div class="id-top"><span class="id-tag">' + (d.type === "countdown" ? "⏳ 倒数日" : "❤ 纪念日") + "</span>" +
          '<button class="id-del" data-act="dateDel" data-date-del="' + esc(d.id) + '" title="删除">✕</button></div>' +
          '<div class="id-title">' + esc(d.title) + "</div>" +
          '<div class="id-num">' + esc(big) + "</div>" +
          '<div class="id-sub">' + esc(st.text) + " · " + esc(d.date) + "</div>" +
          "</div>"
        );
      })
      .join("");
    const empty =
      '<div class="imp-empty"><div class="ie-emo">💝</div><b>还没有纪念日</b><span>去添加一个属于你们的日子吧~</span></div>';
    return (
      '<div class="imp-list">' + (items || empty) + "</div>" +
      '<div class="imp-bar">' +
      '<button class="btn ghost" data-act="datesClose" style="flex:0 0 96px">关闭</button>' +
      '<button class="btn primary" data-act="dateAdd" style="flex:1">＋ 新增纪念日</button>' +
      "</div>"
    );
  }

  function dateFormHTML() {
    const d = dateForm || {};
    const t = dateType;
    return (
      '<div class="row" style="margin-bottom:10px">' +
      '<button class="btn tiny ghost" data-act="dateBack">← 返回</button>' +
      '<b style="font-size:16px">＋ 添加纪念日</b>' +
      "</div>" +
      '<div class="card-box">' +
      '<div class="field"><label>🏷 标题名称</label>' +
      '<input type="text" id="dateTitleInput" maxlength="24" value="' + esc(d.title || "") + '" placeholder="例如：恋爱纪念日、梦角生日"></div>' +
      '<div class="field"><label>📅 选择日期</label>' +
      '<input type="date" id="dateDateInput" value="' + esc(d.date || "") + '"></div>' +
      '<div class="field"><label>▦ 类型</label><div class="type-pick">' +
      '<button class="tp ' + (t === "anniv" ? "on" : "") + '" data-act="dateType" data-date-type="anniv"><b>❤</b><span>纪念日</span><em>过去 → 今天</em></button>' +
      '<button class="tp ' + (t === "countdown" ? "on" : "") + '" data-act="dateType" data-date-type="countdown"><b>⏳</b><span>倒数日</span><em>今天 → 未来</em></button>' +
      "</div></div>" +
      '<div class="note">' + (t === "anniv" ? "计算从过去某一天到现在已经过了多少天（例如：恋爱纪念日）" : "计算从现在到未来某一天还剩下多少天（例如：生日、跨年）") + "</div>" +
      "</div>" +
      '<button class="btn primary block" data-act="dateSave">✔ 保存</button>'
    );
  }

  function renderDates() {
    openModal("重要日", datesHTML());
  }

  function saveDate() {
    const ti = $("#dateTitleInput");
    const di = $("#dateDateInput");
    const title = ti ? ti.value.trim() : "";
    const date = di ? di.value : "";
    if (!title) {
      toast("写个标题吧~");
      return;
    }
    if (!date || isNaN(parseDay(date))) {
      toast("选一个日期吧~");
      return;
    }
    const cur = dateForm && dateForm.id ? state.dates.filter(d => d.id === dateForm.id)[0] : null;
    if (cur) {
      cur.title = title;
      cur.date = date;
      cur.type = dateType;
    } else {
      state.dates.push({ id: uid(), title: title, date: date, type: dateType });
    }
    persist();
    dateForm = null;
    renderDates();
    toast(cur ? "已更新" : "已添加");
  }

  function checkImportantToday(silent) {
    const today = importantOn(Date.now());
    if (!today.length) return;
    const flags = state.dayFlags || (state.dayFlags = {});
    const k = "imp:" + dateKey(Date.now());
    if (flags[k]) return;
    flags[k] = true;
    persist();
    if (silent) return;
    const names = today.map(d => d.title + "（" + (d.type === "countdown" ? "倒数日" : "纪念日") + "）").join("、");
    showNotice("重要日提醒", "今天是 " + names + "，别忘了这一刻~", false);
  }

  /* ===================== 问卷 ===================== */

  function openQuiz() {
    quizForm = null;
    quizDraft = null;
    quizSettingsOpen = false;
    markQuizRead();
    openModal("问卷", quizHTML());
  }

  function quizDefaults() {
    const s = S();
    const mn = clamp(Number(s.quizReplyMin) || 5, 0.1, 720);
    const mx = clamp(Math.max(mn, Number(s.quizReplyMax) || 720), 0.1, 720);
    const skip = s.quizSkipChance != null ? clamp(Number(s.quizSkipChance), 0, 1) : 0.12;
    return { replyMin: mn, replyMax: mx, skipChance: skip };
  }

  function maxMinutesText(mx) {
    const m = Number(mx);
    const v = isFinite(m) && m > 0 ? m : 720;
    if (v < 1) return Math.max(1, Math.round(v * 60)) + " 秒";
    if (v >= 60) return Math.round(v / 60) + " 小时";
    return Math.round(v * 10) / 10 + " 分钟";
  }

  function quizWaitText(q) {
    return maxMinutesText(q && q.replyMax != null ? q.replyMax : S().quizReplyMax);
  }

  function quizSkipText(q) {
    const raw = q && q.skipChance != null ? q.skipChance : S().quizSkipChance;
    return Math.round((raw != null ? raw : 0.12) * 100) + "%";
  }

  function quizHTML() {
    if (quizForm) return quizFormHTML();
    const s = S();
    const list = (state.quizzes || []).slice().reverse();
    const items = list
      .map(q => {
        let res = "";
        if (q.status === "answered") {
          const picked = q.options[q.answer] || "";
          res =
            '<div class="qr-res ok">梦角选了「' + esc(picked) + "」" + (q.comment ? "<span>" + esc(q.comment) + "</span>" : "") + "</div>";
        } else if (q.status === "skipped") {
          res = '<div class="qr-res bad">梦角弃答了 · ' + esc(q.comment || "这个问题我不回答") + "</div>";
        } else {
          res = '<div class="qr-res wait">等待梦角选择…最长 ' + quizWaitText(q) + " · 弃答 " + quizSkipText(q) + "</div>";
        }
        const opts = q.options
          .map((o, i) => '<li class="' + (q.status === "answered" && i === q.answer ? "picked" : "") + '">' + esc(o) + "</li>")
          .join("");
        return (
          '<div class="quiz-item ' + q.status + '">' +
          '<div class="qi-top"><span>问卷 · ' + fmtDate(q.createdAt) + "</span>" +
          (q.status === "pending" ? "" : '<span class="qi-time">' + fmtDate(q.ts) + " " + fmtTime(q.ts) + "</span>") +
          (q.status === "pending" ? "" : '<button class="id-del" data-act="quizDel" data-quiz-del="' + esc(q.id) + '">✕</button>') +
          "</div>" +
          '<div class="qi-q">' + esc(q.question) + "</div>" +
          '<ol class="qi-opts">' + opts + "</ol>" +
          res +
          "</div>"
        );
      })
      .join("");
    const empty =
      '<div class="imp-empty"><div class="ie-emo">📋</div><b>还没有问卷</b><span>问梦角一个问题吧，它会随机选一个答案~</span></div>';
    return (
      '<div class="quiz-list">' + (items || empty) + "</div>" +
      '<div class="imp-bar">' +
      '<button class="btn ghost" data-act="quizClose" style="flex:0 0 96px">关闭</button>' +
      '<button class="btn primary" data-act="quizAdd" style="flex:1">＋ 新建问卷</button>' +
      "</div>"
    );
  }

  function quizFormHTML() {
    const d = quizDraft;
    const opts = d.options
      .map(
        (o, i) =>
          '<div class="qopt"><span class="qo-idx">' + "ABCDEF"[i] + '</span><input type="text" maxlength="24" data-qopt="' + i + '" value="' + esc(o) + '">' +
          '<button class="qopt-del" data-act="quizOptDel" data-opt="' + i + '">✕</button></div>'
      )
      .join("");
    return (
      '<div class="row" style="margin-bottom:10px">' +
      '<button class="btn tiny ghost" data-act="quizBack">← 返回</button>' +
      '<b style="font-size:16px">＋ 新建问卷</b></div>' +
      '<div class="card-box">' +
      '<div class="field"><label>❓ 你的问题</label>' +
      '<input type="text" id="quizQ" maxlength="60" value="' + esc(d.question) + '" placeholder="例如：今天想吃什么？"></div>' +
      '<div class="field"><label>▦ 选项（2 ~ 8 个，数量由你决定）</label><div class="qopts">' + opts + "</div>" +
      '<button class="btn ghost block" data-act="quizOptAdd" style="margin-top:8px">＋ 添加选项</button></div>' +
      '<div class="quiz-setline">' +
      '<button class="btn tiny ghost" data-act="quizSettings">问卷设置（作答 / 弃答）</button>' +
      '<span class="hint">最长 ' + maxMinutesText(d.replyMax) + " · 弃答 " + Math.round((d.skipChance != null ? d.skipChance : 0.12) * 100) + "%</span>" +
      "</div>" +
      "</div>" +
      '<button class="btn primary block" data-act="quizSave">✓ 提交问卷</button>' +
      '<div class="note" style="margin-top:8px">提交后梦角会在设定时间内随机选一个选项，也有概率弃答。设置只对这份问卷生效。</div>'
    );
  }

  function quizSettingsHTML() {
    const d = quizDraft;
    const pct = Math.round((d.skipChance != null ? d.skipChance : 0.12) * 100);
    return (
      '<div class="row" style="margin-bottom:10px">' +
      '<button class="btn tiny ghost" data-act="quizSettingsBack">← 返回</button>' +
      '<b style="font-size:16px">问卷设置</b></div>' +
      '<div class="card-box">' +
      '<div class="field"><label>作答等待时间（分钟，最长 720 分钟 = 12 小时，可填小数）</label><div class="pair">' +
      '<div style="flex:1;min-width:110px"><div class="note" style="margin:0 0 4px">最短</div>' +
      '<input type="number" id="qsMin" step="0.1" min="0.1" max="720" value="' + d.replyMin + '"></div>' +
      '<div style="flex:1;min-width:110px"><div class="note" style="margin:0 0 4px">最长</div>' +
      '<input type="number" id="qsMax" step="0.1" min="0.1" max="720" value="' + d.replyMax + '"></div>' +
      "</div></div>" +
      '<div class="field"><label>梦角弃答概率 <span id="qsSkipVal">' + pct + "%</span></label>" +
      '<input type="range" id="qsSkip" min="0" max="100" step="1" value="' + pct + '">' +
      '<div class="note">命中时梦角会「弃答」，提醒会显示为红色。</div></div>' +
      "</div>" +
      '<button class="btn primary block" data-act="quizSettingsSave">✓ 保存</button>' +
      '<div class="note" style="margin-top:8px">这些设置只对当前这份问卷生效。</div>'
    );
  }

  function renderQuiz() {
    openModal("问卷", quizSettingsOpen ? quizSettingsHTML() : quizHTML());
    syncSettingUI();
    bindSteppers();
  }

  function saveQuiz() {
    const qi = $("#quizQ");
    const q = qi ? qi.value.trim() : "";
    if (!q) {
      toast("写个问题吧~");
      return;
    }
    const opts = $$("#modalBody [data-qopt]")
      .map(i => i.value.trim())
      .filter(Boolean);
    if (opts.length < 2) {
      toast("至少要有 2 个选项");
      return;
    }
    const d = quizDraft || quizDefaults();
    const replyMin = clamp(Number(d.replyMin) || 5, 0.1, 720);
    const replyMax = clamp(Math.max(replyMin, Number(d.replyMax) || 720), 0.1, 720);
    const skipChance = clamp(d.skipChance != null ? Number(d.skipChance) : 0.12, 0, 1);
    const quiz = {
      id: uid(),
      question: q,
      options: opts,
      createdAt: Date.now(),
      status: "pending",
      answer: -1,
      comment: "",
      ts: 0,
      read: true,
      replyMin: replyMin,
      replyMax: replyMax,
      skipChance: skipChance
    };
    state.quizzes.push(quiz);
    scheduleQuizAnswer(quiz);
    persist();
    quizForm = null;
    quizSettingsOpen = false;
    quizDraft = null;
    renderQuiz();
    toast("问卷已送出，梦角会在 " + quizWaitText(quiz) + " 内选择");
  }

  function scheduleQuizAnswer(q) {
    const def = quizDefaults();
    const mn = clamp(Number(q.replyMin) || def.replyMin, 0.1, 720);
    const mx = clamp(Math.max(mn, Number(q.replyMax) || def.replyMax), 0.1, 720);
    const wait = randInt(Math.round(mn * 60), Math.round(mx * 60)) * 1000;
    state.timers.quizReplies = state.timers.quizReplies || {};
    state.timers.quizReplies[q.id] = Date.now() + wait;
    armQuizReplies();
  }

  function armQuizReplies() {
    clearTimeout(handles.quizReply);
    const map = state.timers.quizReplies || {};
    const ids = Object.keys(map).filter(id => (state.quizzes || []).some(q => q.id === id && q.status === "pending"));
    if (!ids.length) return;
    ids.sort((a, b) => map[a] - map[b]);
    handles.quizReply = setTimeout(() => fireQuizAnswer(ids[0]), clamp(map[ids[0]] - Date.now(), 300, 2147483000));
  }

  function fireQuizAnswer(id) {
    const map = state.timers.quizReplies || {};
    delete map[id];
    persist();
    armQuizReplies();
    const q = (state.quizzes || []).filter(x => x.id === id)[0];
    if (!q || q.status !== "pending") return;
    const s = S();
    const skip = Math.random() < (q.skipChance != null ? q.skipChance : s.quizSkipChance != null ? s.quizSkipChance : 0.12);
    q.ts = Date.now();
    q.read = false;
    if (skip) {
      q.status = "skipped";
      q.answer = -1;
      q.comment = pickOne(DATA.QUIZ_SKIP_LINES);
    } else {
      q.status = "answered";
      q.answer = randInt(0, q.options.length - 1);
      q.comment = Math.random() < 0.6 ? pickOne(DATA.QUIZ_COMMENTS) : "";
    }
    persist();
    renderBadges();
    refreshHomeLight(true);
    if (!el.modal.hidden && el.modalTitle.textContent === "问卷") renderQuiz();
    showNotice(
      skip ? "梦角弃答了" : "梦角回答了你的问卷",
      skip ? "「" + q.question + "」" + q.comment : "「" + q.question + "」→ " + q.options[q.answer],
      skip
    );
  }

  function markQuizRead() {
    let touched = false;
    (state.quizzes || []).forEach(q => {
      if (!q.read && q.status !== "pending") {
        q.read = true;
        touched = true;
      }
    });
    if (touched) {
      persist();
      renderBadges();
    }
  }

  function showNotice(title, body, danger) {
    const box = $("#miniNotice");
    if (!box) return;
    const ico = $("#mnIco");
    if (ico) ico.textContent = danger ? "💢" : "📋";
    $("#mnTitle").textContent = title;
    $("#mnBody").textContent = body;
    box.classList.toggle("bad", !!danger);
    box.hidden = false;
    clearTimeout(box._t);
    box._t = setTimeout(() => (box.hidden = true), 6000);
  }

  function setTimer(kind, delay) {
    state.timers[kind] = Date.now() + Math.max(0, delay);
    persist();
    armTimer(kind);
  }

  function armTimer(kind) {
    clearTimeout(handles[kind]);
    const due = state.timers[kind];
    if (!due) return;
    const wait = clamp(due - Date.now(), 200, 2147483000);
    handles[kind] = setTimeout(() => {
      const fn = {
        reply: fireReply,
        proactive: fireProactive,
        call: fireProactiveCall,
        letter: fireProactiveLetter,
        moment: fireProactiveMoment,
        mood: fireMood
      }[kind];
      if (fn) fn();
    }, wait);
  }

  function armAll() {
    ["reply", "proactive", "call", "letter", "moment", "mood"].forEach(armTimer);
    armLetterReplies();
  }

  function armLetterReplies() {
    clearTimeout(handles.letterReply);
    const map = state.timers.letterReplies || {};
    const ids = Object.keys(map).filter(id => state.letters.filter(l => l.id === id && l.dir === "out").length);
    if (!ids.length) return;
    ids.sort((a, b) => map[a] - map[b]);
    const due = map[ids[0]];
    const wait = clamp(due - Date.now(), 300, 2147483000);
    handles.letterReply = setTimeout(() => fireLetterReply(ids[0]), wait);
  }

  function scheduleReply() {
    const s = S();
    const max = Math.max(s.replyMin, s.replyMax);
    setTimer("reply", randInt(s.replyMin, max) * 1000);
    typingOn = true;
    renderChat();
  }

  function fireReply() {
    const conv = state;
    conv.timers.reply = null;
    persist();
    typingOn = true;
    if (conv.id === state.id) renderChat();
    setTimeout(() => {
      typingOn = false;
      if (conv.id === state.id) renderChat();
      const s = conv.settings || {};
      if (Math.random() < (s.replyChance != null ? s.replyChance : 0.75)) {
        replyToConv(conv);
        if (conv.id === state.id && Math.random() < (s.patChance != null ? s.patChance : 0.12)) {
          setTimeout(() => aiPat(false), randInt(1500, 6000));
        }
      } else if (conv.id === state.id && Math.random() < 0.35) {
        setTimeout(() => aiPat(false), randInt(30000, 90000));
      }
    }, randInt(600, 1600));
  }

  function scheduleNext(key, minUnit, maxUnit, unitMs) {
    const s = S();
    const min = Math.max(0, Number(s[minUnit]));
    const max = Math.max(min, Number(s[maxUnit]));
    setTimer(key, randInt(min, max) * unitMs);
  }

  function scheduleMomentPost() {
    const s = S();
    const min = Math.max(10, Number(s.momentMin) || 10);
    const max = Math.max(min, Number(s.momentMax) || min);
    setTimer("moment", randInt(min, max) * 60000);
  }

  function fireProactive() {
    state.timers.proactive = null;
    const s = S();
    if (s.proactiveOn && Math.random() < s.proactiveChance) {
      aiSend(buildAiText(), Math.random() < s.stickerChance ? "sticker" : "text");
      if (Math.random() < s.patChance) setTimeout(() => aiPat(false), randInt(1200, 5000));
    }
    scheduleNext("proactive", "proactiveMin", "proactiveMax", 60000);
  }

  function fireProactiveCall() {
    state.timers.call = null;
    const s = S();
    if (calls.length < 3 && !document.hidden) {
      if (!hasCallForConv(state.id) && s.callOn && Math.random() < s.callChance) {
        startCall("in", Math.random() < 0.4 ? "video" : "voice", state);
      } else {
        const others = Store.all().filter(
          c => c.id !== state.id && !hasCallForConv(c.id) && c.settings && c.settings.callOn !== false
        );
        if (others.length && Math.random() < 0.45) {
          const conv = pickOne(others);
          const os = conv.settings || {};
          const oc = os.callChance != null ? Number(os.callChance) : 0.45;
          if (Math.random() < oc * 0.6) startCall("in", Math.random() < 0.4 ? "video" : "voice", conv);
        }
      }
    }
    scheduleNext("call", "callMin", "callMax", 60000);
  }

  function fireProactiveLetter() {
    state.timers.letter = null;
    const s = S();
    if (s.letterOn && Math.random() < s.letterChance) aiWriteLetter();
    scheduleNext("letter", "letterMin", "letterMax", 60000);
  }

  function fireProactiveMoment() {
    state.timers.moment = null;
    const s = S();
    if (s.momentAutoOn && Math.random() < s.momentChance) createCharacterMoment(state);
    scheduleMomentPost();
  }

  function fireMood() {
    state.timers.mood = null;
    refreshMood();
    setTimer("mood", Math.max(1, S().moodHours) * 3600000);
  }

  function fireLetterReply(id) {
    const map = state.timers.letterReplies || {};
    delete map[id];
    persist();
    armLetterReplies();
    const l = state.letters.filter(x => x.id === id)[0];
    if (!l) return;
    if (!Array.isArray(l.replies)) l.replies = [];
    l.replies.push({ role: "ai", text: buildLetterText(), ts: Date.now(), read: false });
    l.replied = true;
    l.replyId = null;
    pushMsg({ role: "ai", kind: "letter", text: "", letterId: l.id });
    pushMsg({ role: "ai", kind: "note", text: state.peer.name + " 回信了，去「写信」里看看吧" });
    renderAll(true);
    if (!el.modal.hidden && el.modalTitle.textContent === "信件") renderLetterPanel();
    toast(state.peer.name + " 回信了 ✉️");
  }

  function ensureSeedTimers() {
    const t = state.timers;
    if (!t.proactive) scheduleNext("proactive", "proactiveMin", "proactiveMax", 60000);
    if (!t.call) scheduleNext("call", "callMin", "callMax", 60000);
    if (!t.letter) scheduleNext("letter", "letterMin", "letterMax", 60000);
    if (!t.moment) scheduleMomentPost();
    if (!t.mood) setTimer("mood", Math.max(1, S().moodHours) * 3600000);
    armQuizReplies();
    if (!state.moodLog.length) {
      state.moodLog.unshift({ ts: Date.now(), emoji: state.mood.emoji, status: state.mood.status.slice() });
      persist();
    }
  }

  function rescheduleAll() {
    scheduleNext("proactive", "proactiveMin", "proactiveMax", 60000);
    scheduleNext("call", "callMin", "callMax", 60000);
    scheduleNext("letter", "letterMin", "letterMax", 60000);
    scheduleMomentPost();
    setTimer("mood", Math.max(1, S().moodHours) * 3600000);
    typingOn = false;
    renderChat();
  }

  /* ===================== 后台消息 / 信件 / 问卷 ===================== */

  function pickCardsFor(conv, n) {
    const pool = (conv.cards && conv.cards.length ? conv.cards : Store.defaultCards()).map(cardText);
    const got = pickN(pool, Math.max(1, n || 1));
    return got.length ? got : ["……"];
  }

  function buildAiTextFor(conv) {
    const s = conv.settings || {};
    if (s.combine) {
      const mn = s.combineMin != null ? s.combineMin : 1;
      const mx = Math.max(mn, s.combineMax != null ? s.combineMax : 1);
      return pickCardsFor(conv, randInt(mn, mx)).join(" ");
    }
    return pickCardsFor(conv, Math.random() < 0.22 ? 2 : 1).join("");
  }

  function lastUserTextFor(conv) {
    const msgs = conv.messages || [];
    let seen = 0;
    for (let i = msgs.length - 1; i >= 0 && seen < 12; i--) {
      const m = msgs[i];
      seen++;
      if (m.role === "me" && m.kind === "text" && !m.recalled && m.text) return m.text.slice(0, 40);
    }
    return null;
  }

  function sendAiToConv(conv, text) {
    const s = conv.settings || {};
    if (Math.random() < (s.stickerChance != null ? s.stickerChance : 0.14) && conv.customStickers && conv.customStickers.length) {
      pushMsgTo(conv, { role: "ai", kind: "sticker", img: pickOne(conv.customStickers).src, text: text || "" });
    } else {
      pushMsgTo(conv, { role: "ai", kind: "text", text: text });
    }
    if (conv.id === state.id && chatOpen) renderChat();
  }

  function replyToConv(conv) {
    if (!conv) return;
    const s = conv.settings || {};
    const msg = { role: "ai", kind: "text", text: buildAiTextFor(conv) };
    const quote = lastUserTextFor(conv);
    if (quote && Math.random() < (s.quoteChance != null ? s.quoteChance : 0.25)) {
      msg.quote = { role: "me", name: state.user.name, text: quote };
    }
    let fused = false;
    if (Math.random() < (s.stickerChance != null ? s.stickerChance : 0.14) && conv.customStickers && conv.customStickers.length) {
      msg.kind = "sticker";
      msg.img = pickOne(conv.customStickers).src;
      fused = true;
    }
    pushMsgTo(conv, msg);
    if (conv.id === state.id && chatOpen) renderChat();
    if (!fused && Math.random() < (s.stickerChance != null ? s.stickerChance : 0.14)) {
      setTimeout(() => {
        pushMsgTo(conv, { role: "ai", kind: "emoji", text: randomEmoji() });
        if (conv.id === state.id && chatOpen) renderChat();
      }, randInt(600, 1800));
    }
  }

  function scheduleConvTimer(conv, key, minKey, maxKey, unitMs) {
    const s = conv.settings || {};
    const mn = Math.max(0, Number(s[minKey]));
    const mx = Math.max(mn, Number(s[maxKey]));
    conv.timers[key] = Date.now() + randInt(mn, mx) * unitMs;
  }

  function fireProactiveTo(conv) {
    conv.timers.proactive = null;
    const s = conv.settings || {};
    if (s.proactiveOn && Math.random() < (s.proactiveChance != null ? s.proactiveChance : 0.6)) {
      sendAiToConv(conv, buildAiTextFor(conv));
    }
    scheduleConvTimer(conv, "proactive", "proactiveMin", "proactiveMax", 60000);
    persist();
  }

  function buildLetterTextFor(conv) {
    const s = conv.settings || {};
    const mn = clamp(Math.round(s.letterSentMin || 1), 1, 30);
    const mx = clamp(Math.round(s.letterSentMax || mn), mn, 30);
    const n = randInt(mn, mx);
    const parts = [];
    for (let i = 0; i < n; i++) parts.push(pickCardsFor(conv, 1)[0]);
    const brk = Math.random() < (s.letterBreakChance != null ? s.letterBreakChance : 0.6);
    if (!brk) return joinLetterParts(parts);
    const per = randInt(1, Math.max(1, s.letterParaMax != null ? s.letterParaMax : 2));
    const paras = [];
    for (let i = 0; i < parts.length; i += per) paras.push(joinLetterParts(parts.slice(i, i + per)));
    return paras.join("\n\n");
  }

  function writeLetterTo(conv) {
    const letter = {
      id: uid(),
      dir: "in",
      title: "一条来自" + conv.peer.name + "的讯息请查收",
      content: buildLetterTextFor(conv),
      ts: Date.now(),
      read: false
    };
    conv.letters.push(letter);
    pushMsgTo(conv, { role: "ai", kind: "letter", text: "", letterId: letter.id });
    updateHomeBadges();
    refreshHomeLight(true);
  }

  function fireLetterReplyTo(conv, id) {
    const map = conv.timers.letterReplies || {};
    delete map[id];
    const l = (conv.letters || []).filter(x => x.id === id)[0];
    if (!l) {
      persist();
      return;
    }
    if (!Array.isArray(l.replies)) l.replies = [];
    l.replies.push({ role: "ai", text: buildLetterTextFor(conv), ts: Date.now(), read: false });
    l.replied = true;
    l.replyId = null;
    pushMsgTo(conv, { role: "ai", kind: "letter", text: "", letterId: l.id });
    pushMsgTo(conv, { role: "ai", kind: "note", text: conv.peer.name + " 回信了，去「写信」里看看吧" });
    persist();
    updateHomeBadges();
    refreshHomeLight(true);
  }

  function fireQuizAnswerTo(conv, id) {
    const map = conv.timers.quizReplies || {};
    delete map[id];
    const q = (conv.quizzes || []).filter(x => x.id === id)[0];
    if (!q || q.status !== "pending") {
      persist();
      return;
    }
    const s = conv.settings || {};
    const skip = Math.random() < (q.skipChance != null ? q.skipChance : s.quizSkipChance != null ? s.quizSkipChance : 0.12);
    q.ts = Date.now();
    q.read = false;
    if (skip) {
      q.status = "skipped";
      q.answer = -1;
      q.comment = pickOne(DATA.QUIZ_SKIP_LINES);
    } else {
      q.status = "answered";
      q.answer = randInt(0, q.options.length - 1);
      q.comment = Math.random() < 0.6 ? pickOne(DATA.QUIZ_COMMENTS) : "";
    }
    persist();
    updateHomeBadges();
    refreshHomeLight(true);
  }

  function refreshMoodTo(conv) {
    conv.timers.mood = null;
    const s = conv.settings || {};
    if (Math.random() <= (s.moodChange != null ? s.moodChange : 0.7)) {
      const oldEmoji = conv.mood && conv.mood.emoji;
      let emoji = pickOne(DATA.MOOD_EMOJI);
      let guard = 0;
      while (emoji === oldEmoji && guard++ < 6) emoji = pickOne(DATA.MOOD_EMOJI);
      const status = pickCardsFor(conv, randInt(1, 3));
      conv.mood = { emoji: emoji, status: status, ts: Date.now() };
      conv.moodLog.unshift({ ts: Date.now(), emoji: emoji, status: status.slice() });
      if (conv.moodLog.length > 500) conv.moodLog.length = 500;
    }
    conv.timers.mood = Date.now() + Math.max(1, s.moodHours || 1) * 3600000;
    persist();
  }

  let backgroundBusy = false;
  function backgroundTick() {
    if (backgroundBusy) return;
    backgroundBusy = true;
    try {
      const now = Date.now();
      let seeded = false;
      let touched = false;
      Store.all().forEach(conv => {
        if (conv.id === state.id) return;
        const s = conv.settings || {};
        if (!conv.timers.proactive) {
          const mn = Math.max(0, Number(s.proactiveMin != null ? s.proactiveMin : 1));
          const mx = Math.max(mn, Number(s.proactiveMax != null ? s.proactiveMax : 15));
          conv.timers.proactive = now + randInt(mn, mx) * 60000;
          seeded = true;
        }
        if (!conv.timers.letter) {
          const mn = Math.max(60, Number(s.letterMin != null ? s.letterMin : 60));
          const mx = Math.max(mn, Number(s.letterMax != null ? s.letterMax : 1440));
          conv.timers.letter = now + randInt(mn, mx) * 60000;
          seeded = true;
        }
        if (!conv.timers.mood) {
          conv.timers.mood = now + Math.max(1, s.moodHours || 1) * 3600000;
          seeded = true;
        }
        if (conv.timers.reply && conv.timers.reply <= now) {
          conv.timers.reply = null;
          const rs = conv.settings || {};
          if (Math.random() < (rs.replyChance != null ? rs.replyChance : 0.75)) replyToConv(conv);
          touched = true;
        }
        if (conv.timers.proactive && conv.timers.proactive <= now) {
          fireProactiveTo(conv);
          touched = true;
        }
        if (conv.timers.letter && conv.timers.letter <= now) {
          conv.timers.letter = null;
          const ls = conv.settings || {};
          if (ls.letterOn && Math.random() < (ls.letterChance != null ? ls.letterChance : 0.6)) writeLetterTo(conv);
          scheduleConvTimer(conv, "letter", "letterMin", "letterMax", 60000);
          touched = true;
        }
        if (conv.timers.mood && conv.timers.mood <= now) {
          refreshMoodTo(conv);
          touched = true;
        }
        if (conv.timers.quizReplies) {
          Object.keys(conv.timers.quizReplies).forEach(id => {
            if (conv.timers.quizReplies[id] <= now) {
              fireQuizAnswerTo(conv, id);
              touched = true;
            }
          });
        }
        if (conv.timers.letterReplies) {
          Object.keys(conv.timers.letterReplies).forEach(id => {
            if (conv.timers.letterReplies[id] <= now) {
              fireLetterReplyTo(conv, id);
              touched = true;
            }
          });
        }
      });
      if (seeded || touched) persist();
      if (touched) {
        updateHomeBadges();
        refreshHomeLight(true);
      }
    } finally {
      backgroundBusy = false;
    }
  }

  /* ===================== 心情手账 ===================== */

  function refreshMood() {
    const s = S();
    if (Math.random() > s.moodChange) {
      renderTop();
      return;
    }
    const oldEmoji = state.mood.emoji;
    let emoji = pickOne(DATA.MOOD_EMOJI);
    let guard = 0;
    while (emoji === oldEmoji && guard++ < 6) emoji = pickOne(DATA.MOOD_EMOJI);
    const status = pickCards(randInt(1, 3));
    state.mood = { emoji: emoji, status: status, ts: Date.now() };
    state.moodLog.unshift({ ts: Date.now(), emoji: emoji, status: status.slice() });
    if (state.moodLog.length > 500) state.moodLog.length = 500;
    persist();
    renderTop();
  }

  /* ===================== 梦角行为 ===================== */

  function buildAiText() {
    const s = S();
    if (s.combine) {
      const n = randInt(s.combineMin, Math.max(s.combineMin, s.combineMax));
      return pickCards(n).join(" ");
    }
    const n = Math.random() < 0.22 ? 2 : 1;
    return pickCards(n).join("");
  }

  function joinLetterParts(list) {
    const END = /[。！？…~，、,!?]$/;
    let t = "";
    list.forEach((raw, i) => {
      const card = String(raw == null ? "" : raw).trim();
      if (!card) return;
      if (!t) {
        t = card;
        return;
      }
      t += END.test(t) ? card : (Math.random() < 0.35 ? "。" : "，") + card;
    });
    t = t.trim();
    if (!t) return "……";
    if (!/[。！？…~]$/.test(t)) t += "。";
    return t;
  }

  function buildLetterText() {
    const s = S();
    const mn = clamp(Math.round(s.letterSentMin || 1), 1, 30);
    const mx = clamp(Math.round(s.letterSentMax || mn), mn, 30);
    const n = randInt(mn, mx);
    const parts = [];
    for (let i = 0; i < n; i++) parts.push(pickCards(1)[0]);
    const brk = Math.random() < (s.letterBreakChance != null ? s.letterBreakChance : 0.6);
    if (!brk) return joinLetterParts(parts);
    const per = randInt(1, Math.max(1, s.letterParaMax != null ? s.letterParaMax : 2));
    const paras = [];
    for (let i = 0; i < parts.length; i += per) paras.push(joinLetterParts(parts.slice(i, i + per)));
    return paras.join("\n\n");
  }

  function renderText(t) {
    return esc(t).replace(/[ \t]{3,}/g, "  ");
  }

  function randomEmoji() {
    const common = state.emojis["常用"] || Object.keys(state.emojis).map(k => state.emojis[k]).flat();
    return common.length ? pickOne(common) : pickOne(DATA.MOOD_EMOJI);
  }

  function aiSend(text, kind, stickerSrc) {
    if (kind === "sticker") {
      const src = stickerSrc || (state.customStickers.length && Math.random() < 0.35 ? pickOne(state.customStickers).src : null);
      if (src) pushMsg({ role: "ai", kind: "sticker", img: src, text: text || "" });
      else if (text) {
        pushMsg({ role: "ai", kind: "text", text: text });
        pushMsg({ role: "ai", kind: "emoji", text: randomEmoji() });
      } else pushMsg({ role: "ai", kind: "emoji", text: randomEmoji() });
    } else {
      pushMsg({ role: "ai", kind: "text", text: text });
    }
    renderAll(true);
  }

  function aiSendMsg(msg) {
    pushMsg(msg);
    renderAll(true);
  }

  function aiReply() {
    const s = S();
    const quote = lastUserText();
    const msg = { role: "ai", kind: "text", text: buildAiText() };
    if (quote && Math.random() < s.quoteChance) msg.quote = { role: "me", name: state.user.name, text: quote };
    let fused = false;
    if (Math.random() < s.stickerChance && state.customStickers.length) {
      msg.kind = "sticker";
      msg.img = pickOne(state.customStickers).src;
      fused = true;
    }
    aiSendMsg(msg);
    if (!fused && Math.random() < s.stickerChance) {
      setTimeout(() => aiSend(randomEmoji(), "emoji"), randInt(600, 1800));
    }
    if (Math.random() < s.patChance) setTimeout(() => aiPat(false), randInt(1500, 6000));
  }

  function lastUserText() {
    let seen = 0;
    for (let i = state.messages.length - 1; i >= 0 && seen < 12; i--) {
      const m = state.messages[i];
      seen++;
      if (m.role === "me" && m.kind === "text" && !m.recalled && m.text) return m.text.slice(0, 40);
    }
    return null;
  }

  function shakePeer() {
    const ava = el.peerBox.querySelector(".avatar");
    if (!ava) return;
    ava.classList.remove("pat-anim");
    void ava.offsetWidth;
    ava.classList.add("pat-anim");
  }

  function aiPat(fromUser) {
    pushMsg({ role: "sys", kind: "pat", mine: !!fromUser, text: patLine() });
    if (fromUser) {
      shakePeer();
      renderAll(true);
      return;
    }
    shakePeer();
    renderAll(true);
    if (Math.random() < 0.35) {
      setTimeout(() => aiSend(buildAiText()), randInt(800, 2000));
    }
  }

  function doUserPat() {
    aiPat(true);
    shakePeer();
    const s = S();
    if (Math.random() < (s.patReplyChance != null ? s.patReplyChance : 0.7)) {
      setTimeout(() => {
        pushMsg({ role: "sys", kind: "pat", mine: false, text: patLine() });
        if (Math.random() < 0.55) setTimeout(() => aiSend(buildAiText()), randInt(700, 1800));
      }, randInt(700, 2400));
    } else if (Math.random() < 0.5) {
      setTimeout(() => aiSend(buildAiText()), randInt(900, 2500));
    }
  }

  /* ===================== 写信 ===================== */

  function aiWriteLetter() {
    const title = "一条来自" + state.peer.name + "的讯息请查收";
    const letter = {
      id: uid(),
      dir: "in",
      title: title,
      content: buildLetterText(),
      ts: Date.now(),
      read: false
    };
    state.letters.push(letter);
    pushMsg({ role: "ai", kind: "letter", text: "", letterId: letter.id });
    renderAll(true);
    toast(state.peer.name + " 给你写了信 ✉️");
  }

  function sendLetter(title, content) {
    const letter = { id: uid(), dir: "out", title: title, content: content, ts: Date.now(), read: true, replied: false };
    state.letters.push(letter);
    pushMsg({ role: "me", kind: "letter", text: "", letterId: letter.id });
    const s = S();
    if (!state.timers.letterReplies) state.timers.letterReplies = {};
    const mn = Math.max(0.05, Number(s.letterReplyMin) || 1);
    const mx = Math.max(mn, Number(s.letterReplyMax) || mn);
    const delay = Math.max(1000, Math.round(rand(mn * 60000, mx * 60000)));
    state.timers.letterReplies[letter.id] = Date.now() + delay;
    persist();
    armLetterReplies();
    renderAll(true);
    const mins = Math.round(delay / 60000);
    toast("信已寄出，" + state.peer.name + " 会在 " + (mins >= 60 ? Math.round(mins / 60) + " 小时左右" : mins + " 分钟左右") + "回信");
  }

  /* ===================== 字卡导入 ===================== */

  function importCards(text, mode, groupId) {
    const raw = String(text)
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(Boolean);
    const seen = new Set();
    const lines = [];
    raw.forEach(l => {
      if (seen.has(l)) return;
      seen.add(l);
      lines.push(l);
    });
    const dupInText = raw.length - lines.length;
    const gid = groupId || "none";
    let added = 0;
    let dup = dupInText;
    if (mode === "replace") {
      const have = new Set(state.cards.map(cardText));
      dup = 0;
      state.cards = lines.map(l => ({ text: l, group: have.has(l) ? "none" : gid }));
      added = state.cards.length;
    } else {
      const have = new Set(state.cards.map(cardText));
      const fresh = lines.filter(l => !have.has(l));
      dup = dupInText + (lines.length - fresh.length);
      added = fresh.length;
      state.cards = state.cards.concat(fresh.map(l => ({ text: l, group: gid })));
    }
    persist();
    return { added: added, dup: dup };
  }

  function groupName(id) {
    const g = state.groups.filter(x => x.id === id)[0];
    return g ? g.name : "未分组";
  }

  function groupCount(id) {
    return state.cards.filter(c => (c.group || "none") === id).length;
  }

  function groupBarHTML() {
    const bar = [{ id: "all", name: "全部" }].concat(state.groups);
    return (
      '<div class="grp-bar">' +
      bar
        .map(g => {
          const isAll = g.id === "all";
          const isNone = g.id === "none";
          const n = isAll ? state.cards.length : groupCount(g.id);
          const active = cardGroup === g.id;
          return (
            '<div class="grp-chip' + (active ? " active" : "") + (cardBatch && active && !isAll ? " picked-group" : "") + '" data-grp="' + esc(g.id) + '">' +
            (isAll || isNone ? "" : '<button class="gc-btn gc-edit" data-act="renameGroup" data-gid="' + esc(g.id) + '" title="重命名分组">✎</button>') +
            '<span class="gc-name">' + esc(g.name) + "</span>" +
            '<span class="n">' + n + "</span>" +
            (isAll || isNone ? "" : '<button class="gc-btn gc-del" data-act="delGroup" data-gid="' + esc(g.id) + '" title="只删分组，字卡移入未分组">✕</button>') +
            "</div>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function groupBarRefresh() {
    const bar = $("#modalBody .grp-bar");
    if (!bar) return;
    bar.outerHTML = groupBarHTML();
  }

  function filteredCards() {
    const q = cardSearch.trim().toLowerCase();
    return state.cards
      .map((c, i) => ({ c: c, i: i }))
      .filter(o => cardGroup === "all" || (o.c.group || "none") === cardGroup)
      .filter(o => !q || o.c.text.toLowerCase().indexOf(q) >= 0);
  }

  function renderCardList() {
    const box = $("#cardList");
    if (!box) return;
    const picked = Object.keys(cardPick).filter(k => cardPick[k]).length;
    const list = filteredCards();
    box.innerHTML =
      '<div class="list-tools">' +
      '<button class="btn tiny ' + (cardBatch ? "" : "ghost") + '" data-act="cardBatch">' + (cardBatch ? "退出批量管理" : "批量管理") + "</button>" +
      '<button class="btn tiny ghost" data-act="cardPickAll">全选当前（' + list.length + "）</button>" +
      '<button class="btn tiny ghost" data-act="cardMoveGroup">批量移动分组</button>' +
      '<button class="btn tiny danger" data-act="cardBatchDel">批量删除</button>' +
      '<span class="hint" id="cardPicked">' +
      (picked
        ? "已选 " + picked + " 条"
        : cardBatch && cardGroup !== "all"
        ? "未勾选时＝删除分组「" + groupName(cardGroup) + "」及内容"
        : "已选 0 条") +
      "</span>" +
      "</div>" +
      (list.length
        ? list
            .map(o => {
              if (editingCard === o.i) {
                return (
                  '<div class="card-row sel" data-card-row="' + o.i + '">' +
                  '<div class="card-edit"><input type="text" id="cardEditInput" value="' + esc(o.c.text) + '" maxlength="120">' +
                  '<button class="btn tiny" data-card-save="' + o.i + '">保存</button>' +
                  '<button class="btn tiny ghost" data-card-cancel="1">取消</button></div></div>'
                );
              }
              return (
                '<div class="card-row' + (cardPick[o.i] ? " sel" : "") + '" data-card-row="' + o.i + '">' +
                (cardBatch ? '<button class="pick-box' + (cardPick[o.i] ? " on" : "") + '" data-card-pick="' + o.i + '">' + (cardPick[o.i] ? "✓" : "") + "</button>" : "") +
                '<span class="ct">' + esc(o.c.text) + "</span>" +
                '<span class="cg">' + esc(groupName(o.c.group || "none")) + "</span>" +
                '<button class="btn tiny ghost" data-card-edit="' + o.i + '">编辑</button>' +
                '<button class="btn tiny ghost" data-card-del="' + o.i + '">删</button>' +
                "</div>"
              );
            })
            .join("")
        : '<div class="empty">没有匹配的字卡</div>');
  }

  function startCardEdit(i) {
    editingCard = i;
    renderCardList();
    const inp = $("#cardEditInput");
    if (inp) {
      inp.focus();
      const v = inp.value.length;
      inp.setSelectionRange(v, v);
      inp.onkeydown = ev => {
        if (ev.key === "Enter") saveCardEdit(i);
        if (ev.key === "Escape") {
          editingCard = null;
          renderCardList();
        }
      };
    }
  }

  function saveCardEdit(i) {
    const inp = $("#cardEditInput");
    const val = inp ? inp.value.trim() : "";
    editingCard = null;
    if (!val) {
      renderCardList();
      toast("字卡内容不能为空");
      return;
    }
    if (state.cards[i]) {
      const dup = state.cards.filter((c, k) => k !== i && c.text === val).length;
      if (dup > 0 && !confirm("已存在相同字卡，仍要保存吗？")) {
        renderCardList();
        return;
      }
      state.cards[i].text = val;
      persist();
      toast("已保存修改");
    }
    renderCardList();
  }

  function exportCards() {
    const blob = new Blob([state.cards.join("\n")], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "字卡库.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }

  /* ===================== 字卡文件导入 ===================== */

  function readFileTextSmart(file) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onerror = () => reject(new Error("文件读取失败"));
      fr.onload = () => {
        const buf = fr.result;
        let text = new TextDecoder("utf-8").decode(buf);
        if (text.indexOf("\uFFFD") >= 0) {
          try {
            text = new TextDecoder("gbk").decode(buf);
          } catch (e) {}
        }
        resolve(text.replace(/^\uFEFF/, ""));
      };
      fr.readAsArrayBuffer(file);
    });
  }

  function parseTextEntries(text) {
    const out = [];
    let cur = "";
    String(text)
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .forEach(line => {
        const t = line.trim();
        if (!t) return;
        const m = t.match(/^[\[【](.{1,20})[\]】]$/);
        if (m) {
          cur = m[1].trim();
          return;
        }
        out.push({ text: t, groupName: cur });
      });
    return out;
  }

  function parseJsonCards(data) {
    const out = [];
    const pushCard = (item, groupName) => {
      if (item == null) return;
      if (typeof item === "string" || typeof item === "number") {
        out.push({ text: String(item), groupName: groupName || "" });
        return;
      }
      if (typeof item === "object") {
        const text = item.text != null ? item.text : item.card != null ? item.card : item.content != null ? item.content : item.value;
        if (text == null) return;
        const g = item.groupName || item.group || item.g || groupName || "";
        out.push({ text: String(text), groupName: typeof g === "string" ? g : "" });
      }
    };
    const pushGroup = g => {
      if (!g || typeof g !== "object") return;
      const name = g.name || g.groupName || g.title || g.group || "";
      const list = g.cards || g.list || g.items || g.data || g.children || [];
      if (Array.isArray(list)) list.forEach(c => pushCard(c, name));
    };
    if (Array.isArray(data)) {
      const looksGrouped = data.some(
        x => x && typeof x === "object" && !Array.isArray(x) && (Array.isArray(x.cards) || Array.isArray(x.list) || Array.isArray(x.items) || Array.isArray(x.data))
      );
      if (looksGrouped) data.forEach(pushGroup);
      else data.forEach(c => pushCard(c, ""));
      return out;
    }
    if (data && typeof data === "object") {
      if (Array.isArray(data.groups)) {
        data.groups.forEach(pushGroup);
        return out;
      }
      if (Array.isArray(data.cards)) {
        data.cards.forEach(c => pushCard(c, ""));
        return out;
      }
      Object.keys(data).forEach(k => {
        const v = data[k];
        if (Array.isArray(v)) v.forEach(c => pushCard(c, k));
        else if (typeof v === "string") pushCard(v, k);
      });
    }
    return out;
  }

  function findZipEntry(buf, name) {
    const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    let eocd = -1;
    for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66000); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) {
        eocd = i;
        break;
      }
    }
    if (eocd < 0) return null;
    const count = dv.getUint16(eocd + 10, true);
    let off = dv.getUint32(eocd + 16, true);
    for (let i = 0; i < count; i++) {
      if (off + 46 > buf.length || dv.getUint32(off, true) !== 0x02014b50) return null;
      const method = dv.getUint16(off + 10, true);
      const compSize = dv.getUint32(off + 20, true);
      const nameLen = dv.getUint16(off + 28, true);
      const extraLen = dv.getUint16(off + 30, true);
      const commentLen = dv.getUint16(off + 32, true);
      const localOff = dv.getUint32(off + 42, true);
      const nm = new TextDecoder("utf-8").decode(buf.subarray(off + 46, off + 46 + nameLen));
      if (nm === name) {
        if (localOff + 30 > buf.length || dv.getUint32(localOff, true) !== 0x04034b50) return null;
        const lNameLen = dv.getUint16(localOff + 26, true);
        const lExtraLen = dv.getUint16(localOff + 28, true);
        const start = localOff + 30 + lNameLen + lExtraLen;
        return { method: method, data: buf.subarray(start, start + compSize) };
      }
      off += 46 + nameLen + extraLen + commentLen;
    }
    return null;
  }

  async function inflateRaw(bytes) {
    if (typeof DecompressionStream === "undefined") throw new Error("当前浏览器不支持解析 docx，请改用 txt 或 json");
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  function xmlUnescape(s) {
    return String(s)
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&#(\d+);/g, (m, d) => String.fromCharCode(Number(d)))
      .replace(/&#x([0-9a-fA-F]+);/g, (m, h) => String.fromCharCode(parseInt(h, 16)))
      .replace(/&amp;/g, "&");
  }

  async function readDocxLines(file) {
    const buf = new Uint8Array(await new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onerror = () => rej(new Error("文件读取失败"));
      fr.onload = () => res(new Uint8Array(fr.result));
      fr.readAsArrayBuffer(file);
    }));
    const entry = findZipEntry(buf, "word/document.xml");
    if (!entry) throw new Error("这不是有效的 docx 文件（或已损坏）");
    let bytes = entry.data;
    if (entry.method === 8) bytes = await inflateRaw(bytes);
    else if (entry.method !== 0) throw new Error("暂不支持这种 docx 压缩方式");
    const xml = new TextDecoder("utf-8").decode(bytes);
    const lines = [];
    xml.split(/<\/w:p>/).forEach(chunk => {
      const part = chunk
        .replace(/<w:br\b[^>]*\/?>/g, "\n")
        .replace(/<w:tab\b[^>]*\/?>/g, " ");
      let line = "";
      const re = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g;
      let m;
      while ((m = re.exec(part))) line += xmlUnescape(m[1]);
      line
        .split(/\r?\n/)
        .map(t => t.trim())
        .filter(Boolean)
        .forEach(t => lines.push(t));
    });
    return lines;
  }

  function addCardEntries(entries) {
    const have = new Set(state.cards.map(cardText));
    let added = 0;
    let dup = 0;
    let groupsMade = 0;
    const resolve = raw => {
      const key = String(raw == null ? "" : raw).trim();
      if (!key) return addGroup || "none";
      const byName = state.groups.filter(g => g.name === key)[0];
      if (byName) return byName.id;
      const byId = state.groups.filter(g => g.id === key)[0];
      if (byId) return byId.id;
      const id = "g_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      state.groups.push({ id: id, name: key.slice(0, 20) });
      groupsMade++;
      return id;
    };
    (entries || []).forEach(e => {
      const text = String(e && e.text != null ? e.text : "").trim();
      if (!text) return;
      if (have.has(text)) {
        dup++;
        return;
      }
      have.add(text);
      state.cards.push({ text: text.slice(0, 120), group: resolve(e.groupName) });
      added++;
    });
    persist();
    return { added: added, dup: dup, groups: groupsMade };
  }

  async function importCardFile() {
    const file = await pickFile(".txt,.docx,.json,.md,text/plain,application/json");
    if (!file) return;
    const st = $("#addStatus");
    if (st) {
      st.classList.remove("done");
      st.textContent = "正在读取 " + file.name + "…";
    }
    try {
      const name = String(file.name || "").toLowerCase();
      let entries = [];
      if (/\.docx$/.test(name)) {
        const lines = await readDocxLines(file);
        entries = lines.map(t => ({ text: t, groupName: "" }));
      } else if (/\.json$/.test(name)) {
        entries = parseJsonCards(JSON.parse(await readFileTextSmart(file)));
      } else if (/\.doc$/.test(name)) {
        throw new Error("暂不支持 .doc，请用 Word 另存为 .docx");
      } else {
        entries = parseTextEntries(await readFileTextSmart(file));
      }
      if (!entries.length) throw new Error("没有读到可用的内容");
      const res = addCardEntries(entries);
      const msg =
        "导入 " + file.name + "：新增 " + res.added + " 条" +
        (res.dup ? "，跳过重复 " + res.dup + " 条" : "") +
        (res.groups ? "，新建分组 " + res.groups + " 个" : "");
      openSettings(setTab);
      const st2 = $("#addStatus");
      if (st2) {
        st2.classList.add("done");
        st2.textContent = msg;
      }
      toast("导入完成，新增 " + res.added + " 条");
    } catch (err) {
      const msg = "导入失败：" + (err && err.message ? err.message : "无法解析该文件");
      if (st) st.textContent = msg;
      toast(msg);
    }
  }

  /* ===================== 图片处理 ===================== */

  function readImage(file, maxSize, quality) {
    return new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onerror = reject;
      fr.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          const ratio = Math.min(1, maxSize / Math.max(w, h));
          w = Math.max(1, Math.round(w * ratio));
          h = Math.max(1, Math.round(h * ratio));
          const c = document.createElement("canvas");
          c.width = w;
          c.height = h;
          const ctx = c.getContext("2d");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          resolve(c.toDataURL("image/jpeg", quality));
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  function pickFile(accept) {
    return new Promise(resolve => {
      const inp = document.createElement("input");
      inp.type = "file";
      inp.accept = accept || "image/*";
      inp.onchange = () => resolve(inp.files && inp.files[0] ? inp.files[0] : null);
      inp.click();
    });
  }

  function pickFiles(accept) {
    return new Promise(resolve => {
      const inp = document.createElement("input");
      inp.type = "file";
      inp.accept = accept || "image/*";
      inp.multiple = true;
      inp.onchange = () => resolve(inp.files ? Array.prototype.slice.call(inp.files) : []);
      inp.click();
    });
  }

  /* ===================== 外观 ===================== */

  function themeById(id) {
    return DATA.THEMES.filter(t => t.id === id)[0] || DATA.THEMES[0];
  }

  function applyAppearance() {
    const s = S();
    const theme = themeById(s.theme);
    const root = document.documentElement.style;
    root.setProperty("--primary", s.primary || theme.primary);
    root.setProperty("--primary-soft", hexA(s.primary || theme.primary, .18));
    root.setProperty("--bg", theme.bg);
    root.setProperty("--panel", theme.panel);
    root.setProperty("--text", theme.text);
    root.setProperty("--sub", theme.sub);
    root.setProperty("--border", theme.border);
    root.setProperty("--my-bubble", s.myBubble || theme.myBubble);
    root.setProperty("--ai-bubble", s.aiBubble || theme.aiBubble);
    root.setProperty("--my-text", readable(s.myBubble || theme.myBubble));
    root.setProperty("--ai-text", readable(s.aiBubble || theme.aiBubble));
    root.setProperty("--font", (DATA.FONTS.filter(f => f.id === s.font)[0] || DATA.FONTS[0]).css);
    root.setProperty("--fs", s.fontSize + "px");
    const lt = s.primary || theme.primary;
    root.setProperty("--lt-1", mixHex(lt, "#ffffff", 0.66));
    root.setProperty("--lt-2", mixHex(lt, "#ffffff", 0.46));
    root.setProperty("--lt-3", mixHex(lt, "#ffffff", 0.24));
    root.setProperty("--lt-ink", mixHex(lt, "#000000", 0.26));
    root.setProperty("--lt-line", mixHex(lt, "#ffffff", 0.82));
    el.chat.style.background = s.chatImage ? 'url("' + s.chatImage + '") center/cover' : (s.chatColor || theme.chat);
    const meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.setAttribute("content", s.primary || theme.primary);
  }

  function mixHex(a, b, t) {
    const pa = hexParts(a);
    const pb = hexParts(b);
    const ch = i => Math.round(pa[i] + (pb[i] - pa[i]) * t).toString(16).padStart(2, "0");
    return "#" + ch(0) + ch(1) + ch(2);
  }

  function hexParts(hex) {
    let h = String(hex || "#888888").replace("#", "").trim();
    if (h.length === 3) h = h.split("").map(x => x + x).join("");
    if (h.length !== 6 || /[^0-9a-fA-F]/.test(h)) h = "888888";
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function hexA(hex, a) {
    const h = hex.replace("#", "");
    const full = h.length === 3 ? h.split("").map(x => x + x).join("") : h;
    const n = parseInt(full, 16);
    return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }

  function readable(hex) {
    const h = String(hex).replace("#", "");
    const full = h.length === 3 ? h.split("").map(x => x + x).join("") : h;
    const n = parseInt(full, 16);
    const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    return lum > 0.62 ? "#2f2a2c" : "#ffffff";
  }

  /* ===================== 弹窗 ===================== */

  function openModal(title, html) {
    el.modalTitle.textContent = title;
    el.modalBody.innerHTML = html;
    el.modal.hidden = false;
    el.modalBody.scrollTop = 0;
  }

  function closeModal() {
    el.modal.hidden = true;
    el.modalBody.innerHTML = "";
    letterView = null;
    letterCompose = false;
    if (typeof scrollChatToEnd === "function") scrollChatToEnd(false);
  }

  /* ===================== 设置面板 ===================== */

  function settingsHTML() {
    const s = S();
    const themeOpts = DATA.THEMES.map(t => '<option value="' + t.id + '"' + (t.id === s.theme ? " selected" : "") + ">" + t.name + "</option>").join("");
    const bubbleOpts = DATA.BUBBLE_STYLES.map(b => '<option value="' + b.id + '"' + (b.id === s.bubbleStyle ? " selected" : "") + ">" + b.name + "</option>").join("");
    const fontOpts = DATA.FONTS.map(f => '<option value="' + f.id + '"' + (f.id === s.font ? " selected" : "") + ">" + f.name + "</option>").join("");
    const sw = (key, label) =>
      '<div class="row"><label>' + label + '</label><span class="switch"><input type="checkbox" data-set="' + key + '"' + (s[key] ? " checked" : "") + '><i></i></span></div>';
    function stepper(key, label, min, max, unit, step, extra) {
      const cur = unit === "pct" ? Math.round(S()[key] * 100) : Number(S()[key]);
      return (
        '<div class="field"><label>' + label + ' <span class="val" data-for="' + key + '"></span></label>' +
        '<div class="stepper">' +
        '<button class="stp" data-stepkey="' + key + '" data-delta="-' + (step || 5) + '" aria-label="减少">−</button>' +
        '<input type="range" data-set="' + key + '" data-unit="' + (unit || "") + '" min="' + min + '" max="' + max + '" step="1" value="' + cur + '">' +
        '<button class="stp" data-stepkey="' + key + '" data-delta="' + (step || 5) + '" aria-label="增加">＋</button>' +
        "</div>" + (extra || "") + "</div>"
      );
    }
    const rng = (key, label, min, max, unit, extra) => stepper(key, label, min, max, unit, 5, extra);
    const num = (key, label, min, max) =>
      '<div style="flex:1;min-width:110px"><div class="note" style="margin:0 0 4px">' + label + "</div>" +
      '<input type="number" step="0.1" data-set="' + key + '" min="' + min + '" max="' + max + '" value="' + s[key] + '"></div>';

    const tabs = [
      ["reply", "回复设置"],
      ["call", "通话"],
      ["letter", "写信"],
      ["cards", "字卡库"],
      ["moment", "朋友圈"],
      ["mood", "氛围感"],
      ["emoji", "表情包"],
      ["look", "外观"],
      ["me", "资料"]
    ];

    const openingStyles = [
      ["orb", "光球（默认）"],
      ["breath", "呼吸"],
      ["halo", "光圈扩散"],
      ["sparkle", "星光闪烁"],
      ["pulse", "脉冲"],
      ["heart", "心跳"],
      ["none", "静止光点"]
    ];
    const reply =
      '<div class="card-box">' +
      '<div class="field"><label>回复间隔（秒，3 秒 ~ 5 分钟）</label><div class="pair">' +
      num("replyMin", "最短", 3, 300) +
      num("replyMax", "最长", 3, 300) +
      "</div><div class='note'>梦角会在这个区间内回复你，超出最长等待就不再回复。</div></div>" +
      rng("replyChance", "回复概率", 0, 100, "pct") +
      '<div class="note">不是每条消息都会回复，75% 的概率触发。</div>' +
      sw("autoScroll", "新消息自动定位到最新") +
      '<div class="note">关掉后聊天不会自动下滑；你翻上去看历史时也不会被拉回底部。</div>' +
      sw("combine", "拼字卡（把多张字卡合成一条消息）") +
      '<div class="field"><label>每次回复的字卡数量（1 ~ 10 张，卡片之间用空格隔开）</label><div class="pair">' +
      num("combineMin", "最少", 1, 10) +
      num("combineMax", "最多", 1, 10) +
      "</div></div>" +
      rng("patChance", "梦角主动拍一拍概率", 0, 100, "pct") +
      rng("patReplyChance", "我拍一拍后梦角用拍一拍语回应", 0, 100, "pct") +
      rng("quoteChance", "回复时引用你消息的概率", 0, 100, "pct") +
      rng("stickerChance", "回复附带表情概率", 0, 100, "pct") +
      "</div>" +
      '<div class="card-box" style="margin-top:14px">' +
      sw("proactiveOn", "梦角主动发消息") +
      '<div class="field"><label>主动消息间隔（分钟）</label><div class="pair">' +
      num("proactiveMin", "最短", 0, 1440) +
      num("proactiveMax", "最长", 0, 1440) +
      "</div></div>" +
      rng("proactiveChance", "触发概率", 0, 100, "pct") +
      '<div class="field"><label>心情 / 状态刷新（小时）</label><input type="number" data-set="moodHours" min="1" max="24" value="' + s.moodHours + '"></div>' +
      rng("moodChange", "每次刷新发生变化的概率", 0, 100, "pct") +
      sw("opening", "开启开场动画") +
      sw("openingSky", "背景星空（星星一闪一闪）") +
      '<div class="field"><label>开场动画样式</label><div class="pair">' +
      '<select class="grow" data-set="openingStyle">' +
      openingStyles.map(o => '<option value="' + o[0] + '"' + (o[0] === (s.openingStyle || "orb") ? " selected" : "") + ">" + o[1] + "</option>").join("") +
      "</select></div></div>" +
      '<div class="field"><label>星星数量 <span class="val" data-for="openingStars"></span></label>' +
      '<div class="stepper">' +
      '<button class="stp" data-stepkey="openingStars" data-delta="-5">−</button>' +
      '<input type="range" data-set="openingStars" min="0" max="120" step="1" value="' + (s.openingStars != null ? s.openingStars : 46) + '">' +
      '<button class="stp" data-stepkey="openingStars" data-delta="5">＋</button>' +
      "</div></div>" +
      '<div class="field"><label>颜色</label><div class="pair">' +
      '<span class="note" style="margin:0">光晕</span><input type="color" data-set="openingGlow" value="' + s.openingGlow + '">' +
      '<span class="note" style="margin:0">背景</span><input type="color" data-set="openingBg" value="' + s.openingBg + '">' +
      '<span class="note" style="margin:0">文字</span><input type="color" data-set="openingText" value="' + s.openingText + '">' +
      '<span class="note" style="margin:0">星光</span><input type="color" data-set="openingStar" value="' + (s.openingStar || "#ffffff") + '">' +
      '<span class="note" style="margin:0">光点</span><input type="color" data-set="openingDot" value="' + (s.openingDot || "#f0a6c0") + '">' +
      "</div>" +
      '<div class="note">改动会立刻应用，点下方按钮可当场预览。</div></div>' +
      '<div class="list-tools" style="margin-top:14px"><button class="btn ghost tiny" data-act="previewOpening">预览开场动画</button></div>' +
      '<div class="list-tools" style="margin-top:10px"><button class="btn ghost tiny" data-act="resetSettings">恢复默认设置</button></div>' +
      "</div>";

    const callPanel =
      '<div class="card-box">' +
      '<div class="field"><label>通话外观</label><select data-set="callType">' +
      '<option value="voice"' + (s.callType === "voice" ? " selected" : "") + ">语音通话（黑底头像）</option>" +
      '<option value="video"' + (s.callType === "video" ? " selected" : "") + ">视频通话（黑底头像 + 自拍小窗）</option>" +
      "</select></div>" +
      rng("aiAnswerChance", "梦角接听率", 0, 100, "pct") +
      rng("peerHangupChance", "梦角中途挂断概率", 0, 100, "pct") +
      '<div class="note">未接听的概率会自动分配为「拒接」与「未接听」。</div>' +
      '<div class="note">「中途挂断」命中后，梦角会在通话进行中随机某个时刻先挂断，并留下一条系统提示。</div>' +
      '<div class="note">视频/语音通话只是模拟画面，不会录音或录像。</div>' +
      "</div>" +
      '<div class="card-box" style="margin-top:14px">' +
      sw("callOn", "梦角主动来电") +
      '<div class="field"><label>来电间隔（分钟）</label><div class="pair">' +
      num("callMin", "最短", 1, 1440) +
      num("callMax", "最长", 1, 1440) +
      "</div></div>" +
      rng("callChance", "来电触发概率", 0, 100, "pct") +
      "</div>";

    const letterPanel =
      '<div class="card-box">' +
      '<div class="field"><label>回信等待时间（分钟，最长 720 分钟 = 12 小时；可填小数，0.1 ≈ 6 秒）</label><div class="pair">' +
      num("letterReplyMin", "最短", 0.1, 720) +
      num("letterReplyMax", "最长", 0.1, 720) +
      "</div></div>" +
      '<div class="field"><label>每封信的总句数（1 ~ 30 句，字卡逐张抽取，每张之间用「，」「。」隔开）</label><div class="pair">' +
      num("letterSentMin", "最少", 1, 30) +
      num("letterSentMax", "最多", 1, 30) +
      "</div></div>" +
      stepper("letterBreakChance", "分段换行概率", 0, 100, "pct", 5, '<div class="note">命中时信件会随机分成几段（段间空一行）；不命中就是一整段连续文字。</div>') +
      '<div class="field"><label>每段最多句数（1 ~ 6）</label><div class="pair">' +
      num("letterParaMax", "最多", 1, 6) +
      "</div></div>" +
      "</div>" +
      '<div class="card-box" style="margin-top:14px">' +
      sw("letterOn", "梦角主动写信") +
      '<div class="field"><label>主动写信间隔（分钟，60 ~ 1440，即 1 ~ 24 小时）</label><div class="pair">' +
      num("letterMin", "最短", 60, 1440) +
      num("letterMax", "最长", 60, 1440) +
      "</div></div>" +
      rng("letterChance", "触发概率", 0, 100, "pct") +
      "</div>";

    const cardsPanel =
      '<div class="card-box">' +
      '<div class="row"><span class="count-pill">共 ' + state.cards.length + " 条字卡</span>" +
      '<span class="count-pill">分组 ' + state.groups.length + " 个</span></div>" +
      groupBarHTML() +
      '<input type="search" id="cardSearch" placeholder="搜索字卡内容" value="' + esc(cardSearch) + '">' +
      '<div class="grp-pick" id="grpPick" style="margin-top:10px">' +
      '<span class="note" style="margin:0 6px 0 0;align-self:center">添加到分组：</span>' +
      state.groups.map(g => '<button class="' + (addGroup === g.id ? "on" : "") + '" data-addgrp="' + esc(g.id) + '">' + esc(g.name) + "</button>").join("") +
      '<button data-act="addGroupNew">+ 新建分组</button>' +
      "</div>" +
      '<textarea id="cardInput" placeholder="在这里粘贴字卡，一行一条，重复的会自动跳过"></textarea>' +
      '<div class="list-tools" style="margin-top:10px">' +
      '<button class="btn tiny" data-act="importFile">导入文件</button>' +
      '<button class="btn tiny" data-act="importAdd">导入添加（去重）</button>' +
      '<button class="btn tiny ghost" data-act="importReplace">覆盖导入</button>' +
      '<button class="btn tiny ghost" data-act="exportCards">导出为 txt</button>' +
      '<button class="btn tiny ghost" data-act="clearCards">清空</button>' +
      '<button class="btn tiny ghost" data-act="resetCards">恢复默认</button>' +
      "</div>" +
      '<div class="status-line" id="addStatus"></div>' +
      '<div class="note">批量导入自动按行分条、去重后加入所选分组；不选分组时默认进入「未分组」。</div>' +
      '<div class="note">「导入文件」支持 txt / docx / json：txt 一行一张卡（行首 [分组名] 可切换分组）；docx 按段落取文字；json 里若出现新分组会自动创建，同名分组则直接并入原分组；重复字卡会自动跳过。</div>' +
      '<div id="cardList" style="margin-top:6px"></div>' +
      "</div>";

    const atmoBlock = (kind, title, hint) => {
      const list = state.atmo[kind] || [];
      const batch = atmBatch[kind];
      const picked = Object.keys(atmPick[kind]).filter(k => atmPick[kind][k]).length;
      return (
        '<div class="atm-block">' +
        '<div class="row" style="margin-bottom:4px"><b style="font-size:.94em">' + title + "</b>" +
        '<span class="count-pill" style="margin-left:auto">' + list.length + " 条</span></div>" +
        '<div class="note" style="margin:0 0 8px">' + hint + "</div>" +
        '<div class="list-tools">' +
        '<button class="btn tiny ' + (batch ? "" : "ghost") + '" data-act="atmBatch" data-atm="' + kind + '">' + (batch ? "退出批量管理" : "批量管理") + "</button>" +
        '<button class="btn tiny ghost" data-act="atmPickAll" data-atm="' + kind + '">全选</button>' +
        '<button class="btn tiny danger" data-act="atmBatchDel" data-atm="' + kind + '">批量删除</button>' +
        '<button class="btn tiny ghost" data-act="atmBulk" data-atm="' + kind + '">批量添加</button>' +
        '<button class="btn tiny ghost" data-act="atmReset" data-atm="' + kind + '">恢复默认</button>' +
        '<button class="btn tiny ghost" data-act="atmPreview" data-atm="' + kind + '">预览</button>' +
        (batch ? '<span class="hint">已选 ' + picked + " 条</span>" : "") +
        "</div>" +
        '<div class="atm-add"><input type="text" id="atmInput-' + kind + '" maxlength="60" placeholder="输入一条新的' + title + '…">' +
        '<button class="btn tiny" data-act="atmAdd" data-atm="' + kind + '">添加</button></div>' +
        '<div id="atmList-' + kind + '"></div>' +
        "</div>"
      );
    };

    const momentPanel =
      '<div class="card-box">' +
      '<div class="row"><span class="count-pill" id="momentTextCount">共 ' + state.momentTexts.length + ' 条文案</span>' +
      '<span class="count-pill" id="momentGroupCount">分组 ' + state.momentGroups.length + ' 个</span></div>' +
      momentGroupBarHTML() +
      '<input type="search" id="momentSearch" placeholder="搜索朋友圈文案" value="' + esc(momentSearch) + '">' +
      '<div class="grp-pick" id="momentGrpPick" style="margin-top:10px">' +
      '<span class="note" style="margin:0 6px 0 0;align-self:center">添加到分组：</span>' +
      state.momentGroups.map(g => '<button class="' + (momentAddGroup === g.id ? "on" : "") + '" data-maddgrp="' + esc(g.id) + '">' + esc(g.name) + "</button>").join("") +
      '<button data-act="momentGroupNew">+ 新建分组</button>' +
      "</div>" +
      '<textarea id="momentBulkInput" placeholder="在这里粘贴朋友圈文案，一行一条；行首 [分组名] 可切换分组，重复的会自动跳过"></textarea>' +
      '<div class="list-tools" style="margin-top:10px">' +
      '<button class="btn tiny" data-act="momentImportFile">导入文件</button>' +
      '<button class="btn tiny" data-act="momentImportAdd">导入添加（去重）</button>' +
      '<button class="btn tiny ghost" data-act="momentImportReplace">覆盖导入</button>' +
      '<button class="btn tiny ghost" data-act="momentExport">导出 txt</button>' +
      '<button class="btn tiny ghost" data-act="momentClear">清空</button>' +
      '<button class="btn tiny ghost" data-act="resetMomentTexts">恢复默认</button>' +
      "</div>" +
      '<div class="status-line" id="momentTextStatus"></div>' +
      '<div class="note">「导入文件」支持 txt / docx / json；梦角发朋友圈时会从当前会话的文案库里随机取一条。评论和回复仍然使用字卡库随机 1~3 条。</div>' +
      '<div id="momentTextList" style="margin-top:6px"></div>' +
      "</div>" +
      '<div class="card-box" style="margin-top:14px">' +
      sw("momentAutoOn", "主动发朋友圈") +
      '<div class="field"><label>主动发朋友圈间隔（分钟，10 ~ 1440，即 10 分钟 ~ 24 小时）</label><div class="pair">' +
      num("momentMin", "最短", 10, 1440) +
      num("momentMax", "最长", 10, 1440) +
      "</div></div>" +
      rng("momentChance", "触发概率", 0, 100, "pct") +
      "</div>" +
      '<div class="card-box" style="margin-top:14px">' +
      '<div class="field"><label>互动等待时间（分钟，0.1 ~ 720；可填小数，0.1 ≈ 6 秒）</label><div class="pair">' +
      num("momentInteractMin", "最短", 0.1, 720) +
      num("momentInteractMax", "最长", 0.1, 720) +
      "</div></div>" +
      rng("momentLikeChance", "梦角点赞我的朋友圈概率", 0, 100, "pct") +
      rng("momentCommentChance", "梦角评论我的朋友圈概率", 0, 100, "pct") +
      "</div>" +
      '<div class="card-box" style="margin-top:14px">' +
      '<div class="field"><label>回复等待时间（分钟，0.1 ~ 720；可填小数，0.1 ≈ 6 秒）</label><div class="pair">' +
      num("momentReplyMin", "最短", 0.1, 720) +
      num("momentReplyMax", "最长", 0.1, 720) +
      "</div></div>" +
      rng("momentReplyChance", "我评论后梦角回复概率", 0, 100, "pct") +
      '<div class="note">互动和回复都使用对应会话字卡库随机 1~3 条；点赞与评论会分别判定，同一个梦角可能既点赞又评论。</div>' +
      "</div>";

    const moodPanel =
      '<div class="card-box">' +
      '<div class="row"><span class="count-pill">开场动画文案 ' + state.atmo.opening.length + " 条</span>" +
      '<span class="count-pill">拍一拍文案 ' + state.atmo.pat.length + " 条</span></div>" +
      atmoBlock("opening", "开场动画文案", "每行一条，开场时随机显示") +
      atmoBlock("pat", "拍一拍文案", "每行一条，随机显示在【】里") +
      '<div class="list-tools" style="margin-top:14px"><button class="btn ghost tiny" data-act="openDecor">拍一拍样式（符号 / 动作）</button>' +
      '<button class="btn ghost tiny" data-act="previewOpening">预览开场动画</button></div>' +
      '<div class="note">拍一拍会显示为：—— 符号 昵称 【文案】 符号 ——</div>' +
      "</div>";

    const emojiPanel = emojiManageHTML();

    const faviconHTML =
      '<div class="field"><label>网站图标（显示在浏览器标签 / 手机桌面）</label>' +
      '<div class="icon-pick" id="iconPick">' +
      DATA.FAVICONS.map(
        f => '<button class="' + (S().favicon === f.id ? "on" : "") + '" data-icon="' + f.id + '"><span class="em">' + f.fg + "</span>" + esc(f.name) + "</button>"
      ).join("") +
      (typeof S().favicon === "string" && S().favicon.indexOf("data:") === 0
        ? '<button class="on" data-icon="custom"><img src="' + esc(S().favicon) + '">自定义</button>'
        : "") +
      '<button data-act="faviconUpload">＋ 自定义图片</button>' +
      '<button data-act="faviconReset">恢复默认</button>' +
      "</div></div>";

    const lookPanel =
      '<div class="card-box">' +
      '<div class="field"><label>主题配色</label><div class="pair"><select class="grow" data-set="theme">' + themeOpts + "</select>" +
      '<input type="color" data-set="primary" value="' + s.primary + '"></div></div>' +
      '<div class="field"><label>气泡样式</label><select data-set="bubbleStyle">' + bubbleOpts + "</select></div>" +
      '<div class="field"><label>气泡配色</label><div class="pair">' +
      '<span class="note" style="margin:0">我</span><input type="color" data-set="myBubble" value="' + s.myBubble + '">' +
      '<span class="note" style="margin:0">梦角</span><input type="color" data-set="aiBubble" value="' + s.aiBubble + '">' +
      "</div></div>" +
      '<div class="field"><label>聊天背景</label><div class="pair">' +
      '<span class="note" style="margin:0">底色</span><input type="color" data-set="chatColor" value="' + s.chatColor + '">' +
      '<button class="btn tiny ghost" data-act="bgUpload">上传背景图</button>' +
      '<button class="btn tiny ghost" data-act="bgClear">清除图片</button>' +
      "</div>" +
      '<input type="text" data-set="chatImage" value="' + esc(s.chatImage) + '" placeholder="或粘贴图片 URL">' +
      "</div>" +
      '<div class="field"><label>字体大小 <span class="val" data-for="fontSize"></span></label>' +
      '<div class="stepper">' +
      '<button class="stp" data-stepkey="fontSize" data-delta="-1">−</button>' +
      '<input type="range" data-set="fontSize" min="12" max="24" step="1" value="' + s.fontSize + '">' +
      '<button class="stp" data-stepkey="fontSize" data-delta="1">＋</button>' +
      "</div></div>" +
      '<div class="field"><label>字体</label><select data-set="font">' + fontOpts + "</select></div>" +
      '<div class="field"><label>时间戳样式</label><div class="grow">' + timeStyleSelect() + "</div>" +
      '<div class="note">时间戳显示在气泡下方。</div></div>' +
      "</div>" +
      '<div class="card-box" style="margin-top:14px">' + faviconHTML + "</div>";

    const mePanel =
      '<div class="card-box"><div class="note" style="margin-bottom:10px">' + esc(state.peer.name) + "</div>" +
      '<div class="avatar-edit">' + avatarHTML(state.peer, "edit", "🌙") +
      '<div style="flex:1;min-width:0">' +
      '<button class="btn tiny" data-act="peerAvatarUpload">上传头像</button> ' +
      '<button class="btn tiny ghost" data-act="peerAvatarReset">默认</button>' +
      '<div class="field" style="margin:10px 0 0"><input type="text" data-profile="peer.name" value="' + esc(state.peer.name) + '" placeholder="梦角的昵称"></div>' +
      '<div class="field" style="margin:8px 0 0"><input type="text" data-profile="peer.emoji" maxlength="4" value="' + esc(state.peer.emoji) + '" placeholder="默认头像 Emoji"></div>' +
      "</div></div>" +
      '<div class="row"><label>聊天页显示我头像</label><span class="switch"><input type="checkbox" data-set="showUserAvatar"' + (s.showUserAvatar !== false ? " checked" : "") + "><i></i></span></div>" +
      "</div>" +
      '<div class="card-box" style="margin-top:14px"><div class="note" style="margin-bottom:10px">' + esc(state.user.name) + "</div>" +
      '<div class="avatar-edit">' + avatarHTML(state.user, "edit", "🌸") +
      '<div style="flex:1;min-width:0">' +
      '<button class="btn tiny" data-act="userAvatarUpload">上传头像</button> ' +
      '<button class="btn tiny ghost" data-act="userAvatarReset">默认</button>' +
      '<div class="field" style="margin:10px 0 0"><input type="text" data-profile="user.name" value="' + esc(state.user.name) + '" placeholder="我的昵称"></div>' +
      '<div class="field" style="margin:8px 0 0"><input type="text" data-profile="user.emoji" maxlength="4" value="' + esc(state.user.emoji) + '" placeholder="默认头像 Emoji"></div>' +
      "</div></div></div>" +
      '<div class="list-tools" style="margin-top:16px">' +
      '<button class="btn tiny ghost" data-act="exportAll">导出备份</button>' +
      '<button class="btn tiny ghost" data-act="importAll">导入备份</button>' +
      '<button class="btn tiny danger" data-act="wipe">清空全部数据</button>' +
      "</div>";

    const bodies = { reply: reply, call: callPanel, letter: letterPanel, cards: cardsPanel, moment: momentPanel, mood: moodPanel, emoji: emojiPanel, look: lookPanel, me: mePanel };

    return (
      '<div class="tabs">' + tabs.map(t => '<button class="stab' + (t[0] === setTab ? " active" : "") + '" data-tab="' + t[0] + '">' + t[1] + "</button>").join("") + "</div>" +
      '<div id="setPanel">' + bodies[setTab] + "</div>"
    );
  }

  function emojiManageHTML() {
    return (
      '<div class="card-box"><div class="row"><span class="count-pill">Emoji 库共 ' + totalEmoji() + " 个 · " + Object.keys(state.emojis).length + " 组</span>" +
      '<button class="btn tiny" data-act="addEmoji">+ 添加 Emoji</button>' +
      '<button class="btn tiny ghost" data-act="emojiGroupNew">+ 新建分组</button>' +
      '<button class="btn tiny ghost" data-act="resetEmoji">恢复默认</button></div>' +
      emojiGroupRowHTML() +
      '<input type="search" id="emojiMgrSearch" placeholder="搜索后点击即可删除" style="margin:8px 0 10px">' +
      '<div id="emojiMgrGrid" style="max-height:300px;overflow:auto"></div>' +
      '<div class="note">分组可新增 / 重命名 / 删除；添加 Emoji 时可选择分组。长按表情或点击可删除。</div></div>' +
      '<div class="card-box" style="margin-top:14px"><div class="row">' +
      '<span class="count-pill">自定义表情 ' + state.customStickers.length + " 张</span>" +
      '<button class="btn tiny" data-act="addSticker">＋ 批量添加图片</button>' +
      '<button class="btn tiny ghost" data-act="clearStickers">清空</button></div>' +
      '<div id="stickerMgr" style="margin-top:8px"></div>' +
      '<div class="status-line" id="stickerStatus"></div></div>'
    );
  }

  function totalEmoji() {
    return Object.keys(state.emojis).reduce((n, k) => n + state.emojis[k].length, 0);
  }

  function renderEmojiMgr() {
    const box = $("#emojiMgrGrid");
    if (!box) return;
    const f = (emojiFilter || ($("#emojiMgrSearch") ? $("#emojiMgrSearch").value : "") || "").trim();
    const picked = Object.keys(emojiPick).filter(k => emojiPick[k]).length;
    let html =
      '<div class="list-tools">' +
      '<button class="btn tiny ' + (emojiBatch ? "" : "ghost") + '" data-act="emojiBatch">' + (emojiBatch ? "退出批量管理" : "批量管理") + "</button>" +
      '<button class="btn tiny ghost" data-act="emojiPickAll">全选当前</button>' +
      '<button class="btn tiny danger" data-act="emojiBatchDel">批量删除</button>' +
      '<span class="hint">已选 ' + picked + " 个</span></div>";
    Object.keys(state.emojis).forEach(g => {
      const list = f ? state.emojis[g].filter(e => e.indexOf(f) === -1) : state.emojis[g];
      if (!list.length) return;
      html += '<div class="emoji-group-title">' + esc(g) + "</div><div class='emoji-grid'>";
      list.forEach(e => {
        html +=
          '<button data-emo="' + esc(e) + '" class="' + (emojiPick[e] ? "sel" : "") + '" style="' + (emojiBatch ? "" : "") + '">' + e + "</button>";
      });
      html += "</div>";
    });
    box.innerHTML = html || '<div class="empty">没有匹配的表情</div>';
  }

  function renderStickerMgr() {
    const box = $("#stickerMgr");
    if (!box) return;
    const picked = Object.keys(stickerPick).filter(k => stickerPick[k]).length;
    const head =
      '<div class="list-tools">' +
      '<button class="btn tiny ' + (stickerBatch ? "" : "ghost") + '" data-act="stickerBatch">' + (stickerBatch ? "退出批量管理" : "批量管理") + "</button>" +
      '<button class="btn tiny ghost" data-act="stickerPickAll">全选</button>' +
      '<button class="btn tiny danger" data-act="stickerBatchDel">批量删除</button>' +
      '<span class="hint">已选 ' + picked + " 张</span></div>";
    if (!state.customStickers.length) {
      box.innerHTML = head + '<div class="empty">还没有自定义表情，添加一张试试</div>';
      return;
    }
    box.innerHTML =
      head +
      '<div class="custom-grid">' +
      state.customStickers
        .map(
          (s, i) =>
            '<div class="ci' + (stickerPick[i] ? " sel" : "") + '">' +
            (stickerBatch ? '<button class="pick-box' + (stickerPick[i] ? " on" : "") + '" data-sticker-pick="' + i + '">' + (stickerPick[i] ? "✓" : "") + "</button>" : "") +
            '<img src="' + esc(s.src) + '" data-stk-attach="' + i + '"><button class="del" data-stk-del="' + i + '">✕</button></div>'
        )
        .join("") +
      "</div>";
  }

  function resetMomentManagerState() {
    momentSearch = "";
    momentGroup = "all";
    momentBatch = false;
    momentPick = {};
    momentEditing = null;
    momentAddGroup = "none";
  }

  function momentGroupName(id) {
    const g = state.momentGroups.filter(x => x.id === id)[0];
    return g ? g.name : "未分组";
  }

  function momentGroupCount(id) {
    return state.momentTexts.filter(t => (t.group || "none") === id).length;
  }

  function momentGroupBarHTML() {
    const bar = [{ id: "all", name: "全部" }].concat(state.momentGroups);
    return (
      '<div class="grp-bar" id="momentGrpBar">' +
      bar
        .map(g => {
          const isAll = g.id === "all";
          const isNone = g.id === "none";
          const n = isAll ? state.momentTexts.length : momentGroupCount(g.id);
          const active = momentGroup === g.id;
          return (
            '<div class="grp-chip' + (active ? " active" : "") + (momentBatch && active && !isAll ? " picked-group" : "") + '" data-mgrp="' + esc(g.id) + '">' +
            (isAll || isNone ? "" : '<button class="gc-btn gc-edit" data-act="momentRenameGroup" data-mgid="' + esc(g.id) + '" title="重命名分组">✎</button>') +
            '<span class="gc-name">' + esc(g.name) + "</span>" +
            '<span class="n">' + n + "</span>" +
            (isAll || isNone ? "" : '<button class="gc-btn gc-del" data-act="momentDelGroup" data-mgid="' + esc(g.id) + '" title="只删分组，文案移入未分组">✕</button>') +
            "</div>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function filteredMomentTexts() {
    const q = momentSearch.trim().toLowerCase();
    return state.momentTexts
      .map((t, i) => ({ t: t, i: i }))
      .filter(o => momentGroup === "all" || (o.t.group || "none") === momentGroup)
      .filter(o => !q || cardText(o.t).toLowerCase().indexOf(q) >= 0);
  }

  function setMomentStatus(text, done) {
    const st = $("#momentTextStatus");
    if (!st) return;
    st.classList.toggle("done", !!done);
    st.textContent = text;
  }

  function renderMomentList() {
    const box = $("#momentTextList");
    if (!box) return;
    const picked = Object.keys(momentPick).filter(k => momentPick[k]).length;
    const list = filteredMomentTexts();
    box.innerHTML =
      '<div class="list-tools">' +
      '<button class="btn tiny ' + (momentBatch ? "" : "ghost") + '" data-act="momentBatch">' + (momentBatch ? "退出批量管理" : "批量管理") + "</button>" +
      '<button class="btn tiny ghost" data-act="momentPickAll">全选当前（' + list.length + "）</button>" +
      '<button class="btn tiny ghost" data-act="momentMoveGroup">批量移动分组</button>' +
      '<button class="btn tiny danger" data-act="momentBatchDel">批量删除</button>' +
      '<span class="hint">' +
      (picked ? "已选 " + picked + " 条" : momentBatch && momentGroup !== "all" ? "未勾选时＝删除分组「" + momentGroupName(momentGroup) + "」及内容" : "已选 0 条") +
      "</span>" +
      "</div>" +
      (list.length
        ? list
            .map(o => {
              if (momentEditing === o.i) {
                return (
                  '<div class="card-row sel" data-mr="' + o.i + '">' +
                  '<div class="card-edit"><input type="text" id="momentEditInput" value="' + esc(cardText(o.t)) + '" maxlength="200">' +
                  '<button class="btn tiny" data-moment-save="' + o.i + '">保存</button>' +
                  '<button class="btn tiny ghost" data-moment-cancel="1">取消</button></div></div>'
                );
              }
              return (
                '<div class="card-row' + (momentPick[o.i] ? " sel" : "") + '" data-mr="' + o.i + '">' +
                (momentBatch ? '<button class="pick-box' + (momentPick[o.i] ? " on" : "") + '" data-moment-pick="' + o.i + '">' + (momentPick[o.i] ? "✓" : "") + "</button>" : "") +
                '<span class="ct">' + esc(cardText(o.t)) + "</span>" +
                '<span class="cg">' + esc(momentGroupName(o.t.group || "none")) + "</span>" +
                '<button class="btn tiny ghost" data-moment-edit="' + o.i + '">编辑</button>' +
                '<button class="btn tiny ghost" data-moment-del="' + o.i + '">删</button>' +
                "</div>"
              );
            })
            .join("")
        : '<div class="empty">没有匹配的朋友圈文案</div>');
  }

  function startMomentEdit(i) {
    momentEditing = i;
    renderMomentList();
    const inp = $("#momentEditInput");
    if (inp) {
      inp.focus();
      const v = inp.value.length;
      inp.setSelectionRange(v, v);
      inp.onkeydown = ev => {
        if (ev.key === "Enter") saveMomentEdit(i);
        if (ev.key === "Escape") {
          momentEditing = null;
          renderMomentList();
        }
      };
    }
  }

  function saveMomentEdit(i) {
    const inp = $("#momentEditInput");
    const val = inp ? inp.value.trim() : "";
    momentEditing = null;
    if (!val) {
      renderMomentList();
      toast("文案不能为空");
      return;
    }
    if (state.momentTexts[i]) {
      const dup = state.momentTexts.filter((t, k) => k !== i && cardText(t) === val).length;
      if (dup > 0 && !confirm("已存在相同文案，仍要保存吗？")) {
        renderMomentList();
        return;
      }
      state.momentTexts[i].text = val.slice(0, 200);
      persist();
      toast("已保存修改");
    }
    renderMomentList();
  }

  function resolveMomentGroup(raw) {
    const key = String(raw == null ? "" : raw).trim();
    if (!key) return state.momentGroups.some(g => g.id === momentAddGroup) ? momentAddGroup : "none";
    const byName = state.momentGroups.filter(g => g.name === key)[0];
    if (byName) return byName.id;
    const byId = state.momentGroups.filter(g => g.id === key)[0];
    if (byId) return byId.id;
    const id = "mg_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    state.momentGroups.push({ id: id, name: key.slice(0, 20) });
    return id;
  }

  function addMomentEntries(entries) {
    const have = new Set(state.momentTexts.map(cardText));
    const beforeGroups = state.momentGroups.length;
    let added = 0;
    let dup = 0;
    (entries || []).forEach(e => {
      const text = String(e && e.text != null ? e.text : "").trim();
      if (!text) return;
      if (have.has(text)) {
        dup++;
        return;
      }
      have.add(text);
      state.momentTexts.push({ text: text.slice(0, 200), group: resolveMomentGroup(e.groupName) });
      added++;
    });
    persist();
    return { added: added, dup: dup, groups: state.momentGroups.length - beforeGroups };
  }

  function replaceMomentEntries(entries) {
    const beforeGroups = state.momentGroups.length;
    const seen = new Set();
    const out = [];
    (entries || []).forEach(e => {
      const text = String(e && e.text != null ? e.text : "").trim();
      if (!text || seen.has(text)) return;
      seen.add(text);
      out.push({ text: text.slice(0, 200), group: resolveMomentGroup(e.groupName) });
    });
    state.momentTexts = out;
    momentPick = {};
    momentEditing = null;
    persist();
    return { added: out.length, dup: 0, groups: state.momentGroups.length - beforeGroups };
  }

  function handleMomentBulk(mode) {
    const ta = $("#momentBulkInput");
    if (!ta || !ta.value.trim()) {
      toast("先粘贴一些文案");
      return;
    }
    const entries = parseTextEntries(ta.value);
    if (!entries.length) {
      toast("没有可导入的内容");
      return;
    }
    const res = mode === "replace" ? replaceMomentEntries(entries) : addMomentEntries(entries);
    openSettings("moment");
    setMomentStatus(
      (mode === "replace" ? "覆盖导入完成：共 " : "导入完成：新增 ") + res.added + " 条" +
        (res.dup ? "，跳过重复 " + res.dup + " 条" : "") +
        (res.groups ? "，新建分组 " + res.groups + " 个" : ""),
      true
    );
    toast((mode === "replace" ? "已覆盖导入 " : "新增 ") + res.added + " 条");
  }

  async function importMomentFile() {
    const file = await pickFile(".txt,.docx,.json,.md,text/plain,application/json");
    if (!file) return;
    setMomentStatus("正在读取 " + file.name + "…", false);
    try {
      const name = String(file.name || "").toLowerCase();
      let entries = [];
      if (/\.docx$/.test(name)) {
        const lines = await readDocxLines(file);
        entries = lines.map(t => ({ text: t, groupName: "" }));
      } else if (/\.json$/.test(name)) {
        entries = parseJsonCards(JSON.parse(await readFileTextSmart(file)));
      } else if (/\.doc$/.test(name)) {
        throw new Error("暂不支持 .doc，请用 Word 另存为 .docx");
      } else {
        entries = parseTextEntries(await readFileTextSmart(file));
      }
      if (!entries.length) throw new Error("没有读到可用的内容");
      const res = addMomentEntries(entries);
      openSettings("moment");
      setMomentStatus(
        "导入 " + file.name + "：新增 " + res.added + " 条" +
          (res.dup ? "，跳过重复 " + res.dup + " 条" : "") +
          (res.groups ? "，新建分组 " + res.groups + " 个" : ""),
        true
      );
      toast("导入完成，新增 " + res.added + " 条");
    } catch (err) {
      setMomentStatus("导入失败：" + (err && err.message ? err.message : "无法解析该文件"), false);
      toast("导入失败");
    }
  }

  function exportMomentTexts() {
    const lines = [];
    state.momentGroups.forEach(g => {
      const items = state.momentTexts.filter(t => (t.group || "none") === g.id);
      if (!items.length) return;
      lines.push("[" + g.name + "]");
      items.forEach(t => lines.push(cardText(t)));
      lines.push("");
    });
    if (!lines.length) {
      toast("文案库是空的");
      return;
    }
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "朋友圈文案.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }

  function moveMomentGroup() {
    const picked = Object.keys(momentPick).filter(k => momentPick[k]).map(Number);
    if (!picked.length) {
      toast("先在批量管理里勾选文案");
      return;
    }
    const list = state.momentGroups.map((g, i) => i + 1 + ". " + g.name).join("\n");
    const ans = prompt("移动到哪个分组？\n" + list, "1");
    const idx = parseInt(ans, 10) - 1;
    if (!(idx >= 0 && idx < state.momentGroups.length)) return;
    const gid = state.momentGroups[idx].id;
    picked.forEach(i => {
      if (state.momentTexts[i]) state.momentTexts[i].group = gid;
    });
    momentPick = {};
    persist();
    openSettings("moment");
    toast("已移动 " + picked.length + " 条到「" + momentGroupName(gid) + "」");
  }

  function addMomentGroup() {
    const name = (prompt("新分组名称") || "").trim();
    if (!name) return;
    if (state.momentGroups.some(g => g.name === name)) {
      toast("该分组已存在");
      return;
    }
    const id = "mg_" + Date.now().toString(36);
    state.momentGroups.push({ id: id, name: name.slice(0, 20) });
    momentAddGroup = id;
    persist();
    openSettings("moment");
    toast("已创建分组「" + name + "」");
  }

  function renameMomentGroup(gid) {
    const g = state.momentGroups.filter(x => x.id === gid)[0];
    if (!g) return;
    const name = (prompt("修改分组名称", g.name) || "").trim();
    if (!name || name === g.name) return;
    if (state.momentGroups.some(x => x.id !== gid && x.name === name)) {
      toast("该分组名已存在");
      return;
    }
    g.name = name.slice(0, 20);
    persist();
    openSettings("moment");
    toast("已重命名");
  }

  function removeMomentGroup(gid, withTexts) {
    const g = state.momentGroups.filter(x => x.id === gid)[0];
    if (!g) return;
    if (gid === "none") {
      toast("「未分组」会一直保留");
      return;
    }
    const n = momentGroupCount(gid);
    if (withTexts) {
      if (!confirm("删除分组「" + g.name + "」及其中 " + n + " 条文案？")) return;
      state.momentTexts = state.momentTexts.filter(t => (t.group || "none") !== gid);
    } else {
      if (!confirm("删除分组「" + g.name + "」？里面的 " + n + " 条文案会移到「未分组」")) return;
      state.momentTexts.forEach(t => {
        if ((t.group || "none") === gid) t.group = "none";
      });
    }
    state.momentGroups = state.momentGroups.filter(x => x.id !== gid);
    if (momentGroup === gid) momentGroup = "all";
    if (momentAddGroup === gid) momentAddGroup = "none";
    momentPick = {};
    persist();
    openSettings("moment");
    toast("已删除分组「" + g.name + "」");
  }

  function batchDeleteMomentTexts() {
    const picked = Object.keys(momentPick).filter(k => momentPick[k]).map(Number);
    if (picked.length) {
      if (!confirm("删除选中的 " + picked.length + " 条朋友圈文案？")) return;
      picked
        .sort((x, y) => y - x)
        .forEach(i => state.momentTexts.splice(i, 1));
      momentPick = {};
      persist();
      openSettings("moment");
      toast("已删除 " + picked.length + " 条");
      return;
    }
    if (!momentBatch) {
      toast("删除整组请先进入「批量管理」并选中分组气泡");
      return;
    }
    if (momentGroup === "all") {
      toast("先选中一个分组气泡");
      return;
    }
    if (momentGroup === "none") {
      const n = momentGroupCount("none");
      if (!n) {
        toast("「未分组」里没有文案");
        return;
      }
      if (!confirm("清空「未分组」里的全部 " + n + " 条文案？")) return;
      state.momentTexts = state.momentTexts.filter(t => (t.group || "none") !== "none");
      momentPick = {};
      persist();
      openSettings("moment");
      toast("已清空未分组");
      return;
    }
    removeMomentGroup(momentGroup, true);
  }

  function resetMomentTexts() {
    if (!confirm("恢复默认朋友圈文案？当前文案库会被覆盖")) return;
    state.momentTexts = Store.defaultMomentTexts();
    state.momentGroups = Store.defaultMomentGroups();
    momentEditing = null;
    momentPick = {};
    momentBatch = false;
    momentGroup = "all";
    momentAddGroup = "none";
    persist();
    openSettings("moment");
    toast("已恢复默认朋友圈文案");
  }

  function openSettings(tab) {
    if (tab) setTab = tab;
    openModal("设置", settingsHTML());
    syncSettingUI();
    if (setTab === "cards") renderCardList();
    if (setTab === "moment") renderMomentList();
    if (setTab === "mood") {
      renderAtmoList("opening");
      renderAtmoList("pat");
    }
    if (setTab === "emoji") {
      renderEmojiMgr();
      renderStickerMgr();
    }
    bindSteppers();
  }

  function renderAtmoList(kind) {
    const box = $("#atmList-" + kind);
    if (!box) return;
    const list = state.atmo[kind] || [];
    const editing = atmEdit && atmEdit.kind === kind ? atmEdit.idx : -1;
    const batch = atmBatch[kind];
    box.innerHTML = list.length
      ? list
          .map((t, i) => {
            if (i === editing) {
              return (
                '<div class="card-row sel">' +
                '<div class="card-edit"><input type="text" id="atmEditInput" value="' + esc(t) + '" maxlength="60">' +
                '<button class="btn tiny" data-act="atmSave" data-atm="' + kind + '">保存</button>' +
                '<button class="btn tiny ghost" data-act="atmCancel" data-atm="' + kind + '">取消</button></div></div>'
              );
            }
            return (
              '<div class="card-row' + (atmPick[kind][i] ? " sel" : "") + '">' +
              (batch ? '<button class="pick-box' + (atmPick[kind][i] ? " on" : "") + '" data-atm-pick="' + i + '" data-atm="' + kind + '">' + (atmPick[kind][i] ? "✓" : "") + "</button>" : "") +
              '<span class="ct">' + esc(t) + "</span>" +
              '<button class="btn tiny ghost" data-act="atmEdit" data-atm="' + kind + '" data-idx="' + i + '">编辑</button>' +
              '<button class="btn tiny ghost" data-act="atmDelOne" data-atm="' + kind + '" data-idx="' + i + '">删</button>' +
              "</div>"
            );
          })
          .join("")
      : '<div class="empty">还没有内容，添加一条试试</div>';
  }

  function atmoTitle(kind) {
    return kind === "pat" ? "拍一拍文案" : "开场文案";
  }

  function openAtmoBulk(kind) {
    openModal(
      "批量添加" + atmoTitle(kind),
      '<div class="card-box"><div class="field"><label>每行一条，重复的会自动跳过</label>' +
        '<textarea id="atmBulkInput" placeholder="一行一条"></textarea></div></div>' +
        '<button class="btn primary block" data-act="atmBulkSave" data-atm="' + kind + '">添加</button>' +
        '<div class="list-tools" style="margin-top:10px"><button class="btn tiny ghost" data-act="atmBulkBack" data-atm="' + kind + '">返回列表</button></div>'
    );
  }

  function handleAtmoSave(kind) {
    const inp = $("#atmEditInput");
    const v = inp ? inp.value.trim() : "";
    if (!v) {
      toast("内容不能为空");
      return;
    }
    if (!atmEdit) return;
    state.atmo[kind][atmEdit.idx] = v;
    atmEdit = null;
    persist();
    openSettings(setTab);
    toast("已保存");
  }

  function handleAtmoAction(a, act) {
    const kind = act.dataset.atm === "pat" ? "pat" : "opening";
    const list = state.atmo[kind] || (state.atmo[kind] = []);
    if (a === "atmBatch") {
      atmBatch[kind] = !atmBatch[kind];
      atmPick[kind] = {};
      atmEdit = null;
      openSettings(setTab);
    } else if (a === "atmPickAll") {
      atmBatch[kind] = true;
      list.forEach((_, i) => (atmPick[kind][i] = true));
      openSettings(setTab);
    } else if (a === "atmBatchDel") {
      if (!atmBatch[kind]) {
        toast("先点「批量管理」再勾选");
        return;
      }
      const picked = Object.keys(atmPick[kind])
        .filter(k => atmPick[kind][k])
        .map(Number);
      if (!picked.length) {
        toast("先勾选要删除的条目");
        return;
      }
      if (!confirm("删除选中的 " + picked.length + " 条" + atmoTitle(kind) + "？")) return;
      picked
        .sort((x, y) => y - x)
        .forEach(i => list.splice(i, 1));
      atmPick[kind] = {};
      atmEdit = null;
      persist();
      openSettings(setTab);
      toast("已删除 " + picked.length + " 条");
    } else if (a === "atmAdd") {
      const inp = $("#atmInput-" + kind);
      const v = inp ? inp.value.trim() : "";
      if (!v) {
        toast("写点什么吧~");
        return;
      }
      list.push(v);
      atmEdit = null;
      persist();
      openSettings(setTab);
      toast("已添加");
    } else if (a === "atmBulk") {
      openAtmoBulk(kind);
    } else if (a === "atmBulkBack") {
      openSettings("mood");
    } else if (a === "atmBulkSave") {
      const ta = $("#atmBulkInput");
      const lines = (ta ? ta.value : "")
        .split(/\r?\n/)
        .map(l => l.trim())
        .filter(Boolean);
      if (!lines.length) {
        toast("先粘贴一些内容");
        return;
      }
      let added = 0;
      let dup = 0;
      lines.forEach(l => {
        if (list.indexOf(l) >= 0) dup++;
        else {
          list.push(l);
          added++;
        }
      });
      atmEdit = null;
      persist();
      openSettings("mood");
      toast("新增 " + added + " 条" + (dup ? "，跳过重复 " + dup + " 条" : ""));
    } else if (a === "atmReset") {
      if (!confirm("恢复默认" + atmoTitle(kind) + "？自定义内容会被覆盖")) return;
      state.atmo[kind] = kind === "pat" ? (DATA.DEFAULT_PAT || DATA.DEFAULT_ATMOSPHERE).slice() : Store.defaultAtmosphere();
      atmPick[kind] = {};
      atmEdit = null;
      persist();
      openSettings(setTab);
      toast("已恢复默认");
    } else if (a === "atmPreview") {
      if (kind === "pat") {
        doUserPat();
        closeModal();
        return;
      }
      previewOpening();
    } else if (a === "atmEdit") {
      atmEdit = { kind: kind, idx: Number(act.dataset.idx) };
      renderAtmoList(kind);
      setTimeout(() => {
        const i = $("#atmEditInput");
        if (!i) return;
        i.focus();
        i.setSelectionRange(i.value.length, i.value.length);
        i.onkeydown = ev => {
          if (ev.key === "Enter") handleAtmoSave(kind);
          if (ev.key === "Escape") {
            atmEdit = null;
            openSettings(setTab);
          }
        };
      }, 30);
    } else if (a === "atmSave") {
      handleAtmoSave(kind);
    } else if (a === "atmCancel") {
      atmEdit = null;
      openSettings(setTab);
    } else if (a === "atmDelOne") {
      const idx = Number(act.dataset.idx);
      list.splice(idx, 1);
      atmEdit = null;
      persist();
      openSettings(setTab);
    }
  }

  function previewOpening() {
    el.openingText.textContent = openingLine();
    el.openingSub.textContent = "给 " + state.peer.name + " 的字卡传讯 · " + fmtDate(Date.now());
    el.opening.classList.remove("fade");
    el.opening.hidden = false;
    closeModal();
    const back = () => openSettings(setTab);
    const close = ev => {
      if (ev) ev.stopPropagation();
      el.opening.classList.add("fade");
      setTimeout(() => {
        el.opening.hidden = true;
        el.opening.classList.remove("fade");
        back();
      }, 520);
    };
    el.openingEnter.onclick = close;
    el.opening.onclick = () => close();
  }

  let stepTimer = null;
  let stepDelay = null;

  function stepOnce(btn) {
    const key = btn.dataset.stepkey;
    const input = $('#modalBody [data-set="' + key + '"]');
    if (!input) return;
    const delta = Number(btn.dataset.delta);
    let v = Number(input.value) + delta;
    const min = input.min === "" ? -Infinity : Number(input.min);
    const max = input.max === "" ? Infinity : Number(input.max);
    v = clamp(Math.round(v), Math.min(min, max), Math.max(min, max));
    input.value = v;
    onSettingInput(input);
  }

  function bindSteppers() {
    $$("#modalBody [data-stepkey]").forEach(btn => {
      let hold = null;
      const stop = () => {
        clearTimeout(hold);
        clearInterval(stepTimer);
        hold = null;
        stepTimer = null;
      };
      btn.addEventListener("pointerdown", ev => {
        ev.preventDefault();
        ev.stopPropagation();
        stepOnce(btn);
        hold = setTimeout(() => {
          stepTimer = setInterval(() => stepOnce(btn), 110);
        }, 420);
      });
      ["pointerup", "pointerleave", "pointercancel"].forEach(t => btn.addEventListener(t, stop));
    });
  }

  function syncSettingUI() {
    const s = S();
    $$("#modalBody [data-set]").forEach(input => {
      const key = input.dataset.set;
      if (input.type === "checkbox") input.checked = !!s[key];
      else if (input.dataset.unit === "pct") input.value = Math.round(s[key] * 100);
      else input.value = s[key];
    });
    $$("#modalBody .val[data-for]").forEach(v => {
      const key = v.dataset.for;
      const input = $('#modalBody [data-set="' + key + '"]');
      if (!input) return;
      const unit = input.dataset.unit;
      v.textContent = unit === "pct" ? Math.round(s[key] * 100) + "%" : key === "fontSize" ? s[key] + " px" : key === "openingStars" ? s[key] + " 颗" : s[key];
    });
  }

  function onSettingInput(input) {
    const key = input.dataset.set;
    const s = S();
    let v;
    if (input.type === "checkbox") v = input.checked;
    else if (["text", "search", "color", "url", "password"].indexOf(input.type) >= 0 || input.tagName === "SELECT") v = input.value;
    else if (input.dataset.unit === "pct") v = clamp(Number(input.value) / 100, 0, 1);
    else v = Number(input.value);
    if (key === "theme") {
      const t = themeById(v);
      s.primary = t.primary;
      s.myBubble = t.myBubble;
      s.aiBubble = t.aiBubble;
      s.chatColor = t.chat;
    }
    if (typeof v === "number" && isNaN(v)) return;
    s[key] = v;
    PAIR_KEYS.forEach(pair => {
      const a = pair[0];
      const b = pair[1];
      if (a === key && s[a] > s[b]) s[b] = s[a];
      if (b === key && s[b] < s[a]) s[a] = s[b];
    });
    if (key === "fontSize") s.fontSize = clamp(s.fontSize, 12, 24);
    persist();
    if (APPEARANCE_KEYS.indexOf(key) >= 0) applyAppearance();
    if (["openingStyle", "openingGlow", "openingBg", "openingText", "openingStar", "openingDot", "openingStars", "openingSky", "patMinePhrase"].indexOf(key) >= 0) {
      applyOpening();
      buildStarfield();
      const pv = $("#decorPreview");
      if (pv) pv.innerHTML = decorPreviewHTML();
      renderChat();
    }
    if (RERENDER_KEYS.indexOf(key) >= 0) renderAll(true);
    const pairInputs = PAIR_KEYS.filter(p => p[0] === key || p[1] === key);
    pairInputs.forEach(p => {
      const other = $('#modalBody [data-set="' + (p[0] === key ? p[1] : p[0]) + '"]');
      if (other) other.value = s[p[0] === key ? p[1] : p[0]];
    });
    syncSettingUI();
    if (["proactiveMin", "proactiveMax", "callMin", "callMax", "letterMin", "letterMax", "momentMin", "momentMax", "moodHours", "replyMin", "replyMax"].indexOf(key) >= 0) {
      scheduleNext("proactive", "proactiveMin", "proactiveMax", 60000);
      scheduleNext("call", "callMin", "callMax", 60000);
      scheduleNext("letter", "letterMin", "letterMax", 60000);
      scheduleMomentPost();
      setTimer("mood", Math.max(1, S().moodHours) * 3600000);
    }
  }

  /* ===================== 心情手账 / 收藏 ===================== */

  function openDiary() {
    diaryDay = Date.now();
    openModal("心情手账 · " + state.peer.name, diaryHTML());
    bindDiary();
  }

  function bindDiary() {
    const prev = $("#diaryPrev");
    const next = $("#diaryNext");
    if (prev) prev.onclick = () => {
      diaryDay -= 86400000;
      openModal("心情手账 · " + state.peer.name, diaryHTML());
      bindDiary();
    };
    if (next) next.onclick = () => {
      diaryDay += 86400000;
      if (diaryDay > Date.now() + 86400000) diaryDay = Date.now() + 86400000;
      openModal("心情手账 · " + state.peer.name, diaryHTML());
      bindDiary();
    };
    const close = $("#diaryTodayBtn");
    if (close) close.onclick = () => showTodayPopup(true);
    $$("#modalBody [data-day]").forEach(b => {
      b.onclick = () => {
        diaryDay = Number(b.dataset.day);
        openModal("心情手账 · " + state.peer.name, diaryHTML());
        bindDiary();
      };
    });
    const week = $("#weekNav");
    if (week) {
      week.onclick = ev => {
        const btn = ev.target.closest("[data-week]");
        if (!btn) return;
        diaryDay = Number(btn.dataset.week);
        openModal("心情手账 · " + state.peer.name, diaryHTML());
        bindDiary();
      };
    }
  }

  function diaryRecords(ts) {
    return state.moodLog.filter(r => sameDay(r.ts, ts));
  }

  function startOfDay(ts) {
    const d = new Date(ts);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }

  function calendarHTML() {
    const base = new Date(startOfDay(diaryDay));
    const first = new Date(base.getTime());
    first.setDate(1);
    const startPad = first.getDay();
    const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const weekDays = ["日", "一", "二", "三", "四", "五", "六"];
    let cells = weekDays.map(d => '<span class="lbl">' + d + "</span>").join("");
    for (let i = 0; i < startPad; i++) cells += "<span></span>";
    for (let d = 1; d <= daysInMonth; d++) {
      const ts = new Date(first.getFullYear(), first.getMonth(), d).getTime();
      const rec = diaryRecords(ts);
      const emo = rec.length ? rec[0].emoji : "";
      const cls = ["dot"];
      if (rec.length) cls.push("has");
      const imp = importantOn(ts);
      if (imp.length) cls.push("imp");
      if (sameDay(ts, Date.now())) cls.push("today");
      if (sameDay(ts, diaryDay)) cls.push("sel");
      const impTitle = imp.length ? " · " + imp.map(d => d.title).join("、") : "";
      cells += '<button class="' + cls.join(" ") + '" data-day="' + ts + '" title="' + d + "日" + impTitle + '">' + (emo || d) + "</button>";
    }
    const shown = new Date(base.getFullYear(), base.getMonth(), 1);
    return (
      '<div class="row" style="justify-content:space-between;margin-bottom:6px">' +
      '<button class="btn tiny ghost" data-act="calPrev">‹ 上月</button>' +
      "<b>" + shown.getFullYear() + " 年 " + (shown.getMonth() + 1) + " 月</b>" +
      '<button class="btn tiny ghost" data-act="calNext">下月 ›</button>' +
      "</div>" +
      '<div class="diary-dots">' + cells + "</div>"
    );
  }

  function diaryHTML() {
    const recs = diaryRecords(diaryDay).slice().sort((a, b) => b.ts - a.ts);
    const isToday = sameDay(diaryDay, Date.now());
    const head =
      '<div class="diary-head">' +
      '<button class="btn tiny ghost" id="diaryPrev">‹ 前一天</button>' +
      "<span>" + fmtDate(diaryDay) + " " + weekName(diaryDay) + (isToday ? " · 今天" : "") + "</span>" +
      '<button class="btn tiny ghost" id="diaryNext">后一天 ›</button>' +
      "</div>" +
      calendarHTML();
    const body = recs.length
      ? (function () {
          const top = recs[0];
          const mood =
            '<div class="diary-mood"><div class="diary-emo">' + esc(top.emoji) + "</div>" +
            '<div class="diary-st">' + top.status.map(s => "<b>" + esc(s) + "</b>").join("") + "</div>" +
            '<div class="note" style="margin-top:10px">状态来自字卡库随机 1~3 条，每小时刷新一次，可能变化也可能不变</div></div>';
          const tl =
            '<div class="tl">' +
            recs
              .map(
                r =>
                  '<div class="tl-item"><div class="tl-time">' + fmtDate(r.ts) + " " + fmtTime(r.ts) + "</div>" +
                  '<div class="tl-body"><span class="e">' + esc(r.emoji) + "</span>" + r.status.map(s => esc(s)).join(" · ") + "</div></div>"
              )
              .join("") +
            "</div>";
          return mood + tl;
        })()
      : '<div class="empty">' + (isToday ? "今天还没有记录" : "这一天没有记录") + "</div>";
    return (
      head + body +
      '<div class="diary-foot"><button class="btn primary block" id="diaryTodayBtn">' +
      (isToday ? "知道了，开始今天" : "知道了") + "</button></div>"
    );
  }

  function showTodayPopup(fromHistory) {
    const recs = diaryRecords(Date.now());
    const top = recs.length ? recs[0] : state.mood;
    el.todayDate.textContent = fmtDate(Date.now()) + " " + weekName(Date.now());
    el.todayEmo.textContent = top.emoji;
    el.todaySt.innerHTML = top.status.map(s => "<b>" + esc(s) + "</b>").join("");
    $("#todayClose").textContent = fromHistory ? "知道了" : "知道了，开始今天";
    el.todayPopup.hidden = false;
    if (!fromHistory) {
      state.dayFlags[dateKey(Date.now())] = true;
      persist();
    }
  }

  function checkDayRollover() {
    if (!chatOpen) return;
    const k = dateKey(Date.now());
    if (state.dayFlags[k]) return;
    state.dayFlags[k] = true;
    persist();
    showTodayPopup(false);
    checkImportantToday(false);
  }

  function openFav() {
    const favs = state.messages.filter(m => m.fav && ["text", "sticker", "emoji"].indexOf(m.kind) >= 0);
    const html = favs.length
      ? favs
          .slice()
          .reverse()
          .map(m => {
            const text = m.kind === "sticker" ? "[图片表情]" : m.recalled ? "（已撤回）" : m.text;
            return (
              '<div class="fav-item" data-jump="' + m.id + '"><div class="fav-head"><span>' +
              (m.role === "me" ? esc(state.user.name) : esc(state.peer.name)) +
              " · " + fmtDate(m.ts) + " " + fmtTime(m.ts) + "</span>" +
              '<span class="fav-del" data-unfav="' + m.id + '">取消收藏</span></div>' +
              '<div class="fav-txt">' + (m.kind === "sticker" ? "<img src='" + esc(m.img) + "' style='max-width:120px;border-radius:8px'>" : esc(text)) + "</div></div>"
            );
          })
          .join("")
      : '<div class="empty">还没有收藏的消息<br><span class="hint">长按或右键消息可以收藏</span></div>';
    openModal("收藏夹 · " + state.messages.filter(m => m.fav).length + " 条", html);
  }

  /* ===================== 写信面板 ===================== */

  function openLetter() {
    letterView = null;
    letterCompose = false;
    renderLetterPanel();
  }

  function letterStatus(l) {
    const n = (l.replies || []).length;
    if (l.dir === "out") {
      if (!l.replied) return "等待回信";
      return "已回信" + (n ? " · 追问 " + n + " 次" : "");
    }
    if (!n) return "待回复";
    return "已回复 " + n + " 次";
  }

  function sendLetterReply(letterId) {
    const ta = $("#letterReplyInput");
    const text = ta ? ta.value.trim() : "";
    if (!text) {
      toast("写点什么再寄出吧");
      return;
    }
    const l = state.letters.filter(x => x.id === letterId)[0];
    if (!l) return;
    if (!Array.isArray(l.replies)) l.replies = [];
    l.replies.push({ role: "me", text: text, ts: Date.now() });
    persist();
    toast("回信已寄出");
    renderLetterPanel();
    if (Math.random() < 0.65) {
      setTimeout(() => {
        const cur = state.letters.filter(x => x.id === letterId)[0];
        if (!cur) return;
        if (!Array.isArray(cur.replies)) cur.replies = [];
        cur.replies.push({ role: "ai", text: buildLetterText(), ts: Date.now() });
        persist();
        toast(state.peer.name + " 回信了 ✉️");
        if (letterView && letterView.id === cur.id) renderLetterPanel();
      }, randInt(20000, 90000));
    }
  }

  function renderLetterPanel() {
    if (letterView) {
      const l = letterView;
      l.read = true;
      (l.replies || []).forEach(r => {
        if (r.role === "ai" && r.read === false) r.read = true;
      });
      persist();
      renderBadges();
      const thread = (l.replies || [])
        .map(
          r =>
            '<div class="lr ' + r.role + '"><div class="lr-head">' + esc(r.role === "me" ? state.user.name : state.peer.name) + " · " + fmtDate(r.ts) + " " + fmtTime(r.ts) + "</div>" +
            '<div class="lr-body">' + esc(r.text) + "</div></div>"
        )
        .join("");
      const status = letterStatus(l);
      const html =
        '<div class="row"><button class="btn tiny ghost" data-act="letterBack">‹ 返回</button>' +
        '<span class="count-pill" style="margin-left:auto">' + esc(status) + "</span></div>" +
        '<div class="letter-item"><h4>✉️ ' + esc(l.title) + "</h4>" +
        '<div class="meta-line">' + (l.dir === "out" ? "你写给" + esc(state.peer.name) : esc(state.peer.name) + " 写给你") + " · " + fmtDate(l.ts) + " " + fmtTime(l.ts) + "</div>" +
        '<div class="letter-body">' + esc(l.content) + "</div>" +
        '<div class="letter-sign">—— ' + esc(l.dir === "out" ? state.user.name : state.peer.name) + "</div></div>" +
        (thread ? '<div class="lr-wrap">' + thread + "</div>" : "") +
        (l.dir === "in"
          ? '<div class="field" style="margin-top:14px"><label>回复这封信</label><textarea id="letterReplyInput" placeholder="写点什么回给 ' +
            esc(state.peer.name) + '…"></textarea></div>' +
            '<button class="btn block" data-act="sendLetterReply">寄出回信</button>' +
            '<div class="note">回信后 ' + esc(state.peer.name) + " 会按概率再回你一次。</div>"
          : "") +
        '<div style="height:14px"></div>';
      openModal("信件", html);
      return;
    }
    if (letterCompose) {
      renderLetterCompose();
      return;
    }
    const list = state.letters
      .filter(l => (letterTab === "out" ? l.dir === "out" : l.dir === "in"))
      .slice()
      .sort((a, b) => b.ts - a.ts);
    const items = list.length
      ? list
          .map(l => {
            const isOut = l.dir === "out";
            const nReply = (l.replies || []).length;
            const aiUnread = (l.replies || []).some(r => r.role === "ai" && r.read === false);
            let status;
            if (isOut) status = l.replied ? "✓ 已收到回信" : "⏳ 等待回信";
            else status = nReply ? "✓ 已回复 " + nReply + " 次" : "⏳ 待回复";
            if (!isOut && !l.read) status += " · 未读";
            if (aiUnread) status += " · 有新回信";
            const preview = esc((l.content || "").replace(/\n+/g, " ").slice(0, 80));
            const orig = !isOut && l.replies && l.replies.length
              ? '<div class="mc-orig">' + esc((l.content || "").replace(/\n+/g, " ").slice(0, 40)) + "…</div>"
              : "";
            const when = fmtDate(l.ts) + " " + fmtTime(l.ts);
            return (
              '<div class="mail-card ' + (isOut ? "out" : "in") + '" data-letter-open="' + esc(l.id) + '">' +
              '<div class="mc-head">' +
              '<span class="mc-ico">' + (isOut ? "✈" : "✉") + "</span>" +
              '<span class="mc-when">' + (isOut ? "寄出" : "收到") + " · " + esc(when) + "</span>" +
              '<span class="mc-mark">' + (isOut ? "✎" : "⌂") + "</span>" +
              "</div>" +
              '<div class="mc-body">' +
              orig +
              '<div class="mc-title">' + esc(l.title || "（无标题）") + "</div>" +
              '<div class="mc-preview">' + preview + "</div>" +
              '<div class="mc-foot"><span class="mc-status">' + esc(status) + "</span>" +
              '<button class="mc-del" data-act="letterDel" data-id="' + esc(l.id) + '" title="删除">×</button></div>' +
              "</div></div>"
            );
          })
          .join("")
      : '<div class="empty">还没有' + (letterTab === "out" ? "寄出的" : "收到的") + "信</div>";
    const html =
      '<div class="letter-hub">' +
      '<i class="lh-flap"></i>' +
      '<div class="lh-ico">✉</div>' +
      "<h3>信封投递</h3>" +
      '<div class="lh-sub">LETTERS · CORRESPONDENCE</div>' +
      "</div>" +
      '<div class="letter-tabs">' +
      '<button class="' + (letterTab === "out" ? "on" : "") + '" data-act="letterTabOut"><span>➤</span>寄出的信</button>' +
      '<button class="' + (letterTab === "in" ? "on" : "") + '" data-act="letterTabIn"><span>➷</span>收到的信</button>' +
      "</div>" +
      '<div class="letter-list">' + items + "</div>" +
      '<div class="letter-actions">' +
      '<button class="btn letter-new" data-act="letterNew"><span>✎</span>提笔写信</button>' +
      '<button class="btn ghost" data-act="letterClose">关闭</button>' +
      "</div>";
    openModal("信件", html);
  }

  function renderLetterCompose() {
    const html =
      '<div class="row" style="margin-bottom:10px"><button class="btn tiny ghost" data-act="letterComposeBack">← 返回</button>' +
      '<b style="font-size:1em;margin-left:6px">写给 ' + esc(state.peer.name) + "</b></div>" +
      '<div class="card-box"><div class="field"><label>标题</label><input type="text" id="letterTitle" placeholder="写给 ' + esc(state.peer.name) + ' 的信"></div>' +
      '<div class="field"><label>内容</label><textarea id="letterContent" placeholder="想说的话都可以写在这里…"></textarea></div>' +
      '<button class="btn block" data-act="sendLetter">寄出</button>' +
      '<div class="note">' + esc(state.peer.name) + " 会在设定的等待时间内回信（最长 12 小时），回信内容由字卡库随机抽取 " +
      S().letterSentMin + "~" + S().letterSentMax + " 句。</div></div>";
    openModal("提笔写信 · " + state.peer.name, html);
  }

  /* ===================== 通话 ===================== */

  function getCall(id) {
    return calls.filter(c => c.id === id)[0] || null;
  }

  function focusedCall() {
    return focusCallId ? getCall(focusCallId) : null;
  }

  function hasCallForConv(convId) {
    return calls.some(c => c.convId === convId && (c.state === "ringing" || c.state === "connected"));
  }

  function callPeerView(call) {
    return call && call.peer ? call.peer : { name: "梦角", avatar: "", emoji: "🌙" };
  }

  function startCall(dir, type, conv) {
    conv = conv && conv.id ? conv : state;
    if (!conv) return;
    if (calls.length >= 3) {
      toast("同时最多只能有 3 个通话");
      return;
    }
    if (hasCallForConv(conv.id)) {
      if (conv.id === state.id) toast("正在与该梦角通话中");
      return;
    }
    const ctype = type || (conv.settings && conv.settings.callType) || S().callType;
    const call = {
      id: uid(),
      convId: conv.id,
      peer: { name: conv.peer.name, avatar: conv.peer.avatar, emoji: conv.peer.emoji },
      settings: Object.assign({}, conv.settings || {}),
      dir: dir,
      type: ctype,
      state: "ringing",
      startTs: 0,
      zoom: 100,
      muted: false,
      speaker: true,
      video: ctype === "video",
      tick: null,
      ringLeft: 0,
      minimized: false,
      pos: null,
      subText: ""
    };
    calls.push(call);
    const curFocus = focusedCall();
    if (dir === "in" && curFocus) {
      call.minimized = true;
    } else {
      if (curFocus) curFocus.minimized = true;
      focusCallId = call.id;
      call.minimized = false;
      if (el.modal.hidden === false) closeModal();
      el.stickerPanel.hidden = true;
    }
    renderCalls();
    if (dir === "out") {
      setTimeout(() => {
        const cur = getCall(call.id);
        if (!cur || cur.state !== "ringing") return;
        const r = Math.random();
        const ans = cur.settings.aiAnswerChance != null ? Number(cur.settings.aiAnswerChance) : 0.7;
        if (r < ans) {
          connectCall(cur.id);
        } else if (r < ans + (1 - ans) * 0.6) {
          cur.state = "rejected";
          cur.subText = pickOne(DATA.DECLINE_LINES);
          pushMsgTo(convById(cur.convId), {
            role: "sys",
            kind: "note",
            text: cur.peer.name + " 拒绝了你的" + callTypeName(cur.type) + "邀请"
          });
          if (cur.convId === state.id) renderChat();
          renderCalls();
          setTimeout(() => endCall(cur.id), 1800);
        } else {
          cur.state = "missed";
          cur.subText = "对方无应答…";
          pushMsgTo(convById(cur.convId), {
            role: "sys",
            kind: "note",
            text: "未接听 · " + cur.peer.name + " 没有接你的" + callTypeName(cur.type)
          });
          if (cur.convId === state.id) renderChat();
          renderCalls();
          setTimeout(() => endCall(cur.id), 1600);
        }
      }, 2400);
    } else {
      call.ringLeft = 16;
      call.tick = setInterval(() => {
        const cur = getCall(call.id);
        if (!cur) return;
        if (cur.state !== "ringing") {
          clearInterval(cur.tick);
          cur.tick = null;
          return;
        }
        cur.ringLeft--;
        if (cur.ringLeft <= 0) {
          cur.state = "missed";
          pushMsgTo(convById(cur.convId), {
            role: "sys",
            kind: "note",
            text: "错过通话 · " + cur.peer.name + " 给你拨打了" + callTypeName(cur.type)
          });
          endCall(cur.id, "missed");
          return;
        }
        if (focusCallId === cur.id) el.callSub.textContent = "邀请你" + callTypeName(cur.type) + " · " + cur.ringLeft + "s";
        const b = el.callBubbles ? el.callBubbles.querySelector('[data-call-id="' + cur.id + '"] .bb-time') : null;
        if (b) b.textContent = "呼叫中 " + cur.ringLeft + "s";
      }, 1000);
    }
  }

  function callTypeName(t) {
    return t === "video" ? "视频通话" : "语音通话";
  }

  function connectCall(id) {
    const call = id ? getCall(id) : focusedCall();
    if (!call || call.state !== "ringing") return;
    call.state = "connected";
    call.startTs = Date.now();
    call.subText = "";
    clearInterval(call.tick);
    call.tick = null;
    const curFocus = focusedCall();
    if (curFocus && curFocus.id !== call.id) curFocus.minimized = true;
    focusCallId = call.id;
    call.minimized = false;
    call.tick = setInterval(() => {
      const cur = getCall(call.id);
      if (!cur || cur.state !== "connected") return;
      const t = fmtDur(Date.now() - cur.startTs);
      if (focusCallId === cur.id) {
        el.callTimer.hidden = false;
        el.callTimer.textContent = t;
      }
      const b = el.callBubbles ? el.callBubbles.querySelector('[data-call-id="' + cur.id + '"] .bb-time') : null;
      if (b) b.textContent = t;
    }, 500);
    renderCalls();
    const chance = call.settings.peerHangupChance != null ? Number(call.settings.peerHangupChance) : 0.05;
    if (Math.random() < chance) {
      call.hangTimer = setTimeout(() => {
        const cur = getCall(call.id);
        if (!cur || cur.state !== "connected") return;
        const dur = fmtDur(Date.now() - cur.startTs);
        pushMsgTo(convById(cur.convId), {
          role: "sys",
          kind: "note",
          text: cur.peer.name + " 挂断了" + callTypeName(cur.type) + " · 时长 " + dur
        });
        cur.state = "peer-hangup";
        endCall(cur.id);
        toast(cur.peer.name + " 挂断了通话");
      }, randInt(20000, 120000));
    }
  }

  function endCall(id, reason) {
    const call = id ? getCall(id) : focusedCall();
    if (!call) return;
    clearInterval(call.tick);
    clearTimeout(call.hangTimer);
    const conv = convById(call.convId);
    if (call.state === "connected") {
      const dur = fmtDur(Date.now() - call.startTs);
      pushMsgTo(conv, { role: "sys", kind: "note", text: "通话结束 · " + callTypeName(call.type) + " " + dur });
    } else if (call.state === "ringing" && call.dir === "in") {
      pushMsgTo(conv, { role: "sys", kind: "note", text: "已挂断 · 未接听" + call.peer.name + "的" + callTypeName(call.type) });
    }
    calls = calls.filter(c => c.id !== call.id);
    if (focusCallId === call.id) focusCallId = null;
    renderCalls();
    if (conv && conv.id === state.id) renderChat();
    if (reason === "missed") toast("错过了 " + call.peer.name + " 的通话");
  }

  function clearCallSessions() {
    calls.forEach(c => {
      clearInterval(c.tick);
      clearTimeout(c.hangTimer);
    });
    calls = [];
    focusCallId = null;
    renderCalls();
  }

  function minimizeCall(id) {
    const call = id ? getCall(id) : focusedCall();
    if (!call) return;
    if (focusCallId === call.id) focusCallId = null;
    call.minimized = true;
    if (!call.pos) call.pos = defaultCallBubblePos(calls.filter(c => c.minimized).length - 1);
    renderCalls();
  }

  function restoreCall(id) {
    const call = id ? getCall(id) : focusedCall();
    if (!call) return;
    const curFocus = focusedCall();
    if (curFocus && curFocus.id !== call.id) curFocus.minimized = true;
    focusCallId = call.id;
    call.minimized = false;
    if (el.modal.hidden === false) closeModal();
    el.stickerPanel.hidden = true;
    renderCalls();
  }

  function defaultCallBubblePos(index) {
    const w = 196;
    const h = 56;
    const x = window.innerWidth - w - 16;
    const y = window.innerHeight - 16 - (index + 1) * (h + 10);
    return { x: Math.max(8, x), y: Math.max(8, y) };
  }

  function ensureCallPos(call, index) {
    if (!call.pos) call.pos = defaultCallBubblePos(index);
    const w = 196;
    const h = 56;
    call.pos.x = clamp(call.pos.x, 8, Math.max(8, window.innerWidth - w - 8));
    call.pos.y = clamp(call.pos.y, 8, Math.max(8, window.innerHeight - h - 8));
    return call.pos;
  }

  function callBubbleHTML(call) {
    const who = callPeerView(call);
    const pos = ensureCallPos(call, calls.filter(c => c.minimized).indexOf(call));
    const time =
      call.state === "connected"
        ? fmtDur(Date.now() - call.startTs)
        : call.subText || (call.dir === "in" ? "邀请你" + callTypeName(call.type) : "呼叫中");
    const accept =
      call.state === "ringing" && call.dir === "in"
        ? '<button class="bb-accept" data-call-accept="' + esc(call.id) + '" title="接听">✓</button>'
        : "";
    const avatar = who.avatar
      ? '<img class="avatar" src="' + esc(who.avatar) + '" alt="" />'
      : '<span class="avatar txt">' + esc(who.emoji || "🌙") + "</span>";
    return (
      '<div class="call-bubble" data-call-id="' + esc(call.id) + '" style="left:' + pos.x + "px;top:" + pos.y + 'px">' +
      avatar +
      '<div class="bb-info"><div class="bb-name">' + esc(who.name) + '</div><div class="bb-time">' + esc(time) + "</div></div>" +
      accept +
      '<button class="bb-hang" data-call-hang="' + esc(call.id) + '" title="挂断">✕</button>' +
      "</div>"
    );
  }

  function renderFocusedCall(call) {
    const who = callPeerView(call);
    el.callName.textContent = who.name;
    el.callAvatar.innerHTML = who.avatar
      ? '<img src="' + esc(who.avatar) + '" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:inherit">'
      : esc(who.emoji || "🌙");
    el.selfPreviewImg.innerHTML = state.user.avatar
      ? '<img src="' + esc(state.user.avatar) + '" alt="" style="width:100%;height:100%;object-fit:cover">'
      : '<span style="font-size:34px">' + esc(state.user.emoji || "🌸") + "</span>";
    el.callZoom.value = call.zoom;
    el.callAvaWrap.style.transform = "scale(" + call.zoom / 100 + ")";
    el.callAvaWrap.classList.toggle("ringing", call.state === "ringing");
    el.btnAnswer.hidden = !(call.state === "ringing" && call.dir === "in");
    el.hangupLabel.textContent =
      call.state === "ringing" && call.dir === "in" ? "挂断" : call.state === "connected" ? "结束" : "取消";
    el.selfPreview.hidden = !call.video;
    el.btnVideo.classList.toggle("on", call.video);
    el.btnMute.classList.toggle("on", call.muted);
    el.btnSpeaker.classList.toggle("on", call.speaker);
    if (call.state === "connected") {
      el.callTimer.hidden = false;
      el.callTimer.textContent = fmtDur(Date.now() - call.startTs);
      el.callSub.textContent = callTypeName(call.type);
    } else {
      el.callTimer.hidden = true;
      if (call.dir === "in") {
        el.callSub.textContent =
          call.state === "ringing" ? "邀请你" + callTypeName(call.type) : call.subText || callTypeName(call.type);
      } else {
        el.callSub.textContent = call.state === "ringing" ? "正在呼叫…" : call.subText || callTypeName(call.type);
      }
    }
  }

  function renderCalls() {
    const focused = focusedCall();
    if (focused) {
      el.callOverlay.hidden = false;
      renderFocusedCall(focused);
    } else {
      el.callOverlay.hidden = true;
    }
    if (!el.callBubbles) return;
    const minimized = calls.filter(c => c.minimized);
    el.callBubbles.innerHTML = minimized.map(callBubbleHTML).join("");
  }

  function bindCallBubbles() {
    if (!el.callBubbles) return;
    let drag = null;
    el.callBubbles.addEventListener("pointerdown", ev => {
      if (ev.target.closest("button")) return;
      const bubble = ev.target.closest(".call-bubble");
      if (!bubble) return;
      const call = getCall(bubble.dataset.callId);
      if (!call) return;
      if (!call.pos) {
        call.pos = { x: parseFloat(bubble.style.left) || 16, y: parseFloat(bubble.style.top) || 16 };
      }
      drag = {
        id: call.id,
        el: bubble,
        sx: ev.clientX,
        sy: ev.clientY,
        ox: call.pos.x,
        oy: call.pos.y,
        moved: false
      };
      try {
        if (bubble.setPointerCapture) bubble.setPointerCapture(ev.pointerId);
      } catch (e) {}
      ev.preventDefault();
    });
    el.callBubbles.addEventListener("pointermove", ev => {
      if (!drag) return;
      const call = getCall(drag.id);
      if (!call) return;
      const dx = ev.clientX - drag.sx;
      const dy = ev.clientY - drag.sy;
      if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true;
      const w = drag.el.offsetWidth || 196;
      const h = drag.el.offsetHeight || 56;
      call.pos = {
        x: clamp(drag.ox + dx, 8, Math.max(8, window.innerWidth - w - 8)),
        y: clamp(drag.oy + dy, 8, Math.max(8, window.innerHeight - h - 8))
      };
      drag.el.style.left = call.pos.x + "px";
      drag.el.style.top = call.pos.y + "px";
    });
    const stop = () => {
      if (!drag) return;
      const moved = drag.moved;
      const id = drag.id;
      drag = null;
      if (!moved) restoreCall(id);
    };
    el.callBubbles.addEventListener("pointerup", stop);
    el.callBubbles.addEventListener("pointercancel", () => {
      drag = null;
    });
    el.callBubbles.addEventListener("click", ev => {
      const acc = ev.target.closest("[data-call-accept]");
      if (acc) {
        ev.stopPropagation();
        connectCall(acc.dataset.callAccept);
        return;
      }
      const hang = ev.target.closest("[data-call-hang]");
      if (hang) {
        ev.stopPropagation();
        endCall(hang.dataset.callHang);
        return;
      }
    });
    window.addEventListener("resize", () => {
      if (!calls.length) return;
      calls.forEach((c, i) => {
        if (c.minimized) ensureCallPos(c, i);
      });
      renderCalls();
    });
  }

  function pushMsgTo(conv, msg) {
    if (!conv) return null;
    msg.id = msg.id || uid();
    msg.ts = msg.ts || Date.now();
    if (msg.fav === undefined) msg.fav = false;
    if (msg.recalled === undefined) msg.recalled = false;
    const bg = conv.id !== state.id;
    if (msg.role === "ai" && (bg || !chatOpen)) conv.unread = (conv.unread || 0) + 1;
    conv.messages.push(msg);
    if (conv.messages.length > 800) conv.messages.splice(0, conv.messages.length - 800);
    persist();
    refreshHomeLight(bg || msg.role === "ai");
    updateHomeBadges();
    return msg;
  }

  /* ===================== 表情面板 ===================== */

  function renderStickerPanel() {
    const q = (el.emojiSearch.value || "").trim();
    let html = "";
    Object.keys(state.emojis).forEach(g => {
      const list = q ? state.emojis[g].filter(e => e.indexOf(q) === -1) : state.emojis[g];
      if (!list.length) return;
      html += '<div class="emoji-group-title">' + esc(g) + "</div><div class='emoji-grid'>";
      html +=
        list
          .map(
            e =>
              '<button data-emoji="' + esc(e) + '"><span class="em">' + e + '</span><i class="tile-del" data-del-emoji="' + esc(e) + '">✕</i></button>'
          )
          .join("");
      html += "</div>";
    });
    el.emojiGrid.innerHTML = html || '<div class="empty">没有匹配的表情</div>';
    el.customGrid.innerHTML = state.customStickers.length
      ? state.customStickers
          .map(
            (s, i) =>
              '<div class="ci"><img src="' + esc(s.src) + '" data-attach="' + i + '"><button class="del" data-del-sticker="' + i + '">✕</button></div>'
          )
          .join("")
      : '<div class="empty">还没有自定义表情<br><span class="hint">点「＋ 批量添加图片」</span></div>';
    el.imageGrid.innerHTML = state.images.length
      ? state.images
          .map(
            (s, i) =>
              '<div class="ci"><img src="' + esc(s.src) + '" data-img-attach="' + i + '"><button class="del" data-del-image="' + i + '">✕</button></div>'
          )
          .join("")
      : '<div class="empty">还没有聊天图片<br><span class="hint">输入框左侧 🖼️ 可以发送图片</span></div>';
  }

  let stickerPane = "emoji";

  function closeStickerPanel() {
    el.stickerPanel.hidden = true;
  }

  function showStickerPane(pane) {
    stickerPane = pane === "custom" || pane === "image" ? pane : "emoji";
    $$(".ptab").forEach(t => t.classList.toggle("active", t.dataset.stk === stickerPane));
    el.emojiPane.hidden = stickerPane !== "emoji";
    el.customPane.hidden = stickerPane !== "custom";
    el.imagePane.hidden = stickerPane !== "image";
    try {
      renderStickerPanel();
    } catch (e) {}
    el.stickerPanel.hidden = false;
    const body = el.stickerPanel.querySelector(".panel-body:not([hidden])");
    if (body) body.scrollTop = 0;
  }

  function toggleStickerPanel(pane) {
    if (pane) {
      showStickerPane(pane);
      return;
    }
    if (el.stickerPanel.hidden) showStickerPane(stickerPane);
    else closeStickerPanel();
  }

  function attachMedia(src, kind) {
    attachRef = src;
    attachKind = kind || "sticker";
    el.attachImg.src = src;
    el.attachTxt.textContent = kind === "image" ? "图片将随消息发送" : "表情将随消息发送";
    el.attachBar.hidden = false;
    closeStickerPanel();
    el.input.focus();
  }

  function attachSticker(src) {
    attachMedia(src, "sticker");
  }

  function insertToInput(text) {
    const inp = el.input;
    const start = inp.selectionStart == null ? inp.value.length : inp.selectionStart;
    const end = inp.selectionEnd == null ? inp.value.length : inp.selectionEnd;
    inp.value = inp.value.slice(0, start) + text + inp.value.slice(end);
    inp.focus();
    inp.selectionStart = inp.selectionEnd = start + text.length;
    autoGrow();
  }

  /* ===================== 发送 ===================== */

  function sendCurrent() {
    const text = el.input.value.trim();
    if (!text && !attachRef) {
      toast("说点什么吧");
      return;
    }
    let pushed;
    if (attachRef) {
      const kind = attachKind === "image" ? "image" : "sticker";
      pushed = pushMsg({ role: "me", kind: kind, img: attachRef, text: text });
      if (kind === "image" && state.images.filter(i => i.src === attachRef).length === 0) {
        state.images.unshift({ src: attachRef, ts: Date.now() });
        if (state.images.length > 60) state.images.length = 60;
        persist();
      }
      attachRef = null;
      el.attachBar.hidden = true;
    } else {
      pushed = pushMsg({ role: "me", kind: "text", text: text });
    }
    if (quoteRef) {
      const src = state.messages.filter(x => x.id === quoteRef.msgId)[0];
      if (src) pushed.quote = { role: src.role, text: src.kind === "sticker" || src.kind === "image" ? "[图片]" : src.text };
      quoteRef = null;
      el.quoteBar.hidden = true;
    }
    el.input.value = "";
    autoGrow();
    el.stickerPanel.hidden = true;
    renderAll(true);
    scheduleReply();
  }

  function autoGrow() {
    const max = Math.min(window.innerHeight * 0.34, 150);
    el.input.style.height = "auto";
    const h = Math.min(max, Math.max(40, el.input.scrollHeight));
    el.input.style.height = h + "px";
    el.input.style.overflowY = el.input.scrollHeight > max ? "auto" : "hidden";
  }

  function bindLongPress(root, sel, cls) {
    if (!root) return;
    let timer = null;
    let target = null;
    const start = ev => {
      const t = ev.target.closest(sel);
      if (!t) return;
      target = t;
      if (ev.cancelable && ev.type === "pointerdown") ev.preventDefault();
      clearTimeout(timer);
      timer = setTimeout(() => {
        target = null;
        t.classList.add(cls);
        if (navigator.vibrate) {
          try {
            navigator.vibrate(12);
          } catch (e) {}
        }
      }, 380);
    };
    const clear = () => {
      clearTimeout(timer);
      timer = null;
      target = null;
    };
    root.addEventListener("pointerdown", start);
    root.addEventListener("touchstart", start, { passive: false });
    ["pointerup", "pointercancel", "pointerleave", "touchend", "touchcancel", "touchmove", "scroll"].forEach(t =>
      root.addEventListener(t, clear, true)
    );
  }

  /* ---------- 裁剪 ---------- */
  let cropper = null;

  function cropImage(file, maxSize, quality, opts) {
    return new Promise(resolve => {
      const fr = new FileReader();
      fr.onerror = () => resolve(null);
      fr.onload = () => {
        const img = new Image();
        img.onerror = () => resolve(null);
        img.onload = () => {
          openCropper(img, maxSize, quality, resolve, opts || {});
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  function openCropper(img, maxSize, quality, done, opts) {
    const shape = opts.shape === "circle" ? "circle" : "rect";
    const overlay = el.cropper;
    const stage = el.cropStage;
    const rect = el.cropRect;
    const holder = el.cropImg;
    const circle = $("#cropCircle");
    const ratios = $("#cropRatios");
    const titleEl = $("#cropTitle");
    holder.src = img.src;
    holder.style.transform = "";
    holder.style.marginLeft = "";
    holder.style.marginTop = "";
    overlay.hidden = false;
    overlay.classList.toggle("circle-mode", shape === "circle");
    stage.classList.toggle("cm", shape === "circle");
    rect.hidden = shape === "circle";
    if (circle) circle.hidden = shape !== "circle";
    if (ratios) ratios.style.display = shape === "circle" ? "none" : "";
    if (titleEl) titleEl.textContent = shape === "circle" ? "移动和缩放（双指缩放圆圈 / 拖动移动）" : "划定截取范围";
    el.cropOk.textContent = shape === "circle" ? "完成" : "确定截取";

    setTimeout(() => {
      if (shape === "circle") initCircle();
      else initRect();
    }, 20);

    function initRect() {
      const maxW = stage.clientWidth;
      const maxH = stage.clientHeight;
      const r = Math.min(maxW / img.width, maxH / img.height, 1);
      const dw = Math.max(1, Math.round(img.width * r));
      const dh = Math.max(1, Math.round(img.height * r));
      holder.style.width = dw + "px";
      holder.style.height = dh + "px";
      const offX = Math.max(0, (stage.clientWidth - dw) / 2);
      const offY = Math.max(0, (stage.clientHeight - dh) / 2);
      cropper = {
        shape: "rect",
        img: img,
        maxSize: maxSize,
        quality: quality,
        done: done,
        box: { x: offX, y: offY, w: dw, h: dh },
        norm: { x: 0, y: 0, w: 1, h: 1 },
        ratio: "full",
        drag: null
      };
      applyRect();
      bindRect();
      bindRatios();
    }

    function applyRect() {
      const n = cropper.norm;
      const b = cropper.box;
      rect.style.left = b.x + n.x * b.w + "px";
      rect.style.top = b.y + n.y * b.h + "px";
      rect.style.width = n.w * b.w + "px";
      rect.style.height = n.h * b.h + "px";
    }

    function toNorm(ev) {
      const b = cropper.box;
      const box = stage.getBoundingClientRect();
      return {
        x: clamp((ev.clientX - box.left - b.x) / b.w, 0, 1),
        y: clamp((ev.clientY - box.top - b.y) / b.h, 0, 1)
      };
    }

    function bindRect() {
      stage.onpointerdown = ev => {
        if (!cropper || cropper.shape !== "rect") return;
        const p = toNorm(ev);
        const n = cropper.norm;
        const handle = ev.target.closest(".ch");
        if (handle) {
          cropper.drag = { mode: handle.dataset.h, px: p.x, py: p.y, n: Object.assign({}, n) };
        } else if (p.x >= n.x && p.x <= n.x + n.w && p.y >= n.y && p.y <= n.y + n.h) {
          cropper.drag = { mode: "move", px: p.x, py: p.y, n: Object.assign({}, n) };
        }
        if (!cropper.drag) return;
        try { if (stage.setPointerCapture) stage.setPointerCapture(ev.pointerId); } catch (e) {}
        ev.preventDefault();
      };
      stage.onpointermove = ev => {
        if (!cropper || cropper.shape !== "rect" || !cropper.drag) return;
        const p = toNorm(ev);
        const d = cropper.drag;
        const n = Object.assign({}, d.n);
        if (d.mode === "move") {
          n.x = clamp(d.n.x + (p.x - d.px), 0, 1 - d.n.w);
          n.y = clamp(d.n.y + (p.y - d.py), 0, 1 - d.n.h);
        } else {
          const right = d.n.x + d.n.w;
          const bottom = d.n.y + d.n.h;
          if (d.mode.indexOf("w") >= 0) n.x = Math.min(p.x, right - 0.04);
          if (d.mode.indexOf("e") >= 0) n.w = clamp(p.x - n.x, 0.04, 1 - n.x);
          if (d.mode.indexOf("n") >= 0) n.y = Math.min(p.y, bottom - 0.04);
          if (d.mode.indexOf("s") >= 0) n.h = clamp(p.y - n.y, 0.04, 1 - n.y);
          n.x = clamp(n.x, 0, 1);
          n.y = clamp(n.y, 0, 1);
          n.w = clamp(n.w, 0.04, 1 - n.x);
          n.h = clamp(n.h, 0.04, 1 - n.y);
          const ratio = cropper.ratio === "free" || cropper.ratio === "full" ? 0 : Number(cropper.ratio) || 0;
          if (ratio) {
            const targetH = (n.w * cropper.box.w) / (ratio * cropper.box.h);
            if (d.mode.indexOf("n") >= 0) {
              n.y = clamp(bottom - targetH, 0, bottom - 0.04);
              n.h = bottom - n.y;
            } else if (d.mode.indexOf("s") >= 0) {
              n.h = clamp(targetH, 0.04, bottom - n.y);
            } else {
              n.w = clamp((n.h * ratio * cropper.box.h) / cropper.box.w, 0.04, 1 - n.x);
            }
          }
        }
        cropper.norm = n;
        applyRect();
        ev.preventDefault();
      };
      stage.onpointerup = stage.onpointercancel = () => {
        if (cropper && cropper.shape === "rect") cropper.drag = null;
      };
    }

    function bindRatios() {
      $$("#cropper .ratio").forEach(b => {
        b.onclick = () => {
          if (!cropper || cropper.shape !== "rect") return;
          $$("#cropper .ratio").forEach(x => x.classList.remove("on"));
          b.classList.add("on");
          cropper.ratio = b.dataset.ratio;
          if (cropper.ratio === "full") {
            cropper.norm = { x: 0, y: 0, w: 1, h: 1 };
            applyRect();
            return;
          }
          const ratio = cropper.ratio === "free" ? 0 : Number(cropper.ratio);
          if (!ratio) return;
          let w = 0.92;
          let h = (w * cropper.box.w) / (ratio * cropper.box.h);
          if (h > 0.92) {
            h = 0.92;
            w = (h * ratio * cropper.box.h) / cropper.box.w;
          }
          cropper.norm = { x: (1 - w) / 2, y: (1 - h) / 2, w: w, h: h };
          applyRect();
        };
      });
      const on = $('#cropper .ratio[data-ratio="full"]');
      if (on) {
        $$("#cropper .ratio").forEach(x => x.classList.remove("on"));
        on.classList.add("on");
      }
    }

    function initCircle() {
      const W = stage.clientWidth;
      const H = stage.clientHeight;
      const r = Math.max(W / img.width, H / img.height);
      const baseW = Math.max(1, img.width * r);
      const baseH = Math.max(1, img.height * r);
      holder.style.width = baseW + "px";
      holder.style.height = baseH + "px";
      holder.style.marginLeft = -baseW / 2 + "px";
      holder.style.marginTop = -baseH / 2 + "px";
      const short = Math.min(W, H);
      const maxD = Math.max(60, Math.round(short));
      const minD = Math.max(56, Math.round(short * 0.3));
      const D = Math.round(short * 0.74);
      cropper = {
        shape: "circle",
        img: img,
        maxSize: maxSize,
        quality: quality,
        done: done,
        W: W,
        H: H,
        D: D,
        minD: minD,
        maxD: maxD,
        base: { w: baseW, h: baseH },
        tx: 0,
        ty: 0,
        pts: {}
      };
      if (circle) {
        circle.style.width = D + "px";
        circle.style.height = D + "px";
      }
      applyCircle();
      bindCircle();
    }

    function applyCircle() {
      const c = cropper;
      c.D = Math.round(clamp(c.D, c.minD, c.maxD));
      const limX = Math.max(0, (c.base.w - c.D) / 2);
      const limY = Math.max(0, (c.base.h - c.D) / 2);
      c.tx = clamp(c.tx, -limX, limX);
      c.ty = clamp(c.ty, -limY, limY);
      holder.style.transform = "translate(" + c.tx + "px," + c.ty + "px)";
      if (circle) {
        circle.style.width = c.D + "px";
        circle.style.height = c.D + "px";
      }
    }

    function ptList() {
      return Object.keys(cropper.pts).map(k => cropper.pts[k]);
    }
    function dist2() {
      const p = ptList();
      return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
    }

    function bindCircle() {
      stage.onpointerdown = ev => {
        if (!cropper || cropper.shape !== "circle") return;
        try { if (stage.setPointerCapture) stage.setPointerCapture(ev.pointerId); } catch (e) {}
        cropper.pts[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
        const n = Object.keys(cropper.pts).length;
        if (n === 2) {
          cropper.pinch = { d: Math.max(1, dist2()), D: cropper.D };
          cropper.pan = null;
        } else if (n === 1) {
          cropper.pan = { x: ev.clientX, y: ev.clientY, tx: cropper.tx, ty: cropper.ty };
        }
        ev.preventDefault();
      };
      stage.onpointermove = ev => {
        if (!cropper || cropper.shape !== "circle" || !cropper.pts[ev.pointerId]) return;
        cropper.pts[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
        const n = Object.keys(cropper.pts).length;
        if (n >= 2 && cropper.pinch) {
          cropper.D = clamp((cropper.pinch.D * dist2()) / cropper.pinch.d, cropper.minD, cropper.maxD);
        } else if (n === 1 && cropper.pan) {
          cropper.tx = cropper.pan.tx + (ev.clientX - cropper.pan.x);
          cropper.ty = cropper.pan.ty + (ev.clientY - cropper.pan.y);
        }
        applyCircle();
        ev.preventDefault();
      };
      stage.onpointerup = stage.onpointercancel = ev => {
        if (!cropper || cropper.shape !== "circle") return;
        delete cropper.pts[ev.pointerId];
        const n = Object.keys(cropper.pts).length;
        cropper.pinch = null;
        const p = ptList();
        cropper.pan = n === 1 ? { x: p[0].x, y: p[0].y, tx: cropper.tx, ty: cropper.ty } : null;
      };
      stage.onwheel = ev => {
        if (!cropper || cropper.shape !== "circle") return;
        ev.preventDefault();
        cropper.D = clamp(cropper.D * Math.exp(-ev.deltaY * 0.0015), cropper.minD, cropper.maxD);
        applyCircle();
      };
    }

    el.cropOk.onclick = () => {
      const c = cropper;
      if (!c) return;
      const canvas = document.createElement("canvas");
      if (c.shape === "circle") {
        const w = c.base.w;
        const h = c.base.h;
        const left = c.W / 2 + c.tx - w / 2;
        const top = c.H / 2 + c.ty - h / 2;
        const cx = (c.W - c.D) / 2;
        const cy = (c.H - c.D) / 2;
        const k = img.width / w;
        let sx = clamp((cx - left) * k, 0, Math.max(0, img.width - 1));
        let sy = clamp((cy - top) * k, 0, Math.max(0, img.height - 1));
        let sw = Math.min(c.D * k, img.width - sx);
        let sh = Math.min(c.D * k, img.height - sy);
        sw = Math.max(1, sw);
        sh = Math.max(1, sh);
        const side = Math.max(1, Math.round(Math.min(c.maxSize || 260, 512)));
        canvas.width = side;
        canvas.height = side;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, side, side);
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, side, side);
        closeCropper();
        c.done(canvas.toDataURL("image/jpeg", c.quality || 0.88));
        return;
      }
      const n = c.norm;
      const sx = Math.round(n.x * img.width);
      const sy = Math.round(n.y * img.height);
      const sw = Math.max(1, Math.round(n.w * img.width));
      const sh = Math.max(1, Math.round(n.h * img.height));
      const scale = Math.min(1, (c.maxSize || 900) / Math.max(sw, sh));
      canvas.width = Math.max(1, Math.round(sw * scale));
      canvas.height = Math.max(1, Math.round(sh * scale));
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
      closeCropper();
      c.done(canvas.toDataURL("image/jpeg", c.quality || 0.82));
    };
    el.cropCancel.onclick = () => {
      const c = cropper;
      closeCropper();
      if (c) c.done(null);
    };
    overlay.onclick = ev => {
      if (ev.target === overlay) el.cropCancel.click();
    };
  }

  function closeCropper() {
    el.cropper.hidden = true;
    el.cropper.classList.remove("circle-mode");
    el.cropStage.classList.remove("cm");
    el.cropStage.onpointerdown = el.cropStage.onpointermove = el.cropStage.onpointerup = el.cropStage.onpointercancel = el.cropStage.onwheel = null;
    el.cropRect.hidden = false;
    const circle = $("#cropCircle");
    if (circle) circle.hidden = true;
    const ratios = $("#cropRatios");
    if (ratios) ratios.style.display = "";
    el.cropImg.style.transform = "";
    el.cropImg.style.marginLeft = "";
    el.cropImg.style.marginTop = "";
    cropper = null;
  }
  async function pickImages() {
    const files = await pickFiles("image/*");
    if (!files || !files.length) return;
    await addChatImages(files);
  }

  async function addChatImages(files) {
    const status = $("#stickerStatus");
    if (status) {
      status.classList.remove("done");
      status.textContent = "添加中…";
      toast("添加中…");
    }
    let done = 0;
    for (let i = 0; i < files.length; i++) {
      try {
        const url = await cropImage(files[i], 900, 0.82);
        if (!url) continue;
        state.images.unshift({ src: url, ts: Date.now() });
        done++;
      } catch (e) {}
    }
    if (state.images.length > 60) state.images.length = 60;
    persist();
    renderStickerPanel();
    renderStickerMgr();
    if (status) {
      status.classList.add("done");
      status.textContent = "添加完成（" + done + " 张）";
    }
    toast("添加完成，共 " + done + " 张");
  }

  /* ===================== 消息菜单 ===================== */

  let menuEl = null;
  let menuOpenedAt = 0;

  function closeMenu() {
    if (menuEl) {
      menuEl.remove();
      menuEl = null;
    }
  }

  function openMenu(msgId, x, y) {
    closeMenu();
    menuOpenedAt = Date.now();
    const m = state.messages.filter(v => v.id === msgId)[0];
    if (!m || m.kind === "note") return;
    menuEl = document.createElement("div");
    menuEl.className = "msg-menu";
    const canRecall = m.role === "me" ? Date.now() - m.ts < 120000 : true;
    menuEl.innerHTML =
      '<button data-m="quote">❝ 引用</button>' +
      '<button data-m="fav">' + (m.fav ? "★ 取消收藏" : "☆ 收藏") + "</button>" +
      '<button data-m="copy">⧉ 复制</button>' +
      '<button data-m="recall"' + (canRecall ? "" : ' style="opacity:.45"') + ">↩ 撤回</button>" +
      '<button data-m="del" class="danger">🗑 删除</button>';
    document.body.appendChild(menuEl);
    const w = menuEl.offsetWidth;
    const h = menuEl.offsetHeight;
    menuEl.style.left = clamp(x, 8, innerWidth - w - 8) + "px";
    menuEl.style.top = clamp(y, 8, innerHeight - h - 8) + "px";
    menuEl.addEventListener("click", ev => {
      const btn = ev.target.closest("button[data-m]");
      if (!btn) return;
      const act = btn.dataset.m;
      closeMenu();
      handleMsgAction(m, act);
    });
  }

  function handleMsgAction(m, act) {
    if (act === "quote") {
      quoteRef = { msgId: m.id };
      el.quoteText.textContent = (m.role === "me" ? "你：" : state.peer.name + "：") + (m.kind === "sticker" ? "[图片表情]" : m.text);
      el.quoteBar.hidden = false;
      el.input.focus();
    } else if (act === "fav") {
      m.fav = !m.fav;
      persist();
      renderBadges();
      renderChat();
      toast(m.fav ? "已收藏 ⭐" : "已取消收藏");
    } else if (act === "copy") {
      const t = m.kind === "sticker" ? m.img : m.text;
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => toast("已复制"), () => toast("复制失败"));
    } else if (act === "recall") {
      if (m.role === "me" && Date.now() - m.ts >= 120000) {
        toast("超过 2 分钟就不能撤回了");
        return;
      }
      m.recalled = true;
      m.fav = false;
      persist();
      renderAll(true);
      toast((m.role === "me" ? "你" : state.peer.name) + " 撤回了一条消息");
    } else if (act === "del") {
      const i = state.messages.indexOf(m);
      if (i >= 0) state.messages.splice(i, 1);
      persist();
      renderAll(true);
      toast("已删除");
    }
  }

  function jumpTo(id) {
    closeModal();
    setTimeout(() => {
      const node = el.chat.querySelector('[data-id="' + id + '"]');
      if (!node) return;
      node.scrollIntoView({ block: "center" });
      node.classList.add("flash");
      setTimeout(() => node.classList.remove("flash"), 1500);
    }, 80);
  }

  /* ===================== 主界面：会话 / 通讯录 / 发现 / 互动 ===================== */

  function convById(id) {
    return Store.all().filter(c => c.id === id)[0] || null;
  }

  function convCardTexts(conv) {
    const list = conv && conv.cards && conv.cards.length ? conv.cards : Store.defaultCards();
    return list.map(cardText);
  }

  function pickConvCards(conv, n) {
    const pool = convCardTexts(conv);
    const got = pickN(pool, Math.max(1, n || 1));
    return got.length ? got : ["……"];
  }

  function convLastTs(conv) {
    let t = conv.createdAt || 0;
    if (conv.messages && conv.messages.length) t = Math.max(t, conv.messages[conv.messages.length - 1].ts || 0);
    return t;
  }

  function convPreview(conv) {
    const msgs = conv.messages || [];
    for (let i = msgs.length - 1; i >= 0; i--) {
      const m = msgs[i];
      if (!m) continue;
      if (m.recalled) return (m.role === "me" ? "你" : conv.peer.name) + " 撤回了一条消息";
      if (m.kind === "letter") return "[信件]";
      if (m.kind === "sticker" || m.kind === "image") return "[图片]";
      if (m.kind === "note" || m.kind === "pat") return m.text || "拍了拍";
      if (m.kind === "emoji") return m.text || "[表情]";
      if (m.text && String(m.text).trim()) return String(m.text);
    }
    return "还没有消息，点开开始聊天吧";
  }

  function sessionTime(ts) {
    if (!ts) return "";
    const now = Date.now();
    if (sameDay(ts, now)) return fmtTime(ts);
    if (sameDay(ts, now - 86400000)) return "昨天";
    const d = new Date(ts);
    const n = new Date(now);
    if (d.getFullYear() === n.getFullYear() && now - ts < 6 * 86400000) return weekName(ts);
    if (d.getFullYear() === n.getFullYear()) return d.getMonth() + 1 + "月" + d.getDate() + "日";
    return d.getFullYear() + "年" + (d.getMonth() + 1) + "月";
  }

  function linkDays(conv) {
    const diff = Date.now() - (conv.createdAt || Date.now());
    return Math.max(1, Math.floor(diff / 86400000) + 1);
  }

  function fmtMomentTime(ts) {
    if (sameDay(ts, Date.now())) return "今天 " + fmtTime(ts);
    if (sameDay(ts, Date.now() - 86400000)) return "昨天 " + fmtTime(ts);
    const d = new Date(ts);
    return d.getMonth() + 1 + "月" + d.getDate() + "日 " + fmtTime(ts);
  }

  function setHomeBadge(id, n) {
    const b = document.getElementById(id);
    if (!b) return;
    b.hidden = !n || n <= 0;
    b.textContent = n > 99 ? "99+" : n;
  }

  function unreadLettersOf(conv) {
    return (conv.letters || []).filter(
      l => (l.dir === "in" && !l.read) || (l.replies || []).some(r => r.role === "ai" && r.read === false)
    ).length;
  }

  function unreadQuizzesOf(conv) {
    return (conv.quizzes || []).filter(q => !q.read && q.status !== "pending").length;
  }

  function convUnreadCount(conv) {
    const msg = conv.unread || 0;
    const extra = unreadLettersOf(conv) + unreadQuizzesOf(conv);
    return Math.max(msg, extra);
  }

  function updateHomeBadges() {
    if (!el.home) return;
    const unread = Store.all().reduce((n, c) => n + convUnreadCount(c), 0);
    setHomeBadge("tabBadgeChat", unread);
    const newMoments = (state.moments || []).filter(m => m.authorId !== "me" && !m.read).length;
    setHomeBadge("tabBadgeDiscover", newMoments);
    const unreadInter = (state.interactions || []).filter(x => !x.read).length;
    setHomeBadge("tabBadgeInteract", unreadInter);
  }

  function sessionsHTML() {
    const convs = Store.all().slice().sort((a, b) => convLastTs(b) - convLastTs(a));
    if (!convs.length) return '<div class="home-empty"><span class="he-emo">💬</span>还没有会话<br>点右上角 ＋ 认识一位梦角吧</div>';
    return (
      '<div class="sess-list">' +
      convs
        .map(c => {
          const unread = convUnreadCount(c);
          return (
            '<div class="sess" data-conv="' + esc(c.id) + '">' +
            avatarHTML(c.peer, "", "🌙") +
            '<div class="sess-main">' +
            '<div class="sess-top"><span class="sess-name' + (unread ? " sess-unread-name" : "") + '">' + esc(c.peer.name) + "</span>" +
            '<span class="sess-time">' + esc(sessionTime(convLastTs(c))) + "</span></div>" +
            '<div class="sess-prev">' + esc(convPreview(c)) + "</div>" +
            "</div>" +
            (unread ? '<span class="sess-badge">' + (unread > 99 ? "99+" : unread) + "</span>" : "") +
            "</div>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function contactsHTML() {
    const convs = Store.all().slice().sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    if (!convs.length) return '<div class="home-empty"><span class="he-emo">🌙</span>还没有梦角</div>';
    const rows = convs
      .map(c => {
        const d = new Date(c.createdAt || Date.now());
        return (
          '<div class="contact-row" data-conv="' + esc(c.id) + '">' +
          avatarHTML(c.peer, "", "🌙") +
          '<div class="contact-main">' +
          '<div class="contact-name">' + esc(c.peer.name) + "</div>" +
          '<div class="contact-sub">你们已经链接 <span class="link-days">' + linkDays(c) + "</span> 天</div>" +
          '<div class="contact-join">结识于 ' + d.getFullYear() + "年" + (d.getMonth() + 1) + "月" + d.getDate() + "日</div>" +
          "</div>" +
          (convUnreadCount(c) > 0 ? '<span class="contact-dot" title="有未读"></span>' : "") +
          "</div>"
        );
      })
      .join("");
    return '<div class="contact-list">' + rows + "</div>" + '<div class="contact-tip">点开即可进入与该梦角的传讯页面 · 长按可删除会话</div>';
  }

  function momentAuthor(m) {
    if (m.authorId === "me") {
      return { name: m.name || state.user.name, avatar: m.avatar || state.user.avatar, emoji: m.emoji || state.user.emoji || "🌸" };
    }
    const c = convById(m.authorId);
    if (c) return c.peer;
    return { name: m.name || "梦角", avatar: m.avatar || "", emoji: m.emoji || "🌙" };
  }

  function fmtMomentFull(ts) {
    const d = new Date(ts);
    return (
      d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " +
      pad(d.getHours()) + ":" + pad(d.getMinutes()) + ":" + pad(d.getSeconds())
    );
  }

  function momentMediaHTML(m, cls) {
    if (!m.img) return "";
    const sticker = m.mediaKind === "sticker";
    return (
      '<div class="moment-media' + (sticker ? " is-sticker" : "") + (cls ? " " + cls : "") + '">' +
      '<img src="' + esc(m.img) + '" alt="" />' +
      "</div>"
    );
  }

  function momentFeedHTML(m) {
    const who = momentAuthor(m);
    const count = (m.comments || []).length;
    return (
      '<div class="mf-item" data-moment-open="' + esc(m.id) + '">' +
      avatarHTML(who, "mf-ava", "🌙") +
      '<div class="mf-main">' +
      '<div class="mf-name">' + esc(who.name) + "</div>" +
      '<div class="mf-card">' +
      (m.text ? '<div class="mf-text">' + esc(m.text) + "</div>" : "") +
      momentMediaHTML(m, "mf-media") +
      '<div class="mf-foot"><span class="mf-time">' + esc(fmtMomentFull(m.ts)) + "</span>" +
      '<span class="mf-cmt"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H8l-5 3V6a2 2 0 0 1 1-2z"/></svg>' +
      count + "</span></div>" +
      "</div></div></div>"
    );
  }

  function discoverHTML() {
    const list = (state.moments || []).slice().sort((a, b) => b.ts - a.ts);
    return list.length
      ? '<div class="moment-feed">' + list.map(momentFeedHTML).join("") + "</div>"
      : '<div class="moment-empty">还没有朋友圈<br>点右上角发布一条，或等梦角先发一条吧~</div>';
  }

  function interactionsHTML() {
    const list = (state.interactions || []).slice().sort((a, b) => b.ts - a.ts);
    if (!list.length) return '<div class="home-empty"><span class="he-emo">💗</span>还没有互动<br>去朋友圈和梦角互动一下吧</div>';
    return (
      '<div class="inter-list">' +
      list
        .map(x => {
          const c = x.convId ? convById(x.convId) : null;
          const who = c ? c.peer : { name: x.name || "梦角", avatar: x.avatar || "", emoji: x.emoji || "💬" };
          return (
            '<div class="inter-row' + (x.read ? "" : " unread") + '">' +
            avatarHTML(who, "sm", "💬") +
            '<div class="inter-main"><div class="inter-title">' + esc(x.title) + "</div>" +
            (x.body ? '<div class="inter-body">' + esc(x.body) + "</div>" : "") +
            '<div class="inter-time">' + esc(fmtMomentTime(x.ts)) + "</div></div>" +
            "</div>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function renderHome() {
    if (!el.home) return;
    el.homeTitle.textContent = { chat: "微信", contacts: "通讯录", discover: "朋友圈", interact: "互动" }[homeTab] || "微信";
    if (el.homeHead) el.homeHead.classList.toggle("center", homeTab === "discover");
    if (el.homeAdd) el.homeAdd.hidden = homeTab === "discover";
    if (el.momentComposeBtn) el.momentComposeBtn.hidden = homeTab !== "discover";
    $$(".tabbar .tab").forEach(t => t.classList.toggle("on", t.dataset.htab === homeTab));
    if (homeTab === "chat") el.homeBody.innerHTML = sessionsHTML();
    else if (homeTab === "contacts") el.homeBody.innerHTML = contactsHTML();
    else if (homeTab === "discover") el.homeBody.innerHTML = discoverHTML();
    else el.homeBody.innerHTML = interactionsHTML();
    updateHomeBadges();
  }

  function refreshHomeLight() {
    if (!el.home || el.home.hidden) return;
    updateHomeBadges();
    const top = el.homeBody.scrollTop;
    if (homeTab === "chat") {
      el.homeBody.innerHTML = sessionsHTML();
      el.homeBody.scrollTop = top;
    } else if (homeTab === "contacts") {
      el.homeBody.innerHTML = contactsHTML();
      el.homeBody.scrollTop = top;
    }
  }

  function refreshDiscoverIfIdle() {
    if (!el.home || el.home.hidden) return;
    if (homeTab !== "discover") return;
    if (el.momentDetail && !el.momentDetail.hidden) {
      const typing = document.activeElement && document.activeElement.id === "mdCommentInput" && detailCommentDraft.trim();
      if (detailMomentId && !typing) renderMomentDetail();
      return;
    }
    el.homeBody.innerHTML = discoverHTML();
  }

  function switchHomeTab(tab) {
    if (["chat", "contacts", "discover", "interact"].indexOf(tab) < 0) tab = "chat";
    homeTab = tab;
    if (tab === "discover") {
      let touched = false;
      (state.moments || []).forEach(m => {
        if (m.authorId !== "me" && !m.read) {
          m.read = true;
          touched = true;
        }
      });
      if (touched) persist();
    }
    if (tab === "interact") {
      let touched = false;
      (state.interactions || []).forEach(x => {
        if (!x.read) {
          x.read = true;
          touched = true;
        }
      });
      if (touched) persist();
    }
    renderHome();
  }

  function hideMomentDetail() {
    if (!el.momentDetail || el.momentDetail.hidden) return;
    el.momentDetail.hidden = true;
    el.momentDetail.innerHTML = "";
    detailMomentId = null;
    detailCommentDraft = "";
    detailReplyTo = null;
    detailShowAll = false;
    detailMenuOpen = false;
    detailUnread = false;
  }

  function showHome() {
    chatOpen = false;
    el.app.hidden = true;
    el.home.hidden = false;
    el.stickerPanel.hidden = true;
    if (!el.modal.hidden) closeModal();
    hideMomentDetail();
    closeMenu();
    renderHome();
  }

  function openChat(id) {
    const conv = convById(id);
    if (!conv) return;
    if (!el.modal.hidden) closeModal();
    el.stickerPanel.hidden = true;
    hideMomentDetail();
    closeMenu();
    Store.setActive(id);
    state = Store.get();
    resetMomentManagerState();
    state.unread = 0;
    state.lastReadTs = Date.now();
    chatOpen = true;
    applyAppearance();
    resetActiveTimers();
    renderAll(true);
    el.home.hidden = true;
    el.app.hidden = false;
    persist();
    updateHomeBadges();
    setTimeout(() => {
      renderChat(true);
      checkDayRollover();
    }, 30);
  }

  function resetActiveTimers() {
    ["reply", "proactive", "call", "letter", "moment", "mood", "letterReply", "quizReply"].forEach(k => {
      clearTimeout(handles[k]);
      handles[k] = null;
    });
    typingOn = false;
    ensureSeedTimers();
    armAll();
  }

  function addInteraction(rec) {
    const item = Object.assign(
      { id: uid(), ts: Date.now(), read: false, convId: "", name: "", avatar: "", emoji: "", title: "", body: "", momentId: "" },
      rec || {}
    );
    state.interactions.unshift(item);
    if (state.interactions.length > 500) state.interactions.length = 500;
    persist();
    updateHomeBadges();
    if (!el.home.hidden && homeTab === "interact") el.homeBody.innerHTML = interactionsHTML();
    if (item.notify) showNotice("互动提醒", item.title + (item.body ? "：" + item.body : ""), false);
    return item;
  }

  function postMoment() {
    const text = String(momentDraft || "").trim();
    const media = momentDraftMedia && momentDraftMedia.src ? momentDraftMedia : null;
    if (!text && !media) {
      toast("写点什么或选张图片吧~");
      return false;
    }
    const m = {
      id: uid(),
      authorId: "me",
      name: state.user.name,
      avatar: state.user.avatar,
      emoji: state.user.emoji || "🌸",
      text: text,
      img: media ? media.src : "",
      mediaKind: media ? media.kind : "",
      ts: Date.now(),
      likes: [],
      comments: [],
      read: true
    };
    state.moments.push(m);
    momentDraft = "";
    momentDraftMedia = null;
    momentMediaPane = null;
    persist();
    renderHome();
    toast("已发布，梦角们可能会来互动");
    scheduleMomentReactions(m.id);
    return true;
  }

  function scheduleMomentReactions(mid) {
    Store.all()
      .slice()
      .forEach(conv => {
        const s = conv.settings || {};
        const mn = clamp(Number(s.momentInteractMin != null ? s.momentInteractMin : 0.1), 0.1, 720);
        const mx = clamp(Math.max(mn, Number(s.momentInteractMax != null ? s.momentInteractMax : mn)), 0.1, 720);
        const delay = Math.max(1000, Math.round(rand(mn * 60000, mx * 60000)));
        setTimeout(() => reactToMoment(mid, conv.id), delay);
      });
  }

  function reactToMoment(mid, convId) {
    const conv = convById(convId);
    const m = (state.moments || []).filter(x => x.id === mid)[0];
    if (!conv || !m) return;
    const s = conv.settings || {};
    const likeP = clamp(Number(s.momentLikeChance != null ? s.momentLikeChance : 0.4), 0, 1);
    const commentP = clamp(Number(s.momentCommentChance != null ? s.momentCommentChance : 0.45), 0, 1);
    let did = false;
    if (Math.random() < likeP && !(m.likes || []).some(l => l.id === conv.id)) {
      m.likes.push({ id: conv.id, name: conv.peer.name });
      addInteraction({
        convId: conv.id,
        name: conv.peer.name,
        avatar: conv.peer.avatar,
        emoji: conv.peer.emoji,
        title: conv.peer.name + " 赞了你的朋友圈",
        momentId: mid,
        notify: true
      });
      did = true;
    }
    if (Math.random() < commentP) {
      const text = pickConvCards(conv, randInt(1, 3)).join(" ");
      const cid = uid();
      m.comments.push({
        id: cid,
        by: conv.id,
        name: conv.peer.name,
        avatar: conv.peer.avatar,
        emoji: conv.peer.emoji,
        text: text,
        ts: Date.now(),
        parentId: ""
      });
      addInteraction({
        convId: conv.id,
        name: conv.peer.name,
        avatar: conv.peer.avatar,
        emoji: conv.peer.emoji,
        title: conv.peer.name + " 评论了你的朋友圈",
        body: text,
        momentId: mid,
        notify: true
      });
      did = true;
    }
    if (did) {
      persist();
      refreshDiscoverIfIdle();
    }
  }

  function refreshMomentViews(mid) {
    if (el.momentDetail && !el.momentDetail.hidden && detailMomentId === mid) renderMomentDetail();
    if (el.home && !el.home.hidden && homeTab === "discover" && (!el.momentDetail || el.momentDetail.hidden)) {
      el.homeBody.innerHTML = discoverHTML();
    }
    updateHomeBadges();
  }

  function toggleMomentLike(mid) {
    const m = (state.moments || []).filter(x => x.id === mid)[0];
    if (!m) return;
    if (!Array.isArray(m.likes)) m.likes = [];
    const i = m.likes.findIndex(l => l.id === "me");
    const wasLiked = i >= 0;
    if (wasLiked) m.likes.splice(i, 1);
    else m.likes.push({ id: "me", name: state.user.name });
    persist();
    if (m.authorId !== "me") {
      addInteraction({
        convId: m.authorId,
        name: state.user.name,
        avatar: state.user.avatar,
        emoji: state.user.emoji,
        title: (wasLiked ? "你取消赞了 " : "你赞了 ") + m.name + " 的朋友圈",
        momentId: mid,
        notify: false
      });
    }
    refreshMomentViews(mid);
  }

  function commentAuthor(c) {
    if (c.by === "me") return { name: state.user.name, avatar: state.user.avatar, emoji: state.user.emoji || "🌸" };
    const conv = convById(c.by);
    if (conv) return conv.peer;
    return { name: c.name || "梦角", avatar: c.avatar || "", emoji: c.emoji || "🌙" };
  }

  function detailCommentHTML(c, replies) {
    const who = commentAuthor(c);
    return (
      '<div class="md-cmt" data-cmt-id="' + esc(c.id) + '">' +
      '<div class="md-cmt-row">' + avatarHTML(who, "md-cmt-ava", "🌙") +
      '<div class="md-cmt-main">' +
      '<div class="md-cmt-top"><span class="md-cmt-name">' + esc(who.name) + "</span>" +
      '<span class="md-cmt-time">' + esc(fmtMomentFull(c.ts)) + "</span>" +
      '<button class="md-cmt-more" data-md-reply="' + esc(c.id) + '" title="回复">⋮</button></div>' +
      '<div class="md-cmt-text">' + esc(c.text) + "</div></div></div>" +
      (replies && replies.length ? '<div class="md-replies">' + replies.map(detailReplyHTML).join("") + "</div>" : "") +
      "</div>"
    );
  }

  function detailReplyHTML(c) {
    const who = commentAuthor(c);
    return (
      '<div class="md-reply" data-cmt-id="' + esc(c.id) + '">' +
      avatarHTML(who, "md-reply-ava", "🌙") +
      '<div class="md-reply-main"><div class="md-cmt-top"><span class="md-cmt-name">' + esc(who.name) + "</span>" +
      '<span class="md-cmt-time">' + esc(fmtMomentFull(c.ts)) + "</span></div>" +
      '<div class="md-cmt-text">' + esc(c.text) + "</div></div></div>"
    );
  }

  function momentDetailHTML(m) {
    const who = momentAuthor(m);
    const liked = (m.likes || []).some(l => l.id === "me");
    const comments = m.comments || [];
    const tops = comments.filter(c => !c.parentId);
    const repliesFor = id => comments.filter(c => c.parentId === id);
    const hasReplies = comments.some(c => !!c.parentId);
    let commentsHTML = tops
      .map(c => {
        const replies = repliesFor(c.id);
        return detailCommentHTML(c, detailShowAll ? replies : replies.slice(0, 1));
      })
      .join("");
    if (!tops.length) commentsHTML = '<div class="md-no-cmt">还没有评论，来留下第一句话吧</div>';
    const target = detailReplyTo ? comments.filter(c => c.id === detailReplyTo)[0] : null;
    const replyHint = target
      ? '<div class="md-reply-hint">回复 ' + esc(commentAuthor(target).name) + ' <button data-mact="mdCancelReply">✕</button></div>'
      : "";
    const badged = detailUnread || (state.interactions || []).some(x => x.momentId === m.id && !x.read);
    const menu = detailMenuOpen
      ? '<div class="md-menu">' +
        '<button data-mact="mdCopy">复制文案</button>' +
        (m.authorId === "me" ? '<button data-mact="mdDelete" class="danger">删除动态</button>' : "") +
        '<button data-mact="mdCloseMenu">取消</button></div>'
      : "";
    return (
      '<header class="md-head">' +
      '<button class="md-back" data-mact="mdBack">‹</button>' +
      '<div class="md-user">' + avatarHTML(who, "md-user-ava", "🌙") +
      '<div class="md-user-info"><div class="md-user-name">' + esc(who.name) + '</div><div class="md-user-sub">动态详情</div></div></div>' +
      '<button class="md-more" data-mact="mdMore">•••' + (badged ? '<i class="md-dot"></i>' : "") + "</button>" +
      menu + "</header>" +
      '<div class="md-scroll"><div class="md-content">' +
      '<div class="md-content-top"><span class="md-time">' + esc(fmtMomentFull(m.ts)) + '</span>' +
      '<button class="md-heart' + (liked ? " on" : "") + '" data-mact="mdLike">' + (liked ? "❤" : "♡") + "</button></div>" +
      (m.text ? '<div class="md-text">' + esc(m.text) + "</div>" : "") +
      momentMediaHTML(m, "md-media") +
      '<div class="md-tag">🌿 笔记</div>' +
      "</div>" +
      '<div class="md-comments">' +
      '<div class="md-comments-head"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H8l-5 3V6a2 2 0 0 1 1-2z"/></svg>评论 <span>' + comments.length + "</span></div>" +
      '<div class="md-cmt-input">' + avatarHTML(state.user, "md-me-ava", "🌸") +
      '<input id="mdCommentInput" type="text" maxlength="200" placeholder="' + (detailReplyTo ? "回复…" : "我想说…") + '" value="' + esc(detailCommentDraft) + '">' +
      "</div>" + replyHint + commentsHTML +
      (hasReplies ? '<button class="md-showall" data-mact="mdShowAll">' + (detailShowAll ? "收起回复" : "查看主题回复") + "</button>" : "") +
      "</div></div>" +
      '<button class="md-write" data-mact="mdWrite">✎ 撰写评论</button>'
    );
  }

  function renderMomentDetail() {
    if (!el.momentDetail) return;
    const m = (state.moments || []).filter(x => x.id === detailMomentId)[0];
    if (!m) {
      closeMomentDetail();
      return;
    }
    const oldScroll = el.momentDetail.querySelector(".md-scroll");
    const keepTop = oldScroll ? oldScroll.scrollTop : 0;
    el.momentDetail.innerHTML = momentDetailHTML(m);
    el.momentDetail.hidden = false;
    const newScroll = el.momentDetail.querySelector(".md-scroll");
    if (newScroll && keepTop) newScroll.scrollTop = keepTop;
  }

  function openMomentDetail(id) {
    const m = (state.moments || []).filter(x => x.id === id)[0];
    if (!m) return;
    detailMomentId = id;
    detailCommentDraft = "";
    detailReplyTo = null;
    detailShowAll = false;
    detailMenuOpen = false;
    detailUnread = (state.interactions || []).some(x => x.momentId === id && !x.read);
    m.read = true;
    let touched = false;
    (state.interactions || []).forEach(x => {
      if (x.momentId === id && !x.read) {
        x.read = true;
        touched = true;
      }
    });
    persist();
    renderMomentDetail();
    updateHomeBadges();
  }

  function closeMomentDetail() {
    if (!el.momentDetail) return;
    el.momentDetail.hidden = true;
    el.momentDetail.innerHTML = "";
    detailMomentId = null;
    detailCommentDraft = "";
    detailReplyTo = null;
    detailShowAll = false;
    detailMenuOpen = false;
    detailUnread = false;
    renderHome();
  }

  function focusDetailComment() {
    setTimeout(() => {
      const inp = $("#mdCommentInput");
      if (!inp) return;
      inp.focus();
      const v = inp.value.length;
      try {
        inp.setSelectionRange(v, v);
      } catch (e) {}
    }, 30);
  }

  function sendDetailComment() {
    const mid = detailMomentId;
    if (!mid) return;
    const text = String(detailCommentDraft || "").trim();
    if (!text) {
      toast("写点评论吧~");
      return;
    }
    const m = (state.moments || []).filter(x => x.id === mid)[0];
    if (!m) return;
    const cid = uid();
    m.comments.push({
      id: cid,
      by: "me",
      name: state.user.name,
      avatar: state.user.avatar,
      emoji: state.user.emoji || "🌸",
      text: text,
      ts: Date.now(),
      parentId: detailReplyTo || ""
    });
    detailCommentDraft = "";
    detailReplyTo = null;
    persist();
    if (m.authorId !== "me") {
      const conv = convById(m.authorId);
      addInteraction({
        convId: m.authorId,
        name: state.user.name,
        avatar: state.user.avatar,
        emoji: state.user.emoji,
        title: "你评论了 " + m.name + " 的朋友圈",
        body: text,
        momentId: mid,
        notify: false
      });
      const s = conv ? conv.settings || {} : {};
      const replyP = clamp(Number(s.momentReplyChance != null ? s.momentReplyChance : 0.72), 0, 1);
      if (conv && Math.random() < replyP) scheduleMomentReply(mid, conv.id, cid);
    }
    renderMomentDetail();
    const input = $("#mdCommentInput");
    if (input) input.blur();
    refreshDiscoverIfIdle();
  }

  function copyMoment(id) {
    const m = (state.moments || []).filter(x => x.id === id)[0];
    if (!m) return;
    detailMenuOpen = false;
    renderMomentDetail();
    if (navigator.clipboard) {
      navigator.clipboard.writeText(m.text).then(
        () => toast("已复制"),
        () => toast("复制失败")
      );
    }
  }

  function deleteMoment(id) {
    const m = (state.moments || []).filter(x => x.id === id)[0];
    if (!m) return;
    if (!confirm("删除这条朋友圈？")) return;
    state.moments = (state.moments || []).filter(x => x.id !== id);
    persist();
    detailMenuOpen = false;
    if (detailMomentId === id) {
      el.momentDetail.hidden = true;
      el.momentDetail.innerHTML = "";
      detailMomentId = null;
    }
    renderHome();
    updateHomeBadges();
    toast("已删除");
  }

  function momentDraftMediaHTML() {
    if (!momentDraftMedia) return "";
    const sticker = momentDraftMedia.kind === "sticker";
    return (
      '<div class="moment-draft-media' + (sticker ? " is-sticker" : "") + '">' +
      '<img src="' + esc(momentDraftMedia.src) + '" alt="" />' +
      "</div>"
    );
  }

  function momentMediaPaneHTML() {
    if (!momentMediaPane) return "";
    const sticker = momentMediaPane === "sticker";
    const items = sticker ? state.customStickers : state.images;
    const grid = items.length
      ? items
          .map((it, i) => {
            const attr = sticker ? "data-moment-sticker" : "data-moment-image";
            return (
              '<button class="mm-item' + (sticker ? " is-sticker" : "") + '" ' + attr + '="' + i + '">' +
              '<img src="' + esc(it.src) + '" alt="" /></button>'
            );
          })
          .join("")
      : '<div class="mm-empty">' +
        (sticker ? "还没有自定义表情包，点下方按钮添加" : "还没有聊天图片，点下方按钮添加") +
        "</div>";
    return (
      '<div class="moment-media-pane">' +
      '<div class="mm-head"><span>选择' + (sticker ? "表情包" : "图片") + "</span>" +
      '<button class="btn tiny ghost" data-act="momentMediaClose">收起</button></div>' +
      '<div class="mm-grid">' + grid + "</div>" +
      '<button class="btn tiny block" data-act="' +
      (sticker ? "momentUploadSticker" : "momentUploadImage") +
      '">＋ ' +
      (sticker ? "上传表情包" : "上传图片") +
      "</button>" +
      "</div>"
    );
  }

  function momentComposeHTML() {
    return (
      '<div class="card-box"><div class="avatar-edit" style="margin-bottom:10px">' +
      avatarHTML(state.user, "edit", "🌸") + '<div class="note" style="margin:0">' + esc(state.user.name) + "</div></div>" +
      '<div class="field"><textarea id="momentDraftInput" maxlength="500" placeholder="这一刻的想法…">' + esc(momentDraft) + "</textarea></div>" +
      momentDraftMediaHTML() +
      '<div class="moment-media-tools">' +
      '<button class="btn tiny ' + (momentMediaPane === "image" ? "" : "ghost") + '" data-act="momentMediaImage">图片</button>' +
      '<button class="btn tiny ' + (momentMediaPane === "sticker" ? "" : "ghost") + '" data-act="momentMediaSticker">表情包</button>' +
      (momentDraftMedia ? '<button class="btn tiny ghost" data-act="momentMediaClear">移除附件</button>' : "") +
      "</div>" +
      momentMediaPaneHTML() +
      '<div class="note">可以只发文字，也可以文字 + 图片/表情包一起发送。发布后所有梦角都可能来点赞或评论。</div></div>' +
      '<button class="btn primary block" data-act="momentPublish">发表</button>'
    );
  }

  function renderMomentCompose(focusText) {
    openModal("发表朋友圈", momentComposeHTML());
    if (focusText) {
      setTimeout(() => {
        const inp = $("#momentDraftInput");
        if (inp) inp.focus();
      }, 80);
    }
  }

  function openMomentCompose() {
    momentDraft = "";
    momentDraftMedia = null;
    momentMediaPane = null;
    renderMomentCompose(true);
  }

  async function momentUploadImage() {
    const file = await pickFile("image/*");
    if (!file) return;
    try {
      const url = await readImage(file, 900, 0.82);
      if (!url) return;
      momentDraftMedia = { kind: "image", src: url };
      momentMediaPane = null;
      renderMomentCompose(false);
    } catch (e) {
      toast("图片读取失败");
    }
  }

  async function momentUploadSticker() {
    const file = await pickFile("image/*");
    if (!file) return;
    try {
      const url = await readImage(file, 240, 0.85);
      if (!url) return;
      momentDraftMedia = { kind: "sticker", src: url };
      momentMediaPane = null;
      renderMomentCompose(false);
    } catch (e) {
      toast("图片读取失败");
    }
  }

  function scheduleMomentReply(mid, convId, parentId) {
    const target = convById(convId);
    if (!target) return;
    const s = target.settings || {};
    const mn = clamp(Number(s.momentReplyMin != null ? s.momentReplyMin : 0.1), 0.1, 720);
    const mx = clamp(Math.max(mn, Number(s.momentReplyMax != null ? s.momentReplyMax : mn)), 0.1, 720);
    const n = randInt(1, 3);
    for (let i = 0; i < n; i++) {
      const delay = Math.max(1000, Math.round(rand(mn * 60000, mx * 60000))) + i * randInt(1500, 4000);
      setTimeout(() => {
        const conv = convById(convId);
        const m = (state.moments || []).filter(x => x.id === mid)[0];
        if (!conv || !m) return;
        const text = pickConvCards(conv, randInt(1, 3)).join(" ");
        m.comments.push({
          id: uid(),
          by: conv.id,
          name: conv.peer.name,
          avatar: conv.peer.avatar,
          emoji: conv.peer.emoji,
          text: text,
          ts: Date.now(),
          parentId: parentId || ""
        });
        addInteraction({
          convId: conv.id,
          name: conv.peer.name,
          avatar: conv.peer.avatar,
          emoji: conv.peer.emoji,
          title: conv.peer.name + " 回复了你",
          body: text,
          momentId: mid,
          notify: true
        });
        persist();
        refreshDiscoverIfIdle();
      }, delay);
    }
  }

  function createCharacterMoment(conv) {
    if (!conv) return null;
    const source = Array.isArray(conv.momentTexts) && conv.momentTexts.length ? conv.momentTexts : Store.defaultMomentTexts();
    const pool = source.map(cardText).filter(Boolean);
    if (!pool.length) return null;
    const text = pickOne(pool);
    const m = {
      id: uid(),
      authorId: conv.id,
      name: conv.peer.name,
      avatar: conv.peer.avatar,
      emoji: conv.peer.emoji,
      text: text,
      ts: Date.now(),
      likes: [],
      comments: [],
      read: false
    };
    state.moments.push(m);
    persist();
    if (!el.home.hidden && homeTab === "discover" && (!el.momentDetail || el.momentDetail.hidden)) {
      m.read = true;
      persist();
      refreshDiscoverIfIdle();
    } else {
      updateHomeBadges();
      showNotice("朋友圈有新动态", conv.peer.name + " 发了一条朋友圈", false);
    }
    return m;
  }

  function openNewConv() {
    newConvDraft = { name: "", emoji: "🌙", avatar: "" };
    renderNewConv();
  }

  function renderNewConv() {
    const d = newConvDraft || { name: "", emoji: "🌙", avatar: "" };
    const av = d.avatar
      ? '<img class="avatar edit" src="' + esc(d.avatar) + '" alt="" />'
      : '<span class="avatar txt edit">' + esc(d.emoji || "🌙") + "</span>";
    openModal(
      "新建会话",
      '<div class="card-box"><div class="avatar-edit">' + av +
        '<div style="flex:1;min-width:0">' +
        '<button class="btn tiny" data-act="newConvAvatar">上传头像</button> ' +
        '<button class="btn tiny ghost" data-act="newConvAvatarReset">默认</button>' +
        '<div class="field" style="margin:10px 0 0"><input type="text" data-newconv="name" maxlength="16" value="' + esc(d.name) + '" placeholder="梦角的名字"></div>' +
        '<div class="field" style="margin:8px 0 0"><input type="text" data-newconv="emoji" maxlength="4" value="' + esc(d.emoji) + '" placeholder="默认头像 Emoji"></div>' +
        "</div></div>" +
        '<div class="note">创建后，这个会话会有独立的字卡库与设置，和其他会话互不影响。</div></div>' +
        '<button class="btn primary block" data-act="newConvSave">创建会话</button>'
    );
  }

  async function uploadNewConvAvatar() {
    const file = await pickFile("image/*");
    if (!file) return;
    try {
      const url = await cropImage(file, 320, 0.9, { shape: "circle" });
      if (!url) return;
      if (!newConvDraft) newConvDraft = { name: "", emoji: "🌙", avatar: "" };
      newConvDraft.avatar = url;
      renderNewConv();
      toast("头像已选择");
    } catch (e) {
      toast("图片读取失败");
    }
  }

  function saveNewConv() {
    if (!newConvDraft) return;
    const name = String(newConvDraft.name || "").trim();
    if (!name) {
      toast("给梦角起个名字吧~");
      return;
    }
    const conv = Store.addConversation({
      name: name,
      emoji: String(newConvDraft.emoji || "🌙").trim() || "🌙",
      avatar: newConvDraft.avatar || ""
    });
    newConvDraft = null;
    closeModal();
    openChat(conv.id);
    pushMsg({ role: "ai", kind: "text", text: pickCards(randInt(1, 2)).join("") });
    renderChat(true);
    toast("已创建与「" + name + "」的会话");
  }

  function deleteConversation(id) {
    const conv = convById(id);
    if (!conv) return;
    if (Store.all().length <= 1) {
      toast("至少保留一个会话");
      return;
    }
    if (!confirm("删除与「" + conv.peer.name + "」的会话？\n聊天记录、字库、设置都会一起删除，且不可恢复。")) return;
    const active = Store.activeId() === id;
    calls
      .filter(c => c.convId === id)
      .forEach(c => {
        clearInterval(c.tick);
        clearTimeout(c.hangTimer);
        calls = calls.filter(x => x.id !== c.id);
        if (focusCallId === c.id) focusCallId = null;
      });
    renderCalls();
    if (active && chatOpen) {
      chatOpen = false;
      el.app.hidden = true;
      el.home.hidden = false;
    }
    Store.removeConversation(id);
    state = Store.get();
    resetMomentManagerState();
    applyAppearance();
    resetActiveTimers();
    renderAll(true);
    renderHome();
    toast("已删除会话");
  }

  function onHomeClick(ev) {
    const open = ev.target.closest("[data-moment-open]");
    if (open) {
      openMomentDetail(open.dataset.momentOpen);
      return;
    }
    const act = ev.target.closest("[data-act]");
    if (act) {
      const a = act.dataset.act;
      if (a === "newConvAvatar") {
        uploadNewConvAvatar();
        return;
      }
      if (a === "newConvAvatarReset") {
        if (newConvDraft) {
          newConvDraft.avatar = "";
          renderNewConv();
        }
        return;
      }
      if (a === "newConvSave") {
        saveNewConv();
        return;
      }
    }
    const row = ev.target.closest("[data-conv]");
    if (!row) return;
    if (Date.now() < suppressHomeTapUntil) return;
    openChat(row.dataset.conv);
  }

  function onMomentDetailClick(ev) {
    const act = ev.target.closest("[data-mact]");
    if (act) {
      const a = act.dataset.mact;
      if (a === "mdBack") {
        closeMomentDetail();
        return;
      }
      if (a === "mdLike") {
        toggleMomentLike(detailMomentId);
        return;
      }
      if (a === "mdMore") {
        detailMenuOpen = !detailMenuOpen;
        renderMomentDetail();
        return;
      }
      if (a === "mdCloseMenu") {
        detailMenuOpen = false;
        renderMomentDetail();
        return;
      }
      if (a === "mdCopy") {
        copyMoment(detailMomentId);
        return;
      }
      if (a === "mdDelete") {
        deleteMoment(detailMomentId);
        return;
      }
      if (a === "mdWrite") {
        if (detailCommentDraft.trim()) sendDetailComment();
        else focusDetailComment();
        return;
      }
      if (a === "mdShowAll") {
        detailShowAll = !detailShowAll;
        renderMomentDetail();
        return;
      }
      if (a === "mdCancelReply") {
        detailReplyTo = null;
        detailCommentDraft = "";
        renderMomentDetail();
        return;
      }
    }
    const reply = ev.target.closest("[data-md-reply]");
    if (reply) {
      detailReplyTo = reply.dataset.mdReply;
      renderMomentDetail();
      focusDetailComment();
    }
  }

  /* ===================== 事件绑定 ===================== */

  function bindEvents() {
    $("#btnChatBack").addEventListener("click", showHome);
    $("#btnHomeAdd").addEventListener("click", openNewConv);
    $("#btnMomentCompose").addEventListener("click", openMomentCompose);
    $$(".tabbar .tab").forEach(t => t.addEventListener("click", () => switchHomeTab(t.dataset.htab)));
    el.homeBody.addEventListener("click", onHomeClick);
    if (el.momentDetail) {
      el.momentDetail.addEventListener("click", onMomentDetailClick);
      el.momentDetail.addEventListener("input", ev => {
        if (ev.target.id === "mdCommentInput") detailCommentDraft = ev.target.value;
      });
      el.momentDetail.addEventListener("keydown", ev => {
        if (ev.key === "Enter" && !ev.shiftKey && ev.target.id === "mdCommentInput") {
          ev.preventDefault();
          sendDetailComment();
        }
      });
    }
    let homeLpTimer = null;
    let homeLpPoint = null;
    el.homeBody.addEventListener("pointerdown", ev => {
      if (ev.target.closest("[data-act]")) return;
      const row = ev.target.closest("[data-conv]");
      if (!row) return;
      homeLpPoint = { row: row, sx: ev.clientX, sy: ev.clientY };
      clearTimeout(homeLpTimer);
      homeLpTimer = setTimeout(() => {
        const r = homeLpPoint && homeLpPoint.row;
        homeLpPoint = null;
        if (!r) return;
        suppressHomeTapUntil = Date.now() + 900;
        if (navigator.vibrate) {
          try {
            navigator.vibrate(15);
          } catch (e) {}
        }
        deleteConversation(r.dataset.conv);
      }, 680);
    });
    el.homeBody.addEventListener("pointermove", ev => {
      if (!homeLpPoint) return;
      if (Math.abs(ev.clientX - homeLpPoint.sx) > 8 || Math.abs(ev.clientY - homeLpPoint.sy) > 8) {
        clearTimeout(homeLpTimer);
        homeLpPoint = null;
      }
    });
    ["pointerup", "pointercancel", "pointerleave", "scroll"].forEach(t =>
      el.homeBody.addEventListener(t, () => {
        clearTimeout(homeLpTimer);
        homeLpPoint = null;
      })
    );
    el.send.addEventListener("click", sendCurrent);
    el.input.addEventListener("input", autoGrow);
    el.input.addEventListener("keydown", ev => {
      if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) {
        ev.preventDefault();
        sendCurrent();
      }
    });
    el.stickerBtn.addEventListener("click", () => toggleStickerPanel());
    $("#attachClose").addEventListener("click", () => {
      attachRef = null;
      el.attachBar.hidden = true;
    });
    $("#quoteClose").addEventListener("click", () => {
      quoteRef = null;
      el.quoteBar.hidden = true;
    });
    $("#emojiSearch").addEventListener("input", renderStickerPanel);
    $$(".ptab").forEach(t => t.addEventListener("click", ev => { ev.preventDefault(); showStickerPane(t.dataset.stk); }));
    $$("[data-close]").forEach(b => b.addEventListener("click", () => ($("#" + b.dataset.close)).hidden = true));
    $("#btnAddEmoji").addEventListener("click", addEmojiFlow);
    $("#btnUploadSticker").addEventListener("click", uploadSticker);
    $("#btnSettings").addEventListener("click", () => openSettings());
    $("#btnLetterTop").addEventListener("click", openLetter);
    $("#btnDates").addEventListener("click", openDates);
    $("#btnQuiz").addEventListener("click", openQuiz);
    $("#btnCall").addEventListener("click", () => startCall("out", undefined, state));
    $("#btnDiary").addEventListener("click", openDiary);
    $("#btnFav").addEventListener("click", openFav);
    $("#btnMore").addEventListener("click", () => {
      el.quickBar.hidden = !el.quickBar.hidden;
      el.moreBtn.classList.toggle("on", !el.quickBar.hidden);
      autoGrow();
    });
    $("#btnCards").addEventListener("click", () => openSettings("cards"));
    $$("[data-quick]").forEach(b =>
      b.addEventListener("click", () => {
        const q = b.dataset.quick;
        if (q === "letter") openLetter();
        if (q === "pat") doUserPat();
        if (q === "call") startCall("out", undefined, state);
        if (q === "sticker") toggleStickerPanel("emoji");
        if (q === "diary") openDiary();
        if (q === "fav") openFav();
        el.quickBar.hidden = true;
        el.moreBtn.classList.remove("on");
      })
    );

    let lastTap = 0;
    el.peerBox.addEventListener("dblclick", doUserPat);
    el.peerBox.addEventListener("touchend", ev => {
      const now = Date.now();
      if (now - lastTap < 320) {
        doUserPat();
        lastTap = 0;
      } else lastTap = now;
      ev.preventDefault();
    });

    el.imageBtn.addEventListener("click", pickImages);
    $("#btnUploadImage").addEventListener("click", pickImages);
    el.myAvatarBtn.addEventListener("click", openMyInfo);
    $("#todayClose").addEventListener("click", () => (el.todayPopup.hidden = true));
    const mnClose = $("#mnClose");
    if (mnClose) mnClose.addEventListener("click", () => ($("#miniNotice").hidden = true));
    const mnBox = $("#miniNotice");
    if (mnBox) mnBox.addEventListener("click", ev => { if (ev.target.closest(".mn-x")) mnBox.hidden = true; });
    el.callOverlay.addEventListener("click", ev => {
      const c = focusedCall();
      if (ev.target === el.callOverlay && c && c.state === "connected") minimizeCall(c.id);
    });
    $("#btnMinCall").addEventListener("click", () => minimizeCall());
    bindCallBubbles();
    el.emojiGrid.addEventListener("click", ev => {
      const del = ev.target.closest("[data-del-emoji]");
      if (del) {
        ev.stopPropagation();
        const v = del.dataset.delEmoji;
        Object.keys(state.emojis).forEach(g => {
          const i = state.emojis[g].indexOf(v);
          if (i >= 0) state.emojis[g].splice(i, 1);
        });
        persist();
        renderStickerPanel();
        renderEmojiMgr();
        toast("已删除 " + v);
        return;
      }
      const b = ev.target.closest("[data-emoji]");
      if (!b) return;
      if (b.classList.contains("show-del")) {
        b.classList.remove("show-del");
        return;
      }
      insertToInput(b.querySelector(".em").textContent);
      closeStickerPanel();
    });
    bindLongPress(el.emojiGrid, "[data-emoji]", "show-del");
    bindLongPress(el.customGrid, ".ci", "show-del");
    bindLongPress(el.imageGrid, ".ci", "show-del");
    el.emojiGrid.addEventListener("contextmenu", ev => {
      const b = ev.target.closest("[data-emoji]");
      if (!b) return;
      ev.preventDefault();
      const v = b.dataset.emoji;
      Object.keys(state.emojis).forEach(g => {
        const i = state.emojis[g].indexOf(v);
        if (i >= 0) state.emojis[g].splice(i, 1);
      });
      persist();
      renderStickerPanel();
      toast("已从表情包移除 " + v);
    });
    el.customGrid.addEventListener("click", ev => {
      const del = ev.target.closest("[data-del-sticker]");
      if (del) {
        ev.stopPropagation();
        state.customStickers.splice(Number(del.dataset.delSticker), 1);
        persist();
        renderStickerPanel();
        renderStickerMgr();
        toast("已删除");
        return;
      }
      const ci = ev.target.closest(".ci");
      if (ci && ci.classList.contains("show-del")) {
        ci.classList.remove("show-del");
        return;
      }
      const img = ev.target.closest("[data-attach]");
      if (img) attachSticker(state.customStickers[Number(img.dataset.attach)].src);
    });
    el.imageGrid.addEventListener("click", ev => {
      const del = ev.target.closest("[data-del-image]");
      if (del) {
        ev.stopPropagation();
        state.images.splice(Number(del.dataset.delImage), 1);
        persist();
        renderStickerPanel();
        toast("已删除");
        return;
      }
      const ci = ev.target.closest(".ci");
      if (ci && ci.classList.contains("show-del")) {
        ci.classList.remove("show-del");
        return;
      }
      const img = ev.target.closest("[data-img-attach]");
      if (img) attachMedia(state.images[Number(img.dataset.imgAttach)].src, "image");
    });

    let pressTimer = null;
    let suppressTapUntil = 0;
    el.chat.addEventListener("contextmenu", ev => {
      const bubble = ev.target.closest("[data-menu]");
      if (!bubble) return;
      ev.preventDefault();
      suppressTapUntil = Date.now() + 700;
      openMenu(bubble.dataset.menu, ev.clientX, ev.clientY);
    });
    el.chat.addEventListener("pointerdown", ev => {
      const bubble = ev.target.closest("[data-menu]");
      if (!bubble) return;
      const rect = bubble.getBoundingClientRect();
      const px = ev.clientX;
      const py = ev.clientY;
      pressTimer = setTimeout(() => {
        suppressTapUntil = Date.now() + 700;
        if (navigator.vibrate) navigator.vibrate(12);
        openMenu(bubble.dataset.menu, rect.left + rect.width / 2, rect.top + rect.height / 2);
      }, 480);
      const onMove = e2 => {
        if (Math.abs(e2.clientX - px) > 8 || Math.abs(e2.clientY - py) > 8) clearTimeout(pressTimer);
      };
      el.chat.addEventListener("pointermove", onMove, { once: true });
      ["pointerup", "pointercancel"].forEach(t => el.chat.addEventListener(t, () => el.chat.removeEventListener("pointermove", onMove), { once: true }));
    });
    ["pointerup", "pointermove", "pointercancel", "scroll"].forEach(t =>
      el.chat.addEventListener(t, () => clearTimeout(pressTimer), true)
    );
    el.chat.addEventListener("click", ev => {
      const letter = ev.target.closest("[data-letter]");
      if (letter) {
        letterView = state.letters.filter(l => l.id === letter.dataset.letter)[0] || null;
        if (letterView) renderLetterPanel();
        return;
      }
      const bubble = ev.target.closest("[data-menu]");
      if (!bubble) return;
      if (Date.now() < suppressTapUntil) return;
      const sel = window.getSelection ? String(window.getSelection() || "") : "";
      if (sel.trim()) return;
      const rect = bubble.getBoundingClientRect();
      openMenu(bubble.dataset.menu, rect.left + rect.width / 2, rect.top + rect.height / 2);
    });

    $("#modalClose").addEventListener("click", closeModal);
    el.modal.addEventListener("click", ev => {
      if (ev.target === el.modal) closeModal();
    });
    if (window.ResizeObserver) {
      const chatRO = new ResizeObserver(() => scrollChatToEnd(false));
      chatRO.observe(el.chat);
    }

    el.modalBody.addEventListener("click", onModalClick);
    el.modalBody.addEventListener("input", ev => {
      const nc = ev.target.closest("[data-newconv]");
      if (nc) {
        if (!newConvDraft) newConvDraft = { name: "", emoji: "🌙", avatar: "" };
        newConvDraft[nc.dataset.newconv] = nc.value;
        return;
      }
      if (ev.target.id === "momentDraftInput") {
        momentDraft = ev.target.value;
        return;
      }
      const da = ev.target.closest("[data-decor-act-custom]");
      if (da) {
        decorDraft[da.dataset.decorActCustom + "Act"] = da.value;
        const prev0 = $("#decorPreview");
        if (prev0) prev0.innerHTML = decorPreviewHTML();
        return;
      }
      const dc = ev.target.closest("[data-decor-custom]");
      if (dc) {
        decorDraft[dc.dataset.decorCustom] = dc.value;
        const prev = $("#decorPreview");
        if (prev) prev.innerHTML = decorPreviewHTML();
        return;
      }
      if (ev.target.id === "emojiMgrSearch") {
        renderEmojiMgr();
        return;
      }
      if (ev.target.id === "cardSearch") {
        cardSearch = ev.target.value;
        renderCardList();
        return;
      }
      if (ev.target.id === "momentSearch") {
        momentSearch = ev.target.value;
        renderMomentList();
        return;
      }
      if (ev.target.id === "qsSkip") {
        const v = $("#qsSkipVal");
        if (v) v.textContent = ev.target.value + "%";
        return;
      }
      const s = ev.target.closest("[data-set]");
      if (s) {
        onSettingInput(s);
        return;
      }
      const p = ev.target.closest("[data-profile]");
      if (p) {
        const parts = p.dataset.profile.split(".");
        state[parts[0]][parts[1]] = p.value;
        persist();
        renderTop();
      }
    });
    el.modalBody.addEventListener("change", ev => {
      const da = ev.target.closest("[data-decor-act]");
      if (da) {
        const key = da.dataset.decorAct;
        decorDraft[key + "Act"] = da.value;
        const inpA = $('#modalBody [data-decor-act-custom="' + key + '"]');
        if (inpA) inpA.value = da.value;
        const prevA = $("#decorPreview");
        if (prevA) prevA.innerHTML = decorPreviewHTML();
        return;
      }
      const ds = ev.target.closest("[data-decor]");
      if (ds) {
        decorDraft[ds.dataset.decor] = ds.value;
        const inp = $('#modalBody [data-decor-custom="' + ds.dataset.decor + '"]');
        if (inp) inp.value = ds.value;
        const prev = $("#decorPreview");
        if (prev) prev.innerHTML = decorPreviewHTML();
        return;
      }
      const s = ev.target.closest("[data-set]");
      if (s) onSettingInput(s);
    });

    $("#btnAnswer").addEventListener("click", () => connectCall());
    $("#btnHangup").addEventListener("click", () => endCall());
    $("#btnMute").addEventListener("click", () => {
      const c = focusedCall();
      if (!c) return;
      c.muted = !c.muted;
      renderCalls();
    });
    $("#btnSpeaker").addEventListener("click", () => {
      const c = focusedCall();
      if (!c) return;
      c.speaker = !c.speaker;
      renderCalls();
    });
    $("#btnVideo").addEventListener("click", () => {
      const c = focusedCall();
      if (!c) return;
      c.video = !c.video;
      if (c.video) c.type = "video";
      renderCalls();
    });
    el.callZoom.addEventListener("input", () => {
      const c = focusedCall();
      if (!c) return;
      c.zoom = Number(el.callZoom.value);
      el.callAvaWrap.style.transform = "scale(" + c.zoom / 100 + ")";
    });
    el.callOverlay.addEventListener(
      "wheel",
      ev => {
        const c = focusedCall();
        if (!c) return;
        ev.preventDefault();
        c.zoom = clamp(c.zoom - Math.sign(ev.deltaY) * 8, 50, 160);
        el.callZoom.value = c.zoom;
        el.callAvaWrap.style.transform = "scale(" + c.zoom / 100 + ")";
      },
      { passive: false }
    );

    document.addEventListener("keydown", ev => {
      if (ev.key === "Escape") {
        closeMenu();
        closeModal();
        if (el.momentDetail && !el.momentDetail.hidden) closeMomentDetail();
        el.stickerPanel.hidden = true;
        el.todayPopup.hidden = true;
      }
    });
    document.addEventListener("click", ev => {
      if (menuEl && !menuEl.contains(ev.target) && Date.now() - menuOpenedAt > 300) closeMenu();
    });
    window.addEventListener("beforeunload", () => Store.save());
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && calls.length) renderCalls();
    });
  }

  async function addEmojiFlow() {
    const groups = Object.keys(state.emojis);
    if (emojiAddGroup && groups.indexOf(emojiAddGroup) < 0) emojiAddGroup = groups[0];
    if (!emojiAddGroup) emojiAddGroup = groups[0];
    const html =
      '<div class="card-box">' +
      '<div class="field"><label>选择分组</label><div class="grp-pick" id="emojiAddGroups">' +
      groups.map(g => '<button class="' + (g === emojiAddGroup ? "on" : "") + '" data-addemo-grp="' + esc(g) + '">' + esc(g) + "</button>").join("") +
      '<button data-act="emojiGroupNew">+ 新建分组</button></div></div>' +
      '<div class="field"><label>Emoji（可直接粘贴，也可用系统键盘输入）</label>' +
      '<input type="text" id="emojiAddInput" maxlength="8" placeholder="例如 🥰 或 ( ˘ω˘ )"></div>' +
      '<button class="btn block" data-act="emojiAddOk">添加到「<span id="emojiAddGrpName">' + esc(emojiAddGroup) + "</span>」</button>" +
      "</div>";
    openModal("添加表情", html);
    setTimeout(() => {
      const inp = $("#emojiAddInput");
      if (inp) inp.focus();
    }, 80);
  }

  function addEmoji(v, group) {
    if (!v) return;
    const g = group && state.emojis[group] ? group : state.emojis["常用"] ? "常用" : Object.keys(state.emojis)[0];
    if (!state.emojis[g]) state.emojis[g] = [];
    if (state.emojis[g].indexOf(v) < 0) state.emojis[g].unshift(v);
    persist();
  }

  function emojiGroupRowHTML() {
    const groups = Object.keys(state.emojis);
    return (
      '<div class="grp-bar" style="padding-bottom:2px">' +
      groups
        .map(
          g =>
            '<span class="grp-chip grp-manage">' + esc(g) + '<span class="n">' + state.emojis[g].length + "</span>" +
            '<button data-emo-rename="' + esc(g) + '" title="重命名">✎</button>' +
            (groups.length > 1 ? '<button data-emo-del="' + esc(g) + '" title="删除分组">✕</button>' : "") +
            "</span>"
        )
        .join("") +
      "</div>"
    );
  }

  async function uploadSticker() {
    const files = await pickFiles("image/*");
    if (!files || !files.length) return;
    const status = $("#stickerStatus");
    if (status) {
      status.classList.remove("done");
      status.textContent = "添加中…";
    }
    toast("添加中…");
    let done = 0;
    for (let i = 0; i < files.length; i++) {
      try {
        const dataUrl = await cropImage(files[i], 240, 0.85);
        if (!dataUrl) continue;
        state.customStickers.push({ src: dataUrl, ts: Date.now() });
        done++;
      } catch (e) {}
    }
    persist();
    renderStickerPanel();
    renderStickerMgr();
    if (status) {
      status.classList.add("done");
      status.textContent = "添加完成（" + done + " 张）";
    }
    toast("添加完成，共 " + done + " 张");
  }

  const DECOR_OPTIONS = [
      ["四角星", "◆"],
      ["实心星星", "★"],
      ["空心星星", "☆"],
      ["实心圆", "●"],
      ["空心圆", "○"],
      ["爱心", "❤"],
      ["空心爱心", "♡"],
      ["月亮", "☾"],
      ["太阳", "☀"],
      ["花朵", "✿"],
      ["闪光", "✧"],
      ["菱形", "◇"],
      ["方块", "■"],
      ["三角", "▲"],
      ["水滴", "💧"],
      ["不要装饰", ""]
    ];

  const PAT_ACTIONS = [
      ["拍了拍", "拍了拍"],
      ["戳了戳", "戳了戳"],
      ["摸了摸头", "摸了摸头"],
      ["抱了抱", "抱了抱"],
      ["蹭了蹭", "蹭了蹭"],
      ["亲了一下", "亲了一下"],
      ["勾了勾手指", "勾了勾手指"],
      ["弹了一下脑门", "弹了一下脑门"],
      ["捏了捏脸", "捏了捏脸"],
      ["拽了拽衣角", "拽了拽衣角"],
      ["拍了拍肩膀", "拍了拍肩膀"]
    ];

  function openDecorEditor() {
    if (!decorDraft) decorDraft = { mine: state.patDecor.mine, peer: state.patDecor.peer, mineAct: state.patDecor.mineAct || "拍了拍", peerAct: state.patDecor.peerAct || "拍了拍" };
    const opts = (list, cur, attr, key) =>
      list.map(o => '<option value="' + esc(o[1]) + '"' + (o[1] === cur ? " selected" : "") + ">" + o[0] + "</option>").join("");
    const block = (key, label, sym, act) =>
      '<div class="field"><label>' + label + "</label>" +
      '<div class="pair"><select data-decor="' + key + '">' + opts(DECOR_OPTIONS, sym, null) + "</select>" +
      '<select data-decor-act="' + key + '">' + opts(PAT_ACTIONS, act, null) + "</select></div>" +
      '<div class="pair" style="margin-top:8px"><input type="text" data-decor-custom="' + key + '" maxlength="2" value="' + esc(sym) + '" placeholder="自定义装饰符号">' +
      '<input type="text" data-decor-act-custom="' + key + '" maxlength="8" value="' + esc(act) + '" placeholder="自定义动作，如 揪了揪"></div>' +
      "</div>";
    openModal(
      "拍一拍样式",
      '<div class="card-box">' +
        block("mine", "我发出的（拍梦角）", decorDraft.mine, decorDraft.mineAct) +
        block("peer", "对方发出的（拍你）", decorDraft.peer, decorDraft.peerAct) +
        '<div class="decor-preview" id="decorPreview">' + decorPreviewHTML() + "</div>" +
        '<div class="row"><label>我拍一拍显示词条</label><span class="switch"><input type="checkbox" data-set="patMinePhrase"' + (S().patMinePhrase === true ? " checked" : "") + "><i></i></span></div>" +
        '<div class="note">默认关闭：你拍梦角只显示「我 动作 梦角」；梦角拍你才带【词条】。装饰符号与动作都可下拉选择，也可自己输入。</div></div>' +
        '<div class="list-tools" style="margin-top:14px"><button class="btn ghost" data-act="decorCancel">取消</button>' +
        '<button class="btn" data-act="decorSave" style="flex:1">保存</button></div>'
    );
  }

  function decorPreviewHTML() {
    const d = decorDraft;
    const sym = s => (s ? '<span class="pd">' + esc(s) + "</span> " : "");
    const symEnd = s => (s ? ' <span class="pd">' + esc(s) + "</span>" : "");
    const showMine = S().patMinePhrase === true;
    return (
      "<div>我：" + sym(d.mine) + esc(state.user.name) + " " + esc(d.mineAct || "拍了拍") + " " + esc(state.peer.name) +
      (showMine ? "【…】" : "") + symEnd(d.mine) + "</div>" +
      "<div>对方：" + sym(d.peer) + esc(state.peer.name) + " " + esc(d.peerAct || "拍了拍") + " " + esc(state.user.name) + "【…】" + symEnd(d.peer) + "</div>"
    );
  }

  async function onModalClick(ev) {
    if (ev.target.closest("[data-stepkey]")) return;
    const eg = ev.target.closest("[data-addemo-grp]");
    if (eg) {
      emojiAddGroup = eg.dataset.addemoGrp;
      $$("#emojiAddGroups button").forEach(b => b.classList.toggle("on", b.dataset.addemoGrp === emojiAddGroup));
      const nm = $("#emojiAddGrpName");
      if (nm) nm.textContent = emojiAddGroup;
      return;
    }
    const ern = ev.target.closest("[data-emo-rename]");
    if (ern) {
      const old = ern.dataset.emoRename;
      const name = (prompt("重命名分组", old) || "").trim();
      if (!name || name === old) return;
      if (state.emojis[name]) {
        toast("该分组已存在");
        return;
      }
      const list = state.emojis[name] ? state.emojis[name].concat(state.emojis[old]) : state.emojis[old];
      delete state.emojis[old];
      const next = {};
      Object.keys(state.emojis).forEach(k => (next[k] = state.emojis[k]));
      next[name] = list;
      state.emojis = next;
      persist();
      openSettings(setTab);
      toast("已重命名为「" + name + "」");
      return;
    }
    const ede = ev.target.closest("[data-emo-del]");
    if (ede) {
      const g = ede.dataset.emoDel;
      if (!confirm("删除分组「" + g + "」？组内 " + state.emojis[g].length + " 个表情也会一起删除")) return;
      delete state.emojis[g];
      persist();
      openSettings(setTab);
      renderStickerPanel();
      toast("已删除分组");
      return;
    }
    const tab = ev.target.closest("[data-tab]");
    if (tab) {
      setTab = tab.dataset.tab;
      openSettings(setTab);
      return;
    }
    const grp = ev.target.closest("[data-grp]");
    if (grp && !ev.target.closest("[data-act]")) {
      cardGroup = grp.dataset.grp;
      openSettings(setTab);
      const nm = cardGroup === "all" ? "全部字卡" : groupName(cardGroup);
      toast(cardBatch && cardGroup !== "all" ? "已选中「" + nm + "」气泡，点批量删除可整组清空" : "已切换到「" + nm + "」");
      return;
    }
    const ag = ev.target.closest("[data-addgrp]");
    if (ag) {
      addGroup = ag.dataset.addgrp;
      openSettings(setTab);
      return;
    }
    const cp = ev.target.closest("[data-card-pick]");
    if (cp) {
      const i = Number(cp.dataset.cardPick);
      cardPick[i] = !cardPick[i];
      renderCardList();
      return;
    }
    const mgrp = ev.target.closest("[data-mgrp]");
    if (mgrp && !ev.target.closest("[data-act]")) {
      momentGroup = mgrp.dataset.mgrp;
      momentEditing = null;
      openSettings(setTab);
      const nm = momentGroup === "all" ? "全部文案" : momentGroupName(momentGroup);
      toast(momentBatch && momentGroup !== "all" ? "已选中「" + nm + "」气泡，点批量删除可整组清空" : "已切换到「" + nm + "」");
      return;
    }
    const mag = ev.target.closest("[data-maddgrp]");
    if (mag) {
      momentAddGroup = mag.dataset.maddgrp;
      openSettings(setTab);
      return;
    }
    const mp = ev.target.closest("[data-moment-pick]");
    if (mp) {
      const i = Number(mp.dataset.momentPick);
      momentPick[i] = !momentPick[i];
      renderMomentList();
      return;
    }
    const ap = ev.target.closest("[data-atm-pick]");
    if (ap) {
      const kind = ap.dataset.atm === "pat" ? "pat" : "opening";
      const i = Number(ap.dataset.atmPick);
      atmPick[kind][i] = !atmPick[kind][i];
      renderAtmoList(kind);
      const hint = $("#atmList-" + kind);
      if (hint) {
        const wrap = hint.closest(".atm-block");
        const tip = wrap ? wrap.querySelector(".hint") : null;
        const picked = Object.keys(atmPick[kind]).filter(k => atmPick[kind][k]).length;
        if (tip) tip.textContent = "已选 " + picked + " 条";
      }
      return;
    }
    const sp = ev.target.closest("[data-sticker-pick]");
    if (sp) {
      const i = Number(sp.dataset.stickerPick);
      stickerPick[i] = !stickerPick[i];
      renderStickerMgr();
      return;
    }
    const icon = ev.target.closest("[data-icon]");
    if (icon) {
      S().favicon = icon.dataset.icon;
      persist();
      applyFavicon();
      openSettings(setTab);
      return;
    }
    const jump = ev.target.closest("[data-jump]");
    if (jump && !ev.target.closest("[data-unfav]")) {
      jumpTo(jump.dataset.jump);
      return;
    }
    const unfav = ev.target.closest("[data-unfav]");
    if (unfav) {
      ev.stopPropagation();
      const m = findMsg(unfav.dataset.unfav);
      if (m) {
        m.fav = false;
        persist();
        renderBadges();
        openFav();
        renderChat();
      }
      return;
    }
    const delEmoji = ev.target.closest("#emojiMgrGrid [data-emo]");
    if (delEmoji) {
      const v = delEmoji.dataset.emo;
      if (emojiBatch) {
        emojiPick[v] = !emojiPick[v];
        renderEmojiMgr();
        return;
      }
      Object.keys(state.emojis).forEach(g => {
        const i = state.emojis[g].indexOf(v);
        if (i >= 0) state.emojis[g].splice(i, 1);
      });
      persist();
      renderEmojiMgr();
      renderStickerPanel();
      return;
    }
    const stkDel = ev.target.closest("[data-stk-del]");
    if (stkDel) {
      state.customStickers.splice(Number(stkDel.dataset.stkDel), 1);
      persist();
      renderStickerMgr();
      renderStickerPanel();
      return;
    }
    const stkAtt = ev.target.closest("[data-stk-attach]");
    if (stkAtt) {
      attachSticker(state.customStickers[Number(stkAtt.dataset.stkAttach)].src);
      return;
    }
    const cardDel = ev.target.closest("[data-card-del]");
    if (cardDel) {
      state.cards.splice(Number(cardDel.dataset.cardDel), 1);
      editingCard = null;
      persist();
      renderCardList();
      return;
    }
    const cardEdit = ev.target.closest("[data-card-edit]");
    if (cardEdit) {
      startCardEdit(Number(cardEdit.dataset.cardEdit));
      return;
    }
    const cardSave = ev.target.closest("[data-card-save]");
    if (cardSave) {
      saveCardEdit(Number(cardSave.dataset.cardSave));
      return;
    }
    if (ev.target.closest("[data-card-cancel]")) {
      editingCard = null;
      renderCardList();
      return;
    }
    const momentDel = ev.target.closest("[data-moment-del]");
    if (momentDel) {
      state.momentTexts.splice(Number(momentDel.dataset.momentDel), 1);
      momentEditing = null;
      momentPick = {};
      persist();
      openSettings("moment");
      toast("已删除");
      return;
    }
    const momentEdit = ev.target.closest("[data-moment-edit]");
    if (momentEdit) {
      startMomentEdit(Number(momentEdit.dataset.momentEdit));
      return;
    }
    const momentSave = ev.target.closest("[data-moment-save]");
    if (momentSave) {
      saveMomentEdit(Number(momentSave.dataset.momentSave));
      return;
    }
    if (ev.target.closest("[data-moment-cancel]")) {
      momentEditing = null;
      renderMomentList();
      return;
    }
    const letterOpen = ev.target.closest("[data-letter-open]");
    if (letterOpen && !ev.target.closest("[data-act]")) {
      letterView = state.letters.filter(l => l.id === letterOpen.dataset.letterOpen)[0] || null;
      renderLetterPanel();
      return;
    }
    const momentImgPick = ev.target.closest("[data-moment-image]");
    if (momentImgPick) {
      const it = state.images[Number(momentImgPick.dataset.momentImage)];
      if (it) {
        momentDraftMedia = { kind: "image", src: it.src };
        momentMediaPane = null;
        renderMomentCompose(false);
      }
      return;
    }
    const momentStickerPick = ev.target.closest("[data-moment-sticker]");
    if (momentStickerPick) {
      const it = state.customStickers[Number(momentStickerPick.dataset.momentSticker)];
      if (it) {
        momentDraftMedia = { kind: "sticker", src: it.src };
        momentMediaPane = null;
        renderMomentCompose(false);
      }
      return;
    }
    const act = ev.target.closest("[data-act]");
    if (!act) return;
    const a = act.dataset.act;

    if (a === "newConvAvatar") {
      uploadNewConvAvatar();
      return;
    }
    if (a === "newConvAvatarReset") {
      if (newConvDraft) {
        newConvDraft.avatar = "";
        renderNewConv();
      }
      return;
    }
    if (a === "newConvSave") {
      saveNewConv();
      return;
    }
    if (a === "momentPublish") {
      if (postMoment()) closeModal();
      return;
    }
    if (a === "momentMediaImage") {
      momentMediaPane = momentMediaPane === "image" ? null : "image";
      renderMomentCompose(false);
      return;
    }
    if (a === "momentMediaSticker") {
      momentMediaPane = momentMediaPane === "sticker" ? null : "sticker";
      renderMomentCompose(false);
      return;
    }
    if (a === "momentMediaClose") {
      momentMediaPane = null;
      renderMomentCompose(false);
      return;
    }
    if (a === "momentMediaClear") {
      momentDraftMedia = null;
      momentMediaPane = null;
      renderMomentCompose(false);
      return;
    }
    if (a === "momentUploadImage") {
      momentUploadImage();
      return;
    }
    if (a === "momentUploadSticker") {
      momentUploadSticker();
      return;
    }
    if (a === "momentBatch") {
      momentBatch = !momentBatch;
      momentPick = {};
      renderMomentList();
      const bar = $("#momentGrpBar");
      if (bar) bar.outerHTML = momentGroupBarHTML();
      return;
    }
    if (a === "momentPickAll") {
      filteredMomentTexts().forEach(o => (momentPick[o.i] = true));
      renderMomentList();
      return;
    }
    if (a === "momentMoveGroup") {
      moveMomentGroup();
      return;
    }
    if (a === "momentBatchDel") {
      batchDeleteMomentTexts();
      return;
    }
    if (a === "momentGroupNew") {
      addMomentGroup();
      return;
    }
    if (a === "momentRenameGroup") {
      renameMomentGroup(act.dataset.mgid);
      return;
    }
    if (a === "momentDelGroup") {
      removeMomentGroup(act.dataset.mgid, false);
      return;
    }
    if (a === "momentImportAdd") {
      handleMomentBulk("add");
      return;
    }
    if (a === "momentImportReplace") {
      handleMomentBulk("replace");
      return;
    }
    if (a === "momentImportFile") {
      importMomentFile();
      return;
    }
    if (a === "momentExport") {
      exportMomentTexts();
      return;
    }
    if (a === "momentClear") {
      if (!confirm("清空朋友圈文案库？")) return;
      state.momentTexts = [];
      momentPick = {};
      momentEditing = null;
      persist();
      openSettings("moment");
      toast("已清空");
      return;
    }
    if (a === "resetMomentTexts") {
      resetMomentTexts();
      return;
    }
    if (a === "previewOpening") {
      previewOpening();
      return;
    }
    if (a.indexOf("atm") === 0 && act.dataset.atm) {
      handleAtmoAction(a, act);
      return;
    }
    if (a === "cardBatch") {
      cardBatch = !cardBatch;
      cardPick = {};
      renderCardList();
      groupBarRefresh();
    } else if (a === "cardPickAll") {
      filteredCards().forEach(o => (cardPick[o.i] = true));
      renderCardList();
    } else if (a === "cardMoveGroup") {
      const picked = Object.keys(cardPick).filter(k => cardPick[k]).map(Number);
      if (!picked.length) {
        toast("先在批量管理里勾选字卡");
        return;
      }
      const list = state.groups.map((g, i) => i + 1 + ". " + g.name).join("\n");
      const ans = prompt("移动到哪个分组？\n" + list, "1");
      const idx = parseInt(ans, 10) - 1;
      if (!(idx >= 0 && idx < state.groups.length)) return;
      const gid = state.groups[idx].id;
      picked.forEach(i => {
        if (state.cards[i]) state.cards[i].group = gid;
      });
      cardPick = {};
      persist();
      renderCardList();
      toast("已移动 " + picked.length + " 条到「" + groupName(gid) + "」");
    } else if (a === "cardBatchDel") {
      const picked = Object.keys(cardPick).filter(k => cardPick[k]).map(Number);
      if (picked.length) {
        if (!confirm("删除选中的 " + picked.length + " 张字卡？")) return;
        picked
          .sort((x, y) => y - x)
          .forEach(i => state.cards.splice(i, 1));
        cardPick = {};
        persist();
        renderCardList();
        syncSettingUI();
        toast("已删除 " + picked.length + " 条");
        return;
      }
      if (!cardBatch) {
        toast("删除整组请先进入「批量管理」并选中分组气泡");
        return;
      }
      if (cardGroup === "all") {
        toast("先选中一个分组气泡");
        return;
      }
      const inGroup = state.cards.filter(c => (c.group || "none") === cardGroup);
      const name = groupName(cardGroup);
      if (cardGroup === "none") {
        if (!inGroup.length) {
          toast("「未分组」里没有字卡");
          return;
        }
        if (!confirm("清空「未分组」里的全部 " + inGroup.length + " 张字卡？")) return;
        state.cards = state.cards.filter(c => (c.group || "none") !== "none");
        cardPick = {};
        persist();
        openSettings(setTab);
        toast("已清空未分组");
        return;
      }
      if (!confirm("删除分组「" + name + "」及其中全部 " + inGroup.length + " 张字卡？\n（分组和内容都会消失，不可恢复）")) return;
      state.cards = state.cards.filter(c => (c.group || "none") !== cardGroup);
      state.groups = state.groups.filter(x => x.id !== cardGroup);
      if (addGroup === cardGroup) addGroup = "none";
      cardGroup = "all";
      cardPick = {};
      persist();
      openSettings(setTab);
      toast("已删除分组「" + name + "」及 " + inGroup.length + " 张字卡");
    } else if (a === "delGroup") {
      const gid = act.dataset.gid;
      const g = state.groups.filter(x => x.id === gid)[0];
      if (!g) return;
      const n = groupCount(gid);
      if (gid === "none") {
        toast("「未分组」会一直保留，可切换后在批量管理里清空");
        return;
      }
      if (!confirm("删除分组「" + g.name + "」？\n里面的 " + n + " 张字卡会自动移到「未分组」")) return;
      state.cards.forEach(c => {
        if ((c.group || "none") === gid) c.group = "none";
      });
      state.groups = state.groups.filter(x => x.id !== gid);
      if (cardGroup === gid) cardGroup = "all";
      if (addGroup === gid) addGroup = "none";
      cardPick = {};
      persist();
      openSettings(setTab);
      toast("已删除分组「" + g.name + "」" + (n ? "，" + n + " 张字卡已移到未分组" : ""));
    } else if (a === "addGroupNew") {
      const name = (prompt("新分组名称") || "").trim();
      if (!name) return;
      const gid = "g_" + Date.now().toString(36);
      state.groups.push({ id: gid, name: name });
      addGroup = gid;
      persist();
      openSettings(setTab);
      toast("已创建分组「" + name + "」");
    } else if (a === "renameGroup") {
      const gid = ev.target.closest("[data-gid]").dataset.gid;
      const name = (prompt("修改分组名称", groupName(gid)) || "").trim();
      if (!name) return;
      state.groups.filter(g => g.id === gid)[0].name = name;
      persist();
      openSettings(setTab);
    } else if (a === "calPrev" || a === "calNext") {
      diaryDay = a === "calNext" ? diaryDay + 31 * 86400000 : diaryDay - 31 * 86400000;
      openDiary();
    } else if (a === "faviconUpload") {
      const file = await pickFile("image/*");
      if (!file) return;
      try {
        const url = await readImage(file, 128, 0.9);
        S().favicon = url;
        persist();
        applyFavicon();
        openSettings(setTab);
        toast("图标已更换");
      } catch (e) {
        toast("图片读取失败");
      }
    } else if (a === "faviconReset") {
      S().favicon = "moon";
      persist();
      applyFavicon();
      openSettings(setTab);
    } else if (a === "emojiBatch") {
      emojiBatch = !emojiBatch;
      emojiPick = {};
      renderEmojiMgr();
    } else if (a === "emojiPickAll") {
      const f = ($("#emojiMgrSearch") ? $("#emojiMgrSearch").value : "").trim();
      Object.keys(state.emojis).forEach(g => {
        (f ? state.emojis[g].filter(e => e.indexOf(f) === -1) : state.emojis[g]).forEach(e => (emojiPick[e] = true));
      });
      renderEmojiMgr();
    } else if (a === "emojiBatchDel") {
      const keys = Object.keys(emojiPick).filter(k => emojiPick[k]);
      if (!keys.length) {
        toast("先勾选要删除的表情");
        return;
      }
      keys.forEach(v => {
        Object.keys(state.emojis).forEach(g => {
          const i = state.emojis[g].indexOf(v);
          if (i >= 0) state.emojis[g].splice(i, 1);
        });
      });
      emojiPick = {};
      persist();
      renderEmojiMgr();
      renderStickerPanel();
      toast("已删除 " + keys.length + " 个表情");
    } else if (a === "stickerBatch") {
      stickerBatch = !stickerBatch;
      stickerPick = {};
      renderStickerMgr();
    } else if (a === "stickerPickAll") {
      state.customStickers.forEach((s, i) => (stickerPick[i] = true));
      renderStickerMgr();
    } else if (a === "stickerBatchDel") {
      const keys = Object.keys(stickerPick).filter(k => stickerPick[k]).map(Number).sort((a2, b2) => b2 - a2);
      if (!keys.length) {
        toast("先勾选要删除的表情");
        return;
      }
      keys.forEach(i => state.customStickers.splice(i, 1));
      stickerPick = {};
      persist();
      renderStickerMgr();
      renderStickerPanel();
      toast("已删除 " + keys.length + " 张");
    } else if (a === "resetSettings") {
      if (!confirm("恢复默认回复设置？")) return;
      state.settings = Store.resetSettingDefaults({
        theme: S().theme,
        primary: S().primary,
        myBubble: S().myBubble,
        aiBubble: S().aiBubble,
        bubbleStyle: S().bubbleStyle,
        chatColor: S().chatColor,
        chatImage: S().chatImage,
        fontSize: S().fontSize,
        font: S().font,
        timeStyle: S().timeStyle,
        favicon: S().favicon,
        showUserAvatar: S().showUserAvatar
      });
      persist();
      applyAppearance();
      openSettings(setTab);
      rescheduleAll();
      toast("已恢复默认");
    } else if (a === "importFile") {
      importCardFile();
    } else if (a === "importAdd" || a === "importReplace") {
      const ta = $("#cardInput");
      if (!ta.value.trim()) {
        toast("先粘贴一些字卡");
        return;
      }
      const res = importCards(ta.value, a === "importReplace" ? "replace" : "add", addGroup);
      const st = $("#addStatus");
      if (st) {
        st.classList.remove("done");
        st.textContent = "添加中…";
      }
      ta.value = "";
      renderCardList();
      setTimeout(() => {
        if (st) {
          st.classList.add("done");
          st.textContent = "添加完成：新增 " + res.added + " 条" + (res.dup ? "，跳过重复 " + res.dup + " 条" : "");
        }
        toast("添加完成，新增 " + res.added + " 条");
      }, 260);
      syncSettingUI();
    } else if (a === "exportCards") {
      exportCards();
    } else if (a === "clearCards") {
      if (!confirm("清空字卡库？（会保留至少一条，否则使用默认库）")) return;
      state.cards = [];
      persist();
      renderCardList();
    } else if (a === "resetCards") {
      state.cards = Store.defaultCards();
      persist();
      renderCardList();
      syncSettingUI();
      toast("已恢复默认字卡");
    } else if (a === "saveAtmoOpening") {
      const lines = ($("#atmOpening").value || "").split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      if (!lines.length) {
        toast("至少留一条开场文案");
        return;
      }
      state.atmo.opening = lines;
      persist();
      toast("开场文案已保存 " + lines.length + " 条");
    } else if (a === "resetAtmoOpening") {
      state.atmo.opening = Store.defaultAtmosphere();
      persist();
      openSettings(setTab);
      toast("已恢复默认开场文案");
    } else if (a === "saveAtmoPat") {
      const lines = ($("#atmPat").value || "").split(/\r?\n/).map(l => l.trim()).filter(Boolean);
      if (!lines.length) {
        toast("至少留一条拍一拍文案");
        return;
      }
      state.atmo.pat = lines;
      persist();
      toast("拍一拍文案已保存 " + lines.length + " 条");
    } else if (a === "resetAtmoPat") {
      state.atmo.pat = DATA.DEFAULT_PAT.slice();
      persist();
      openSettings(setTab);
      toast("已恢复默认拍一拍文案");
    } else if (a === "previewPat") {
      doUserPat();
      closeModal();
      return;
    } else if (a === "openDecor") {
      decorDraft = {
        mine: state.patDecor.mine,
        peer: state.patDecor.peer,
        mineAct: state.patDecor.mineAct || "拍了拍",
        peerAct: state.patDecor.peerAct || "拍了拍"
      };
      openDecorEditor();
      return;
    } else if (a === "decorSave") {
      state.patDecor = {
        mine: decorDraft.mine || "",
        peer: decorDraft.peer || "",
        mineAct: (decorDraft.mineAct || "拍了拍").trim() || "拍了拍",
        peerAct: (decorDraft.peerAct || "拍了拍").trim() || "拍了拍"
      };
      persist();
      openSettings(setTab);
      toast("拍一拍样式已保存");
      return;
    } else if (a === "decorCancel") {
      decorDraft = null;
      openSettings(setTab);
      return;
    } else if (a === "addEmoji") {
      addEmojiFlow();
    } else if (a === "emojiGroupNew") {
      const name = (prompt("新建表情分组名称") || "").trim();
      if (!name) return;
      if (state.emojis[name]) {
        toast("该分组已存在");
        return;
      }
      state.emojis[name] = [];
      persist();
      openSettings(setTab);
      toast("已创建分组「" + name + "」");
      return;
    } else if (a === "emojiAddOk") {
      const inp = $("#emojiAddInput");
      const v = inp ? inp.value.trim() : "";
      if (!v) {
        toast("请输入 Emoji");
        return;
      }
      addEmoji(v, emojiAddGroup);
      openSettings(setTab);
      toast("已添加到「" + emojiAddGroup + "」");
      return;
    } else if (a === "resetEmoji") {
      if (!confirm("恢复默认 Emoji 库？自定义添加的会被覆盖")) return;
      state.emojis = Store.defaultEmojis();
      persist();
      renderEmojiMgr();
      renderStickerPanel();
    } else if (a === "emojiSearchToggle") {
      const box = $("#emojiMgrSearch");
      if (box) box.focus();
    } else if (a === "addSticker") {
      uploadSticker();
    } else if (a === "clearStickers") {
      if (!confirm("清空自定义表情？")) return;
      state.customStickers = [];
      persist();
      renderStickerMgr();
      renderStickerPanel();
    } else if (a === "bgUpload") {
      const file = await pickFile("image/*");
      if (!file) return;
      try {
        const url = await readImage(file, 1280, 0.72);
        S().chatImage = url;
        persist();
        applyAppearance();
        openSettings(setTab);
        toast("背景已更换");
      } catch (e) {
        toast("图片读取失败");
      }
    } else if (a === "bgClear") {
      S().chatImage = "";
      persist();
      applyAppearance();
      openSettings(setTab);
    } else if (a === "peerAvatarUpload") {
      const file = await pickFile("image/*");
      if (!file) return;
      try {
        const url = await cropImage(file, 320, 0.9, { shape: "circle" });
        if (!url) return;
        state.peer.avatar = url;
        persist();
        renderTop();
        openSettings(setTab);
        toast("头像已更换");
      } catch (e) {
        toast("图片读取失败");
      }
    } else if (a === "peerAvatarReset") {
      state.peer.avatar = "";
      persist();
      renderTop();
      openSettings(setTab);
    } else if (a === "userAvatarUpload") {
      const file = await pickFile("image/*");
      if (!file) return;
      try {
        const url = await cropImage(file, 320, 0.9, { shape: "circle" });
        if (!url) return;
        state.user.avatar = url;
        persist();
        openSettings(setTab);
        toast("头像已更换");
      } catch (e) {
        toast("图片读取失败");
      }
    } else if (a === "userAvatarReset") {
      state.user.avatar = "";
      persist();
      openSettings(setTab);
    } else if (a === "exportAll") {
      const blob = new Blob([JSON.stringify(Store.getRoot(), null, 2)], { type: "application/json" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "字卡传讯备份.json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 3000);
    } else if (a === "importAll") {
      const file = await pickFile("application/json,.json");
      if (!file) return;
      const fr = new FileReader();
      fr.onload = () => {
        try {
          const data = JSON.parse(fr.result);
          if (!data || typeof data !== "object") throw new Error("bad");
          clearCallSessions();
          Store.replaceRoot(data);
          state = Store.get();
          resetMomentManagerState();
          applyAppearance();
          resetActiveTimers();
          renderAll(true);
          renderHome();
          openSettings(setTab);
          toast("导入成功");
        } catch (e) {
          toast("文件格式不对");
        }
      };
      fr.readAsText(file);
    } else if (a === "wipe") {
      if (!confirm("清空全部数据（含消息、信件、字卡）？此操作不可恢复")) return;
      Store.resetAll();
      location.reload();
    } else if (a === "sendLetter") {
      const t = $("#letterTitle").value.trim();
      const c = $("#letterContent").value.trim();
      if (!c) {
        toast("信的内容不能为空");
        return;
      }
      sendLetter(t || pickOne(DATA.LETTER_TITLES), c);
      letterCompose = false;
      letterTab = "out";
      renderLetterPanel();
    } else if (a === "sendLetterReply") {
      if (letterView) sendLetterReply(letterView.id);
      return;
    } else if (a === "letterBack") {
      letterView = null;
      renderLetterPanel();
    } else if (a === "letterTabOut" || a === "letterTabIn") {
      letterTab = a === "letterTabIn" ? "in" : "out";
      renderLetterPanel();
    } else if (a === "letterNew") {
      letterCompose = true;
      renderLetterPanel();
      setTimeout(() => {
        const t = $("#letterTitle");
        if (t) t.focus();
      }, 120);
    } else if (a === "letterComposeBack") {
      letterCompose = false;
      renderLetterPanel();
    } else if (a === "letterClose") {
      closeModal();
    } else if (a === "letterDel") {
      const id = act.dataset.id;
      const l = state.letters.filter(x => x.id === id)[0];
      if (!l) return;
      if (!confirm("删除这封信？相关的聊天卡片也会一起消失")) return;
      state.letters = state.letters.filter(x => x.id !== id);
      if (state.timers.letterReplies) delete state.timers.letterReplies[id];
      state.messages = state.messages.filter(m => !(m.kind === "letter" && m.letterId === id));
      if (letterView && letterView.id === id) letterView = null;
      persist();
      renderBadges();
      renderAll(true);
      renderLetterPanel();
      toast("已删除");
    } else if (a === "datesClose") {
      closeModal();
    } else if (a === "dateAdd") {
      dateForm = { id: null, title: "", date: "" };
      dateType = "anniv";
      renderDates();
    } else if (a === "dateBack") {
      dateForm = null;
      renderDates();
    } else if (a === "dateType") {
      dateType = act.dataset.dateType === "countdown" ? "countdown" : "anniv";
      renderDates();
    } else if (a === "dateSave") {
      saveDate();
    } else if (a === "dateDel") {
      const id = act.dataset.dateDel;
      const d = (state.dates || []).filter(x => x.id === id)[0];
      if (!d) return;
      if (!confirm("删除「" + d.title + "」？")) return;
      state.dates = state.dates.filter(x => x.id !== id);
      persist();
      renderDates();
      toast("已删除");
    } else if (a === "quizClose") {
      closeModal();
    } else if (a === "quizAdd") {
      quizForm = true;
      quizSettingsOpen = false;
      quizDraft = Object.assign({ question: "", options: ["", ""] }, quizDefaults());
      renderQuiz();
    } else if (a === "quizBack") {
      quizForm = null;
      quizSettingsOpen = false;
      quizDraft = null;
      renderQuiz();
    } else if (a === "quizSettings") {
      const vals = $$("#modalBody [data-qopt]").map(i => i.value);
      quizDraft = Object.assign({}, quizDraft, {
        question: ($("#quizQ") ? $("#quizQ").value : "").trim(),
        options: vals.length ? vals : quizDraft.options
      });
      quizSettingsOpen = true;
      renderQuiz();
    } else if (a === "quizSettingsBack") {
      quizSettingsOpen = false;
      renderQuiz();
    } else if (a === "quizSettingsSave") {
      const mnEl = $("#qsMin");
      const mxEl = $("#qsMax");
      const skEl = $("#qsSkip");
      const mn = clamp(Number(mnEl ? mnEl.value : quizDraft.replyMin) || 5, 0.1, 720);
      const mx = clamp(Math.max(mn, Number(mxEl ? mxEl.value : quizDraft.replyMax) || 720), 0.1, 720);
      const skip = clamp((skEl ? Number(skEl.value) : Math.round(quizDraft.skipChance * 100)) / 100, 0, 1);
      quizDraft = Object.assign({}, quizDraft, { replyMin: mn, replyMax: mx, skipChance: skip });
      quizSettingsOpen = false;
      renderQuiz();
      toast("问卷设置已保存");
    } else if (a === "quizOptAdd") {
      const inputs = $$("#modalBody [data-qopt]");
      const vals = inputs.map(i => i.value);
      if (vals.length >= 8) {
        toast("最多 8 个选项");
        return;
      }
      vals.push("");
      quizDraft = Object.assign({}, quizDraft, { question: ($("#quizQ") ? $("#quizQ").value : "").trim(), options: vals });
      renderQuiz();
    } else if (a === "quizOptDel") {
      const idx = Number(act.dataset.opt);
      const inputs = $$("#modalBody [data-qopt]");
      const vals = inputs.map(i => i.value);
      const q = ($("#quizQ") ? $("#quizQ").value : "").trim();
      if (vals.length <= 2) {
        toast("至少保留 2 个选项");
        return;
      }
      vals.splice(idx, 1);
      quizDraft = Object.assign({}, quizDraft, { question: q, options: vals });
      renderQuiz();
    } else if (a === "quizSave") {
      saveQuiz();
    } else if (a === "quizDel") {
      const id = act.dataset.quizDel;
      const q = (state.quizzes || []).filter(x => x.id === id)[0];
      if (!q) return;
      if (!confirm("删除这份问卷？")) return;
      state.quizzes = state.quizzes.filter(x => x.id !== id);
      if (state.timers.quizReplies) delete state.timers.quizReplies[id];
      persist();
      renderQuiz();
      toast("已删除");
    }
  }

  /* ===================== 开场 ===================== */

  function showOpening() {
    applyOpening();
    buildStarfield();
    if (!S().opening) {
      el.opening.hidden = true;
      showHome();
      return;
    }
    el.openingText.textContent = openingLine();
    el.openingSub.textContent = "给 " + state.peer.name + " 的字卡传讯 · " + fmtDate(Date.now());
    el.opening.hidden = false;
    el.openingEnter.onclick = ev => {
      ev.stopPropagation();
      enterOpening();
    };
    el.opening.onclick = () => enterOpening();
  }

  function enterOpening() {
    showHome();
    el.opening.classList.add("fade");
    setTimeout(() => {
      el.opening.hidden = true;
      el.opening.classList.remove("fade");
    }, 520);
    checkImportantToday(false);
  }

  function buildStarfield() {
    const sky = el.sky;
    if (!sky) return;
    let html = '<div class="neb n1"></div><div class="neb n2"></div><div class="shoot"></div>';
    const s = S();
    const density = clamp(Number(s.openingStars != null ? s.openingStars : 44), 0, 120);
    for (let i = 0; i < density; i++) {
      const size = (Math.random() * 20 + 5).toFixed(1);
      const left = (Math.random() * 100).toFixed(2);
      const top = (Math.random() * 100).toFixed(2);
      const dur = (Math.random() * 3.4 + 1.8).toFixed(2);
      const delay = (-Math.random() * 5).toFixed(2);
      const round = Math.random() < 0.22 ? " round" : "";
      html += '<i class="st' + round + '" style="--w:' + size + "px;left:" + left + "%;top:" + top + "%;--d:" + dur + "s;--t:" + delay + 's"></i>';
    }
    const dots = clamp(Math.round(density * 0.3), 0, 40);
    for (let i = 0; i < dots; i++) {
      const size = (Math.random() * 5 + 3).toFixed(1);
      html +=
        '<i class="dot" style="--w:' + size + 'px;left:' + (Math.random() * 100).toFixed(2) + "%;top:" + (Math.random() * 100).toFixed(2) +
        "%;--d:" + (Math.random() * 3.6 + 2.4).toFixed(2) + "s;--t:" + (-Math.random() * 5).toFixed(2) + 's"></i>';
    }
    const dust = clamp(Math.round(density * 0.18), 0, 24);
    for (let i = 0; i < dust; i++) {
      const size = (Math.random() * 3 + 1.5).toFixed(1);
      html +=
        '<i class="dust" style="--w:' + size + 'px;left:' + (Math.random() * 100).toFixed(2) + "%;top:" + (Math.random() * 100).toFixed(2) +
        "%;--d:" + (Math.random() * 14 + 14).toFixed(2) + "s;--t:" + (-Math.random() * 18).toFixed(2) + 's"></i>';
    }
    sky.innerHTML = html;
  }

  function applyOpening() {
    const s = S();
    const glow = s.openingGlow || "#e79bb4";
    const bg = s.openingBg || "#241a26";
    const star = s.openingStar || "#ffffff";
    const dot = s.openingDot || "#f0a6c0";
    el.opening.setAttribute("data-style", s.openingStyle || "orb");
    el.opening.setAttribute("data-sky", s.openingSky === false ? "off" : "on");
    const root = el.opening.style;
    root.setProperty("--op-glow", glow);
    root.setProperty("--op-glow-soft", hexA(glow, 0.55));
    root.setProperty("--op-glow-faint", hexA(glow, 0.18));
    root.setProperty("--op-bg", bg);
    root.setProperty("--op-bg-soft", hexA(bg, 0.92));
    root.setProperty("--op-text", s.openingText || "#f6e9ee");
    root.setProperty("--op-sub", hexA(s.openingText || "#f6e9ee", 0.62));
    root.setProperty("--op-star", star);
    root.setProperty("--op-dot", dot);
    root.setProperty("--op-dot-soft", hexA(dot, 0.5));
  }

  function init() {
    applyAppearance();
    bindEvents();
    bindAndroid();
    ensureSeedTimers();
    armAll();
    renderAll(true);
    showOpening();
    if (!S().opening) setTimeout(() => checkImportantToday(false), 900);
    setInterval(checkDayRollover, 30000);
    setInterval(backgroundTick, 1000);
    setInterval(() => {
      if (document.hidden || !el || !el.home || el.home.hidden || homeTab !== "contacts") return;
      $$("#homeBody .contact-row").forEach(row => {
        const conv = convById(row.dataset.conv);
        if (!conv) return;
        const node = row.querySelector(".link-days");
        if (node) node.textContent = linkDays(conv);
      });
    }, 20000);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) checkDayRollover();
    });
    if (!state.messages.length) {
      pushMsg({
        role: "ai",
        kind: "text",
        text: pickCards(randInt(1, 2)).join("")
      });
      state.unread = 0;
      state.lastReadTs = Date.now();
      persist();
      renderAll(true);
    }
    setTimeout(checkDayRollover, 1200);
  }

  function bindAndroid() {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => {
      const off = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      document.documentElement.style.setProperty("--kb", Math.min(off, Math.round(window.innerHeight * 0.5)) + "px");
      autoGrow();
    };
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    update();
  }

  init();
})();
