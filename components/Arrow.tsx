/** Inline because the latin font subset has no arrow glyphs. */
export function ArrowRight() {
  return (
    <svg className="icon icon--arrow" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" data-svg-role="icon" focusable="false">
      <path d="M2 8h11M9 3.5 13.5 8 9 12.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function ArrowOut() {
  return (
    <svg className="icon" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" data-svg-role="icon" focusable="false">
      <path d="M5 3h8v8M13 3 3 13" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
