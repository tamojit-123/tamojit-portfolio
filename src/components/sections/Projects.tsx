'use client';

import { motion } from 'framer-motion';
import type { PortfolioData } from '@/types/portfolio';
import { FaExternalLinkAlt, FaFolder, FaGithub } from 'react-icons/fa';

interface ProjectsProps {
  data: PortfolioData;
}

function isValidExternalUrl(url: string) {
  return Boolean(url && url !== '#' && /^https?:\/\//.test(url));
}

export default function Projects({ data }: ProjectsProps) {
  const { projects } = data;

  return (
    <section id="projects" className="section-shell overflow-hidden">
      <div className="container-custom relative z-10">
        <div className="section-header">
          <span className="eyebrow">Selected Work</span>
          <h2 className="heading-lg mt-5 font-semibold">
            Product concepts shaped into <span className="gradient-text">launch-ready experiences</span>.
          </h2>
          <p className="mt-5 text-[var(--text-secondary)]">
            The layout gives each project room to breathe, with stronger hierarchy between outcome, stack, and links.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          {projects.map((project, index) => {
            const hasLiveLink = isValidExternalUrl(project.link);
            const hasRepoLink = isValidExternalUrl(project.repository);

            return (
              <motion.div
                key={project.name}
                className="panel card-hover group overflow-hidden"
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                whileHover={{ scale: 1.015 }}
              >
                <div className="relative h-52 overflow-hidden border-b border-white/8 bg-[radial-gradient(circle_at_top_left,rgba(124,247,255,0.18),transparent_36%),radial-gradient(circle_at_bottom_right,rgba(139,92,246,0.18),transparent_34%),linear-gradient(180deg,rgba(15,22,49,0.94),rgba(8,12,25,0.96))]">
                  <div className="absolute inset-0 cyber-grid opacity-30" />
                  <div className="absolute left-6 top-6 flex items-center gap-2 rounded-full border border-white/10 bg-white/6 px-3 py-2 text-xs uppercase tracking-[0.24em] text-[var(--text-secondary)]">
                    <FaFolder className="text-[var(--accent-cyan)]" />
                    Project Signal
                  </div>
                  <div className="absolute bottom-6 left-6 right-6 flex flex-wrap gap-2">
                    {project.technologies.slice(0, 3).map((tech) => (
                      <span key={tech} className="chip">
                        {tech}
                      </span>
                    ))}
                  </div>
                  {(hasLiveLink || hasRepoLink) && (
                    <div className="absolute right-6 top-6 flex gap-3 opacity-100 transition-opacity duration-300 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                      {hasLiveLink && (
                        <a
                          href={project.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${project.name} live view`}
                          className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/12 bg-white/8 text-white"
                        >
                          <FaExternalLinkAlt />
                        </a>
                      )}
                      {hasRepoLink && (
                        <a
                          href={project.repository}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`View ${project.name} source code on GitHub`}
                          className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/12 bg-white/8 text-white"
                        >
                          <FaGithub />
                        </a>
                      )}
                    </div>
                  )}
                </div>

                <div className="p-6 md:p-7">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs uppercase tracking-[0.24em] text-[var(--text-muted)]">Case Study {index + 1}</p>
                      <h3 className="mt-3 text-2xl font-semibold text-[var(--text-primary)]">
                        {project.name}
                      </h3>
                    </div>
                    {hasRepoLink ? (
                      <a href={project.repository} target="_blank" rel="noopener noreferrer" className="chip whitespace-nowrap">
                        Source
                      </a>
                    ) : (
                      <span className="chip whitespace-nowrap opacity-60">Coming Soon</span>
                    )}
                  </div>

                  <p className="mt-4 text-[var(--text-secondary)]">
                    {project.description}
                  </p>

                  <div className="mt-6 flex flex-wrap gap-2">
                    {project.technologies.map((tech) => (
                      <span
                        key={tech}
                        className="rounded-full border border-white/8 bg-white/4 px-3 py-2 text-xs text-[var(--text-secondary)]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  <div className="mt-6 flex flex-wrap gap-3">
                    {hasLiveLink ? (
                      <a href={project.link} target="_blank" rel="noopener noreferrer" className="btn-cyber">
                        <FaExternalLinkAlt />
                        Live View
                      </a>
                    ) : (
                      <span aria-disabled="true" className="btn-cyber cursor-not-allowed opacity-50">
                        <FaExternalLinkAlt />
                        Demo Soon
                      </span>
                    )}
                    {hasRepoLink ? (
                      <a href={project.repository} target="_blank" rel="noopener noreferrer" className="btn-cyber-secondary">
                        <FaGithub />
                        Repository
                      </a>
                    ) : (
                      <span aria-disabled="true" className="btn-cyber-secondary cursor-not-allowed opacity-50">
                        <FaGithub />
                        Private Repo
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        <motion.div
          className="mt-12 text-center"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <a
            href="https://github.com/tamojit-123"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-cyber-secondary inline-flex"
          >
            <FaGithub />
            Explore More on GitHub
          </a>
        </motion.div>
      </div>
    </section>
  );
}
