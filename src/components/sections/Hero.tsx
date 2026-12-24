'use client';

import { motion } from 'framer-motion';
import { DotLottieReact } from '@lottiefiles/dotlottie-react';
import { FaDownload, FaEnvelope, FaExternalLinkAlt, FaGithub, FaLinkedin, FaTwitter } from 'react-icons/fa';
import type { PortfolioData } from '@/types/portfolio';
import { SiInstagram, SiFacebook, SiYoutube } from 'react-icons/si';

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
    { value: '4.5+ yrs', label: 'Full-Stack & Agentic AI at Allstate' },
    { value: '+70%', label: 'Policy purchase growth delivered' },
    { value: '-43s', label: 'Faster end-to-end checkout flow' },
  ];

  return (
    <section id="hero" className="relative flex min-h-screen items-center overflow-hidden pt-28">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,245,255,0.15),transparent_50%),linear-gradient(180deg,transparent,rgba(5,7,16,0.9))] pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-40 cyber-grid opacity-25 pointer-events-none" />

      <div className="container-custom relative z-10 grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
        <motion.div
          className="space-y-8"
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.15 }}
        >
          <div className="space-y-5">
            <span className="eyebrow">{greeting.nickname}</span>
            <h1 className="heading-xl max-w-4xl font-semibold">
              {greeting.title} — building <span className="gradient-text text-glow">Agentic AI</span> and full-stack products.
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
            <a href="#projects" className="btn-cyber-secondary">
              <FaExternalLinkAlt />
              View Projects
            </a>
          </div>

          <div className="flex flex-wrap gap-3">
            {['Agentic AI', 'Python & FastAPI', 'Java & Spring Boot', 'React & Micro-Frontends', 'GCP'].map((tag) => (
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
          <div className="relative z-10">
            <h2 className="text-2xl font-semibold text-white">{data.about.title}</h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              {data.contact.location}
            </p>
          </div>

          <div className="tech-orbit mt-6 h-[300px] overflow-hidden rounded-[2rem] border border-white/8 bg-[radial-gradient(circle_at_center,rgba(124,247,255,0.1),rgba(10,16,34,0.12)_46%,transparent_78%)] p-3">
            <DotLottieReact
              src="/Hi.lottie"
              autoplay
              loop
              className="h-full w-full"
            />
          </div>

          <div className="relative z-10 mt-6 flex flex-wrap gap-3">
            {socialMediaLinks.map((social) => {
              const IconComponent = socialIcons[social.fontAwesomeIcon] || FaGithub;
              return (
                <motion.a
                  key={social.name}
                  href={social.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={social.name}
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
