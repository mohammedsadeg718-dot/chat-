const socket = io();

const body = document.body;
const messagesEl = document.getElementById("messages");
const statusLabel = document.getElementById("statusLabel");
const input = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const skipBtn = document.getElementById("skipBtn");
const typingIndicator = document.getElementById("typingIndicator");

let typingTimeout = null;

function setState(state) {
  body.dataset.state = state;
  const root = document.documentElement;
  const map = {
    searching: { color: "#e8a33d", label: "در حال جستجو…" },
    connected: { color: "#35d48a", label: "متصل" },
    left: { color: "#e4574a", label: "قطع شد" },
  };
  const conf = map[state];
  document.querySelector(":root").style.setProperty("--state-color", conf.color);
  statusLabel.textContent = conf.label;
}

function addSystemLine(text) {
  const el = document.createElement("div");
  el.className = "system-line";
  el.textContent = text;
  messagesEl.appendChild(el);
  scrollDown();
}

function addBubble(text, who) {
  const el = document.createElement("div");
  el.className = `bubble ${who}`;
  el.textContent = text;
  messagesEl.appendChild(el);
  scrollDown();
}

function scrollDown() {
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function clearMessages() {
  messagesEl.innerHTML = "";
}

function setComposerEnabled(enabled) {
  input.disabled = !enabled;
  sendBtn.disabled = !enabled;
  if (enabled) input.focus();
}

socket.on("searching", () => {
  setState("searching");
  clearMessages();
  addSystemLine("در حال پیدا کردن یک غریبه برای گفتگو…");
  setComposerEnabled(false);
});

socket.on("matched", () => {
  setState("connected");
  clearMessages();
  addSystemLine("یک غریبه پیدا شد. سلام کن 👋");
  setComposerEnabled(true);
});

socket.on("message", (text) => {
  addBubble(text, "them");
  typingIndicator.textContent = "";
});

socket.on("typing", (isTyping) => {
  typingIndicator.textContent = isTyping ? "غریبه در حال تایپ کردن است…" : "";
});

socket.on("partner-left", () => {
  setState("left");
  addSystemLine("طرف مقابل چت را ترک کرد.");
  setComposerEnabled(false);
  typingIndicator.textContent = "";
});

function sendMessage() {
  const text = input.value.trim();
  if (!text) return;
  socket.emit("message", text);
  addBubble(text, "me");
  input.value = "";
  socket.emit("typing", false);
}

sendBtn.addEventListener("click", sendMessage);

input.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    sendMessage();
  }
});

input.addEventListener("input", () => {
  socket.emit("typing", true);
  clearTimeout(typingTimeout);
  typingTimeout = setTimeout(() => socket.emit("typing", false), 1200);
});

skipBtn.addEventListener("click", () => {
  socket.emit("next");
  setState("searching");
  clearMessages();
  addSystemLine("در حال پیدا کردن یک غریبه جدید…");
  setComposerEnabled(false);
});
