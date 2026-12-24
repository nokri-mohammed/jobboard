/** True on the n-th click of a quick run; a pause starts the count again. */
export function countClicks(needed: number, gapMs: number) {
  let count = 0;
  let last = -Infinity;
  return (now: number): boolean => {
    count = now - last <= gapMs ? count + 1 : 1;
    last = now;
    if (count < needed) return false;
    count = 0;
    return true;
  };
}
