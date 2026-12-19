# Наш уголок — Егор и Кира

Личный сайт для двоих:
- **Альбом (Сегодня)**: ежедневное напоминание о любви от Егора (можно выбрать из **100 заранее написанных признаний** или написать от себя), ответная записка от Киры (своими словами или через быстрые шаблоны), сердечки, поцелуйчики, вклеенные Полароид-фото и архив прошлых дней.
- **Листочки**: доска, куда Егор и Кира крепят бумажные листочки с важными событиями, памятками, фото и мелочами (цвет бумаги, дата события, закрепление сверху).
- **Планы**: совместная доска планов на будущее по горизонтам (*Ближайшее*, *В этом месяце*, *Поездки и мечты*, *На всю жизнь*) с чек-листами и статусами (*Идея → В планах → Сбылось ✨*).
- **Уведомления**: колокольчик прямо на сайте + опционально Telegram-бот.

## Вход в аккаунты

Доступ закрыт по учётным записям **Егор** и **Кира**:
- Если переменные `EGOR_PASSWORD` / `KIRA_PASSWORD` не заданы, стартовые пароли по умолчанию:
  - Егор: `egor1234`
  - Кира: `kira1234`
- После входа пароль можно сразу сменить в **Настройках** (иконка шестерёнки в шапке), либо задать через переменные окружения на Vercel.

## Подключение Supabase (рекомендуется для Vercel)

1. Создай бесплатный проект на [supabase.com](https://supabase.com).
2. Открой **SQL Editor** в Supabase и выполни SQL из файла [`supabase/schema.sql`](supabase/schema.sql):
   ```sql
   create table if not exists public.kira_store (
     id text primary key,
     data jsonb not null,
     updated_at timestamptz not null default now()
   );

   alter table public.kira_store enable row level security;
   ```
3. В **Project Settings → API** в Supabase скопируй:
   - **Project URL** → переменная `SUPABASE_URL` на Vercel
   - **service_role** (secret key) → переменная `SUPABASE_SERVICE_ROLE_KEY` на Vercel
   *(либо подключи интеграцию Supabase через Vercel Marketplace — она сама прокинет `SUPABASE_URL` и `SUPABASE_SERVICE_ROLE_KEY`, останется только выполнить SQL выше).*
4. В Vercel сделай **Redeploy**.

*(Альтернативно вместо Supabase поддерживается Upstash Redis через `UPSTASH_REDIS_REST_URL` и `UPSTASH_REDIS_REST_TOKEN`.)*

## Остальные переменные на Vercel

- `AUTH_SECRET` — любая длинная случайная строка (для подписи сессий).
- `EGOR_PASSWORD` и `KIRA_PASSWORD` — пароли для Егора и Киры.
- *(Необязательно)* Для уведомлений в **Telegram**:
  - `TELEGRAM_BOT_TOKEN` — токен бота от `@BotFather`
  - `EGOR_TELEGRAM_CHAT_ID` и `KIRA_TELEGRAM_CHAT_ID` — ваши числовые Telegram ID.
