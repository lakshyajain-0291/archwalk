// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { drawDiagram, layoutDiagram, renderSvg } from '../src';
import { URL_SHORTENER } from './fixtures/url-shortener';

const parse = (svg: string) => new DOMParser().parseFromString(svg, 'image/svg+xml');

describe('renderSvg', () => {
  it('produces a well-formed SVG document for both themes', () => {
    for (const theme of ['paper', 'blueprint'] as const) {
      const doc = parse(renderSvg(URL_SHORTENER, { theme, width: 768 }));
      expect(doc.getElementsByTagName('parsererror')).toHaveLength(0);
      expect(doc.documentElement.tagName).toBe('svg');
      expect(doc.documentElement.getAttribute('xmlns')).toBe('http://www.w3.org/2000/svg');
    }
  });

  it('draws every node at the coordinates the layout gives', () => {
    const width = 1280;
    const layout = layoutDiagram(URL_SHORTENER, width, { nodeHeight: 60 });
    const doc = parse(renderSvg(URL_SHORTENER, { width }));
    const boxes = [...doc.querySelectorAll('rect.n-box')];
    for (const n of layout.nodes.filter((n) => n.node.kind !== 'cluster')) {
      const hit = boxes.find((b) => Number(b.getAttribute('x')) === n.x && Number(b.getAttribute('y')) === n.y);
      expect(hit, n.id).toBeDefined();
      expect(Number(hit!.getAttribute('width'))).toBe(n.w);
    }
    expect(doc.documentElement.getAttribute('viewBox')).toBe(`0 0 ${layout.width} ${layout.height}`);
  });

  it('has one path per edge, numbered markers and a label for every node', () => {
    const doc = parse(renderSvg(URL_SHORTENER));
    expect(doc.querySelectorAll('path.e-line')).toHaveLength(URL_SHORTENER.edges.length);
    expect([...doc.querySelectorAll('.e-mark-n')].map((t) => t.textContent)).toEqual(URL_SHORTENER.edges.map((_, i) => String(i + 1)));
    const labels = [...doc.querySelectorAll('.n-label')].map((t) => t.textContent).join(' ');
    for (const n of URL_SHORTENER.nodes) for (const word of n.label.split(' ')) expect(labels).toContain(word);
  });

  it('is labelled by a title and a description', () => {
    const doc = parse(renderSvg(URL_SHORTENER));
    const svg = doc.documentElement;
    expect(svg.getAttribute('role')).toBe('img');
    const [t, d] = svg.getAttribute('aria-labelledby')!.split(' ');
    expect(doc.getElementById(t)?.textContent).toBe(URL_SHORTENER.title);
    expect(doc.getElementById(d)?.textContent).toContain(`${URL_SHORTENER.nodes.length} components`);
  });

  it('lights a flow step and numbers only its connections', () => {
    const step = URL_SHORTENER.flows[0].steps[0];
    const doc = parse(renderSvg(URL_SHORTENER, { lit: step, stepNumber: 1 }));
    expect(doc.querySelectorAll('.e-mark-n')).toHaveLength(step.edges.length);
    const litNodes = [...doc.querySelectorAll('g[data-lit="true"] .n-box')];
    expect(litNodes.length).toBeGreaterThanOrEqual(step.nodes.length);
    expect(doc.querySelectorAll('g[data-dim="true"]').length).toBeGreaterThan(0);
  });

  it('escapes text and can leave the stylesheet out', () => {
    const spec = { ...URL_SHORTENER, title: 'A <b> & "c"' };
    const svg = renderSvg(spec, { css: false });
    expect(svg).not.toContain('<b>');
    expect(svg).not.toContain('<style');
    expect(parse(svg).getElementsByTagName('parsererror')).toHaveLength(0);
  });

  it('uses the same elements as drawDiagram, so React and static output agree', () => {
    const { elements } = drawDiagram(URL_SHORTENER, 768, { theme: 'blueprint' });
    const doc = parse(renderSvg(URL_SHORTENER, { width: 768, theme: 'blueprint' }));
    const top = [...doc.documentElement.children].filter((c) => c.tagName === 'g');
    expect(top).toHaveLength(elements.length);
  });
});
