import { ArchitectureFigure, useDiagramSelection } from '@archwalk/react';
import { spec } from './spec';

// The list is the keyboard surface (one tab stop, arrow keys, Escape); the drawing mirrors it.
export function ExplorableFigure() {
  const selection = useDiagramSelection(spec);
  return (
    <>
      <ArchitectureFigure spec={spec} className="aw-paper" lit={selection.lit} selected={selection.selected} onSelect={selection.select} />
      <ul aria-label="Components">
        {selection.ids.map((id) => {
          const node = spec.nodes.find((n) => n.id === id)!;
          return (
            <li key={id}>
              <button type="button" {...selection.itemProps(id)}>
                {node.label}: {node.description}
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}
