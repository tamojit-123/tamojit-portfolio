'use client';

import { motion } from 'framer-motion';
import type { PortfolioData } from '@/types/portfolio';
import { FaAward, FaGraduationCap } from 'react-icons/fa';

interface EducationProps {
  data: PortfolioData;
}

export default function Education({ data }: EducationProps) {
  const { education } = data;

  return (
    <section id="education" className="section-shell overflow-hidden">
      <div className="absolute inset-0 cyber-grid opacity-10" />

      <div className="container-custom relative z-10">
        <div className="section-header">
          <span className="eyebrow">Education &amp; Credentials</span>
          <h2 className="heading-lg mt-5 font-semibold">
            Academic background, <span className="gradient-text">certifications &amp; honors</span>
          </h2>
        </div>

        <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-2">
          {education.map((edu, index) => (
            <motion.div
              key={`${edu.degree}-${edu.institution}-${edu.duration}`}
              className="panel card-hover p-8"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              whileHover={{ scale: 1.015 }}
            >
              <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/6">
                {edu.logo ? <FaGraduationCap className="text-2xl text-white" /> : <FaAward className="text-2xl text-white" />}
              </div>

              <div className="relative z-10 mt-6">
                <p className="text-xs uppercase tracking-[0.24em] text-[var(--text-muted)]">
                  {edu.logo ? 'Education' : edu.duration === 'Award' ? 'Honor' : 'Certification'}
                </p>
                <h3 className="mt-3 text-xl font-semibold text-[var(--text-primary)]">
                  {edu.degree}
                </h3>
                <p className="mt-2 text-[var(--accent-cyan)]">{edu.institution}</p>
                <span className="mt-4 inline-flex rounded-full border border-white/10 bg-white/5 px-3 py-1 text-sm text-[var(--text-secondary)]">
                  {edu.duration}
                </span>
                <p className="mt-4 text-sm leading-7 text-[var(--text-secondary)]">{edu.description}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
