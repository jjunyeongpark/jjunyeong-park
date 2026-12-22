// 팀 MVP 경유 링크: /go?ch=당근 → 클릭을 기록하고 팀 사이트(oritang-nine-stores)로 넘깁니다.
// 팀 사이트에는 방문 기록이 없어서, 채널별 클릭 수를 여기서 셉니다. 숫자는 admin.html에서 봅니다.
import { save } from './_blob.js';

const TEAM = 'https://oritang-nine-stores.vercel.app/';
// 링크 미리보기(당근·카톡·밴드 등)가 주소를 미리 열어 보는 것은 세지 않습니다.
const BOT = /bot|crawl|spider|preview|scrap|facebookexternalhit|slackbot|kakaotalk-scrap|daumoa|yeti|headless/i;

export default async function handler(req, res) {
  const ch = String(req.query.ch || '직접').trim().slice(0, 20) || '직접';
  const ua = String(req.headers['user-agent'] || '');
  if (!BOT.test(ua)) {
    try { await save('go', [ch]); } catch {}
  }
  res.setHeader('Cache-Control', 'no-store');
  res.redirect(302, TEAM);
}
