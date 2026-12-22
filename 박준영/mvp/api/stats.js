// admin.html이 읽는 값: 기록 전체 + 마지막으로 저장한 직접 입력 값
import { readAll, isAdmin } from './_blob.js';

export default async function handler(req, res) {
  if (!isAdmin(req)) return res.status(401).json({ ok: false });
  const [ev, inp, go] = await Promise.all([readAll('ev'), readAll('in'), readAll('go')]);
  const log = ev.map(e => ({ t: e.t, type: e.parts[0], vid: e.parts[1], ...(e.parts[0] === 'visit' ? { ch: e.parts[2] } : { store: e.parts[2] }) }));
  let input = {};
  if (inp.length) { try { input = JSON.parse(inp[inp.length - 1].parts[0]); } catch {} }
  res.setHeader('Cache-Control', 'no-store');
  const team = go.map(e => ({ t: e.t, ch: e.parts[0] }));
  res.status(200).json({ log, input, team });
}
