# CLAUDE.md — память проекта StansTravel

## 1. О проекте
- **StansTravel** (stanstravel.com) — туристический сайт на RU и EN: туры, экскурсии, трансферы, ж/д билеты.
- Отдельный проект, **не jamtrips.com**.
- Владелец не программист, работает на Windows. Объясняй просто, на русском.
- Главный адрес сайта — с www: `https://www.stanstravel.com` (стоит в `app/sitemap.ts`, `app/robots.ts`, `app/[locale]/layout.tsx`).

## 2. Инфраструктура
- Код: GitHub `travelito/stanstravel`, ветка `main`. **Пуш в main = автоматический деплой на Vercel.**
- Домен stanstravel.com (GoDaddy), хостинг Vercel.
- База: Supabase, проект «stanstravel» (ref `cirffykiwcfmgaavvlgj`). Таблицы: `tours`, `excursions`, `transfers`, `train_tickets`.
- **Работа с базой через MCP:** использовать только сервер `supabase-stanstravel` и только проект `cirffykiwcfmgaavvlgj`. Общий сервер «Supabase» подключён к другому аккаунту (транспорт-хаб) — в этом проекте его не использовать. Если нужный проект не виден — остановиться и спросить владельца.
- Фото: Supabase Storage, бакет `listing-photos`.
- Ключи только в `.env.local` (он в `.gitignore`, в git не отслеживается). Никогда не вписывать ключи в файлы и не коммитить.
- Админка: `/admin` (вход через Supabase Auth, защита в `middleware.ts`).
- Яндекс: мета-тег верификации в `app/layout.tsx`, Метрика подключается через `NEXT_PUBLIC_YANDEX_METRIKA_ID`.

## 3. Как устроен код
Next.js 14 (App Router), React 18, TypeScript, Tailwind, Supabase.

**Команды** (скрипта для tsc в package.json нет):
- `npm run dev` — локальный запуск
- `npm run build` — сборка
- `npx tsc --noEmit` — проверка типов
- `npm run lint` — линтер

**Главные места:**
- `app/[locale]/…` — публичные страницы (tours, excursions, transfers, train-tickets, about); `app/admin/…` — админка.
- `lib/data/*.ts` — чтение данных из Supabase (tours, excursions, transfers, train-tickets).
- `lib/pricing.ts` — единый расчёт цен для админки и формы бронирования.
- `lib/storage.ts` — загрузка фото в Storage (`cacheControl` 1 год); `lib/photo-compress.ts` + `components/admin/PhotoUploader.tsx` — сжатие при загрузке.
- `lib/dictionary.ts` — переводы RU/EN.
- `lib/seo.ts` — `localizedAlternates` (canonical + hreflang).
- `components/BookingForm.tsx`, `components/admin/PricingFields.tsx`, `components/PhotoGallery.tsx`, `components/ExcursionCard.tsx`.

**Цены:**
- У экскурсий `pricing_model`: `"per_person"` (цена за человека) или `"group"` с тарифами `price_tiers` (диапазоны `from–to` → цена за группу).
- Итог считает `calculatePrice()` из `lib/pricing.ts`.
- Важно: отдельной таблицы бронирований **нет**. Форма собирает текст с итоговой суммой и открывает WhatsApp/Telegram; цена «фиксируется» в этом тексте сообщения на момент отправки.

**Фото:**
- `next.config.js`: `images.unoptimized: true` (чтобы не упираться в лимит Vercel Image Optimization, иначе 402).
- Фото сжимаются при загрузке в админке в три размера: `thumb` / `medium` / `full`; в БД хранятся пути относительно бакета.

**SEO:**
- hreflang (+ `x-default` = `/ru`) на всех типах страниц через `localizedAlternates`.
- `/` → 308 редирект на `/ru` (в `next.config.js`).
- `sitemap.xml` генерируется из данных (`app/sitemap.ts`), есть `robots.ts`.

## 4. Правила работы
- Перед пушем: `npx tsc --noEmit` и `npm run build` без ошибок, показать владельцу `git diff`.
- Менять только файлы, нужные для задачи. Файлы цен и бронирования (`lib/pricing.ts`, `BookingForm.tsx`, `PricingFields.tsx`) без прямой просьбы не трогать.
- Не выдумывать контент, отзывы, рейтинги, срочность («осталось 2 места» и т.п.).
- Изменения базы — только через миграции, существующие данные не портить. (Папки migrations в репозитории нет — схема менялась напрямую в Supabase; делай через `apply_migration` и сначала смотри текущую структуру.)
- Коммитить и пушить только после слова «ок» от владельца.

## 5. Открытые задачи
- [ ] `ExcursionCard.tsx` берёт цену из старого поля `price_usd` (`excursion.priceUsd`), а не через `lib/pricing.ts`. Для групповых тарифов нужна подпись «от $X за группу» (в словаре такой строки пока нет).
- [ ] Слабый контраст текста на карточках и в Quick Info (`QuickInfoRow.tsx`) на странице тура.
- [ ] Заполнить через админку для экскурсий: `included` / `not_included`, `tour_type`, `guide_language`, `pickup_included`, `tour_pace` (поля в админке есть). Особенно 3 экскурсии: `cave-of-saint-khazrat-dawud`, `imam-al-bukhari-memorial-complex`, `tashkent-to-khiva-high-speed-train`. (Заполненность данных в БД не проверялась.)
- [ ] Проверить индексацию в Google Search Console.

**Уже сделано:** hreflang на всех страницах; 308-редирект `/` → `/ru`; sitemap; `unoptimized` для фото + три размера; кэш фото на год; верификация Яндекс.Вебмастера.
