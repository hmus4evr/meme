"use strict";

// ============================================================
//  الإعدادات: كلمات السر + تواريخ الميلاد
//  (تقدر تغيّرها من هنا لو حبيت)
// ============================================================
const PASSWORDS = ["احب ميمي", "اعشق ميمي", "23/6/2011", "2/9/2011", "كيف افسي"];
const BIRTHDAYS = ["2011-09-02", "2011-06-23"]; // حمزة ثم ميمي (صيغة YYYY-MM-DD)

// ============================================================
//  دوال تطبيع النصوص (عشان تقبل صيغ مختلفة للتاريخ والأرقام)
// ============================================================
const AR_DIGITS = {"٠":"0","١":"1","٢":"2","٣":"3","٤":"4","٥":"5","٦":"6","٧":"7","٨":"8","٩":"9"};

function norm(s) {
  return String(s == null ? "" : s)
    .replace(/[٠-٩]/g, d => AR_DIGITS[d])
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[.\-]/g, "/");
}

function normDate(s) {
  const t = norm(s);
  const parts = t.split("/").filter(Boolean).map(p => String(parseInt(p, 10)));
  return parts.length === 3 ? parts.join("/") : t;
}

const PASS_SET = new Set(PASSWORDS.map(normDate));
const BDAY_SET = new Set(BIRTHDAYS);

// ============================================================
//  عناصر الصفحة
// ============================================================
const $ = id => document.getElementById(id);
const SCREENS = ["loginScreen", "forgotScreen", "identityScreen", "chatScreen", "setupNotice"];

function show(id) {
  SCREENS.forEach(s => $(s).classList.toggle("hidden", s !== id));
}

// ============================================================
//  الحالة (الهوية محفوظة في جلسة المتصفح)
// ============================================================
const STORAGE_KEY = "chatna_identity";
let currentName = sessionStorage.getItem(STORAGE_KEY) || null;

// ============================================================
//  Firebase
// ============================================================
let db = null;
let messagesRef = null;

function isConfigured() {
  const c = window.FIREBASE_CONFIG || {};
  return !!(c.apiKey && !/PASTE_|YOUR_PROJECT/i.test(c.apiKey) &&
            c.projectId && !/YOUR_PROJECT/i.test(c.projectId));
}

function initFirebase() {
  try {
    firebase.initializeApp(window.FIREBASE_CONFIG);
    db = firebase.database();
    messagesRef = db.ref("messages");
    listenMessages();
    return true;
  } catch (e) {
    console.error("خطأ في إعداد Firebase:", e);
    return false;
  }
}

// ============================================================
//  عرض الرسائل
// ============================================================
const messagesEl = $("messages");

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function formatTime(t) {
  if (!t) return "";
  try {
    return new Date(t).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
  } catch (e) {
    return "";
  }
}

function addMessage(msg) {
  const el = document.createElement("div");
  el.className = "msg " + (msg.name === currentName ? "me" : "them");
  el.innerHTML =
    '<div class="bubble">' +
      '<span class="mname">' + esc(msg.name) + '</span>' +
      '<span class="mtext">' + esc(msg.text) + '</span>' +
      '<span class="mtime">' + formatTime(msg.time) + '</span>' +
    '</div>';
  messagesEl.appendChild(el);
  scrollBottom();
}

function scrollBottom() {
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function listenMessages() {
  messagesEl.innerHTML = "";
  messagesRef.orderByChild("time").limitToLast(200).on("child_added", snap => {
    addMessage(snap.val());
  });
}

// ============================================================
//  الحضور (متصل / غير متصل)
// ============================================================
const hamzaStatus = $("hamzaStatus");
const mimiStatus = $("mimiStatus");

function setPresence() {
  if (!db) return;
  const myRef = db.ref("presence").child(currentName);
  myRef.onDisconnect().remove();
  myRef.set(true);

  db.ref("presence").on("value", snap => {
    const v = snap.val() || {};
    setStatus(hamzaStatus, v["حمزة"] === true, "حمزة");
    setStatus(mimiStatus, v["ميمي"] === true, "ميمي");
  });
}

function setStatus(el, on, name) {
  el.className = "pstatus " + (on ? "on" : "off");
  el.querySelector(".ptxt").textContent = name + (on ? " متصل" : " غير متصل");
}

// ============================================================
//  التنقل
// ============================================================
function goLogin() { show("loginScreen"); }

function goChat() {
  show("chatScreen");
  setPresence();
  scrollBottom();
}

function chooseName(name) {
  currentName = name;
  sessionStorage.setItem(STORAGE_KEY, name);
  $("chatTitle").textContent = "شات حمزة 💞 ميمي";
  $("youLabel").textContent = "أنت: " + name;
  goChat();
}

function logout() {
  if (db && currentName) {
    db.ref("presence").child(currentName).remove();
  }
  currentName = null;
  sessionStorage.removeItem(STORAGE_KEY);
  goLogin();
}

// ============================================================
//  الأحداث
// ============================================================
// دخول بكلمة السر
$("loginForm").addEventListener("submit", e => {
  e.preventDefault();
  const val = $("passwordInput").value;
  $("loginError").textContent = "";
  if (PASS_SET.has(normDate(val))) {
    $("passwordInput").value = "";
    show("identityScreen");
  } else {
    $("loginError").textContent = "كلمة السر غلط، جربي تاني 💔";
    $("passwordInput").value = "";
    $("passwordInput").focus();
  }
});

// إظهار / إخفاء كلمة السر
$("togglePass").addEventListener("click", () => {
  const inp = $("passwordInput");
  const showing = inp.type === "password";
  inp.type = showing ? "text" : "password";
  $("togglePass").textContent = showing ? "🙈" : "👁️";
});

// نسيت كلمة السر
$("forgotLink").addEventListener("click", () => show("forgotScreen"));
$("backToLogin").addEventListener("click", goLogin);

$("forgotForm").addEventListener("submit", e => {
  e.preventDefault();
  const h = $("hamzaBday").value;
  const m = $("mimiBday").value;
  $("forgotError").textContent = "";

  const ok = BDAY_SET.has(h) && BDAY_SET.has(m) && h !== m;
  if (ok) {
    $("hamzaBday").value = "";
    $("mimiBday").value = "";
    show("identityScreen");
  } else {
    $("forgotError").textContent = "التواريخ مش صح، راجعيهم تاني 💔";
  }
});

// اختيار الاسم
$("pickHamza").addEventListener("click", () => chooseName("حمزة"));
$("pickMimi").addEventListener("click", () => chooseName("ميمي"));

// خروج
$("logoutBtn").addEventListener("click", logout);
$("logoutFromIdentity").addEventListener("click", logout);

// إرسال رسالة
$("chatForm").addEventListener("submit", e => {
  e.preventDefault();
  const inp = $("messageInput");
  const text = inp.value.trim();
  if (!text || !messagesRef) return;
  messagesRef.push({
    name: currentName,
    text: text,
    time: firebase.database.ServerValue.TIMESTAMP
  });
  inp.value = "";
  inp.focus();
});

// أزرار الإيموجي السريعة
document.querySelectorAll(".emoji-btn").forEach(b => {
  b.addEventListener("click", () => {
    $("messageInput").value += b.textContent.trim();
    $("messageInput").focus();
  });
});

// ============================================================
//  خلفية القلوب
// ============================================================
function makeHearts() {
  const c = $("heartsBg");
  const list = ["💗", "💕", "💖", "❤️", "💘", "💞", "💝"];
  for (let i = 0; i < 18; i++) {
    const s = document.createElement("span");
    s.className = "heart";
    s.textContent = list[i % list.length];
    s.style.left = (Math.random() * 100).toFixed(2) + "vw";
    s.style.fontSize = (13 + Math.random() * 24).toFixed(0) + "px";
    s.style.animationDuration = (8 + Math.random() * 12).toFixed(1) + "s";
    s.style.animationDelay = (Math.random() * 12).toFixed(1) + "s";
    c.appendChild(s);
  }
}

// ============================================================
//  الأغنية (Harvey — Her's) + كلمات متحركة متزامنة
// ============================================================
const SONG_URL = "Harvey.mp3";
const SONG_START_AT = 57.82; // ثانية بداية الجزء المشهور (الكورس)

// كلمات الأغنية مع توقيت كل سطر بالثواني (متزامنة مع الأغنية)
const LYRICS = [
  { t: 31.84, text: "Some people think I'm acting worse for wear" },
  { t: 35.18, text: "Suffice to say this is a quaint affair" },
  { t: 38.24, text: "But no one really knows me like Harvey" },
  { t: 41.61, text: "And once you've met him I'm sure you'll agree" },
  { t: 45.07, text: "(Yeah I get it)" },
  { t: 46.72, text: "(You wanna know)" },
  { t: 48.42, text: "(Who he is)" },
  { t: 50.14, text: "(Where we go)" },
  { t: 51.86, text: "(Yeah I get it)" },
  { t: 53.47, text: "(You wanna see)" },
  { t: 55.29, text: "(What it is)" },
  { t: 56.88, text: "(Him and me)" },
  { t: 57.82, text: "Harvey" },
  { t: 59.32, text: "Nobody knows what I see" },
  { t: 62.68, text: "Nobody knows I'm waiting" },
  { t: 65.98, text: "Waiting for you to call" },
  { t: 71.10, text: "Harvey" },
  { t: 72.80, text: "Nobody knows what I see" },
  { t: 76.16, text: "Everyone thinks I'm crazy" },
  { t: 79.53, text: "Crazy for you, oh boy" },
  { t: 85.36, text: "Barked at the moon amid an empty street" },
  { t: 88.82, text: "We felt the remnants of the evening heat" },
  { t: 92.25, text: "Said Harvey let me be the one to say" },
  { t: 95.65, text: "I wouldn't dream this any other way" },
  { t: 99.08, text: "(Yeah I get it)" },
  { t: 100.77, text: "(You wanna know)" },
  { t: 102.66, text: "(Who he is)" },
  { t: 104.27, text: "(Where we go)" },
  { t: 106.06, text: "(Yeah I get it)" },
  { t: 107.72, text: "(You wanna see)" },
  { t: 109.31, text: "(What it is)" },
  { t: 110.95, text: "(Him and me)" },
  { t: 111.84, text: "Harvey" },
  { t: 113.38, text: "Nobody knows what I see" },
  { t: 116.55, text: "Nobody knows I'm waiting" },
  { t: 120.09, text: "Waiting for you to call" },
  { t: 125.12, text: "Harvey" },
  { t: 126.98, text: "Nobody knows what I see" },
  { t: 130.14, text: "Everyone thinks I'm crazy" },
  { t: 133.68, text: "Crazy for you, oh boy" },
  { t: 152.55, text: "Harvey" },
  { t: 154.13, text: "Nobody knows what I see" },
  { t: 157.37, text: "Everyone thinks I'm crazy" },
  { t: 160.68, text: "Crazy for you, oh boy" },
  { t: 165.85, text: "Harvey" },
  { t: 167.56, text: "Nobody knows what I see" },
  { t: 170.86, text: "Nobody knows I'm waiting" },
  { t: 174.25, text: "Waiting for you to call" },
  { t: 179.36, text: "Harvey" },
  { t: 181.02, text: "Nobody knows what I see" },
  { t: 184.29, text: "Everyone thinks I'm crazy" },
  { t: 187.63, text: "Crazy for you, oh boy" }
];

const audio = new Audio(SONG_URL);
audio.preload = "metadata";

const musicBtn = $("musicBtn");
const overlay = $("lyricsOverlay");
const lyricCur = $("lyricCur");
const lyricNext = $("lyricNext");

let firstPlay = true;
let curIdx = -1;

function jumpToFamous() {
  try { audio.currentTime = SONG_START_AT; } catch (e) {}
}

function setMusicButton(on) {
  musicBtn.classList.toggle("playing", on);
  musicBtn.textContent = on ? "⏸️" : "🎵";
}

function showOverlay(show) {
  overlay.classList.toggle("visible", show);
  overlay.setAttribute("aria-hidden", String(!show));
}

function lyricIndexAt(time) {
  let idx = -1;
  for (let i = 0; i < LYRICS.length; i++) {
    if (time >= LYRICS[i].t) idx = i; else break;
  }
  return idx;
}

function updateLyrics() {
  const idx = lyricIndexAt(audio.currentTime);
  if (idx === curIdx) return;
  curIdx = idx;
  if (idx < 0) {
    lyricCur.textContent = "";
    lyricNext.textContent = "";
    return;
  }
  lyricCur.textContent = LYRICS[idx].text;
  lyricNext.textContent = (idx + 1 < LYRICS.length) ? LYRICS[idx + 1].text : "";
  // إعادة تشغيل الأنيميشن
  lyricCur.classList.remove("animate");
  void lyricCur.offsetWidth;
  lyricCur.classList.add("animate");
}

musicBtn.addEventListener("click", () => {
  if (!audio.paused) {
    audio.pause();
    return;
  }
  if (firstPlay) {
    firstPlay = false;
    if (audio.readyState >= 1) {
      jumpToFamous();
    } else {
      audio.addEventListener("loadedmetadata", jumpToFamous, { once: true });
    }
  }
  audio.play().catch(() => {});
});

audio.addEventListener("play", () => {
  setMusicButton(true);
  showOverlay(true);
  updateLyrics();
});

audio.addEventListener("pause", () => {
  setMusicButton(false);
  showOverlay(false);
});

audio.addEventListener("timeupdate", updateLyrics);

audio.addEventListener("ended", () => {
  setMusicButton(false);
  showOverlay(false);
});

// ============================================================
//  البدء
// ============================================================
makeHearts();

if (!isConfigured()) {
  show("setupNotice");
} else if (!initFirebase()) {
  show("setupNotice");
} else if (currentName) {
  $("chatTitle").textContent = "شات حمزة 💞 ميمي";
  $("youLabel").textContent = "أنت: " + currentName;
  goChat();
} else {
  goLogin();
}
