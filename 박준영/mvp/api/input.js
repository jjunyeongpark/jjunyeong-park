// admin.html 직접 입력 값 저장 (노출 채널별 조회수 · 방문 · 행동)
import { save, isAdmin } from './_blob.js';

const KEYS = ['daangn', 'band', 'blog', 'visit', 'act'];

export default async function handler(req, res) {
  if (!isAdmin(req)) return res.status(401).json({ ok: false });
  if (req.method !== 'POST') return res.status(405).end();
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
  const clean = {};
  for (const k of KEYS) {
    const v = b?.[k];
    if (Number.isFinite(v) && v >= 0 && v < 1e7) clean[k] = Math.floor(v);
  }
  await save('in', [JSON.stringify(clean)]);
  res.status(200).json({ ok: true, input: clean });
}
