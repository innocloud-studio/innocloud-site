import { NAV, SITE } from '@/lib/site';

/**
 * The mobile menu is the native popover API: Escape, focus order and closing come from the browser,
 * with no script. Its box fills the page below the header: the list is the panel, and the button under
 * it is the backdrop. On wide screens CSS shows the same list inline.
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
              <a className="button button--ink site-nav__cta" href="/contact">
                Start a Project
              </a>
            </li>
          </ul>
          <button
            type="button"
            className="site-nav__scrim"
            popoverTarget="site-menu"
            popoverTargetAction="hide"
            tabIndex={-1}
            aria-hidden="true"
          />
        </nav>
      </div>
      <span className="site-header__progress" aria-hidden="true" />
    </header>
  );
}
