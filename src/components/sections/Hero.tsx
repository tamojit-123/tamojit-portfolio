'use client';

import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { FaCodeBranch, FaDownload, FaEnvelope, FaExternalLinkAlt, FaGithub, FaLayerGroup, FaLinkedin, FaTwitter } from 'react-icons/fa';
import type { PortfolioData } from '@/types/portfolio';
import { SiInstagram, SiFacebook, SiYoutube } from 'react-icons/si';

const HeroScene = dynamic(() => import('../3d/HeroScene'), { ssr: false });

interface HeroProps {
  data: PortfolioData;
}

const socialIcons: Record<string, React.ComponentType<{ className?: string; style?: React.CSSProperties }>> = {
  'fa-github': FaGithub,
  'fa-linkedin-in': FaLinkedin,
  'fa-twitter': FaTwitter,
  'fa-google': FaEnvelope,
  'fa-facebook-f': SiFacebook,
  'fa-instagram': SiInstagram,
  'fa-youtube': SiYoutube,
};

export default function Hero({ data }: HeroProps) {
  const { greeting, socialMediaLinks } = data;
  const quickStats = [
    { value: 'Full Stack', label: 'Frontend, backend, cloud-ready' },
    { value: 'UI Systems', label: 'Design-forward and scalable' },
    { value: 'Shipping Fast', label: 'From concept to production' },
  ];

  return (
    <section id="hero" className="relative flex min-h-screen items-center overflow-hidden pt-28">
      <HeroScene />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(124,247,255,0.08),transparent_32%),linear-gradient(180deg,transparent,rgba(5,7,16,0.7))] pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-40 cyber-grid opacity-25 pointer-events-none" />

      <div className="container-custom relative z-10 grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
        <motion.div
          className="space-y-8"
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.15 }}
        >
          <div className="space-y-5">
            <span className="eyebrow">{greeting.nickname} Developer Portfolio</span>
            <h1 className="heading-xl max-w-4xl font-semibold">
              Software engineer building <span className="gradient-text text-glow">futuristic interfaces</span> and resilient full-stack products.
            </h1>
            <p className="max-w-2xl text-base leading-8 text-[var(--text-secondary)] md:text-lg">
              {greeting.subTitle}
            </p>
          </div>

          <div className="flex flex-wrap gap-4">
            <a href={greeting.resumeLink} target="_blank" rel="noopener noreferrer" className="btn-cyber">
              <FaDownload />
              Download Resume
            </a>
            <a href={greeting.portfolio_repository} target="_blank" rel="noopener noreferrer" className="btn-cyber-secondary">
              <FaExternalLinkAlt />
              Open Featured Repo
            </a>
          </div>

          <div className="flex flex-wrap gap-3">
            {['React Systems', 'Next.js Architecture', 'Node + APIs', 'Motion + 3D UX'].map((tag) => (
              <span key={tag} className="chip">
                {tag}
              </span>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {quickStats.map((stat) => (
              <div key={stat.value} className="stat-tile px-5 py-5">
                <p className="text-lg font-semibold text-white">{stat.value}</p>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">{stat.label}</p>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          className="panel panel-grid relative ml-auto w-full max-w-xl p-6 md:p-8"
          initial={{ opacity: 0, x: 34 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
        >
          <div className="scanlines absolute inset-0 opacity-30" />
          <div className="relative z-10 flex items-start justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-[var(--text-muted)]">Identity</p>
              <h2 className="mt-3 text-3xl font-semibold text-white">{greeting.title}</h2>
              <p className="mt-2 max-w-xs text-sm text-[var(--text-secondary)]">
                Frontend-minded full stack engineer focused on elegant UX, product clarity, and scalable codebases.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs uppercase tracking-[0.2em] text-[var(--accent-cyan)]">
              Live Signal
            </div>
          </div>

          <div className="tech-orbit mt-8 h-[320px] p-8">
            <div className="absolute left-[18%] top-[22%]">
              <div className="rounded-2xl border border-white/10 bg-[rgba(9,15,32,0.84)] px-4 py-3 shadow-[0_0_40px_rgba(124,247,255,0.08)]">
                <p className="text-xs uppercase tracking-[0.24em] text-[var(--text-muted)]">Primary Stack</p>
                <p className="mt-2 text-sm font-medium text-white">Next.js • TypeScript • Node.js</p>
              </div>
            </div>
            <div className="absolute bottom-[16%] right-[12%]">
              <div className="rounded-2xl border border-white/10 bg-[rgba(9,15,32,0.84)] px-4 py-3">
                <p className="text-xs uppercase tracking-[0.24em] text-[var(--text-muted)]">Design Focus</p>
                <p className="mt-2 text-sm font-medium text-white">Motion systems and polished UX</p>
              </div>
            </div>
            <div className="orbital-dot left-[16%] top-[18%]" />
            <div className="orbital-dot right-[20%] top-[24%]" />
            <div className="orbital-dot bottom-[22%] left-[26%]" />
            <div className="orbital-dot bottom-[18%] right-[16%]" />
            <div className="absolute inset-[22%] rounded-full border border-dashed border-white/10" />
            <div className="absolute inset-[34%] flex items-center justify-center rounded-full border border-white/10 bg-[radial-gradient(circle,rgba(124,247,255,0.18),rgba(124,247,255,0.02)_60%,transparent)]">
              <div className="flex h-24 w-24 items-center justify-center rounded-full border border-white/12 bg-[rgba(6,10,24,0.86)] text-center">
                <div>
                  <p className="text-xs uppercase tracking-[0.24em] text-[var(--text-muted)]">Build Mode</p>
                  <p className="mt-2 text-sm font-semibold text-white">Prototype to Production</p>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-8 grid gap-3 sm:grid-cols-2">
            <div className="panel-soft flex items-start gap-3 p-4">
              <FaLayerGroup className="mt-1 text-[var(--accent-cyan)]" />
              <div>
                <p className="text-sm font-medium text-white">Modern UI Engineering</p>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">Layouts with better hierarchy, responsiveness, and motion.</p>
              </div>
            </div>
            <div className="panel-soft flex items-start gap-3 p-4">
              <FaCodeBranch className="mt-1 text-[var(--accent-pink)]" />
              <div>
                <p className="text-sm font-medium text-white">Scalable Product Thinking</p>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">Reusable systems backed by practical delivery speed.</p>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-8 flex flex-wrap gap-3">
            {socialMediaLinks.map((social) => {
              const IconComponent = socialIcons[social.fontAwesomeIcon] || FaGithub;
              return (
                <motion.a
                  key={social.name}
                  href={social.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/5 transition-all hover:border-white/18 hover:bg-white/8"
                  whileHover={{ scale: 1.08, y: -2 }}
                  whileTap={{ scale: 0.96 }}
                >
                  <IconComponent className="text-lg" style={{ color: social.backgroundColor }} />
                </motion.a>
              );
            })}
          </div>
        </motion.div>
      </div>
      <motion.div
        className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 md:block"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2, duration: 1 }}
      >
        <motion.div
          className="flex h-12 w-8 justify-center rounded-full border border-white/14 pt-2"
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          <motion.div
            className="h-3 w-1.5 rounded-full bg-[var(--accent-cyan)]"
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
        </motion.div>
      </motion.div>
    </section>
  );
}
