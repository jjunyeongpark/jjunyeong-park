// 서버 함수: 여기서만 Gemini 키를 씁니다. 키는 .env.local(GEMINI_API_KEY)에서 읽습니다.
export default async function handler(req, res) {
  const send = (status, obj) => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(obj));
  };

  if (req.method !== 'POST') return send(405, { error: 'POST만 됩니다' });

  const key = process.env.GEMINI_API_KEY;
  if (!key) return send(500, { error: '.env.local에 GEMINI_API_KEY가 없습니다' });

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const question = (body.question || '').trim();
  if (!question) return send(400, { error: '질문이 비어 있습니다' });

  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ parts: [{ text: question }] }] })
    });
    const data = await r.json();
    if (!r.ok) return send(r.status, { error: data.error?.message || 'Gemini 호출 실패' });

    const answer = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
    return send(200, { answer: answer || '(빈 답변)' });
  } catch (e) {
    return send(500, { error: e.message });
  }
}
