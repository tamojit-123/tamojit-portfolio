'use client';

import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import type { PortfolioData } from '@/types/portfolio';
import { FaAws, FaDocker, FaNodeJs, FaPython, FaReact } from 'react-icons/fa';
import { SiMongodb, SiNextdotjs, SiTailwindcss, SiTypescript } from 'react-icons/si';

const SkillsScene = dynamic(() => import('../3d/SkillsScene'), { ssr: false });

interface SkillsProps {
  data: PortfolioData;
}

const iconMap: Record<string, React.ComponentType<{ className?: string; style?: React.CSSProperties }>> = {
  'fa-react': FaReact,
  'fa-node-js': FaNodeJs,
  'fa-python': FaPython,
  'fa-aws': FaAws,
  'fa-docker': FaDocker,
  'fa-database': FaReact,
  'fa-mongodb': SiMongodb,
  'simple-icons:nextdotjs': SiNextdotjs,
  'simple-icons:springboot': FaNodeJs,
  'fa-brands fa-js': SiTypescript,
  'simple-icons:tailwindcss': SiTailwindcss,
  'simple-icons:googlecloud': FaAws,
  'simple-icons:firebase': FaReact,
  'grommet-icons:figma': FaReact,
  'fa-adobe': FaReact,
  'fa-angular': FaReact,
};

export default function Skills({ data }: SkillsProps) {
  const { skills } = data;
  const totalSkills = skills.reduce((acc, cat) => acc + cat.softwareSkills.length, 0);

  return (
    <section id="skills" className="section-shell overflow-hidden">
      <SkillsScene skillCount={totalSkills} />

      <div className="container-custom relative z-10">
        <div className="section-header">
          <span className="eyebrow">Capabilities</span>
          <h2 className="heading-lg mt-5 font-semibold">
            Technical breadth with a <span className="gradient-text">design-aware</span> implementation mindset.
          </h2>
          <p className="mt-5 text-[var(--text-secondary)]">
            The stack is organized around real delivery areas so the portfolio feels more like a systems profile than a random icon wall.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          {skills.map((category, catIndex) => (
            <motion.div
              key={category.title}
              className="panel card-hover p-7 md:p-8"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: catIndex * 0.1 }}
              whileHover={{ scale: 1.015 }}
            >
              <div className="relative z-10 mb-6 flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.24em] text-[var(--text-muted)]">Skill Cluster</p>
                  <h3 className="mt-3 text-2xl font-semibold text-[var(--text-primary)]">
                    {category.title}
                  </h3>
                </div>
                <span className="chip">{category.softwareSkills.length} tools</span>
              </div>

              <div className="relative z-10 space-y-6">
                <ul className="bullet-list text-sm text-[var(--text-secondary)] md:text-base">
                  {category.skills.map((skill, index) => (
                    <motion.li
                      key={index}
                      initial={{ opacity: 0, x: -10 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3, delay: index * 0.08 }}
                    >
                      <span>{skill.replace('⚡ ', '')}</span>
                    </motion.li>
                  ))}
                </ul>

                <div className="rounded-[1.5rem] border border-white/8 bg-white/3 p-4">
                  <div className="flex flex-wrap gap-3">
                    {category.softwareSkills.map((skill, index) => {
                      const IconComponent = iconMap[skill.fontAwesomeClassname] || FaReact;
                      return (
                        <motion.div
                          key={skill.skillName}
                          className="flex items-center gap-3 rounded-2xl border border-white/8 bg-[rgba(7,11,24,0.72)] px-3 py-3"
                          initial={{ opacity: 0, scale: 0.92 }}
                          whileInView={{ opacity: 1, scale: 1 }}
                          viewport={{ once: true }}
                          transition={{ duration: 0.25, delay: index * 0.05 }}
                          whileHover={{ y: -2 }}
                        >
                          <div
                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/8 bg-white/4"
                            style={{ boxShadow: `0 0 24px ${skill.style.color}22` }}
                          >
                            <IconComponent className="text-xl" style={{ color: skill.style.color }} />
                          </div>
                          <span className="text-sm text-[var(--text-secondary)]">{skill.skillName}</span>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <motion.div
          className="mt-10 panel-soft px-6 py-5 text-center"
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <p className="text-sm uppercase tracking-[0.24em] text-[var(--text-muted)]">Additional Working Knowledge</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            {['GraphQL', 'REST APIs', 'Microservices', 'CI/CD', 'Agile', 'Git', 'Linux', 'WebSockets'].map((tag) => (
              <motion.span key={tag} className="chip" whileHover={{ y: -2 }}>
                {tag}
              </motion.span>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
