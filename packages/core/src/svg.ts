import { describeDiagram, drawDiagram, resolveTheme, type AttrValue, type DrawOptions, type SvgElement, type ThemeName } from './draw';
import type { ArchitectureSpec } from './types';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const attrs = (a: Record<string, AttrValue>) =>
  Object.entries(a)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => ` ${k}="${esc(String(v))}"`)
    .join('');

const styleAttr = (s: SvgElement['style']) =>
  s ? ` style="${esc(Object.entries(s).map(([k, v]) => `${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}:${v}`).join(';'))}"` : '';

/** Serializes drawn elements to SVG markup. */
export function serializeSvg(el: SvgElement | string): string {
  if (typeof el === 'string') return esc(el);
  const inner = (el.children ?? []).map(serializeSvg).join('');
  const open = `<${el.tag}${attrs(el.attrs)}${styleAttr(el.style)}`;
  return inner ? `${open}>${inner}</${el.tag}>` : `${open}/>`;
}

/**
 * Default look for each theme, written with custom properties so a page can
 * restyle a figure (`--aw-accent: teal`) without touching the markup. Dark
 * values apply under prefers-color-scheme, which also works inside an <img>.
 */
const PAPER_CSS = `
.aw-paper{--aw-bg:#fdfdfc;--aw-ink:#16181d;--aw-ink-2:#4b505b;--aw-ink-3:#6b7180;--aw-rule:#9ba1ad;--aw-accent:#1f4bb8;--aw-accent-fill:rgba(31,75,184,.09);--aw-font:'Source Serif 4',Georgia,serif;--aw-mono:'Source Code Pro',ui-monospace,Menlo,monospace}
@media (prefers-color-scheme:dark){.aw-paper{--aw-bg:#121418;--aw-ink:#e7e8eb;--aw-ink-2:#aeb3bd;--aw-ink-3:#8c929e;--aw-rule:#4c525e;--aw-accent:#93b2ff;--aw-accent-fill:rgba(147,178,255,.12)}}
.aw-paper .aw-ground{fill:var(--aw-bg)}
.aw-paper text{font-family:var(--aw-mono);fill:var(--aw-ink)}
.aw-paper .n-box{fill:var(--aw-bg);stroke:var(--aw-ink);stroke-width:1}
.aw-paper .n-box[data-kind=external]{stroke-dasharray:5 3}
.aw-paper .n-box[data-status=planned]{stroke-dasharray:2 3;stroke:var(--aw-ink-3)}
.aw-paper .n-label{font-family:var(--aw-font);font-size:15px;font-weight:600}
.aw-paper .n-kind,.aw-paper .g-label{font-size:12px;fill:var(--aw-ink-3)}
.aw-paper .g-box{fill:none;stroke:var(--aw-rule);stroke-dasharray:1 4;stroke-linecap:round}
.aw-paper .e-line{fill:none;stroke:var(--aw-ink-2);stroke-width:1.1}
.aw-paper .e-line[data-async=true]{stroke-dasharray:5 4}
.aw-paper .e-head{fill:var(--aw-ink-2)}
.aw-paper .e-mark{fill:var(--aw-bg);stroke:var(--aw-ink-2)}
.aw-paper .e-mark-n{font-size:12px;font-weight:500}
.aw-paper .e-pulse{fill:var(--aw-accent)}
.aw-paper g[data-dim=true]{opacity:.28}
.aw-paper g[data-lit=true] .n-box{stroke:var(--aw-accent);stroke-width:1.75;fill:var(--aw-accent-fill)}
.aw-paper g[data-lit=true] .e-line{stroke:var(--aw-accent);stroke-width:1.6}
.aw-paper g[data-lit=true] .e-head{fill:var(--aw-accent)}
.aw-paper g[data-lit=true] .e-mark{stroke:var(--aw-accent);fill:var(--aw-accent-fill)}
.aw-paper .n-hit{fill:transparent;cursor:pointer}`;

const BLUEPRINT_CSS = `
.aw-blueprint{--aw-bg:#0c2c4c;--aw-bg-2:#0f3457;--aw-ink:#eef4fa;--aw-ink-2:#b4c8dc;--aw-line:rgba(232,241,250,.86);--aw-line-2:rgba(232,241,250,.5);--aw-accent:#ff7a1f;--aw-font:'Archivo','Helvetica Neue',Arial,sans-serif;--aw-mono:'Martian Mono',ui-monospace,Menlo,monospace}
.aw-blueprint .aw-ground{fill:var(--aw-bg)}
.aw-blueprint text{font-family:var(--aw-font)}
.aw-blueprint .n-box{fill:var(--aw-bg);stroke:var(--aw-line);stroke-width:1.25}
.aw-blueprint .n-box[data-kind=external]{stroke-dasharray:6 4}
.aw-blueprint .n-box[data-status=planned]{stroke-dasharray:2 4;stroke:var(--aw-line-2)}
.aw-blueprint .n-tick{stroke:var(--aw-accent);stroke-width:2;fill:none;opacity:0}
.aw-blueprint .n-label{fill:var(--aw-ink);font-size:15px;font-weight:650;font-stretch:75%;letter-spacing:.02em}
.aw-blueprint .n-kind{fill:var(--aw-ink-2);font-stretch:85%;letter-spacing:.04em;text-transform:uppercase;font-size:12px}
.aw-blueprint .g-box{fill:none;stroke:var(--aw-line-2);stroke-dasharray:10 3 2 3}
.aw-blueprint .g-label{fill:var(--aw-ink-2);font-weight:600;font-stretch:75%;letter-spacing:.05em;font-size:12px}
.aw-blueprint .e-line{fill:none;stroke:var(--aw-line-2);stroke-width:1.25}
.aw-blueprint .e-line[data-async=true]{stroke-dasharray:5 4}
.aw-blueprint .e-draw{display:none}
.aw-blueprint .e-head{fill:var(--aw-line)}
.aw-blueprint .e-mark{fill:var(--aw-bg);stroke:var(--aw-line)}
.aw-blueprint .e-mark-n{fill:var(--aw-ink);font-family:var(--aw-mono);font-size:12px}
.aw-blueprint .e-pulse{fill:var(--aw-accent)}
.aw-blueprint [data-dim=true]{opacity:.32}
.aw-blueprint [data-lit=true] .e-line{stroke:var(--aw-accent);stroke-width:2}
.aw-blueprint [data-lit=true] .e-head{fill:var(--aw-accent)}
.aw-blueprint [data-lit=true] .e-mark{stroke:var(--aw-accent)}
.aw-blueprint [data-lit=true] .n-box{fill:var(--aw-bg-2)}
.aw-blueprint [data-selected=true] .n-tick{opacity:1}
.aw-blueprint .n-hit{fill:transparent;cursor:pointer}`;

/** The default stylesheet for a built-in theme (scoped to the class `aw-<theme>`). */
export const themeCss = (theme: ThemeName): string => (theme === 'blueprint' ? BLUEPRINT_CSS : PAPER_CSS).trim();

export interface RenderSvgOptions extends Omit<DrawOptions, 'hits' | 'drawLines'> {
  /** Layout width in px (default 960). */
  width?: number;
  theme?: ThemeName;
  /** Embed the theme's default stylesheet (default true). Turn off when the page styles `.aw-<theme>`. */
  css?: boolean;
  /** Paint the theme's background behind the drawing (default true), so it reads on any page colour. */
  background?: boolean;
  /** Prefix for the title and description ids, so several SVGs can share a page (default the spec id). */
  idPrefix?: string;
}

/**
 * A complete, static SVG document for a spec: no JavaScript, no external
 * files. Usable as a file, an <img>, inline HTML or server-rendered markup.
 */
export function renderSvg(spec: ArchitectureSpec, options: RenderSvgOptions = {}): string {
  const themeName = options.theme ?? 'paper';
  const theme = resolveTheme(themeName);
  const { layout, elements } = drawDiagram(spec, options.width ?? 960, { ...options, theme });
  const id = (options.idPrefix ?? spec.id).replace(/[^\w-]/g, '-');
  const background: SvgElement[] =
    options.background === false ? [] : [{ tag: 'rect', attrs: { class: 'aw-ground', x: 0, y: 0, width: layout.width, height: layout.height } }];
  const root: SvgElement = {
    tag: 'svg',
    attrs: {
      xmlns: 'http://www.w3.org/2000/svg',
      class: `aw-diagram aw-${theme.name}`,
      width: layout.width,
      height: layout.height,
      viewBox: `0 0 ${layout.width} ${layout.height}`,
      role: 'img',
      'aria-labelledby': `${id}-title ${id}-desc`,
    },
    children: [
      { tag: 'title', attrs: { id: `${id}-title` }, children: [spec.title] },
      { tag: 'desc', attrs: { id: `${id}-desc` }, children: [`${describeDiagram(spec)} ${spec.caption}`.trim()] },
      ...(options.css === false ? [] : [{ tag: 'style', attrs: {}, children: [themeCss(themeName)] }]),
      ...background,
      ...elements,
    ],
  };
  return serializeSvg(root);
}
