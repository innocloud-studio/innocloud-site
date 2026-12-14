import { PROJECTS, type Project } from '@/lib/work';
import { ArrowOut } from './Arrow';

function Shot({ slug, alt, eager }: { slug: string; alt: string; eager: boolean }) {
  const set = (ext: string) => `/work/${slug}-640.${ext} 640w, /work/${slug}-1280.${ext} 1280w`;
  const sizes = '(min-width: 64rem) 58vw, 100vw';
  return (
    <picture>
      <source type="image/avif" srcSet={set('avif')} sizes={sizes} />
      <source type="image/webp" srcSet={set('webp')} sizes={sizes} />
      <img
        src={`/work/${slug}-1280.webp`}
        alt={alt}
        width={1280}
        height={800}
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
        decoding="async"
      />
    </picture>
  );
}

/** Stands in for a screenshot we may not publish: the entry itself, set as a title sheet. */
function Card({ project }: { project: Project }) {
  return (
    <span className="work-card">
      <span className="work-card__category label">{project.category}</span>
      <span className="work-card__name">{project.name}</span>
      <span className="work-card__foot">
        <span className="work-card__stack">
          {project.stack.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </span>
        <span className="work-card__url">
          {new URL(project.url).host}
          <ArrowOut />
        </span>
      </span>
    </span>
  );
}

/**
 * Alternating editorial spreads. `detailed` adds the engineering list used on /work, where the first
 * screenshot is on the first screen and so is fetched at once.
 */
export function WorkList({ detailed = false, level = 3 }: { detailed?: boolean; level?: 2 | 3 }) {
  const Heading = level === 2 ? 'h2' : 'h3';
  return (
    <ul className="work-list">
      {PROJECTS.map((project, index) => (
        <li key={project.slug} className="work-item" id={detailed ? project.slug : undefined}>
          {/* A second, mouse-only path to the same URL; keyboard and screen readers use the text link. */}
          <a
            className={project.shot ? 'work-item__media' : 'work-item__media work-item__media--card'}
            href={project.url}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={-1}
            aria-hidden="true"
          >
            {project.shot ? <Shot slug={project.slug} alt={project.shot.alt} eager={detailed && index === 0} /> : <Card project={project} />}
          </a>
          <div className="work-item__text">
            <p className={project.shot ? 'label muted' : 'visually-hidden'}>{project.category}</p>
            <Heading className="t-title work-item__name">{project.name}</Heading>
            <p className="tag label">{project.status}</p>
            <p>{project.summary}</p>
            <ul className={project.shot ? 'stack' : 'visually-hidden'} aria-label={`${project.name} architecture`}>
              {project.stack.map((item) => (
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
