/* =========================================================
   MONE — sayt skripti
   1) Suhbat   2) Ovozli suhbat   3) Ro'yxatdan o'tish
   ========================================================= */

/* ---------- SOZLAMA ----------
   Haqiqiy AI ulash uchun o'z serveringiz manzilini yozing.
   Server { message: "..." } qabul qilib, { reply: "..." } qaytarishi kerak.
   Bo'sh qolsa, Mone ichki (oddiy) javoblardan foydalanadi. */
const API_URL = "";

const $ = (s) => document.querySelector(s);
const messages = $("#messages");
const chatForm = $("#chatForm");
const chatInput = $("#chatInput");
const orb = $("#orb");
const voiceBtn = $("#voiceBtn");
const voiceStatus = $("#voiceStatus");
const voiceHeard = $("#voiceHeard");
const speakToggle = $("#speakToggle");
const micMini = $("#micMini");
const voiceNote = $("#voiceNote");

/* =========================================================
   1) SUHBAT
   ========================================================= */
const history = [];

function addMsg(role, text) {
  const el = document.createElement("div");
  el.className = "msg " + role;
  el.textContent = text;
  messages.appendChild(el);
  messages.scrollTop = messages.scrollHeight;
  return el;
}

function showTyping() {
  const el = document.createElement("div");
  el.className = "msg bot typing";
  el.innerHTML = "<i></i><i></i><i></i>";
  messages.appendChild(el);
  messages.scrollTop = messages.scrollHeight;
  return el;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getReply(text) {
  if (API_URL) {
    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history }),
      });
      const data = await res.json();
      return data.reply || "Javob olinmadi.";
    } catch (e) {
      return "Serverga ulanib bo'lmadi. Keyinroq urinib ko'ring.";
    }
  }
  await sleep(500 + Math.random() * 600);
  return localReply(text);
}

/* Ichki (oddiy) javoblar — serversiz ishlaydi */
function localReply(raw) {
  const t = raw.toLowerCase().trim();
  const user = getCurrentUser();
  const name = user ? user.name : "";

  // Hisoblash
  const mathMatch = raw.replace(/,/g, ".").match(/[\d\s+\-*/().%^x×÷]{3,}/);
  if (mathMatch && /\d/.test(mathMatch[0]) && /[+\-*/%^x×÷]/.test(mathMatch[0])) {
    const expr = mathMatch[0].replace(/[x×]/g, "*").replace(/÷/g, "/").replace(/\^/g, "**");
    try {
      if (/^[\d\s+\-*/().%]+$/.test(expr.replace(/\*\*/g, "*"))) {
        const val = Function('"use strict"; return (' + expr + ")")();
        if (Number.isFinite(val)) return `${mathMatch[0].trim()} = ${+val.toFixed(8)}`;
      }
    } catch (e) { /* o'tkazib yuboramiz */ }
  }

  if (/^(salom|assalom|hey|hi|hello|qalay|alaykum)/.test(t))
    return `Salom${name ? ", " + name : ""}! 👋 Men Moneman. Sizga qanday yordam bera olaman?`;
  if (/(isming|isming nima|sen kim|kimsan|o'zingni tanishtir)/.test(t))
    return "Men Mone — sun'iy intellekt yordamchisiman. Savollarga javob beraman, hisoblayman va siz bilan ovoz orqali gaplashaman.";
  if (/(qalaysan|ahvol|yaxshimisan|nima gap)/.test(t))
    return "Zo'rman, rahmat! 😊 O'zingiz qalaysiz?";
  if (/(rahmat|tashakkur|raxmat)/.test(t))
    return "Arzimaydi! Yana savol bo'lsa, bemalol so'rang.";
  if (/(soat|vaqt)/.test(t))
    return "Hozir soat " + new Date().toLocaleTimeString("uz-UZ", { hour: "2-digit", minute: "2-digit" }) + ".";
  if (/(sana|bugun|qaysi kun)/.test(t))
    return "Bugun " + new Date().toLocaleDateString("uz-UZ", { weekday: "long", year: "numeric", month: "long", day: "numeric" }) + ".";
  if (/(hazil|kul)/.test(t)) {
    const jokes = [
      "Dasturchi nega ko'zoynak taqadi? Chunki u C# (see sharp) ko'ra olmaydi! 😄",
      "Kompyuter shifokorga bordi: «Menda virus bor». Shifokor: «Antivirus ichib ko'ring!» 😂",
      "Nega dasturchilar tabiatni yoqtirmaydi? Chunki u yerda juda ko'p bug bor! 🐛",
    ];
    return jokes[Math.floor(Math.random() * jokes.length)];
  }
  if (/(nima qila olasan|imkoniyat|yordam|nima qilasan)/.test(t))
    return "Men suhbatlashaman, misollarni hisoblayman (masalan: 25*4+10), vaqt va sanani aytaman, hazil aytaman va ovoz orqali gaplashaman. 🎙️";
  if (/(xayr|ko'rishguncha|hayr)/.test(t))
    return "Xayr! Yana ko'rishguncha. 👋";

  return "Hozir men oddiy (ichki) rejimda ishlayapman, shuning uchun bu savolga to'liq javob bera olmayman. 🤔 Salom, hisob-kitob, vaqt, sana yoki hazil so'rab ko'ring. Haqiqiy AI ulansa, har qanday savolga javob beraman.";
}

async function send(text, fromVoice = false) {
  text = text.trim();
  if (!text) return null;
  addMsg("user", text);
  history.push({ role: "user", content: text });
  $("#suggestions").hidden = true;

  const typing = showTyping();
  if (fromVoice) setOrb("thinking", "Mone o'ylayapti...");
  const reply = await getReply(text);
  typing.remove();
  addMsg("bot", reply);
  history.push({ role: "assistant", content: reply });
  return reply;
}

chatForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = chatInput.value;
  chatInput.value = "";
  const reply = await send(text);
  if (reply && speakToggle.checked && !voiceMode) speak(reply);
});

document.querySelectorAll("#suggestions button").forEach((b) =>
  b.addEventListener("click", async () => {
    const reply = await send(b.textContent);
    if (reply && speakToggle.checked) speak(reply);
  })
);

$("#clearBtn").addEventListener("click", () => {
  messages.innerHTML = "";
  history.length = 0;
  $("#suggestions").hidden = false;
  window.speechSynthesis && speechSynthesis.cancel();
  greet();
});

function greet() {
  const u = getCurrentUser();
  addMsg("bot", `Salom${u ? ", " + u.name : ""}! Men Moneman. Menga istalgan narsani yozing yoki pastdagi bo'limda ovoz bilan gaplashing. 🎙️`);
}

/* =========================================================
   2) OVOZLI SUHBAT
   ========================================================= */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let voiceMode = false;   // doimiy suhbat rejimi
let listening = false;
let speaking = false;

function setOrb(state, text) {
  orb.dataset.state = state;
  if (text) voiceStatus.textContent = text;
}

if (!SR) {
  voiceNote.textContent = "Brauzeringiz ovozni tanishni qo'llamaydi. Google Chrome yoki Edge'dan foydalaning.";
  voiceBtn.disabled = true;
  micMini.disabled = true;
} else {
  recognition = new SR();
  recognition.lang = "uz-UZ";
  recognition.interimResults = true;
  recognition.continuous = false;

  recognition.onstart = () => {
    listening = true;
    micMini.classList.add("on");
    if (voiceMode) setOrb("listening", "Eshitaman... gapiring");
  };

  recognition.onresult = async (e) => {
    let finalText = "", interim = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const tr = e.results[i][0].transcript;
      if (e.results[i].isFinal) finalText += tr; else interim += tr;
    }
    if (voiceMode) voiceHeard.textContent = "«" + (finalText || interim) + "»";
    else chatInput.value = finalText || interim;

    if (finalText) {
      if (voiceMode) {
        recognition.stop();
        const reply = await send(finalText, true);
        if (reply) speak(reply, true);
      } else {
        chatInput.value = "";
        const reply = await send(finalText);
        if (reply && speakToggle.checked) speak(reply);
      }
    }
  };

  recognition.onerror = (e) => {
    if (e.error === "not-allowed" || e.error === "service-not-allowed") {
      voiceNote.textContent = "Mikrofonga ruxsat berilmagan. Brauzer sozlamalaridan ruxsat bering.";
      stopVoiceMode();
    } else if (e.error === "no-speech" && voiceMode) {
      voiceHeard.textContent = "Ovoz eshitilmadi, qayta urinib ko'ring...";
    }
  };

  recognition.onend = () => {
    listening = false;
    micMini.classList.remove("on");
    // Doimiy rejimda, Mone gapirmayotgan va o'ylamayotgan bo'lsa — qayta eshitadi
    if (voiceMode && !speaking && orb.dataset.state !== "thinking") startListening();
  };
}

function startListening() {
  if (!recognition || listening) return;
  try { recognition.start(); } catch (e) { /* allaqachon ishlayapti */ }
}

/* Mone ovozi */
function pickVoice() {
  const voices = speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang.toLowerCase().startsWith("uz")) ||
    voices.find((v) => v.lang.toLowerCase().startsWith("tr")) ||
    voices.find((v) => v.lang.toLowerCase().startsWith("ru")) ||
    voices.find((v) => v.lang.toLowerCase().startsWith("en")) ||
    null
  );
}

function speak(text, inVoiceMode = false) {
  if (!("speechSynthesis" in window)) return;
  if (!speakToggle.checked && !inVoiceMode) return;
  speechSynthesis.cancel();
  const clean = text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "");
  const u = new SpeechSynthesisUtterance(clean);
  const v = pickVoice();
  if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = "uz-UZ"; }
  u.rate = 1;
  u.pitch = 1;
  u.onstart = () => {
    speaking = true;
    if (voiceMode) setOrb("speaking", "Mone gapiryapti...");
  };
  const done = () => {
    speaking = false;
    if (voiceMode) {
      setOrb("listening", "Eshitaman... gapiring");
      setTimeout(startListening, 250);
    }
  };
  u.onend = done;
  u.onerror = done;
  speechSynthesis.speak(u);
}

if ("speechSynthesis" in window) speechSynthesis.onvoiceschanged = () => {};

function startVoiceMode() {
  voiceMode = true;
  voiceBtn.textContent = "⏹ Gaplashishni tugatish";
  voiceHeard.textContent = "";
  setOrb("listening", "Eshitaman... gapiring");
  startListening();
}

function stopVoiceMode() {
  voiceMode = false;
  voiceBtn.textContent = "🎙️ Gaplashishni boshlash";
  setOrb("idle", "Gaplashishni boshlash uchun tugmani bosing");
  voiceHeard.textContent = "";
  try { recognition && recognition.abort(); } catch (e) {}
  window.speechSynthesis && speechSynthesis.cancel();
  speaking = false;
}

voiceBtn.addEventListener("click", () => (voiceMode ? stopVoiceMode() : startVoiceMode()));

// Yozish qatoridagi mikrofon: ovozni matnga aylantiradi
micMini.addEventListener("click", () => {
  if (voiceMode) return;
  if (listening) recognition.stop(); else startListening();
});

/* =========================================================
   3) RO'YXATDAN O'TISH (brauzer ichida, localStorage)
   Eslatma: bu demo. Haqiqiy sayt uchun server va baza kerak.
   ========================================================= */
const modal = $("#authModal");
const authBtn = $("#authBtn");
const userBadge = $("#userBadge");
const USERS_KEY = "mone_users";
const SESSION_KEY = "mone_session";

const loadUsers = () => { try { return JSON.parse(localStorage.getItem(USERS_KEY)) || {}; } catch (e) { return {}; } };
const saveUsers = (u) => localStorage.setItem(USERS_KEY, JSON.stringify(u));

async function hash(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function getCurrentUser() {
  try {
    const email = localStorage.getItem(SESSION_KEY);
    const users = loadUsers();
    return email && users[email] ? { email, name: users[email].name } : null;
  } catch (e) { return null; }
}

function refreshAuthUI() {
  const u = getCurrentUser();
  if (u) {
    userBadge.hidden = false;
    userBadge.textContent = "👤 " + u.name;
    authBtn.textContent = "Chiqish";
  } else {
    userBadge.hidden = true;
    authBtn.textContent = "Ro'yxatdan o'tish";
  }
}

function openModal() { modal.hidden = false; }
function closeModal() { modal.hidden = true; }

authBtn.addEventListener("click", () => {
  if (getCurrentUser()) {
    localStorage.removeItem(SESSION_KEY);
    refreshAuthUI();
    addMsg("bot", "Hisobdan chiqdingiz. Yana kutamiz! 👋");
  } else openModal();
});
document.querySelectorAll("[data-open-auth]").forEach((b) => b.addEventListener("click", openModal));
$("#closeAuth").addEventListener("click", closeModal);
modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

document.querySelectorAll(".tab").forEach((tab) =>
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t === tab));
    $("#registerForm").hidden = tab.dataset.tab !== "register";
    $("#loginForm").hidden = tab.dataset.tab !== "login";
  })
);

const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);

function setMsg(el, text, ok) {
  el.textContent = text;
  el.className = "form-msg " + (ok ? "ok" : "error");
}

$("#registerForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = $("#regName").value.trim();
  const email = $("#regEmail").value.trim().toLowerCase();
  const pass = $("#regPass").value;
  const msg = $("#regMsg");

  if (name.length < 2) return setMsg(msg, "Ismingizni kiriting.", false);
  if (!emailOk(email)) return setMsg(msg, "Email manzili noto'g'ri.", false);
  if (pass.length < 6) return setMsg(msg, "Parol kamida 6 ta belgidan iborat bo'lsin.", false);

  const users = loadUsers();
  if (users[email]) return setMsg(msg, "Bu email allaqachon ro'yxatdan o'tgan. «Kirish» bo'limiga o'ting.", false);

  users[email] = { name, pass: await hash(pass), created: Date.now() };
  saveUsers(users);
  localStorage.setItem(SESSION_KEY, email);
  setMsg(msg, "Hisob yaratildi! ✅", true);
  setTimeout(() => {
    closeModal();
    e.target.reset();
    msg.textContent = "";
    refreshAuthUI();
    addMsg("bot", `Xush kelibsiz, ${name}! 🎉 Ro'yxatdan muvaffaqiyatli o'tdingiz.`);
  }, 700);
});

$("#loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = $("#logEmail").value.trim().toLowerCase();
  const pass = $("#logPass").value;
  const msg = $("#logMsg");
  const users = loadUsers();

  if (!emailOk(email)) return setMsg(msg, "Email manzili noto'g'ri.", false);
  if (!users[email] || users[email].pass !== (await hash(pass)))
    return setMsg(msg, "Email yoki parol noto'g'ri.", false);

  localStorage.setItem(SESSION_KEY, email);
  setMsg(msg, "Kirdingiz! ✅", true);
  setTimeout(() => {
    closeModal();
    e.target.reset();
    msg.textContent = "";
    refreshAuthUI();
    addMsg("bot", `Qaytganingizdan xursandmiz, ${users[email].name}! 🙌`);
  }, 600);
});

/* Boshlash */
refreshAuthUI();
greet();
