import { PROJECTS, type Project } from '@/lib/work';
import { ArrowOut } from './Arrow';

function Shot({ project }: { project: Project }) {
  const set = (ext: string) => `/work/${project.slug}-640.${ext} 640w, /work/${project.slug}-1280.${ext} 1280w`;
  const sizes = '(min-width: 64rem) 58vw, 100vw';
  return (
    <picture>
      <source type="image/avif" srcSet={set('avif')} sizes={sizes} />
      <source type="image/webp" srcSet={set('webp')} sizes={sizes} />
      <img src={`/work/${project.slug}-1280.webp`} alt={project.alt} width={1280} height={800} loading="lazy" decoding="async" />
    </picture>
  );
}

/** Alternating editorial spreads. `detailed` adds the engineering list used on /work. */
export function WorkList({ detailed = false, level = 3 }: { detailed?: boolean; level?: 2 | 3 }) {
  const Heading = level === 2 ? 'h2' : 'h3';
  return (
    <ul className="work-list">
      {PROJECTS.map((project) => (
        <li key={project.slug} className="work-item" id={detailed ? project.slug : undefined}>
          {/* A second, mouse-only path to the same URL; keyboard and screen readers use the text link. */}
          <a className="work-item__media" href={project.url} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true">
            <Shot project={project} />
          </a>
          <div className="work-item__text">
            <p className="label muted">{project.category}</p>
            <Heading className="t-title work-item__name">{project.name}</Heading>
            <p className="tag label">{project.status}</p>
            <p>{project.summary}</p>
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
