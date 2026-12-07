// v1.html이 보내는 기록: 방문(visit) · 식당 누름(tap)
import { save } from './_blob.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
  const type = b?.type, vid = String(b?.vid || ''), label = String(b?.label || '').slice(0, 40);
  if (!['visit', 'tap'].includes(type) || !/^[a-z0-9]{4,16}$/.test(vid)) return res.status(400).json({ ok: false });
  await save('ev', [type, vid, label]);
  res.status(204).end();
}
