import { SHOT_WIDTHS, type Project } from '@/lib/work';
import { ArrowOut } from './Arrow';

function ScrollWheel() {
  return (
    <svg className="icon" viewBox="0 0 10 16" width="10" height="16" aria-hidden="true" data-svg-role="icon" focusable="false">
      <rect x="0.75" y="0.75" width="8.5" height="14.5" rx="4.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5 4v3" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function UpDown() {
  return (
    <svg className="icon" viewBox="0 0 8 14" width="8" height="14" aria-hidden="true" data-svg-role="icon" focusable="false">
      <path d="M1 5 4 2l3 3M1 9l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

function Shot({ slug, shot, eager }: { slug: string; shot: Project['shot']; eager: boolean }) {
  const set = (ext: string) => SHOT_WIDTHS.map((width) => `/work/${slug}-${width}.${ext} ${width}w`).join(', ');
  const sizes = '(min-width: 64rem) 62vw, calc(100vw - 2rem)';
  return (
    <picture className="frame__pan">
      <source type="image/avif" srcSet={set('avif')} sizes={sizes} />
      <source type="image/webp" srcSet={set('webp')} sizes={sizes} />
      <img
        src={`/work/${slug}-1280.webp`}
        alt={shot.alt}
        width={1280}
        height={shot.height}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
        decoding="async"
      />
    </picture>
  );
}

/**
 * A preview in a plain browser window. The capture is taller than the window: resting a mouse on it,
 * or pressing the pill, glides down the page. CSS moves it; public/studio.js only toggles a data
 * attribute for the pill. No frame scrolls on its own, so the page's own scrolling is never taken.
 */
export function BrowserFrame({ project, eager }: { project: Project; eager: boolean }) {
  const { slug, name, url, shot } = project;
  /* Mouse-only paths to the preview. Keyboard and screen readers use the text link beside the frame. */
  const link = { href: url, target: '_blank', rel: 'noopener noreferrer', tabIndex: -1, 'aria-hidden': true } as const;
  return (
    <div className="frame">
      <a className="frame__bar" {...link}>
        <span className="frame__dots">
          <i />
          <i />
          <i />
        </span>
        <span className="frame__domain">{new URL(url).host}</span>
        <ArrowOut />
      </a>
      <div className="frame__viewport">
        <a className="frame__link" {...link}>
          <Shot slug={slug} shot={shot} eager={eager} />
        </a>
        <span className="frame__rail" aria-hidden="true">
          <span className="frame__progress" />
        </span>
        <button type="button" className="frame__toggle" data-preview-toggle="">
          <span className="frame__pill">
            <ScrollWheel />
            <span className="frame__label frame__label--hover">Hover to scroll</span>
            <span className="frame__label frame__label--open">Preview full page</span>
            <span className="frame__label frame__label--close">Back to top</span>
            <span className="visually-hidden">: {name}</span>
            <UpDown />
          </span>
        </button>
      </div>
    </div>
  );
}
