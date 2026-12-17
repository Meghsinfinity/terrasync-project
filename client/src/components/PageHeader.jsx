import { Sun } from 'lucide-react';

export default function PageHeader({ eyebrow, title, subtitle, action }) {
  const isDashboard =
    typeof title === 'string' &&
    ['dashboard', 'restoration overview', 'ecosystem command', 'environmental impact'].includes(
      title.trim().toLowerCase()
    );

  const displayHeading = isDashboard ? 'Habitat & Land Recovery' : title;
  const displaySubtitle =
    isDashboard &&
    (!subtitle ||
      subtitle.toLowerCase().includes('track restoration progress') ||
      subtitle.toLowerCase().includes('ecological telemetry') ||
      subtitle.toLowerCase().includes('monitor field milestones'))
      ? 'Track reforestation, soil health, and ecological milestones across every active site.'
      : subtitle;

  const words =
    typeof displayHeading === 'string' ? displayHeading.trim().split(/\s+/) : [];
  const hasMultipleWords = words.length > 1;
  const leadText = hasMultipleWords ? words.slice(0, -1).join(' ') : displayHeading;
  const accentText = hasMultipleWords ? words[words.length - 1] : null;

  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <section className="page-head">
      <div className="page-head__bg" aria-hidden="true" />
      <div className="page-head__content">
        <div className="page-head__text">
          <h1 className="page-head__title">
            {hasMultipleWords ? (
              <>
                {leadText}{' '}
                <span className="page-head__title-accent">{accentText}</span>
              </>
            ) : (
              displayHeading
            )}
          </h1>

          {displaySubtitle && <p className="page-head__sub">{displaySubtitle}</p>}
        </div>

        <div className="page-head__right">
          {action && <div className="page-head__action">{action}</div>}
          <div className="page-head__meta">
            <span className="page-head__meta-badge">
              <Sun size={15} strokeWidth={2.2} />
              <span>ACTIVE MONITORING</span>
            </span>
            <span className="page-head__meta-date">{todayLabel}</span>
          </div>
        </div>
      </div>
    </section>
  );
}