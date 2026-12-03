// A colour picker in the page's own material: a field with saturation across and brightness
// down for one hue, a hue strip under it, and the hex code. A pointer, a finger or the arrow
// keys move each, and every move reports the colour as #rrggbb. It is a popover, so it drops
// over the page from the control that opens it and closes on a click outside or Escape.

export interface Picker {
  el: HTMLElement;
  /** Shows a colour without reporting it. */
  set(hex: string): void;
}

const clamp = (x: number) => Math.min(1, Math.max(0, x));

function toHex(h: number, s: number, v: number): string {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return `#${[f(5), f(3), f(1)].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("")}`;
}

/** Hue, saturation and brightness of #rrggbb; a grey keeps the hue given. */
function toHsv(hex: string, hue: number): [number, number, number] {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  let h = hue;
  if (d) h = max === r ? 60 * (((g - b) / d + 6) % 6) : max === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4);
  return [h, max ? d / max : 0, max];
}

export function colourPicker(id: string, onChange: (hex: string) => void): Picker {
  const el = document.createElement("div");
  el.className = "picker";
  el.id = id;
  el.popover = "auto";
  el.innerHTML =
    '<div class="sv" role="slider" tabindex="0" aria-label="Saturation and brightness"><span class="thumb"></span></div>' +
    '<div class="hue" role="slider" tabindex="0" aria-label="Hue" aria-valuemin="0" aria-valuemax="360"><span class="thumb"></span></div>' +
    '<label class="hex"><span class="swatch"></span><input type="text" maxlength="7" spellcheck="false" autocomplete="off" aria-label="Hex code" /></label>';
  const sv = el.querySelector<HTMLDivElement>(".sv")!;
  const hue = el.querySelector<HTMLDivElement>(".hue")!;
  const input = el.querySelector("input")!;
  let [h, s, v] = [150, 0.6, 0.5];

  function show(typed = false) {
    const hex = toHex(h, s, v);
    el.style.setProperty("--h", String(h));
    el.style.setProperty("--c", hex);
    sv.querySelector<HTMLElement>(".thumb")!.style.cssText = `left:${s * 100}%;top:${(1 - v) * 100}%`;
    hue.querySelector<HTMLElement>(".thumb")!.style.left = `${(h / 360) * 100}%`;
    sv.setAttribute("aria-valuetext", `saturation ${Math.round(s * 100)}%, brightness ${Math.round(v * 100)}%`);
    hue.setAttribute("aria-valuenow", String(Math.round(h)));
    if (!typed) input.value = hex;
    return hex;
  }
  const change = (typed = false) => onChange(show(typed));

  // dragging: the field and the strip follow the pointer from the first touch
  function drag(target: HTMLElement, move: (x: number, y: number) => void) {
    const at = (e: PointerEvent) => {
      const r = target.getBoundingClientRect();
      move(clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height));
      change();
    };
    target.addEventListener("pointerdown", (e) => {
      target.setPointerCapture(e.pointerId);
      target.focus();
      at(e);
    });
    target.addEventListener("pointermove", (e) => target.hasPointerCapture(e.pointerId) && at(e));
  }
  drag(sv, (x, y) => ([s, v] = [x, 1 - y]));
  drag(hue, (x) => (h = x * 359.9));

  // the arrow keys move by one step, ten with Shift; they never reach the sheet's own arrows
  function keys(target: HTMLElement, step: (dx: number, dy: number, big: boolean) => void) {
    target.addEventListener("keydown", (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!d) return;
      e.preventDefault();
      e.stopPropagation();
      step(d[0], d[1], e.shiftKey);
      change();
    });
  }
  keys(sv, (dx, dy, big) => {
    s = clamp(s + dx * (big ? 0.1 : 0.01));
    v = clamp(v + dy * (big ? 0.1 : 0.01));
  });
  keys(hue, (dx, dy, big) => (h = Math.min(359.9, Math.max(0, h + (dx || dy) * (big ? 10 : 1)))));

  input.addEventListener("input", () => {
    const m = /^#?([0-9a-f]{6})$/i.exec(input.value.trim());
    if (!m) return;
    [h, s, v] = toHsv(`#${m[1].toLowerCase()}`, h);
    change(true);
  });
  input.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Enter") input.blur();
  });
  input.addEventListener("blur", () => show());

  return {
    el,
    set(hex: string) {
      [h, s, v] = toHsv(hex, h);
      show();
    },
  };
}
