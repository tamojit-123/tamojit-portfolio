'use client';

import { useEffect } from 'react';
import { FaExternalLinkAlt, FaGithub, FaLocationArrow, FaTimes } from 'react-icons/fa';
import portfolioData from '@/data/portfolio.json';
import { useWorldStore } from '@/stores/useWorldStore';
import { WORLD_ZONES } from './worldZones';

export default function PortfolioPanel() {
  const openPanel = useWorldStore((state) => state.openPanel);
  const setOpenPanel = useWorldStore((state) => state.setOpenPanel);
  const requestTeleport = useWorldStore((state) => state.requestTeleport);

  useEffect(() => {
    if (!openPanel) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenPanel(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openPanel, setOpenPanel]);

  if (!openPanel) return null;

  const zone = WORLD_ZONES.find((z) => z.id === openPanel);
  if (!zone) return null;

  return (
    <aside
      role="dialog"
      aria-label={zone.label}
      className="pointer-events-auto panel fixed bottom-4 right-4 top-20 z-30 flex w-[calc(100%-2rem)] max-w-md flex-col overflow-hidden p-6 sm:right-6"
    >
      <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <p className="text-xs uppercase tracking-[0.22em] text-[var(--accent-cyan)]">
            Zone · {zone.shortLabel}
          </p>
          <h2 className="mt-1 text-2xl font-semibold text-[var(--text-primary)]">
            {zone.label}
          </h2>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => requestTeleport(zone.id)}
            aria-label={`Travel to ${zone.label}`}
            title="Fast travel to this zone"
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] px-3 text-xs font-medium text-[var(--accent-cyan)] hover:border-[var(--line-strong)]"
          >
            <FaLocationArrow aria-hidden="true" />
            <span className="hidden sm:inline">Travel</span>
          </button>
          <button
            type="button"
            onClick={() => setOpenPanel(null)}
            aria-label="Close panel"
            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] text-[var(--text-primary)] hover:border-[var(--line-strong)]"
          >
            <FaTimes aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-4 flex-1 space-y-5 overflow-y-auto pr-1 text-sm leading-7 text-[var(--text-secondary)]">
        {openPanel === 'about' && (
          <>
            <p className="font-medium text-[var(--text-primary)]">{portfolioData.about.title}</p>
            <p>{portfolioData.about.description}</p>
            <div className="flex flex-wrap gap-2">
              <span className="chip">{portfolioData.contact.location}</span>
              <span className="chip">{portfolioData.greeting.nickname}</span>
            </div>
            <a
              href={portfolioData.greeting.resumeLink}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-cyber mt-2 inline-flex min-h-10 px-4 py-2 text-xs"
            >
              <FaExternalLinkAlt aria-hidden="true" />
              Download Resume
            </a>
          </>
        )}

        {openPanel === 'experience' && (
          <div className="space-y-4">
            {portfolioData.experience.map((job) => (
              <div key={`${job.company}-${job.duration}`} className="panel-soft p-4">
                <h3 className="font-semibold text-[var(--text-primary)]">{job.title}</h3>
                <p className="text-xs text-[var(--accent-cyan)]">{job.company}</p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">{job.duration}</p>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-6">
                  {job.description.map((bullet, i) => (
                    <li key={i}>{bullet}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {openPanel === 'projects' && (
          <div className="space-y-4">
            {portfolioData.projects.map((project) => (
              <div key={project.name} className="panel-soft p-4">
                <h3 className="font-semibold text-[var(--text-primary)]">{project.name}</h3>
                <p className="mt-1.5 text-xs leading-6">{project.description}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {project.technologies.map((tech) => (
                    <span key={tech} className="chip px-2.5 py-1 text-[11px]">
                      {tech}
                    </span>
                  ))}
                </div>
                {project.repository && project.repository !== '#' && (
                  <a
                    href={project.repository}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-cyber-secondary mt-3 inline-flex min-h-9 px-3.5 py-1.5 text-xs"
                  >
                    <FaGithub aria-hidden="true" />
                    View on GitHub
                  </a>
                )}
              </div>
            ))}
          </div>
        )}

        {openPanel === 'skills' && (
          <div className="space-y-4">
            {portfolioData.skills.map((category) => (
              <div key={category.title} className="panel-soft p-4">
                <h3 className="font-semibold text-[var(--text-primary)]">{category.title}</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {category.softwareSkills.map((skill) => (
                    <span key={skill.skillName} className="chip px-2.5 py-1 text-[11px]">
                      {skill.skillName}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {openPanel === 'education' && (
          <div className="space-y-3">
            {portfolioData.education.map((edu) => (
              <div
                key={`${edu.degree}-${edu.institution}-${edu.duration}`}
                className="panel-soft p-4"
              >
                <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  {edu.logo ? 'Education' : edu.duration === 'Award' ? 'Honor' : 'Certification'}
                </p>
                <h3 className="mt-1 font-semibold text-[var(--text-primary)]">{edu.degree}</h3>
                <p className="text-xs text-[var(--accent-cyan)]">{edu.institution}</p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">{edu.duration}</p>
              </div>
            ))}
          </div>
        )}

        {openPanel === 'contact' && (
          <div className="space-y-4">
            <p>{portfolioData.contact.description}</p>
            <div className="panel-soft p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">Email</p>
              <a
                href={`mailto:${portfolioData.contact.email}`}
                className="mt-1 block font-medium text-[var(--accent-cyan)] hover:underline"
              >
                {portfolioData.contact.email}
              </a>
            </div>
            <div className="panel-soft p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-[var(--text-muted)]">Location</p>
              <p className="mt-1 text-[var(--text-primary)]">{portfolioData.contact.location}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {portfolioData.socialMediaLinks.map((social) => (
                <a
                  key={social.name}
                  href={social.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-cyber-secondary min-h-9 px-3.5 py-1.5 text-xs"
                >
                  {social.name}
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
