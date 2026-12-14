import { NAV, SITE } from '@/lib/site';

/**
 * The mobile menu is the native popover API: Escape, outside tap and focus order come from the
 * browser, with no script. On wide screens CSS shows the same list inline.
 */
export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="wrap site-header__row">
        <a className="brand" href="/">
          <span className="brand__name">{SITE.name}</span>
          <span className="brand__place label">{SITE.city}</span>
        </a>
        <button type="button" className="button button--quiet menu-button" popoverTarget="site-menu">
          Menu
        </button>
        <nav id="site-menu" className="site-nav" aria-label="Primary" popover="auto">
          <ul className="site-nav__list">
            {NAV.map((item) => (
              <li key={item.href}>
                <a className="site-nav__link" href={item.href}>
                  {item.label}
                </a>
              </li>
            ))}
            <li>
              <a className="button button--quiet site-nav__cta" href="/contact">
                Start a Project
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <span className="site-header__progress" aria-hidden="true" />
    </header>
  );
}
