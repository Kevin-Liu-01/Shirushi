// The page's tooltips. Every control's title shows in one tip in the page's own lettering, under
// the control on hover or keyboard focus, and a control may add a second line in data-note. The
// tip is a manual popover so it shows above the sheet, which is a modal dialog in the top layer.

const WAIT = 350; // ms on a control before its tip shows
const WARM = 500; // ms after a tip hides during which the next one shows at once
const GAP = 8;

const tip = document.createElement("div");
tip.className = "tip";
tip.id = "tip";
tip.setAttribute("role", "tooltip");
tip.popover = "manual";
document.body.append(tip);

let timer = 0;
let hidAt = 0;
let current: HTMLElement | null = null;
let pending: HTMLElement | null = null;
/** The control last pressed, whose tip stays away until the pointer leaves it. */
let pressed: HTMLElement | null = null;

function place(el: HTMLElement): void {
  const r = el.getBoundingClientRect();
  const w = tip.offsetWidth, h = tip.offsetHeight;
  const x = Math.min(Math.max(GAP, r.left + r.width / 2 - w / 2), innerWidth - w - GAP);
  const below = r.bottom + GAP + h <= innerHeight - GAP;
  tip.style.left = `${x}px`;
  tip.style.top = `${below ? r.bottom + GAP : r.top - GAP - h}px`;
}

function show(el: HTMLElement): void {
  clearTimeout(timer);
  pending = null;
  current = el;
  const head = document.createElement("strong");
  head.textContent = el.dataset.tip ?? "";
  tip.replaceChildren(head);
  if (el.dataset.note) {
    const more = document.createElement("small");
    more.textContent = el.dataset.note;
    tip.append(more);
  }
  // showing again puts the tip last in the top layer, above a sheet opened since
  if (tip.matches(":popover-open")) tip.hidePopover();
  tip.classList.remove("on");
  tip.showPopover();
  place(el);
  el.setAttribute("aria-describedby", "tip");
  requestAnimationFrame(() => tip.classList.add("on"));
}

function hide(): void {
  clearTimeout(timer);
  pending = null;
  if (!current) return;
  current.removeAttribute("aria-describedby");
  current = null;
  hidAt = performance.now();
  tip.classList.remove("on");
  if (tip.matches(":popover-open")) tip.hidePopover();
}

const target = (e: Event) => (e.target instanceof Element ? e.target.closest<HTMLElement>("[data-tip]") : null);

/** Moves each title under `root` into the tip, naming a label's input by it so a screen reader
 * still hears the choice, and starts listening. */
export function tips(root: ParentNode = document): void {
  for (const el of root.querySelectorAll<HTMLElement>("[title]")) {
    el.dataset.tip = el.title;
    el.removeAttribute("title");
    const input = el instanceof HTMLLabelElement ? el.querySelector("input") : null;
    if (input && !input.hasAttribute("aria-label")) input.setAttribute("aria-label", el.dataset.tip);
  }
  document.addEventListener("pointerover", (e) => {
    if (e.pointerType === "touch") return;
    const el = target(e);
    if (!el || el === current || el === pending || el === pressed) return;
    hide();
    pending = el;
    timer = window.setTimeout(() => show(el), performance.now() - hidAt < WARM ? 0 : WAIT);
  });
  document.addEventListener("pointerout", (e) => {
    const el = target(e);
    if (!el || el.contains(e.relatedTarget as Node | null)) return;
    if (el === pressed) pressed = null;
    hide();
  });
  document.addEventListener("focusin", (e) => {
    const el = target(e);
    if (el && el !== pressed && el.matches(":focus-visible, :has(:focus-visible)")) show(el);
  });
  document.addEventListener("focusout", hide);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && current) hide();
  });
  addEventListener("scroll", hide, { passive: true, capture: true });
  // a press answers the control, so its tip steps aside until the pointer leaves it, as for the
  // colour menu it would cover
  document.addEventListener(
    "click",
    (e) => {
      hide();
      pressed = target(e);
    },
    { capture: true },
  );
}
