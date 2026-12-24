'use client';

import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import type { PortfolioData } from '@/types/portfolio';
import { FaEnvelope, FaMapMarkerAlt, FaPaperPlane, FaPhone } from 'react-icons/fa';

interface ContactProps {
  data: PortfolioData;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Contact({ data }: ContactProps) {
  const { contact, socialMediaLinks } = data;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [projectType, setProjectType] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const contactCards = [
    { icon: FaEnvelope, label: 'Email', value: contact.email, href: `mailto:${contact.email}` },
    ...(contact.phone
      ? [{ icon: FaPhone, label: 'Phone', value: contact.phone, href: `tel:${contact.phone}` }]
      : []),
    { icon: FaMapMarkerAlt, label: 'Location', value: contact.location, href: undefined },
  ];

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedProjectType = projectType.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName || !trimmedEmail || !trimmedMessage) {
      setError('Please fill in your name, email, and project brief.');
      setSubmitted(false);
      return;
    }

    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      setSubmitted(false);
      return;
    }

    setError('');
    const subject = encodeURIComponent(
      trimmedProjectType
        ? `Project inquiry: ${trimmedProjectType} (${trimmedName})`
        : `Portfolio inquiry from ${trimmedName}`
    );
    const body = encodeURIComponent(
      `Name: ${trimmedName}\nEmail: ${trimmedEmail}${trimmedProjectType ? `\nProject Type: ${trimmedProjectType}` : ''}\n\n${trimmedMessage}`
    );

    window.location.href = `mailto:${contact.email}?subject=${subject}&body=${body}`;
    setSubmitted(true);
  };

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
                {contactCards.map((item) => {
                  const content = (
                    <>
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
                        <item.icon className="text-lg text-[var(--accent-cyan)]" />
                      </div>
                      <div>
                        <p className="text-xs uppercase tracking-[0.24em] text-[var(--text-muted)]">{item.label}</p>
                        <p className="mt-1 text-sm font-medium text-[var(--text-primary)]">{item.value}</p>
                      </div>
                    </>
                  );

                  if (!item.href) {
                    return (
                      <div key={item.label} className="panel-soft flex items-center gap-4 p-4">
                        {content}
                      </div>
                    );
                  }

                  return (
                    <motion.a
                      key={item.label}
                      href={item.href}
                      className="panel-soft flex items-center gap-4 p-4 transition-all hover:border-white/16"
                      whileHover={{ x: 6 }}
                    >
                      {content}
                    </motion.a>
                  );
                })}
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

            <form className="space-y-5" onSubmit={handleSubmit} noValidate>
              <div className="grid gap-5 md:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="mb-2 block text-sm text-[var(--text-secondary)]">
                    Name
                  </label>
                  <input
                    id="contact-name"
                    name="name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="form-input"
                    placeholder="Your name"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="mb-2 block text-sm text-[var(--text-secondary)]">
                    Email
                  </label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="form-input"
                    placeholder="you@example.com"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="contact-project-type" className="mb-2 block text-sm text-[var(--text-secondary)]">
                  Project Type
                </label>
                <input
                  id="contact-project-type"
                  name="projectType"
                  type="text"
                  value={projectType}
                  onChange={(e) => setProjectType(e.target.value)}
                  className="form-input"
                  placeholder="Portfolio, SaaS, redesign, frontend system..."
                />
              </div>

              <div>
                <label htmlFor="contact-message" className="mb-2 block text-sm text-[var(--text-secondary)]">
                  Project Brief
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={6}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="form-input resize-none"
                  placeholder="Share the product, goals, timeline, and the kind of experience you want to create."
                />
              </div>

              {error && (
                <p role="alert" className="rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                  {error}
                </p>
              )}

              {submitted && (
                <p role="status" className="rounded-2xl border border-cyan-400/30 bg-cyan-500/10 px-4 py-3 text-sm text-cyan-100">
                  Your email client should open with the pre-filled message. If it didn&apos;t, use &ldquo;Open Mail Client&rdquo; below.
                </p>
              )}

              <div className="flex flex-col gap-4 sm:flex-row">
                <motion.button
                  type="submit"
                  className="btn-cyber flex-1 cursor-pointer"
                  whileHover={{ y: -2 }}
                >
                  <FaPaperPlane />
                  Send via Email
                </motion.button>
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
