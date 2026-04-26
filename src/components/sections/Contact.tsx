'use client';

import { motion } from 'framer-motion';
import type { PortfolioData } from '@/types/portfolio';
import { FaEnvelope, FaMapMarkerAlt, FaPaperPlane, FaPhone } from 'react-icons/fa';

interface ContactProps {
  data: PortfolioData;
}

export default function Contact({ data }: ContactProps) {
  const { contact, socialMediaLinks } = data;

  const contactCards = [
    { icon: FaEnvelope, label: 'Email', value: contact.email, href: `mailto:${contact.email}` },
    { icon: FaPhone, label: 'Phone', value: contact.phone, href: `tel:${contact.phone}` },
    { icon: FaMapMarkerAlt, label: 'Location', value: contact.location, href: '#' },
  ];

  return (
    <section id="contact" className="section-shell overflow-hidden">
      <div className="absolute inset-0 cyber-grid opacity-10" />

      <div className="container-custom relative z-10">
        <div className="section-header">
          <span className="eyebrow">Contact Protocol</span>
          <h2 className="heading-lg mt-5 font-semibold">
            {contact.title} with a cleaner, more <span className="gradient-text">productized layout</span>.
          </h2>
          <p className="mt-5 text-[var(--text-secondary)]">{contact.description}</p>
        </div>

        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <motion.div
            className="panel p-6 md:p-8"
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <div className="space-y-8">
              <div>
                <span className="eyebrow">Open Channel</span>
                <h3 className="mt-5 text-3xl font-semibold text-[var(--text-primary)]">{contact.subtitle}</h3>
                <p className="mt-3 text-[var(--accent-cyan)]">{contact.availability}</p>
              </div>

              <div className="space-y-4">
                {contactCards.map((item) => (
                  <motion.a
                    key={item.label}
                    href={item.href}
                    className="panel-soft flex items-center gap-4 p-4 transition-all hover:border-white/16"
                    whileHover={{ x: 6 }}
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
                      <item.icon className="text-lg text-[var(--accent-cyan)]" />
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-[0.24em] text-[var(--text-muted)]">{item.label}</p>
                      <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">{item.value}</p>
                    </div>
                  </motion.a>
                ))}
              </div>

              <div className="rounded-[1.5rem] border border-white/8 bg-white/4 p-5">
                <p className="text-xs uppercase tracking-[0.24em] text-[var(--text-muted)]">Social Relay</p>
                <div className="mt-4 flex flex-wrap gap-3">
                  {socialMediaLinks.map((social) => (
                    <motion.a
                      key={social.name}
                      href={social.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-[var(--text-secondary)] transition-colors hover:text-white"
                      whileHover={{ y: -2 }}
                    >
                      {social.name}
                    </motion.a>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>

          <motion.div
            className="panel p-6 md:p-8"
            initial={{ opacity: 0, x: 50 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <div className="mb-8 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-[var(--text-muted)]">Message Composer</p>
                <h3 className="mt-3 text-2xl font-semibold text-white">Let&apos;s talk about your next build</h3>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs uppercase tracking-[0.22em] text-[var(--accent-cyan)]">
                Response Ready
              </div>
            </div>

            <form className="space-y-5" onSubmit={(e) => e.preventDefault()}>
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm text-[var(--text-secondary)]">Name</label>
                  <input type="text" className="form-input" placeholder="Your name" />
                </div>
                <div>
                  <label className="mb-2 block text-sm text-[var(--text-secondary)]">Email</label>
                  <input type="email" className="form-input" placeholder="you@example.com" />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm text-[var(--text-secondary)]">Project Type</label>
                <input type="text" className="form-input" placeholder="Portfolio, SaaS, redesign, frontend system..." />
              </div>

              <div>
                <label className="mb-2 block text-sm text-[var(--text-secondary)]">Project Brief</label>
                <textarea
                  rows={6}
                  className="form-input resize-none"
                  placeholder="Share the product, goals, timeline, and the kind of experience you want to create."
                />
              </div>

              <div className="flex flex-col gap-4 sm:flex-row">
                <motion.a
                  href={`mailto:${contact.email}`}
                  className="btn-cyber flex-1"
                  whileHover={{ y: -2 }}
                >
                  <FaPaperPlane />
                  Send via Email
                </motion.a>
                <a href={`mailto:${contact.email}`} className="btn-cyber-secondary flex-1 text-center">
                  Open Mail Client
                </a>
              </div>
            </form>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
