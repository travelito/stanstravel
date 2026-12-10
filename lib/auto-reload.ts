// A tab left open across a deploy still asks for the old script files, which no
// longer exist. Reloading fetches the current version of the page.

const KEY = "auto-reload-at";

export function isOutdatedPageError(error: Error): boolean {
  return (
    error.name === "ChunkLoadError" ||
    /Loading (CSS )?chunk .+ failed|dynamically imported module|Importing a module script failed/i.test(error.message)
  );
}

// At most once a minute, so a page that keeps failing never loops.
export function reloadOnce(): void {
  try {
    if (Date.now() - Number(sessionStorage.getItem(KEY)) < 60_000) return;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    // Without storage there is no way to prevent a loop: leave the button.
    return;
  }
  window.location.reload();
}
