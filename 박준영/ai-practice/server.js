// 내 컴퓨터에서 확인용 서버: node server.js → http://localhost:3030
// .env.local을 읽고, / 는 index.html, /api/ask 는 api/ask.js로 보냅니다.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import handler from './api/ask.js';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const port = process.env.PORT || 3030;

http.createServer(async (req, res) => {
  if (req.url === '/api/ask') {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    req.body = raw;
    return handler(req, res);
  }
  if (req.url === '/' || req.url === '/index.html') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.end(await readFile('index.html'));
  }
  res.statusCode = 404;
  res.end('Not found');
}).listen(port, () => console.log(`http://localhost:${port}`));
