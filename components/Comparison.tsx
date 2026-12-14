const ROWS = [
  {
    topic: 'Delivery',
    ours: "Pages are built ahead of time and served from Cloudflare's edge, aiming for sub-second loads.",
    theirs: 'A platform or server assembles the page, then theme and app scripts load on top.',
  },
  {
    topic: 'Security',
    ours: 'No plugins, and no database behind the public pages, so there are no plugin holes to patch.',
    theirs: 'WordPress plugins and themes need steady updates to stay safe.',
  },
  {
    topic: 'Speed',
    ours: 'Checked with Lighthouse and layout-shift tests. This site scores 100 in all four categories in our lab runs.',
    theirs: 'Depends on the theme, the plugins and what the platform loads.',
  },
  {
    topic: 'Lock-in',
    ours: 'You own the domain. The pages are standard web files that can move to another host.',
    theirs: 'A Wix site runs only on Wix. WordPress moves with its database, theme and plugins.',
  },
] as const;

/** The explicit roles keep table semantics when CSS restacks the rows on narrow screens. */
export function Comparison() {
  return (
    <table className="compare" role="table">
      <caption className="visually-hidden">Hand-engineered websites compared with typical Wix and WordPress sites</caption>
      <thead role="rowgroup">
        <tr role="row">
          <th scope="col" role="columnheader">
            <span className="visually-hidden">Topic</span>
          </th>
          <th scope="col" role="columnheader">
            Hand-engineered by us
          </th>
          <th scope="col" role="columnheader">
            Typical Wix or WordPress
          </th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        {ROWS.map((row) => (
          <tr key={row.topic} role="row">
            <th scope="row" role="rowheader">
              {row.topic}
            </th>
            <td role="cell" data-label="Hand-engineered">
              {row.ours}
            </td>
            <td role="cell" data-label="Wix or WordPress" className="muted">
              {row.theirs}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
