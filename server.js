// server.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const QRCode = require('qrcode');

const app = express();
app.set('trust proxy', true);

const server = http.createServer(app);
const io = new Server(server);

let counter = 0;

function baseUrl(req) {
  if (process.env.BASE_URL) return process.env.BASE_URL.replace(/\/+$/,'');
  return `${req.protocol}://${req.get('host')}`;
}

// 首頁
app.get('/', async (req, res) => {
  const url = `${baseUrl(req)}/vote`;
  const qr = await QRCode.toDataURL(url);
  res.send(`<!doctype html>
  <html>
    <head>
      <meta charset="utf-8">
      <title>QRCode 即時互動</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          background: #f4f6f9;
          color: #333;
          text-align: center;
          margin: 0;
          padding: 2rem;
        }
        h1 { color: #2c3e50; }
        img {
          margin: 1.5rem auto;
          display: block;
          border: 8px solid #fff;
          border-radius: 16px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }
        #count {
          font-size: 2.5rem;
          font-weight: bold;
          color: #27ae60;
        }
        .card {
          background: #fff;
          border-radius: 12px;
          padding: 2rem;
          display: inline-block;
          box-shadow: 0 4px 16px rgba(0,0,0,0.1);
        }
      </style>
    </head>
    <body>
      <div class="card">
        <h1>掃描 QRCode 互動</h1>
        <img src="${qr}" alt="qrcode" />
        <h2>目前點擊數：<span id="count">${counter}</span></h2>
      </div>

      <script src="/socket.io/socket.io.js"></script>
      <script>
        const socket = io();
        socket.on('update', (c) => {
          const countEl = document.getElementById('count');
          // 數字動畫效果
          countEl.style.transform = 'scale(1.3)';
          countEl.innerText = c;
          setTimeout(() => countEl.style.transform = 'scale(1)', 150);
        });
      </script>
    </body>
  </html>`);
});

// 投票頁面
app.get('/vote', (req, res) => {
  res.send(`<!doctype html>
  <html>
    <head>
      <meta charset="utf-8">
      <title>投票</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          background: #ecf0f1;
          display: flex;
          justify-content: center;
          align-items: center;
          height: 100vh;
          margin: 0;
        }
        .container {
          background: #fff;
          padding: 2rem;
          border-radius: 16px;
          box-shadow: 0 4px 16px rgba(0,0,0,0.1);
          text-align: center;
          position: relative;
        }
        h1 {
          margin-bottom: 2rem;
          color: #2c3e50;
        }
        button {
          font-size: 1.5rem;
          padding: 1rem 2rem;
          border: none;
          border-radius: 12px;
          background: #3498db;
          color: #fff;
          cursor: pointer;
          transition: background 0.2s;
          position: relative;
          overflow: hidden;
        }
        button:hover { background: #2980b9; }

        /* Toast 提示 */
        #toast {
          visibility: hidden;
          min-width: 200px;
          background-color: #27ae60;
          color: #fff;
          text-align: center;
          border-radius: 8px;
          padding: 1rem;
          position: fixed;
          bottom: 30px;
          left: 50%;
          transform: translateX(-50%);
          font-size: 1rem;
          box-shadow: 0 4px 12px rgba(0,0,0,0.2);
          opacity: 0;
          transition: opacity 0.4s, bottom 0.4s;
        }
        #toast.show {
          visibility: visible;
          opacity: 1;
          bottom: 50px;
        }

        /* +1 動畫 */
        .plus-one {
          position: absolute;
          font-size: 1.2rem;
          color: #e74c3c;
          font-weight: bold;
          animation: rise 1s forwards;
          pointer-events: none;
        }
        @keyframes rise {
          0% { opacity: 1; transform: translateY(0); }
          100% { opacity: 0; transform: translateY(-50px); }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>按下按鈕送出</h1>
        <button id="btn">投票</button>
      </div>

      <div id="toast">投票送出！</div>

      <script src="/socket.io/socket.io.js"></script>
      <script>
        const socket = io();
        const btn = document.getElementById('btn');
        const toast = document.getElementById('toast');

        btn.addEventListener('click', (e) => {
          socket.emit('vote');
          showToast();
          showPlusOne(e);
        });

        function showToast() {
          toast.classList.add('show');
          setTimeout(() => toast.classList.remove('show'), 1500);
        }

        function showPlusOne(e) {
          const plus = document.createElement('div');
          plus.textContent = '+1';
          plus.className = 'plus-one';
          const rect = btn.getBoundingClientRect();
          plus.style.left = (rect.width / 2 - 10) + 'px';
          plus.style.top = '-10px';
          btn.appendChild(plus);
          setTimeout(() => plus.remove(), 1000);
        }
      </script>
    </body>
  </html>`);
});

// Socket.IO
io.on('connection', (socket) => {
  socket.emit('update', counter);
  socket.on('vote', () => {
    counter++;
    io.emit('update', counter);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('Server listening on port', PORT));
