import type { ReactNode } from 'react';

export function PageIntro({ label, title, children }: { label: string; title: string; children: ReactNode }) {
  return (
    <div className="wrap split page-intro">
      <div className="split__lead">
        <p className="label muted">{label}</p>
        <h1 className="t-display">{title}</h1>
      </div>
      <div className="split__body page-intro__text">{children}</div>
    </div>
  );
}
