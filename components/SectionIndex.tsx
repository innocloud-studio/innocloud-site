/** The quiet sheet number above a home-page section: "01 / Selected work". */
export function SectionIndex({ n, children }: { n: number; children: string }) {
  return (
    <div className="index label">
      <span className="index__n">{String(n).padStart(2, '0')}</span> <span className="muted">/ {children}</span>
    </div>
  );
}
