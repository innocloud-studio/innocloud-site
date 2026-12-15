import { NAV, SITE } from '@/lib/site';

/**
 * On wide screens the list sits in the header. On small ones it is a sheet hung under it:
 * public/studio.js opens and closes it and app/globals.css moves it. The popover attributes are the
 * path without script, where the browser runs the menu; studio.js takes them off when it starts.
 * The list is the sheet and the button under it is the dimmed page.
 */
export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="wrap site-header__row">
        <a className="brand" href="/">
          <span className="brand__name">{SITE.name}</span>
          <span className="brand__place label">{SITE.city}</span>
        </a>
        <button type="button" className="button button--quiet menu-button" popoverTarget="site-menu" aria-controls="site-menu">
          {/* Both words share one cell, so the button never changes width; only the shown one is its name. */}
          <span className="menu-button__open">Menu</span>
          <span className="menu-button__close">Close</span>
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
