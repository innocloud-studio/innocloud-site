import { SITE } from '@/lib/site';

/**
 * Copies the studio address. It stays invisible until public/studio.js has confirmed the clipboard
 * is available, and is absent without script; the mailto link beside it always works.
 */
export function CopyEmail() {
  return (
    <button type="button" className="copy" data-copy={SITE.email} aria-label={`Copy ${SITE.email}`}>
      <span className="copy__icons" aria-hidden="true">
        <svg className="copy__icon copy__icon--copy" data-svg-role="icon" viewBox="0 0 16 16" focusable="false">
          <path d="M5.5 5.5h8v8h-8zM10.5 5.5v-3h-8v8h3" />
        </svg>
        <svg className="copy__icon copy__icon--check" data-svg-role="icon" viewBox="0 0 16 16" focusable="false">
          <path d="M3 8.5 6.5 12 13 4.5" pathLength={1} />
        </svg>
      </span>
      <span className="copy__label" aria-hidden="true">
        <span>Copy</span>
        <span>Copied</span>
      </span>
    </button>
  );
}
