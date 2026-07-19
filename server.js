const express = require("express");
const http = require("http");
const path = require("path");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, "public")));

// یک نفر که منتظر پیدا شدن یک هم‌صحبت است (یا null)
let waiting = null;

function pairUp(socket) {
  if (waiting && waiting.connected && waiting !== socket) {
    const partner = waiting;
    waiting = null;

    socket.partner = partner;
    partner.partner = socket;

    socket.emit("matched");
    partner.emit("matched");
  } else {
    waiting = socket;
    socket.emit("searching");
  }
}

function disconnectPartner(socket) {
  const partner = socket.partner;
  if (partner) {
    partner.emit("partner-left");
    partner.partner = null;
  }
  socket.partner = null;
}

io.on("connection", (socket) => {
  pairUp(socket);

  socket.on("message", (text) => {
    if (typeof text !== "string") return;
    const clean = text.slice(0, 2000); // جلوگیری از پیام‌های بیش‌ازحد بزرگ
    if (socket.partner && socket.partner.connected) {
      socket.partner.emit("message", clean);
    }
  });

  socket.on("typing", (isTyping) => {
    if (socket.partner && socket.partner.connected) {
      socket.partner.emit("typing", !!isTyping);
    }
  });

  socket.on("next", () => {
    disconnectPartner(socket);
    if (waiting === socket) waiting = null;
    pairUp(socket);
  });

  socket.on("disconnect", () => {
    if (waiting === socket) waiting = null;
    disconnectPartner(socket);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`سرور روی پورت ${PORT} در حال اجراست`);
});
