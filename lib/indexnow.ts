// IndexNow: tells Bing, Yandex and other IndexNow search engines that pages
// were added, changed or removed. Google does not use IndexNow.
//
// The key is public by design: the same value is served as a text file from
// /public/<key>.txt so search engines can confirm that we own the site.

const HOST = "www.stanstravel.com";
const SITE = `https://${HOST}`;
const KEY = "13860bc19618f2b6f8aca371bd7db7d6";

// Never throws: a failed ping must not break saving in the admin.
// Only runs in production on Vercel, so local runs and preview builds
// do not send anything.
export async function notifyIndexNow(paths: string[]): Promise<void> {
  if (process.env.VERCEL_ENV !== "production" || paths.length === 0) return;

  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: HOST,
        key: KEY,
        keyLocation: `${SITE}/${KEY}.txt`,
        urlList: paths.map((path) => `${SITE}${path}`),
      }),
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) console.error("IndexNow ping failed with status", res.status);
  } catch (error) {
    console.error("IndexNow ping failed:", error instanceof Error ? error.message : error);
  }
}
