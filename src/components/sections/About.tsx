'use client';

import { motion } from 'framer-motion';
import { DotLottieReact } from '@lottiefiles/dotlottie-react';
import type { PortfolioData } from '@/types/portfolio';

interface AboutProps {
  data: PortfolioData;
}

export default function About({ data }: AboutProps) {
  const { about } = data;

  const highlights = [
    { label: 'Location', value: 'India' },
    { label: 'Availability', value: 'Open to freelance and product roles' },
    { label: 'Specialty', value: 'Frontend systems with full-stack delivery' },
  ];

  const metrics = [
    { value: '6+', label: 'Years building products' },
    { value: '30+', label: 'Interfaces shipped' },
    { value: 'End-to-End', label: 'Design to deployment' },
  ];

  return (
    <section id="about" className="section-shell overflow-hidden">
      <div className="absolute inset-0 cyber-grid opacity-10" />

      <div className="container-custom relative z-10">
        <div className="section-header">
          <span className="eyebrow">Profile Snapshot</span>
          <h2 className="heading-lg mt-5 font-semibold">
            A developer profile shaped for <span className="gradient-text">product clarity</span> and visual precision.
          </h2>
        </div>

        <div className="grid items-center gap-8 lg:grid-cols-[0.92fr_1.08fr]">
          <motion.div
            className="panel p-6 md:p-8"
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
          >
            <div className="grid gap-6">
              <div className="tech-orbit flex min-h-[360px] items-center justify-center p-8">
                <div className="absolute inset-[16%] rounded-[2rem] border border-white/8" />
                <div className="absolute inset-[25%] rounded-[1.7rem] border border-dashed border-white/10" />
                <div className="absolute inset-[34%] flex items-center justify-center rounded-[2rem] border border-white/12 bg-[radial-gradient(circle,rgba(124,247,255,0.18),rgba(119,165,255,0.07)_55%,transparent)]">
                  <div className="text-center">
                    <p className="text-xs uppercase tracking-[0.24em] text-[var(--text-muted)]">About Me</p>
                    <div className="mt-4 flex justify-center">
                      <DotLottieReact
                        src="/work%20from%20home.lottie"
                        autoplay
                        loop
                        className="h-60 w-60"
                      />
                    </div>
                    <p className="mt-4 text-sm font-medium text-white">{about.title}</p>
                  </div>
                </div>
                <div className="orbital-dot left-[15%] top-[24%]" />
                <div className="orbital-dot right-[18%] top-[18%]" />
                <div className="orbital-dot bottom-[20%] left-[20%]" />
                <div className="orbital-dot bottom-[14%] right-[22%]" />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                {metrics.map((metric) => (
                  <div key={metric.label} className="stat-tile px-4 py-4">
                    <p className="text-xl font-semibold text-white">{metric.value}</p>
                    <p className="mt-2 text-sm text-[var(--text-secondary)]">{metric.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          <motion.div
            className="panel p-6 md:p-8"
            initial={{ opacity: 0, x: 50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.2 }}
          >
            <div className="space-y-7">
              <div>
                <span className="eyebrow">Why Me</span>
                <h3 className="mt-5 text-3xl font-semibold text-white">A balanced mix of interface craft and engineering depth.</h3>
              </div>

              <p className="text-base leading-8 text-[var(--text-secondary)] md:text-lg">
                {about.description}
              </p>

              <div className="grid gap-4 md:grid-cols-3">
                {highlights.map((item) => (
                  <div key={item.label} className="panel-soft p-5">
                    <p className="text-xs uppercase tracking-[0.24em] text-[var(--text-muted)]">{item.label}</p>
                    <p className="mt-3 text-sm font-medium text-white">{item.value}</p>
                  </div>
                ))}
              </div>

              <ul className="bullet-list text-sm text-[var(--text-secondary)] md:text-base">
                <li><span>I turn portfolio-style visuals into product-grade layouts with stronger spacing, rhythm, and composition.</span></li>
                <li><span>I enjoy building systems that stay maintainable while still feeling distinctive, expressive, and modern.</span></li>
                <li><span>I care about performance, interaction polish, responsive behavior, and how a design feels in motion.</span></li>
              </ul>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
