// 기록 저장: Vercel Blob(비공개 저장소 omi-mvp-log). 내용은 비우고 파일 이름에 기록을 담아, 목록만 읽어 셉니다.
import { put, list } from '@vercel/blob';

const b64 = s => Buffer.from(String(s), 'utf8').toString('base64url');
const unb64 = s => Buffer.from(s, 'base64url').toString('utf8');

export async function save(prefix, parts) {
  const name = `${prefix}/${Date.now()}~${parts.map(b64).join('~')}~${Math.random().toString(36).slice(2, 8)}.txt`;
  await put(name, '1', { access: 'private', addRandomSuffix: false, contentType: 'text/plain' });
}

export async function readAll(prefix) {
  const out = [];
  let cursor;
  do {
    const r = await list({ prefix: prefix + '/', limit: 1000, cursor });
    for (const b of r.blobs) {
      const [ts, ...rest] = b.pathname.slice(prefix.length + 1).replace(/\.txt$/, '').split('~');
      out.push({ t: new Date(Number(ts)).toISOString(), parts: rest.slice(0, -1).map(unb64) });
    }
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return out.sort((a, b) => a.t.localeCompare(b.t));
}

// admin 비밀번호: Vercel 환경 변수 ADMIN_PASSWORD 값과 요청 헤더 x-admin-key를 비교합니다.
// 환경 변수가 없으면 아무도 못 들어갑니다.
import { timingSafeEqual, createHash } from 'node:crypto';
export function isAdmin(req) {
  const pw = process.env.ADMIN_PASSWORD, key = req.headers['x-admin-key'];
  if (!pw || typeof key !== 'string') return false;
  const h = s => createHash('sha256').update(s, 'utf8').digest();
  return timingSafeEqual(h(pw), h(key));
}
