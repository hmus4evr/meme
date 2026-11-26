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
//  الأغنية (Harvey — Her's) + لوحة الكلمات
// ============================================================
const SONG_URL = "Harvey.mp3";
const SONG_START_AT = 57; // ثانية بداية الجزء المشهور (الكورس) — عدّلها لو عايز مكان تاني

const audio = new Audio(SONG_URL);
audio.preload = "metadata";

const musicBtn = $("musicBtn");
const lyricsBtn = $("lyricsBtn");
const lyricsPanel = $("lyricsPanel");
const lyricsClose = $("lyricsClose");

let firstPlay = true;

function jumpToFamous() {
  try { audio.currentTime = SONG_START_AT; } catch (e) {}
}

function setMusicButton(on) {
  musicBtn.classList.toggle("playing", on);
  musicBtn.textContent = on ? "⏸️" : "🎵";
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

audio.addEventListener("play", () => setMusicButton(true));
audio.addEventListener("pause", () => setMusicButton(false));

function toggleLyrics() {
  const open = lyricsPanel.classList.toggle("open");
  lyricsPanel.setAttribute("aria-hidden", String(!open));
}
lyricsBtn.addEventListener("click", toggleLyrics);
lyricsClose.addEventListener("click", toggleLyrics);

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
