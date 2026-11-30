// The paste: how seal ink sits on paper. A filter frays the cut edge into a speckle and, in
// broad patches where the paste lay thin, lets the paper's fibre show through the red in
// small flecks, as in a real impression. Most of the red stays solid.
// It is SVG, so the page, the SVG file and the PNG (drawn from the SVG) carry the same paste.
// Frequencies are in seal units, where the long side is 1000.

export function pasteFilter(id: string, seed: number): string {
  const s = (k: number) => (seed * 7 + k) % 9973;
  return (
    `<filter id="${id}" x="-3%" y="-3%" width="106%" height="106%" color-interpolation-filters="sRGB">` +
    // the edge: displaced a few units by low noise, so it frays rather than cuts
    `<feTurbulence type="fractalNoise" baseFrequency="0.07" numOctaves="2" seed="${s(1)}" result="w"/>` +
    `<feDisplacementMap in="SourceGraphic" in2="w" scale="6" xChannelSelector="R" yChannelSelector="G" result="ink"/>` +
    // the fibre: fine streaky noise whose peaks are paper
    `<feTurbulence type="fractalNoise" baseFrequency="0.15 0.085" numOctaves="3" seed="${s(2)}" result="f"/>` +
    `<feColorMatrix in="f" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 14 -7.9" result="fibre"/>` +
    // the patches where the paste lay thin, which is where the fibre shows
    `<feTurbulence type="fractalNoise" baseFrequency="0.009" numOctaves="2" seed="${s(3)}" result="m"/>` +
    `<feColorMatrix in="m" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 7 -3.3" result="thin"/>` +
    `<feComposite in="fibre" in2="thin" operator="arithmetic" k1="1" result="holes"/>` +
    `<feComposite in="ink" in2="holes" operator="out"/>` +
    `</filter>`
  );
}
