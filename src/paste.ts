// The paste: how seal ink sits on paper. A filter frays the cut edge into a speckle, leaves a
// fine pinhole grain across all the red, and in broad patches where the paste lay thin lets
// the paper's fibre show through in flecks, as real impressions do. Each impression takes a
// different amount of paste, from heavy to light, as one seal printed five times does.
// It is SVG, so the page, the SVG file and the PNG (drawn from the SVG) carry the same paste.
// Frequencies are in seal units, where the long side is 1000.

/** How light the paste lies for a seed, 0 heavy to 1 light. */
export function lightness(seed: number): number {
  return 0.15 + 0.7 * ((seed * 0.6180339887) % 1);
}

export function pasteFilter(id: string, seed: number): string {
  const s = (k: number) => (seed * 7 + k) % 9973;
  const light = lightness(seed);
  const thin = (4.25 - 1.35 * light).toFixed(2); // a lighter impression has more thin patches
  return (
    `<filter id="${id}" x="-3%" y="-3%" width="106%" height="106%" color-interpolation-filters="sRGB">` +
    // the edge: displaced a few units by low noise, so it frays rather than cuts
    `<feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="2" seed="${s(1)}" result="w"/>` +
    `<feDisplacementMap in="SourceGraphic" in2="w" scale="6" xChannelSelector="R" yChannelSelector="G" result="ink"/>` +
    // the fibre: fine streaky noise whose peaks are paper
    `<feTurbulence type="fractalNoise" baseFrequency="0.15 0.085" numOctaves="3" seed="${s(2)}" result="f"/>` +
    `<feColorMatrix in="f" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 14 -7.9" result="fibre"/>` +
    // the grain: the highest peaks are pinholes everywhere, however heavy the paste
    `<feColorMatrix in="f" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 30 -22.4" result="grain"/>` +
    // the patches where the paste lay thin, which is where the fibre shows
    `<feTurbulence type="fractalNoise" baseFrequency="0.009" numOctaves="2" seed="${s(3)}" result="m"/>` +
    `<feColorMatrix in="m" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 7 -${thin}" result="thin"/>` +
    `<feComposite in="fibre" in2="thin" operator="arithmetic" k1="1" result="patchy"/>` +
    `<feComposite in="patchy" in2="grain" operator="arithmetic" k2="1" k3="1" result="holes"/>` +
    `<feComposite in="ink" in2="holes" operator="out"/>` +
    `</filter>`
  );
}
