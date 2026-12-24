'use client';

import { motion } from 'framer-motion';
import type { PortfolioData } from '@/types/portfolio';
import { FaQuoteLeft, FaStar } from 'react-icons/fa';

interface TestimonialsProps {
  data: PortfolioData;
}

export default function Testimonials({ data }: TestimonialsProps) {
  const { testimonials } = data;

  if (testimonials.length === 0) {
    return null;
  }

  return (
    <section id="testimonials" className="section-shell overflow-hidden">
      <div className="absolute inset-0 cyber-grid opacity-10" />

      <div className="container-custom relative z-10">
        <div className="section-header">
          <span className="eyebrow">Reputation</span>
          <h2 className="heading-lg mt-5 font-semibold">
            Feedback that highlights <span className="gradient-text">execution quality</span> and collaboration.
          </h2>
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={testimonial.name}
              className="panel card-hover p-8"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              whileHover={{ scale: 1.015 }}
            >
              <div className="relative z-10 mb-5 text-[var(--accent-cyan)]/30">
                <FaQuoteLeft className="text-4xl" />
              </div>

              <div className="relative z-10 mb-4 flex gap-1">
                {[...Array(5)].map((_, i) => (
                  <FaStar key={i} className="text-[var(--accent-violet)]" />
                ))}
              </div>

              <p className="relative z-10 mb-8 text-[var(--text-secondary)] italic leading-8">
                &ldquo;{testimonial.text}&rdquo;
              </p>

              <div className="relative z-10 flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/6 font-bold text-white">
                  {testimonial.name.split(' ').map((n) => n[0]).join('')}
                </div>
                <div>
                  <p className="font-medium text-[var(--text-primary)]">{testimonial.name}</p>
                  <p className="text-sm text-[var(--accent-pink)]">{testimonial.role}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
