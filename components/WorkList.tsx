import { PROJECTS } from '@/lib/work';
import { ArrowOut } from './Arrow';
import { BrowserFrame } from './BrowserFrame';

/**
 * Alternating editorial spreads. `detailed` adds the engineering list used on /work, where the first
 * preview is on the first screen and so is fetched at once.
 */
export function WorkList({ detailed = false, level = 3 }: { detailed?: boolean; level?: 2 | 3 }) {
  const Heading = level === 2 ? 'h2' : 'h3';
  return (
    <ul className="work-list">
      {PROJECTS.map((project, index) => (
        <li key={project.slug} className="work-item" id={detailed ? project.slug : undefined}>
          <BrowserFrame project={project} eager={detailed && index === 0} />
          <div className="work-item__text">
            <p className="label work-item__kicker">{project.kicker}</p>
            <Heading className="t-title work-item__name">{project.name}</Heading>
            <p>{project.summary}</p>
            <ul className="stack" aria-label={`${project.name} capabilities`}>
              {project.chips.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            {detailed ? (
              <ul className="ledger ledger--tight">
                {project.details.map((detail) => (
                  <li key={detail}>{detail}</li>
                ))}
              </ul>
            ) : null}
            <a className="text-link work-item__link" href={project.url} target="_blank" rel="noopener noreferrer">
              <span>Visit live preview</span>
              <span className="visually-hidden">
                {' '}
                of {project.name} (opens in a new tab)
              </span>
              <ArrowOut />
            </a>
          </div>
        </li>
      ))}
    </ul>
  );
}
