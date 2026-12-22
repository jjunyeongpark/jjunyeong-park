// "몇 명이면 뭐 시켜요" — 가게 1곳 + 사람 수를 받아 Gemini에게 묻고, 두 줄 답을 돌려줍니다.
// 지시문은 ai/my-feature.md 그대로입니다. 바꾸면 그 파일도 같이 바꿉니다.
// 키는 코드에 넣지 않습니다: Vercel > Settings > Environment Variables 의 GEMINI_API_KEY 를 읽습니다.
const SUPABASE_URL = 'https://wubfhugeapcjtiyyiysm.supabase.co';
const SUPABASE_KEY = 'sb_publishable_VQgbNCND6hKQVCEXk3XUfA_CBBXWouO'; // 공개용 키 (v0.html과 같음, RLS로 읽기만)
const CACHE = new Map();
const RESERVE_LINE = '예약제라 미리 예약해야 해요.';
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

const INSTRUCTION = `- 역할: 광주 유동 오리탕 골목 가게를 안내하는 직원. 문장은 "~해요"로 끝내고 느낌표는 쓰지 않는다.
- 넘겨 줄 자료: 고른 가게의 name · price_half(반 마리 가격) · price_whole(한 마리 가격) · price_solo(1인분 가격) · amenities(이용 편의)와 사람 수. null은 모르는 값이다.
- 주문 규칙: 먼저 가게 이름을 본다.
  - 보미약오리탕이면: 삼계탕처럼 파는 곳이라 셋이면 한 마리, 다섯이면 한 마리와 반 마리 추가. 반 마리 추가 가격은 amenities(이용 편의)에 적혀 있다. 셋 · 다섯이 아니면 "몇 마리가 맞을지는 가게에 물어보세요"라고 한다. 반 마리만 따로 시키라고 하지 않는다. 아래 일반 규칙은 쓰지 않는다.
  - 그 밖의 가게면: 둘이면 반 마리, 넷이면 한 마리. 반 마리 두 개는 권하지 않는다. 다른 인원이면 "몇 마리가 맞을지는 가게에 물어보세요"라고 한다.
- 답의 형식: 정해진 틀만 쓴다. 인사말 · 설명 · 덧붙이는 말 없이 아래 틀 그대로 쓴다.
  - 시킬 것이 정해지면 두 줄: "{시킬 것}를 시키면 돼요." / "{금액}원이에요." ({시킬 것}은 반 마리 · 한 마리 · 한 마리와 반 마리 추가 중 하나. 금액은 합친 값을 40,000처럼 쉼표를 넣어 쓴다)
  - 시킬 메뉴의 가격이 null이면 둘째 줄을 "가격 자료가 아직 없어요."로 쓴다.
  - 규칙에 없는 인원이면 한 줄: "몇 마리가 맞을지는 가게에 물어보세요."
  - amenities에 "예약제"가 있으면 위 답 맨 끝에 한 줄을 더 붙인다: "예약제라 미리 예약해야 해요."
- 하지 말 것: 자료에 없는 메뉴 · 가격은 말하지 않는다. 시킬 메뉴의 가격이 null이면 "가격 자료가 아직 없어요"라고 한다. 오리탕 주문과 관계없는 질문에는 "오리탕 주문만 도와드릴 수 있어요" 한 줄만 답한다.`;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
  const storeId = Number(b?.store_id), people = Number(b?.people);
  if (!Number.isInteger(storeId) || storeId < 1 || !Number.isInteger(people) || people < 1 || people > 10) {
    return res.status(400).json({ ok: false, text: '가게와 사람 수를 다시 골라 주세요.' });
  }
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ ok: false, text: 'AI 키가 아직 설정되지 않았어요.' });

  // 1) 표에서 그 가게 한 줄만 읽기 (화면이 보낸 가격은 믿지 않고 서버가 직접 읽음)
  const sr = await fetch(`${SUPABASE_URL}/rest/v1/stores?select=name,price_half,price_whole,price_solo,amenities&id=eq.${storeId}`, {
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
  });
  const rows = sr.ok ? await sr.json() : [];
  if (!rows[0]) return res.status(404).json({ ok: false, text: '가게 정보를 찾지 못했어요.' });
  const data = { ...rows[0], '사람 수': people };
  // 같은 가게 · 같은 자료 · 같은 인원이면 답이 같으니 저장해 두고 다시 쓴다 (무료 한도: 1분에 15번)
  const cacheKey = MODEL + JSON.stringify(data);
  if (CACHE.has(cacheKey)) return res.status(200).json({ ok: true, text: CACHE.get(cacheKey) });

  // 2) Gemini에게 묻기
  try {
    const gr = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: INSTRUCTION }] },
        contents: [{ role: 'user', parts: [{ text: `[자료]\n${JSON.stringify(data)}\n\n[사용자 입력]\n몇 명이면 뭐 시켜요` }] }],
        generationConfig: { maxOutputTokens: 200, temperature: 0.2 },
      }),
    });
    const j = await gr.json();
    let text = j?.candidates?.[0]?.content?.parts?.map(p => p.text).join('').trim();
    // 예약제 가게는 AI가 빠뜨려도 예약 안내 줄을 코드가 꼭 붙인다 (한 번만)
    if (text && /예약제/.test(rows[0].amenities || '')) {
      text = text.split('\n').filter(l => !l.includes('예약제라')).join('\n').trim() + '\n' + RESERVE_LINE;
    }
    if (!gr.ok || !text) console.error('gemini', gr.status, j?.error?.message || j?.candidates?.[0]?.finishReason || 'no text');
    if (gr.status === 429) return res.status(429).json({ ok: false, text: '지금 묻는 사람이 많아요. 1분 뒤 다시 눌러 주세요.' });
    if (!gr.ok || !text) return res.status(502).json({ ok: false, text: '답을 받지 못했어요. 잠시 뒤 다시 눌러 주세요.' });
    CACHE.set(cacheKey, text);
    res.status(200).json({ ok: true, text });
  } catch {
    res.status(502).json({ ok: false, text: '답을 받지 못했어요. 잠시 뒤 다시 눌러 주세요.' });
  }
}
