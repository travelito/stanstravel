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
- Фото: Supabase Storage, бакет `listing-photos` (туры, экскурсии, трансферы). Фото отзывов: отдельный бакет `review-photos` (публичное чтение, только WebP, до 100 КБ на файл, анонимная загрузка только в папку `reviews/`).
- Ключи только в `.env.local` (он в `.gitignore`, в git не отслеживается). Никогда не вписывать ключи в файлы и не коммитить.
- Админка: `/admin` (вход через Supabase Auth, защита в `middleware.ts`). Меню разделов под шапкой (`components/admin/AdminNav.tsx`: Главная, Туры, Экскурсии, Трансферы, Жд-билеты, Отзывы со счётчиком «на проверке», «Открыть сайт»; подключено в `app/admin/layout.tsx`), на страницах правки и создания ссылка «← Все …» (`components/admin/AdminBackLink.tsx`). Цена и время у трансферов и билетов необязательны: 0 или пусто = не показывать.
- Яндекс: мета-тег верификации в `app/layout.tsx`, Метрика подключается через `NEXT_PUBLIC_YANDEX_METRIKA_ID`.

- **Резервная копия** (раз в месяц): `node scripts/backup.mjs` складывает таблицы и фото в `../stanstravel-backups/<дата>` (вне git). Устройство базы: `supabase/migrations/` + `supabase/schema-extra.sql`; после новой миграции добавлять сюда её файл.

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

**Кэш данных:**
- `lib/supabase.ts`: ответы базы перечитываются не чаще раза в час. Правки напрямую в Supabase появляются на сайте примерно за час; сохранение в админке обновляет сразу. Срочно: Vercel → CDN → Caches, очистить «Runtime and Data Cache», затем «CDN, ISR, and Image Cache».
- `dynamic = "force-dynamic"` кэш данных не обходит (Next 14.2.5), для этого не использовать.

**SEO-поля трансферов:** свой title, meta description и разделы H2/H3 на RU и EN (админка трансфера). Хранятся внутри JSON-колонок `title` и `summary`, схема базы не менялась.

**Фото:**
- `next.config.js`: `images.unoptimized: true` (чтобы не упираться в лимит Vercel Image Optimization, иначе 402).
- Фото сжимаются при загрузке в админке в три размера: `thumb` / `medium` / `full`; в БД хранятся пути относительно бакета.

**SEO:**
- hreflang (+ `x-default` = `/ru`) на всех типах страниц через `localizedAlternates`.
- Голый домен `/`: временный редирект 307 на `/ru` или `/en` по языку браузера (`middleware.ts` + `lib/language.ts`). Русский и близкие (be, kk, ky, uz, tg, tk) → `/ru`, остальные языки → `/en`, нет заголовка языка (роботы) → `/ru`. Ответ не кэшируется (`no-store`, `Vary: Accept-Language`). Старый постоянный редирект из `next.config.js` убран: он срабатывал раньше middleware. `x-default` в hreflang остаётся `/ru`. Страна по IP не используется. Если на главной начнутся проблемы: откат одним коммитом `97f44c3`.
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
- [ ] Google Search Console: убедиться, что sitemap принят. Индексация на 30.11: 108 страниц в индексе, 20 нет (8 `?city=` и 4 редиректа главной: норма; 4 «Discovered» и 4 «Crawled», обойдены до декабрьских правок). Нажать «Request indexing» у этих 8 страниц и у `/ru|en/train-tickets`, `/ru|en/transfers`; через 2–3 недели проверить статус. Адреса «Crawled»: `en/tours/kyzylkum-desert-yurt-camp-aydarkul-2-days`, `en/excursions/cave-of-saint-khazrat-dawud`, `en/transfers`, `en/excursions/bukhara-golden-hour`.
- [ ] Новые маршруты билетов и трансферов (добавлены 6.12): в админке вписать цену и время в пути, дополнить описания и фото. Цена 0 и время 0 = не показывать (правило в коде).
- [ ] GA4: отметить события `contact_whatsapp`, `contact_telegram`, `contact_phone` ключевыми (Admin → Events → Mark as key event; появятся через 1–2 дня после первых кликов).
- [ ] Яндекс Метрика (счётчик 111878420): цели «телеграм клик», «ватсап клик», «клик по телефону» уже есть (типы «мессенджер» и «номер», считают клики сами), JS-цели создавать не нужно. Через пару дней проверить в «Конверсиях», что клики из формы бронирования тоже считаются.
- [ ] Bing Webmaster (сайт `stanstravel.com` подключён, sitemap принят): раз в месяц смотреть раздел «AI Performance» (цитирование в Copilot) и статус IndexNow. Раз в месяц проверять в ChatGPT / Claude / Perplexity / Gemini, упоминается ли сайт по запросам про поезда и трансферы (дату и результат записывать).
- [ ] В админке проверить город у экскурсии `zaamin-nature-reserve` (сейчас стоит Самарканд).
- [ ] Проверить автоотправку IndexNow: поправить мелочь в любой записи в админке, сохранить, через сутки найти адрес в Bing Webmaster → IndexNow. Если пусто, смотреть логи Vercel (ищем «IndexNow ping failed»).
- [ ] FAQ-блоки из реальных вопросов клиентов (+ разметка FAQPage только по видимому тексту); расширить тонкие страницы («О нас» ~120 слов; у списков билетов и трансферов введение добавлено 6.12). `llms.txt` нет: польза не доказана, низкий приоритет.
- [ ] Замерить Core Web Vitals (PageSpeed Insights) и мобильную версию вручную.
- [ ] Отзывы: после выкладки удалить в `/admin/reviews` два тестовых отзыва (один скрыт со статусом «отклонён»; удаление в админке стирает и фото из `review-photos`); проверить, что выбор даты при одобрении работает и дата показывается на `/reviews`; проверить в Supabase (Authentication → Sign In / Providers), что «Allow new users to sign up» выключено. Когда накопится 10+ настоящих отзывов, вернуться к вопросу разметки `Review` (по умолчанию не добавляем).

**Уже сделано:** hreflang на всех страницах; редирект `/` → `/ru` или `/en` по языку браузера; sitemap; `unoptimized` для фото + три размера; кэш фото на год; верификация Яндекс.Вебмастера.

**SEO-аудит, декабрь 2026 (всё выложено):**
- Скрытый `h2` (sr-only) на `/tours`, чтобы не пропускался уровень заголовков (h1 → h2 → h3).
- `meta description` на карточках обрезается до ~155 знаков функцией `seoDescription` (`lib/seo.ts`). Title намеренно НЕ обрезается: два тура отличаются только концом названия, после обрезки получались дубли. Текст на странице и в базе не менялся.
- Описания для списков `/tours`, `/excursions`, `/transfers`, `/train-tickets` (ключи `*MetaDescription` в `lib/dictionary.ts`), у `/tours` отличается от главной.
- События кликов WhatsApp / Telegram / телефон: один слушатель `components/ContactTracking.tsx` (подключён в `app/[locale]/layout.tsx`), шлёт `contact_whatsapp|telegram|phone` в GA4 и Метрику. `BookingForm.tsx` не менялся.
- Блок «Похожие» (`RelatedTours`, `RelatedExcursions`) на карточках туров и экскурсий: три следующие по списку, по кругу.
- Favicon (`app/favicon.ico`, `icon.png`, `apple-icon.png`) и og:image по умолчанию (`app/[locale]/opengraph-image.jpg`) из логотипа; у карточек остаются свои фото.
- Schema `CollectionPage` / `AboutPage` + `BreadcrumbList` на списках и «О нас» (`pageNode` в `lib/schema.ts`); теперь разметка на всех страницах.
- `/excursions?city=<неизвестный>` отдаёт 404; canonical у фильтра остаётся на странице без параметра.
- IndexNow: ключ-файл в `public/13860bc19618f2b6f8aca371bd7db7d6.txt`; адреса из sitemap отправлены вручную (202), 34 новых адреса 6.12 (200). Автоотправка из админки: `lib/indexnow.ts` (`notifyIndexNow`), вызывается из `revalidate*Paths` в `lib/revalidate.ts` после сохранения или удаления; шлёт список и страницу записи на RU и EN. Работает только при `VERCEL_ENV=production`, не блокирует сохранение при ошибке, таймаут 3 с; правки фото (`photos.ts`) не шлют. Google IndexNow не использует.
- Билеты и трансферы (6.12): добавлено 5 билетов и 10 трансферов (теперь по 12 каждого, 146 адресов в sitemap). Слаги трансферов: `<откуда>-to-<куда>-transfer`. Слаги билетов (переименованы все 12, 7.12): `<откуда>-to-<куда>-afrosiyob-train`, названия «Ташкент — Самарканд: билет на поезд Афросиаб» / «Tashkent to Samarkand Train Ticket (Afrosiyob)». По решению владельца 301 со старых адресов НЕ делали (старые отдают 404). Новые билеты называть так же. Цена и время у новых = 0 и не показываются (страницы списков и карточек скрывают значения ≤ 0; в админке поля не обязательные). Введения RU/EN в `lib/dictionary.ts` (`trainTicketsIntro`, `transfersIntro`) и ссылки между разделами. Все новые поезда указаны как Afrosiyob (подтверждено владельцем).
- Bing Webmaster: сайт подключён, sitemap принят (146 адресов). Доступ ИИ-ботов: `robots.txt` разрешает всех, кроме `/admin`; GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended получают 200.
- Отзывы путешественников (6.12): таблица `reviews` и бакет `review-photos` в Supabase. Форма `/ru|en/reviews/new` (имя, страна, оценка 1–5, текст, до 5 фото, согласие на публикацию; поля «контакт» и «месяц поездки» убраны из формы, колонки в базе остались). Фото сжимаются в браузере (WebP, до 100 КБ, поворот по EXIF, метаданные стираются) и грузятся прямо в Supabase Storage мимо Vercel; на сайте превью и ленивая загрузка, большое фото по клику. Отзыв приходит со статусом `pending` и виден на сайте только после одобрения в `/admin/reviews` (статусы: на проверке / одобрено / отклонено; можно править текст, оценку, фото, ответ владельца, добавить отзыв вручную). При одобрении можно выбрать дату, которая показывается на сайте (`published_at`). RLS: аноним может только вставить отзыв со статусом `pending` и читать только одобренные; админские права только у единственного пользователя Supabase через функцию `is_review_admin()`. Без секретного ключа `service_role`. Код: `app/[locale]/reviews/`, `app/admin/reviews/`, `components/Review*.tsx`, `components/admin/Review*.tsx`, `lib/reviews.ts`, `lib/data/reviews.ts`, `lib/review-photo.ts`, `lib/review-targets.ts`. Блоки отзывов на страницах тура, экскурсии, трансфера и билета, страница `/reviews`, в sitemap, ссылка в подвале. Низ главной (вместо убранной карты «Где мы работаем»): `components/HomeReviews.tsx`: лента из 12 последних одобренных отзывов (`components/ReviewsCarousel.tsx`: свайп, стрелки и номера страниц; 3 / 2 / 1 карточка на экране, карточки `ReviewCard compact` с обрезкой текста) и под ней форма (`components/HomeReviewForm.tsx`, форма подгружается только при прокрутке, чтобы главная не тяжелела). Без одобренных отзывов ленты нет, остаётся только форма. Главная обновляется при одобрении отзыва (`revalidateReviewPaths`). Отзывы показываются на языке оригинала, автоперевода нет (решение владельца). Под звёздами на карточке отзыва подпись, к чему он относится («Экскурсия: …» со ссылкой): `lib/review-listing.ts` (`reviewListingLabel`) + проп `listing` у `ReviewCard`; показывается на главной, `/reviews` и в «Показать ещё», не показывается на странице самой услуги и у общих отзывов или если услугу удалили. НЕ делаем: метку «проверено / клиент StansTravel» (официальной брони нет, заказы через WhatsApp и Telegram), разметку `Review` / `AggregateRating` (Google не показывает звёзды для отзывов о собственной компании), выдуманные и тестовые отзывы на боевом сайте.
- Известно: при частых запросах с одного адреса Vercel включает защитную проверку (403) только для этого адреса; на посетителей и поисковики не влияет.

## 6. Материалы
- `docs/search-demand-audit.md` — аудит поискового спроса туристов по Узбекистану (декабрь 2026): что ищут, ключевые слова на EN и RU, рынки, сезонность. Использовать при работе над SEO, текстами страниц и новыми разделами. Раздел «Возможности» в нём написан для JamTrips — для StansTravel применять с учётом своего ассортимента.
- `docs/seo-keywords.md` — рабочий список ключевых слов EN/RU по разделам сайта, идеи гидов и список того, что мы НЕ продаём. Основан на аудите (✅ = реальные подсказки Google), фразы только из Gemini помечены ◻ и не подтверждены. Брать за основу при правке заголовков, описаний и мета-тегов. Объёмов запросов нет: смотреть Wordstat / Search Console.

## 7. Навык Impeccable (дизайн-проверки)
- Установлен в `.claude/skills/impeccable` (автор Paul Bakaus, github.com/pbakaus/impeccable, версия 4.13.1). Хуки НЕ подключены: плагином не ставить.
- Описание продукта для навыка: `PRODUCT.md` в корне. DESIGN.md пока нет: создаётся командой `document` по текущему коду, без смены дизайна.
- Команды: `/impeccable audit`, `critique`, `polish`, `typeset`, `layout`, `colorize`, `clarify`, `adapt`.
- Правила для навыка в этом проекте: сначала только `audit` и `critique` (смотреть, не менять). Правки кода показывать владельцу через `git diff` и только после «ок». Не менять `lib/pricing.ts`, `BookingForm.tsx`, `PricingFields.tsx`. Не добавлять отзывы, рейтинги и срочность. Входить в аккаунт Impeccable (`npx impeccable login`) не нужно.
- При первом запуске навык сам скачивает свою программу с github.com/pbakaus/impeccable/releases (проверяется по контрольной сумме).
