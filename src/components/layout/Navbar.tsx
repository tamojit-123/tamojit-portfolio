'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FaBars, FaCube, FaTimes } from 'react-icons/fa';
import ThemeToggle from '@/components/theme/ThemeToggle';

const navLinks = [
  { name: 'About', href: '#about' },
  { name: 'Experience', href: '#experience' },
  { name: 'Projects', href: '#projects' },
  { name: 'Skills', href: '#skills' },
  { name: 'Education', href: '#education' },
  { name: 'Contact', href: '#contact' },
];

interface NavbarProps {
  logo: string;
}

export default function Navbar({ logo }: NavbarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleNavClick = (href: string) => {
    setIsOpen(false);
    const element = document.querySelector(href);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <motion.nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'border-b border-white/8 bg-[var(--nav-bg)] py-3 backdrop-blur-xl'
          : 'bg-transparent py-5'
      }`}
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="container-custom flex items-center justify-between">
        <motion.a
          href="#hero"
          className="flex items-center gap-3"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/6 text-sm font-semibold text-white shadow-[0_0_30px_rgba(124,247,255,0.12)]">
            TD
          </span>
          <span className="hidden whitespace-nowrap text-sm font-semibold uppercase tracking-[0.24em] text-[var(--text-secondary)] xl:block">
            {logo}
          </span>
        </motion.a>

        <div className="hidden lg:flex items-center gap-2 rounded-full border border-white/8 bg-white/4 px-2 py-2 backdrop-blur-lg">
          {navLinks.map((link) => (
            <motion.a
              key={link.name}
              href={link.href}
              onClick={(e) => {
                e.preventDefault();
                handleNavClick(link.href);
              }}
              className="whitespace-nowrap rounded-full px-3 py-1.5 text-sm text-[var(--text-secondary)] transition-colors hover:bg-white/4 hover:text-white"
              whileHover={{ y: -2 }}
            >
              {link.name}
            </motion.a>
          ))}
        </div>

        <div className="hidden lg:flex shrink-0 items-center gap-2.5">
          <ThemeToggle className="whitespace-nowrap" />
          <Link
            href="/world"
            className="btn-cyber-secondary min-h-10 whitespace-nowrap px-4 py-2 text-xs"
          >
            <FaCube aria-hidden="true" />
            3D World
          </Link>
          <a
            href="#contact"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('#contact');
            }}
            className="btn-cyber min-h-10 whitespace-nowrap px-4 py-2 text-xs"
          >
            Get in Touch
          </a>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <button
            className="rounded-2xl border border-white/10 bg-white/5 p-3 text-[var(--text-primary)]"
            onClick={() => setIsOpen(!isOpen)}
            aria-label="Toggle menu"
            aria-expanded={isOpen}
            aria-controls="mobile-nav-menu"
          >
            {isOpen ? <FaTimes /> : <FaBars />}
          </button>
        </div>
      </div>

      <motion.div
        id="mobile-nav-menu"
        className={`absolute left-0 right-0 top-full overflow-hidden border-b border-white/10 bg-[var(--nav-bg)] backdrop-blur-xl lg:hidden ${
          isOpen ? 'max-h-screen' : 'max-h-0'
        }`}
        initial={false}
        animate={{ maxHeight: isOpen ? '100vh' : 0 }}
        transition={{ duration: 0.3 }}
      >
        <div className="container-custom flex flex-col gap-2 py-4">
          {navLinks.map((link, index) => (
            <motion.a
              key={link.name}
              href={link.href}
              onClick={(e) => {
                e.preventDefault();
                handleNavClick(link.href);
              }}
              className="rounded-2xl px-4 py-3 text-[var(--text-secondary)] transition-all hover:bg-white/5 hover:text-white"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: isOpen ? 1 : 0, x: isOpen ? 0 : -20 }}
              transition={{ delay: index * 0.05 }}
            >
              {link.name}
            </motion.a>
          ))}
          <Link
            href="/world"
            onClick={() => setIsOpen(false)}
            className="btn-cyber-secondary mt-2 text-center"
          >
            <FaCube aria-hidden="true" />
            Explore 3D World
          </Link>
          <a
            href="#contact"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('#contact');
            }}
            className="btn-cyber mt-2 text-center"
          >
            Get in Touch
          </a>
        </div>
      </motion.div>
    </motion.nav>
  );
}
