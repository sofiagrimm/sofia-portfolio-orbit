// kpaint.mjs: paints fills and outlines with kalakar (the hand-drawn-svg skill) and prints one SVG.
// stdin: {w,h,items:[{d, fill, stroke, sw, style:{...}}]}
import { render } from 'kalakar';
let s = ''; for await (const c of process.stdin) s += c;
const job = JSON.parse(s); const out = [];
for (const it of job.items) {
  const style = Object.assign({ seed: it.seed || 7, stroke: it.stroke ? '#000' : 'none', strokeWidth: it.sw || 2, fill: it.fill || 'none' }, it.style || {});
  const art = render(it.d, style);
  for (const d of art.pigments.filter(Boolean)) out.push(`<path d="${d}" fill="${it.fill}" fill-rule="evenodd" opacity="${it.op || 1}"/>`);
  for (const d of art.pigmentStrokes.filter(Boolean)) out.push(`<path d="${d}" fill="none" stroke="${it.hatch || it.fill}" stroke-width="${it.hw || 1.4}" stroke-linecap="round" opacity="${it.hop || 1}"/>`);
  if (it.stroke) for (const d of art.strokes.filter(Boolean)) out.push(`<path d="${d}" fill="none" stroke="${it.stroke}" stroke-width="${it.sw || 2}" stroke-linecap="round" stroke-linejoin="round"/>`);
}
process.stdout.write(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${job.w} ${job.h}" width="${job.w}" height="${job.h}">${out.join('')}</svg>`);
