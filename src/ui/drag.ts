// Drag and drop with pointer events. Mouse drags after a few pixels; touch after a short hold,
// so that swiping over a card still scrolls the board.
const HOLD_MS = 250;
const SLOP = 6;
const TARGETS = "[data-status], [data-person]";

/** Call on pointerdown. `onStart` fires only if the gesture really becomes a drag. */
export function startDrag(
  node: HTMLElement,
  down: PointerEvent,
  onStart: () => void,
  onDrop: (target: HTMLElement) => void,
): void {
  if (down.button !== 0) return;
  const touch = down.pointerType === "touch";
  const box = node.getBoundingClientRect();
  let ghost: HTMLElement | null = null;
  let over: HTMLElement | null = null;
  const abort = new AbortController();
  const { signal } = abort;

  const move = (x: number, y: number) => {
    ghost!.style.transform = `translate(${x - (down.clientX - box.left)}px, ${y - (down.clientY - box.top)}px)`;
    const target = document.elementFromPoint(x, y)?.closest<HTMLElement>(TARGETS) ?? null;
    if (target !== over) {
      over?.classList.remove("drop-over");
      target?.classList.add("drop-over");
      over = target;
    }
    const board = document.querySelector(".lanes");
    if (board) {
      const edges = board.getBoundingClientRect();
      if (y > edges.top) board.scrollLeft += x > edges.right - 40 ? 16 : x < edges.left + 40 && x > edges.left ? -16 : 0;
    }
    if (y < 60) window.scrollBy(0, -16);
    else if (y > window.innerHeight - 40) window.scrollBy(0, 16);
  };
  const start = (x: number, y: number) => {
    onStart();
    ghost = node.cloneNode(true) as HTMLElement;
    ghost.classList.add("ghost");
    ghost.style.width = `${box.width}px`;
    document.body.append(ghost);
    node.classList.add("dragging");
    move(x, y);
  };
  const end = (drop: boolean) => {
    clearTimeout(timer);
    abort.abort();
    ghost?.remove();
    node.classList.remove("dragging");
    over?.classList.remove("drop-over");
    if (drop && over) onDrop(over);
  };
  const timer = touch ? setTimeout(() => start(down.clientX, down.clientY), HOLD_MS) : undefined;

  window.addEventListener(
    "pointermove",
    (e) => {
      if (ghost) return move(e.clientX, e.clientY);
      if (Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) < SLOP) return;
      if (touch) end(false);
      else start(e.clientX, e.clientY);
    },
    { signal },
  );
  window.addEventListener("pointerup", () => end(true), { signal });
  window.addEventListener("pointercancel", () => end(false), { signal });
  window.addEventListener("keydown", (e) => e.key === "Escape" && end(false), { signal });
  window.addEventListener("touchmove", (e) => void (ghost && e.preventDefault()), { signal, passive: false });
}
