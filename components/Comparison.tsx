const ROWS = [
  {
    topic: 'Speed',
    theirs: 'A platform or server assembles the page, then theme and app scripts load on top.',
    ours: 'Pages are built ahead of time and served from Cloudflare’s edge. This site scores 99–100 for Lighthouse performance in our lab runs.',
  },
  {
    topic: 'Maintenance & security',
    theirs: 'WordPress plugins and themes need steady updates to stay safe.',
    ours: 'No plugins, and no database behind the public pages, so there are no plugin holes to patch.',
  },
  {
    topic: 'Ownership',
    theirs: 'A Wix site runs only on Wix. WordPress moves with its database, theme and plugins.',
    ours: 'The domain and the code are yours. The pages are standard web files that can move to another host.',
  },
  {
    topic: 'Support',
    theirs: 'A platform help desk, or whoever last set up your theme.',
    ours: 'The father and son who built your site answer you directly.',
  },
] as const;

/** A four-row ledger. The explicit roles keep table semantics when CSS restacks the rows on narrow screens. */
export function Comparison() {
  return (
    <table className="compare" role="table">
      <caption className="visually-hidden">Typical Wix or WordPress sites compared with sites built by InnoCloud Web Studio</caption>
      <thead role="rowgroup">
        <tr role="row">
          <th scope="col" role="columnheader">
            <span className="visually-hidden">Topic</span>
          </th>
          <th scope="col" role="columnheader">
            Typical Wix / WordPress site
          </th>
          <th scope="col" role="columnheader" className="compare__ours">
            InnoCloud Web Studio
          </th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        {ROWS.map((row) => (
          <tr key={row.topic} role="row">
            <th scope="row" role="rowheader">
              {row.topic}
            </th>
            <td role="cell" data-label="Typical Wix / WordPress site" className="muted">
              {row.theirs}
            </td>
            <td role="cell" data-label="InnoCloud Web Studio" className="compare__ours">
              {row.ours}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
