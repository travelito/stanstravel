// Резервная копия сайта: данные таблиц и все фото из Supabase.
// Запуск из папки проекта:  node scripts/backup.mjs
// Копия создаётся РЯДОМ с проектом (не в GitHub): ../stanstravel-backups/<дата>
// Используется только открытый ключ сайта из .env.local, поэтому отзывы
// «на проверке» и «отклонённые» в копию не попадают (их не видно без входа). Скачиваются фото, привязанные к записям;
// старые заменённые файлы, лежащие в хранилище без дела, пропускаются.
import { readFile, writeFile, mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const env = Object.fromEntries(
  (await readFile(path.join(root, ".env.local"), "utf8"))
    .split(/\r?\n/)
    .filter((l) => /^\s*[A-Z0-9_]+=/.test(l))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, "")];
    })
);
const base = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!base || !key) throw new Error("В .env.local нет адреса или ключа Supabase");
const headers = { apikey: key, Authorization: `Bearer ${key}` };

const out = path.resolve(root, "..", "stanstravel-backups", new Date().toISOString().slice(0, 10));
await mkdir(path.join(out, "data"), { recursive: true });
const problems = [];

// Сеть иногда обрывается: каждый запрос пробуем до 5 раз.
async function request(url, options) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, options);
      const body = Buffer.from(await res.arrayBuffer());
      return new Response(body, { status: res.status });
    } catch (error) {
      if (attempt === 5) throw error;
      await new Promise((done) => setTimeout(done, attempt * 1500));
    }
  }
}

// 1. Таблицы
const tables = ["tours", "excursions", "transfers", "train_tickets", "reviews"];
const rowsByTable = {};
for (const table of tables) {
  // Для отзывов перечислены только открытые колонки.
  const select =
    table === "reviews"
      ? "id,created_at,published_at,status,listing_type,listing_slug,author_name,author_country,rating,body,locale,photos,owner_reply,owner_reply_at"
      : "*";
  const res = await request(`${base}/rest/v1/${table}?select=${select}`, { headers });
  if (!res.ok) {
    problems.push(`таблица ${table}: ${res.status} ${await res.text()}`);
    continue;
  }
  const rows = await res.json();
  rowsByTable[table] = rows;
  await writeFile(path.join(out, "data", `${table}.json`), JSON.stringify(rows, null, 2));
  console.log(`таблица ${table}: ${rows.length}`);
}

// 2. Список фото: сначала из хранилища, плюс всё, на что ссылаются таблицы
async function listFolder(bucket, prefix) {
  const files = [];
  for (let offset = 0; ; offset += 100) {
    const res = await request(`${base}/storage/v1/object/list/${bucket}`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ prefix, limit: 100, offset }),
    });
    if (!res.ok) throw new Error(`${bucket}: ${res.status}`);
    const items = await res.json();
    for (const item of items) {
      const full = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id) files.push(full);
      else files.push(...(await listFolder(bucket, full)));
    }
    if (items.length < 100) return files;
  }
}

function collectPaths(value, found) {
  if (typeof value === "string") {
    if (/^[^\s:]+\.(webp|jpe?g|png|gif|avif)$/i.test(value) && value.includes("/")) found.add(value);
  } else if (value && typeof value === "object") {
    Object.values(value).forEach((v) => collectPaths(v, found));
  }
}

for (const bucket of ["listing-photos", "review-photos"]) {
  const wanted = new Set();
  try {
    (await listFolder(bucket, "")).forEach((p) => wanted.add(p));
  } catch (e) {
    problems.push(`список фото ${e.message}`);
  }
  const source =
    bucket === "review-photos"
      ? rowsByTable.reviews
      : tables.filter((t) => t !== "reviews").map((t) => rowsByTable[t]);
  collectPaths(source, wanted);

  const queue = [...wanted];
  let saved = 0;
  async function worker() {
    for (let file = queue.pop(); file; file = queue.pop()) {
      const target = path.join(out, "photos", bucket, file);
      if (!target.startsWith(path.join(out, "photos"))) continue;
      if (await stat(target).then((s) => s.size > 0, () => false)) {
        saved++;
        continue;
      }
      const url = `${base}/storage/v1/object/public/${bucket}/${file.split("/").map(encodeURIComponent).join("/")}`;
      const res = await request(url);
      if (!res.ok) {
        problems.push(`фото ${bucket}/${file}: ${res.status}`);
        continue;
      }
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, Buffer.from(await res.arrayBuffer()));
      saved++;
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  console.log(`фото ${bucket}: ${saved}`);
}

await writeFile(path.join(out, "problems.txt"), problems.join("\n"));
console.log(`\nГотово: ${out}`);
console.log(problems.length ? `Проблем: ${problems.length}, см. problems.txt` : "Без ошибок");
