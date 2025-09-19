// server.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const QRCode = require('qrcode');

const app = express();
// 如果後面在 Render 或其他 proxy 下，讓 express 正確回傳 https 協定
app.set('trust proxy', true);

const server = http.createServer(app);
const io = new Server(server);

// 計數資料（範例用記憶體）
let counter = 0;

// helper: 決定 QR 指向哪裡（優先用環境變數 BASE_URL）
function baseUrl(req) {
  if (process.env.BASE_URL) return process.env.BASE_URL.replace(/\/+$/,'');
  // req.protocol 在 trust proxy = true 時會考慮 X-Forwarded-Proto
  return `${req.protocol}://${req.get('host')}`;
}

// 首頁：產生 QRCode（指向 /vote）並顯示即時數字
app.get('/', async (req, res) => {
  const url = `${baseUrl(req)}/vote`;
  const qr = await QRCode.toDataURL(url);
  res.send(`<!doctype html>
  <html>
    <head><meta charset="utf-8"><title>QRCode 即時互動</title></head>
    <body>
      <h1>掃描 QRCode 互動</h1>
      <img src="${qr}" alt="qrcode" />
      <h2>目前點擊數：<span id="count">${counter}</span></h2>

      <script src="/socket.io/socket.io.js"></script>
      <script>
        const socket = io();
        // 同步初始數量（server 也會廣播，但保持保險）
        socket.on('update', (c) => document.getElementById('count').innerText = c);
      </script>
    </body>
  </html>`);
});

// 手機端 /vote（掃描後的頁面）
app.get('/vote', (req, res) => {
  res.send(`<!doctype html>
  <html>
    <head><meta charset="utf-8"><title>投票</title></head>
    <body>
      <h1>按下按鈕送出</h1>
      <button id="btn">投票</button>
      <script src="/socket.io/socket.io.js"></script>
      <script>
        const socket = io();
        document.getElementById('btn').addEventListener('click', () => {
          socket.emit('vote');
          // 給使用者即時回饋
          alert('投票送出！');
        });
        // 若發生斷線，Socket.IO 會自動嘗試重連
        socket.on('connect_error', (e) => console.error('connect_error', e));
      </script>
    </body>
  </html>`);
});

// Socket.IO 處理
io.on('connection', (socket) => {
  // 新連線時把當前數字發給對方（保險）
  socket.emit('update', counter);
  socket.on('vote', () => {
    counter++;
    io.emit('update', counter); // 廣播給所有瀏覽器
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log('Server listening on port', PORT);
});
