import { Fragment } from 'react';
import { BEATS } from '@/lib/build';
import { SectionIndex } from './SectionIndex';
import { Specimen } from './Specimen';

/**
 * The studio's one scroll scene. app/stage.css pins it where motion is allowed and the window can hold
 * it, and public/studio.js drives it from the scroll: scrubbed on wide screens, in four whole steps on
 * phones and tablets. Unpinned, the same specimen switches beats in place on a tap. Without script it
 * shows the finished page with all four steps.
 */
export function DraftingTable() {
  return (
    <section id="process" className="section draft" aria-labelledby="process-heading">
      <div className="wrap section-head">
        <SectionIndex n={2}>How we build</SectionIndex>
        <h2 id="process-heading" className="t-display">
          One page, four beats.
        </h2>
        <p className="muted">
          From a ruled sheet to a live address. Every project starts with a short discovery call:{' '}
          <a href="/services#how-it-runs">how a project runs</a>.
        </p>
      </div>

      <div
        className="draft__track"
        data-scene="drafting-table"
        data-scene-purpose="Shows one page going from a ruled blueprint to a live Cloudflare edge launch, beat by beat."
      >
        <div className="draft__stage" data-scene-stage="">
          <div className="wrap draft__grid">
            <div className="draft__specimen" data-scene-static="">
              <Specimen />
            </div>

            <div className="draft__controls">
              <div className="beats" role="group" aria-label="Build beats">
                {BEATS.map((beat, i) => (
                  <Fragment key={beat.name}>
                    <h3 className="beat__title">
                      <button type="button" disabled data-beat-button="" aria-describedby={`beat-${i + 1}`}>
                        <span className="beat__number">{String(i + 1).padStart(2, '0')}</span>{' '}
                        <span className="beat__full">{beat.name}</span>
                        <span className="beat__short">{beat.short}</span>
                      </button>
                    </h3>
                    <p className="beat__note" id={`beat-${i + 1}`} data-active={i === 0 ? '' : undefined}>
                      {/* Below 64rem the steps show a short name, so the note repeats the full one. Its button already says it aloud. */}
                      <span className="beat__heading" aria-hidden="true">
                        <span className="beat__number">{String(i + 1).padStart(2, '0')}</span> {beat.name}
                      </span>
                      {beat.text}
                    </p>
                  </Fragment>
                ))}
              </div>
              <div className="draft__rail" data-scene-motion="" aria-hidden="true">
                <span />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
