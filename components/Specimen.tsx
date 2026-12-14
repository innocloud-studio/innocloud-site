import { LAB_RUN, LIGHTHOUSE } from '@/lib/build';

/*
 * The specimen: one example page, drawn in layers that app/stage.css reveals from custom
 * properties. It is a picture to assistive technology (role="img"); the four step notes beside it
 * carry the same facts as text. No client work and no stock photography appears in it.
 */

const columns = (margin: number, count: number) =>
  Array.from({ length: count + 1 }, (_, i) => `${(margin + (i * (100 - 2 * margin)) / count).toFixed(3)}%`);

const GRIDS = [
  { className: 'grid--wide', x: columns(4, 12), y: ['9%', '17.5%', '26%', '34.5%', '43%', '51.5%', '60%', '68.5%'] },
  { className: 'grid--compact', x: columns(6, 4), y: ['5%', '15%', '25%', '35%', '45%', '55%', '65%'] },
];

const LEDGER = [
  ['01', 'Visit', 'Hours and directions'],
  ['02', 'Work', 'What we make'],
  ['03', 'Book', 'Reserve a time'],
] as const;

const NODES = ['PIT', 'IAD', 'EWR', 'ORD', 'LHR', 'NRT'] as const;

/** Where each node sits across the diagram, out of 1000. Diagrammatic, not geographic. */
const STOPS = [40, 230, 420, 590, 780, 960] as const;

/** One drawing per specimen shape, each with a viewBox that matches its frame. */
const MAPS = [
  { name: 'wide', height: 120, dot: 4, rise: [22, 42, 62, 84, 106] },
  { name: 'compact', height: 260, dot: 11, rise: [48, 94, 140, 186, 232] },
] as const;

function Grid() {
  return (
    <svg className="specimen__grid" data-scene-layer="grid" data-svg-role="chart" aria-hidden="true" focusable="false">
      {GRIDS.map((grid) => (
        <g className={grid.className} key={grid.className}>
          {grid.x.map((x, i) => (
            <line key={x} className={i === 0 || i === grid.x.length - 1 ? 'redline' : undefined} x1={x} x2={x} y1="0" y2="100%" pathLength={1} />
          ))}
          {grid.y.map((y) => (
            <line key={y} x1="0" x2="100%" y1={y} y2={y} pathLength={1} />
          ))}
        </g>
      ))}
    </svg>
  );
}

function Page() {
  return (
    <span className="page" data-scene-layer="page">
      <span className="page__title">
        <span className="wire wire--box">
          <span className="bar bar--head" />
          <span className="bar bar--head bar--short" />
          <span className="bar" />
          <span className="bar bar--short" />
        </span>
        <span className="type">
          <span className="type__kicker">Your business · Pittsburgh</span>
          <span className="type__headline">
            <span>Open early,</span>
            <span>made by hand.</span>
          </span>
          <span className="type__deck">Hours, services and one way to reach you, on a single fast page.</span>
          <span className="type__cta">Get in touch</span>
        </span>
      </span>

      <span className="page__ledger">
        {LEDGER.map(([index, name, text]) => (
          <span className="row" key={index}>
            <span className="wire wire--row">
              <span className="bar" />
            </span>
            <span className="type type--row">
              <span className="row__index">{index}</span>
              <span className="row__name">{name}</span>
              <span className="row__text">{text}</span>
            </span>
          </span>
        ))}
      </span>

      <span className="page__plate">
        <span className="wire wire--box wire--cross" />
        <span className="plate">
          <span className="plate__art">
            {/* Each guide is an empty inline box as tall as the metric it names, so it sits on it. */}
            <span className="plate__glyph">
              Aa
              <i className="guide guide--cap">
                <b>cap</b>
              </i>
              <i className="guide guide--x">
                <b>x</b>
              </i>
              <i className="guide guide--base">
                <b>base</b>
              </i>
            </span>
          </span>
          <span className="plate__caption">Plate 01 · Libre Caslon</span>
        </span>
      </span>

      <span className="dim dim--cols">
        <span>12-col</span>
      </span>
      <span className="dim dim--measure">
        <span>64ch</span>
      </span>
      <span className="dim dim--shift">
        <span>0 CLS</span>
      </span>
    </span>
  );
}

function SheetPanel() {
  return (
    <span className="panel panel--sheet">
      <span className="cell">
        <span className="cell__label">Sheet</span>
        <span className="cell__value">Home · rev A</span>
      </span>
      <span className="cell">
        <span className="cell__label">Grid</span>
        <span className="cell__value">12 col · 8px</span>
      </span>
      <span className="cell">
        <span className="cell__label">Drawn</span>
        <span className="cell__value">Zeke + Andrew</span>
      </span>
      <span className="cell cell--tokens">
        <span className="cell__label">Tokens</span>
        <span className="swatches">
          <span className="swatch swatch--paper">
            <i />
            paper
          </span>
          <span className="swatch swatch--ink">
            <i />
            ink
          </span>
          <span className="swatch swatch--red">
            <i />
            redline
          </span>
        </span>
      </span>
    </span>
  );
}

function GatePanel() {
  return (
    <span className="panel panel--gate">
      <span className="panel__head">Studio QA gate · this site, lab run</span>
      <span className="checks">
        {LAB_RUN.map((check) => (
          <span className="check" key={check.label}>
            <span className="check__label">
              {check.label}
              <svg className="check__tick" data-svg-role="icon" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false">
                <path d="M2 6.5 4.8 9 10 3" pathLength={1} />
              </svg>
            </span>
            <span className="check__result">
              <span className="check__wait">···</span>
              <span className="check__value">{check.value}</span>
            </span>
          </span>
        ))}
      </span>
      <span className="dials">
        {LIGHTHOUSE.map((name) => (
          <span className="dial" key={name}>
            <span className="dial__face">
              <svg data-svg-role="chart" viewBox="0 0 36 36" aria-hidden="true" focusable="false">
                <circle className="dial__track" cx="18" cy="18" r="16" />
                <circle className="dial__arc" cx="18" cy="18" r="16" pathLength={100} transform="rotate(-90 18 18)" />
              </svg>
              <span className="dial__score">100</span>
            </span>
            <span className="dial__label">{name}</span>
          </span>
        ))}
      </span>
    </span>
  );
}

function EdgePanel() {
  return (
    <span className="panel panel--edge">
      <span className="panel__head">Published to Cloudflare’s edge · schematic</span>
      <span className="route">
        {MAPS.map((map) => {
          const base = map.height - 4 - map.dot;
          return (
            <svg className={`route__map--${map.name}`} data-svg-role="chart" viewBox={`0 0 1000 ${map.height}`} aria-hidden="true" focusable="false" key={map.name}>
              {STOPS.slice(1).map((x, i) => (
                <path className="route__arc" key={x} d={`M40 ${base}A${(x - 40) / 2} ${map.rise[i]} 0 0 1 ${x} ${base}`} pathLength={1} />
              ))}
              <path className="route__base" d={`M0 ${base}H1000`} />
              {STOPS.map((x) => (
                <circle className="route__node" key={x} cx={x} cy={base} r={map.dot} />
              ))}
            </svg>
          );
        })}
        <span className="route__labels">
          {NODES.map((node) => (
            <span key={node}>{node}</span>
          ))}
        </span>
      </span>
    </span>
  );
}

function Cursor({ name }: { name: 'Zeke' | 'Andrew' }) {
  return (
    <span className={`cursor cursor--${name.toLowerCase()}`}>
      {/* The tip sits on the cursor's own origin, so a target's coordinates are where it points. */}
      <svg data-svg-role="icon" viewBox="0 0 13 19" width="13" height="19" aria-hidden="true" focusable="false">
        <path d="M.5.5v15l3.8-3.5 2.7 6.2 3-1.3-2.7-6H12.5z" />
      </svg>
      <span className="cursor__tag">{name}</span>
    </span>
  );
}

export function Specimen() {
  return (
    <div
      className="specimen"
      role="img"
      aria-label="Specimen page for an example business: ruled on a 12-column grid, typeset, checked by the studio gate, then published to Cloudflare’s edge at https://yourbusiness.com. The Zeke and Andrew cursors show who is working."
    >
      <div className="specimen__chrome">
        <span className="specimen__sheet">
          Sheet{' '}
          <span className="swap">
            <span>01</span>
            <span>02</span>
            <span>03</span>
            <span>04</span>
          </span>
          /04
        </span>
        <span className="specimen__address">
          <span className="specimen__address--draft">draft · yourbusiness</span>
          <span className="specimen__address--live">
            <svg className="lock" data-svg-role="icon" viewBox="0 0 12 14" width="10" height="12" aria-hidden="true" focusable="false">
              <path className="lock__shackle" d="M3.5 6V4a2.5 2.5 0 0 1 5 0v2" />
              <path d="M1.5 6h9v6.5h-9z" />
            </svg>
            https://yourbusiness.com
          </span>
        </span>
        <span className="specimen__state swap">
          <span>Blueprint</span>
          <span>Typeset</span>
          <span>QA gate</span>
          <span>Live</span>
        </span>
      </div>

      <div className="specimen__ruler">
        <span>0</span>
        <span>320</span>
        <span>640</span>
        <span>960</span>
        <span>1280</span>
      </div>

      <div className="specimen__canvas">
        <Grid />
        <Page />
        <span className="band" data-scene-layer="band">
          <SheetPanel />
          <GatePanel />
          <EdgePanel />
        </span>
        <Cursor name="Zeke" />
        <Cursor name="Andrew" />
      </div>

      <div className="specimen__status">
        <span>Specimen · example page</span>
        <span className="swap swap--end">
          <span>12 columns · 8px baseline</span>
          <span>Tokens · paper, ink, redline</span>
          <span>Gate · four checks</span>
          <span className="settle">
            <span className="settle__wait">Publishing…</span>
            <span className="settle__done">Client-Owned · Global Edge · $0 Bloat</span>
          </span>
        </span>
      </div>
    </div>
  );
}
