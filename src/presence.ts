// Knows whether a program window is still open, from the pages connected to the server.
export type Presence = ReturnType<typeof createPresence>;

export function createPresence(onGone: () => void, graceMs = 8000) {
  let open = 0;
  let seen = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  return {
    open() {
      open++;
      seen = true;
      clearTimeout(timer);
    },
    close() {
      // The wait covers a reload, and a computer waking up from sleep.
      if (--open === 0) timer = setTimeout(onGone, graceMs);
    },
    seen: () => seen,
  };
}
