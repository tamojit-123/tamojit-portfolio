import { describe, expect, it } from 'vitest';
import portfolioData from '@/data/portfolio.json';
import type { PortfolioData } from '@/types/portfolio';

const data: PortfolioData = portfolioData;

describe('portfolio.json integrity', () => {
  it('contains core greeting and contact details', () => {
    expect(portfolioData.greeting.title.length).toBeGreaterThan(0);
    expect(portfolioData.contact.email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
    expect(portfolioData.projects.length).toBeGreaterThan(0);
    expect(portfolioData.skills.length).toBeGreaterThan(0);
  });

  it('does not contain broken /images/ placeholder paths', () => {
    expect(portfolioData.about.avatar).not.toMatch(/^\/images\//);
    for (const project of portfolioData.projects) {
      expect(project.image).not.toMatch(/^\/images\//);
    }
    for (const edu of portfolioData.education) {
      expect(edu.logo).not.toMatch(/^\/images\//);
    }
    for (const testimonial of data.testimonials) {
      expect(testimonial.image).not.toMatch(/^\/images\//);
    }
  });

  it('uses valid http/https or mailto URLs for social links', () => {
    for (const social of portfolioData.socialMediaLinks) {
      expect(social.link).toMatch(/^(https?:\/\/|mailto:)/);
    }
  });
});
