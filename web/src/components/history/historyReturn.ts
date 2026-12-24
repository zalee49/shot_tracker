/** In memory only. Direct links have no list position to restore. */
let last: { id: number; url: string; top: number } | undefined;

export function rememberList(id: number) {
  last = { id, url: location.pathname + location.search, top: window.scrollY };
}

export function fromList(id: number) {
  return last?.id === id;
}

export function restoreList() {
  if (last?.url === location.pathname + location.search) {
    window.scrollTo(0, last.top);
  }
  last = undefined;
}
