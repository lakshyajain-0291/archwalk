import { useEffect, useRef } from 'react';
import { basicSetup, EditorView } from 'codemirror';
import { json } from '@codemirror/lang-json';

/** CodeMirror with JSON highlighting. Loaded lazily; the page shows a textarea until it arrives. */
export default function Editor({ value, onChange, label }: { value: string; onChange: (text: string) => void; label: string }) {
  const host = useRef<HTMLDivElement>(null);
  const change = useRef(onChange);
  change.current = onChange;

  useEffect(() => {
    const view = new EditorView({
      doc: value,
      parent: host.current!,
      extensions: [
        basicSetup,
        json(),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ 'aria-label': label }),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) change.current(u.state.doc.toString());
        }),
      ],
    });
    return () => view.destroy();
    // The parent remounts the editor (key) to load a different document.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div className="pg-editor" ref={host} />;
}
