import { NAV, SITE } from '@/lib/site';
import { CopyEmail } from './CopyEmail';

const LINKS = [...NAV, { href: '/contact', label: 'Contact' }, { href: '/privacy', label: 'Privacy' }];

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap site-footer__grid">
        <div>
          <p className="t-title site-footer__name">{SITE.name}</p>
          <p className="muted">
            {SITE.studio} · {SITE.city}, {SITE.region}
          </p>
          <ul className="site-footer__list">
            <li className="email-row">
              <a className="site-footer__link" href={`mailto:${SITE.email}`}>
                {SITE.email}
              </a>
              <CopyEmail />
            </li>
          </ul>
        </div>
        <nav aria-label="Footer">
          <ul className="site-footer__list site-footer__list--nav">
            {LINKS.map((item) => (
              <li key={item.href}>
                <a className="site-footer__link" href={item.href}>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <p className="label muted site-footer__legal">
          © {SITE.copyrightYear} {SITE.name}
        </p>
      </div>
    </footer>
  );
}
