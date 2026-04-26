'use client';

import { motion } from 'framer-motion';
import type { PortfolioData } from '@/types/portfolio';
import { FaBriefcase } from 'react-icons/fa';

interface ExperienceProps {
  data: PortfolioData;
}

export default function Experience({ data }: ExperienceProps) {
  const { experience } = data;

  return (
    <section id="experience" className="section-shell overflow-hidden">
      <div className="absolute inset-0 cyber-grid opacity-10" />

      <div className="container-custom relative z-10">
        <div className="section-header">
          <span className="eyebrow">Career Path</span>
          <h2 className="heading-lg mt-5 font-semibold">
            Experience organized as a <span className="gradient-text">clear delivery timeline</span>.
          </h2>
        </div>

        <div className="relative mx-auto max-w-5xl">
          <div className="timeline-rail" />

          {experience.map((job, index) => (
            <motion.div
              key={`${job.company}-${job.duration}`}
              className={`relative mb-8 flex flex-col gap-8 md:mb-10 md:flex-row ${
                index % 2 === 0 ? 'md:flex-row-reverse' : ''
              }`}
              initial={{ opacity: 0, x: index % 2 === 0 ? -50 : 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
            >
              <div className="absolute left-4 top-8 z-10 h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-[var(--accent-cyan)] shadow-[0_0_20px_rgba(124,247,255,0.6)] md:left-1/2" />

              <div className={`flex-1 pl-10 md:pl-0 ${index % 2 === 0 ? 'md:text-left' : 'md:text-right'}`}>
                <motion.div className="panel card-hover p-6 md:p-7" whileHover={{ scale: 1.015 }}>
                  <div className={`mb-4 flex items-center gap-3 ${index % 2 === 0 ? '' : 'md:flex-row-reverse'}`}>
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/6">
                      <FaBriefcase className="text-white" />
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-[0.24em] text-[var(--text-muted)]">Role</p>
                      <h3 className="mt-1 text-xl font-semibold text-[var(--text-primary)]">{job.title}</h3>
                      <p className="mt-1 text-[var(--accent-cyan)]">{job.company}</p>
                    </div>
                  </div>

                  <div className={`mb-5 inline-flex rounded-full border border-white/10 bg-white/5 px-3 py-1 text-sm text-[var(--text-secondary)] ${index % 2 === 0 ? '' : 'md:float-right'}`}>
                    {job.duration}
                  </div>

                  <ul className={`bullet-list text-sm text-[var(--text-secondary)] ${index % 2 === 0 ? '' : 'md:justify-items-end'}`}>
                    {job.description.map((item, i) => (
                      <li key={i}>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              </div>

              <div className="hidden flex-1 md:block" />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
