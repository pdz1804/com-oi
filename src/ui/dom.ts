// Short element builder. Text always goes through textContent, so no foreign markup can get into the page.
type Kid = Node | string | number | null | undefined | false;
type Attribute = string | number | boolean | null | undefined;
// Method syntax on purpose: a handler may ask for a narrower event, such as PointerEvent.
type Handlers = { [K in keyof HTMLElementEventMap]?: { bivarianceHack(e: Event): void }['bivarianceHack'] };
type Props = { on?: Handlers; [attribute: string]: Attribute | Handlers };
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  p: Props = {},
  ...kids: (Kid | Kid[])[]
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(p)) {
    if (v === undefined || v === null || v === false) continue;
    if (typeof v === 'object') for (const [n, f] of Object.entries(v)) e.addEventListener(n, f);
    else if (k === 'style') e.style.cssText = String(v);
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  e.append(
    ...kids
      .flat()
      .filter((x): x is Node | string | number => x !== null && x !== undefined && x !== false)
      .map((x) => (typeof x === 'number' ? String(x) : x)),
  );
  return e;
}
const ICON: Record<string, string> = {
  star: '<path d="M12 2.2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.4l-6.1 3.4 1.4-6.8L2.2 9.3l6.9-.8z" fill="currentColor"/>',
  clock:
    '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 7v5.4l3.4 2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  bowl: '<path d="M2.5 11h19a9.5 8.6 0 0 1-6 8.3V21h-7v-1.7A9.5 8.6 0 0 1 2.5 11z" fill="currentColor"/><path d="M8 8c-1.4-1.6 1.4-2.6 0-4.4M12.4 8c-1.4-1.6 1.4-2.6 0-4.4M16.8 8c-1.4-1.6 1.4-2.6 0-4.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  chili:
    '<path d="M4 7c1.4-.4 2.8 0 3.6 1.2C10 12 14.600 16.500 21 17.500c-6.500 3.200-14 1-16.500-5C3.700 10.700 3.300 8.800 4 7z" fill="currentColor"/><path d="M5.800 7.200C5.500 5.500 6.200 4 8 3.200" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  flame:
    '<path d="M12.200 2c.8 3.600 5.800 6 5.800 11.400A6 6.600 0 0 1 6 13.600c0-2.500 1.300-4 2.500-5.300.2 1.500.9 2.500 1.800 2.900C9.800 7.700 10.600 4.200 12.200 2z" fill="currentColor"/>',
  sound:
    '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor"/><path d="M15 9a4.200 4.200 0 0 1 0 6M17.600 6.500a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  mute: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" fill="currentColor"/><path d="M16 9.500l5 5M21 9.500l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  book: '<path d="M4 4.500C7 3.500 10 4 12 5.600 14 4 17 3.500 20 4.500v14c-3-1-6-.5-8 1.100-2-1.600-5-2.100-8-1.100z" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"/><path d="M12 5.600v14" stroke="currentColor" stroke-width="2"/>',
  close: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.800" stroke-linecap="round"/>',
  left: '<path d="M14.500 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  right:
    '<path d="M9.500 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  bulb: '<path d="M12 2.500a6.500 6.500 0 0 1 4 11.600c-.9.8-1.200 1.400-1.200 2.400H9.200c0-1-.3-1.600-1.200-2.400a6.500 6.500 0 0 1 4-11.600zM9.500 18.500h5M10.300 21h3.400" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  check:
    '<path d="M5 12.500l4.600 4.600L19.200 7.200" fill="none" stroke="currentColor" stroke-width="3.200" stroke-linecap="round" stroke-linejoin="round"/>',
};
export function icon(n: keyof typeof ICON, size = 22): SVGSVGElement {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('width', String(size));
  s.setAttribute('height', String(size));
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = ICON[n] ?? '';
  return s;
}
export const stars = (n: number, size = 20) =>
  h(
    'span',
    { class: 'sao', role: 'img', 'aria-label': `${n} trên 3 sao` },
    [0, 1, 2].map((i) => {
      const s = icon('star', size);
      if (i >= n) s.classList.add('tat');
      return s;
    }),
  );
export const thumb = (id: string, alt = '') =>
  h('img', { src: `mon/${id}.webp`, alt, width: 160, height: 160, draggable: 'false' });

/** Full-page sheet. <dialog> keeps the focus inside by itself. */
export function sheet(cls: string, build: (close: () => void) => Kid[], onClose?: () => void): HTMLDialogElement {
  const d = h('dialog', { class: `to ${cls}` }),
    close = () => d.close();
  d.append(
    h('button', { class: 'nut tron dong', 'aria-label': 'Đóng', on: { click: close } }, icon('close', 20)),
    ...(build(close).filter(Boolean) as Node[]),
  );
  d.addEventListener('click', (e) => {
    if (e.target === d) close();
  });
  d.addEventListener('close', () => {
    d.remove();
    onClose?.();
  });
  document.body.append(d);
  d.showModal();
  return d;
}
export const wait = (ms: number, sig?: AbortSignal) =>
  new Promise<void>((ok, no) => {
    const t = setTimeout(ok, ms);
    sig?.addEventListener(
      'abort',
      () => {
        clearTimeout(t);
        no(new DOMException('left the kitchen', 'AbortError'));
      },
      { once: true },
    );
  });
