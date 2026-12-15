-- update-prices.sql — stores 표에 가격 채우기
-- 출처: 팀 깃허브 data/list.csv (2026-12-14 커밋 140d1a7). 영광 · 보미약은 "매장 문의"라 비워 둡니다.
-- Supabase > SQL Editor에 통째로 붙여 넣고 Run 하면 됩니다.

update public.stores
   set price_half = 40000, price_whole = 60000
 where name in ('영미오리탕', '태화오리탕', '영양오리탕', '풍년오리탕', '영일오리탕', '장성오리탕', '현대오리탕');

update public.stores
   set price_solo = 15000
 where name = '영일오리탕';

-- 확인: 9줄이 나오고, 영광 · 보미약만 가격이 비어 있어야 합니다.
select id, name, price_half, price_whole, price_solo from public.stores order by id;
