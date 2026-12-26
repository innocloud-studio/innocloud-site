import { REQUEST_PATHS } from '@/lib/build';

/**
 * Two request paths behind a segmented control. public/studio.js swaps them; without script both
 * are shown one after the other and the control is hidden.
 */
export function RequestPaths() {
  return (
    <div className="paths" data-paths="" data-view="edge">
      <div className="segmented" role="tablist" aria-label="Compare request paths">
        {REQUEST_PATHS.map((path) => (
          <button
            key={path.view}
            type="button"
            role="tab"
            id={`tab-${path.view}`}
            aria-controls={`path-${path.view}`}
            aria-selected={path.view === 'edge'}
            tabIndex={path.view === 'edge' ? 0 : -1}
            data-view={path.view}
          >
            {path.tab}
          </button>
        ))}
        {/* The sliding indicator carries its own copy of the labels, so they invert as it passes. */}
        <span className="segmented__thumb" aria-hidden="true">
          <span className="segmented__labels">
            {REQUEST_PATHS.map((path) => (
              <span key={path.view}>{path.tab}</span>
            ))}
          </span>
        </span>
      </div>

      <div className="paths__panels">
        {REQUEST_PATHS.map((path) => (
          <div className={`path path--${path.view}`} key={path.view} role="tabpanel" id={`path-${path.view}`} aria-labelledby={`tab-${path.view}`}>
            <h3 className="path__title">{path.tab}</h3>
            <ol className="chain" aria-label={`Request path: ${path.tab}`}>
              {path.nodes.map(([name, note]) => (
                <li className="node" key={name}>
                  <span className="node__name">{name}</span>
                  <span className="node__note">{note}</span>
                </li>
              ))}
            </ol>
            <ul className="path__notes">
              {path.notes.map(([name, text]) => (
                <li key={name}>
                  <strong>{name}</strong>
                  <span>{text}</span>
                </li>
              ))}
            </ul>
            <p className="path__caption">{path.caption}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
