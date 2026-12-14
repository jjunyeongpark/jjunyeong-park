-- setup.sql — 오리탕집 9곳 한눈에 (팀 설계서 db/my-schema.md 기준)
-- 표만 만듭니다. 값은 넣지 않습니다.
-- Supabase > SQL Editor에 통째로 붙여 넣고 Run 하면 됩니다.

-- ① stores (목록) ─ 가게 1곳 = 한 줄
create table public.stores (
  id          bigint generated always as identity primary key,  -- 가게 번호 (표가 알아서 채움)
  name        text not null,                                    -- 가게 이름 (가게)
  price_half  integer,                                          -- 반 마리 가격(원), 모르면 빈칸
  price_whole integer,                                          -- 한 마리 가격(원), 모르면 빈칸
  price_solo  integer,                                          -- 1인분 가격(원), 모르면 빈칸
  hours       text,                                             -- 영업시간과 주문 마감
  break_time  text,                                             -- 쉬는 시간
  closed_days text,                                             -- 정기휴무
  seat        text,                                             -- 입식 / 좌식
  amenities   text,                                             -- 1인분 · 주차 · 유아의자 · 포장
  address     text,                                             -- 가게 주소
  checked_on  date                                              -- 영업시간 자료를 확인한 날
);

-- ② waits (방문자가 남기는 것) ─ 기록 1건 = 한 줄
create table public.waits (
  id         bigint generated always as identity primary key,       -- 기록 번호 (표가 알아서 채움)
  store_id   bigint not null references public.stores (id),         -- 어느 가게 (stores의 id)
  wait_level text not null check (wait_level in ('없음', '조금', '많음')), -- 지금 줄
  created_at timestamptz not null default now()                     -- 남긴 때 (표가 알아서 채움)
);
-- 이름 · 전화번호 · 메일 주소 열은 만들지 않습니다.

-- ③ 보안: RLS 켜기 (정책에 적힌 일만 허용)
alter table public.stores enable row level security;
alter table public.waits  enable row level security;

-- ④ 정책
-- stores: 누구나 읽기만
create policy "누구나 가게 목록 읽기"
  on public.stores for select
  to anon, authenticated
  using (true);

-- waits: 누구나 추가만 (읽기 · 고치기 · 지우기는 막힘)
create policy "누구나 줄 기록 추가"
  on public.waits for insert
  to anon, authenticated
  with check (true);

-- ⑤ API 권한 (새 표 자동 공개를 꺼 둔 프로젝트에서도 동작하도록)
grant select on public.stores to anon, authenticated;
grant insert on public.waits  to anon, authenticated;
