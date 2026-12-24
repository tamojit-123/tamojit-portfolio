'use client';

import { motion } from 'framer-motion';
import { FaEnvelope, FaGithub, FaLinkedin, FaTwitter } from 'react-icons/fa';
import type { SocialLink } from '@/types/portfolio';

interface FooterProps {
  logo: string;
  socialMediaLinks: SocialLink[];
}

export default function Footer({ logo, socialMediaLinks }: FooterProps) {
  const currentYear = new Date().getFullYear();

  const iconMap = {
    Github: FaGithub,
    LinkedIn: FaLinkedin,
    Gmail: FaEnvelope,
    Twitter: FaTwitter,
  };

  return (
    <footer className="relative overflow-hidden border-t border-white/8 py-12">
      <div className="absolute inset-0 cyber-grid opacity-20" />

      <div className="container-custom relative z-10">
        <div className="panel px-6 py-8 md:px-10">
          <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl space-y-4">
              <motion.a href="#hero" className="inline-flex items-center gap-3" whileHover={{ scale: 1.03 }}>
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/6 font-semibold">
                  TD
                </span>
                <span className="text-sm font-semibold uppercase tracking-[0.28em] text-[var(--text-secondary)]">
                  {logo}
                </span>
              </motion.a>

              <p className="max-w-lg text-sm text-[var(--text-secondary)]">
                Software Engineer | Full-Stack &amp; Agentic AI · Bengaluru, India
              </p>
            </div>

            <div className="space-y-5">
              <div className="flex flex-wrap gap-4 text-sm text-[var(--text-secondary)]">
                {['About', 'Experience', 'Projects', 'Skills', 'Education', 'Contact'].map((link) => (
                  <a key={link} href={`#${link.toLowerCase()}`} className="transition-colors hover:text-white">
                    {link}
                  </a>
                ))}
              </div>

              <div className="flex gap-3">
                {socialMediaLinks.map((social) => {
                  const Icon = iconMap[social.name as keyof typeof iconMap] ?? FaGithub;

                  return (
                    <motion.a
                      key={social.name}
                      href={social.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.name}
                      className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/5 transition-all hover:border-white/18 hover:bg-white/8"
                      whileHover={{ scale: 1.08, y: -2 }}
                      whileTap={{ scale: 0.96 }}
                    >
                      <Icon className="text-base text-white" />
                    </motion.a>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 border-t border-white/8 pt-6 text-sm text-[var(--text-muted)] md:flex-row md:items-center md:justify-between">
            <p>Tamojit Das</p>
            <p>© {currentYear} All rights reserved.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
