import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Contact from '@/components/sections/Contact';
import Projects from '@/components/sections/Projects';
import portfolioData from '@/data/portfolio.json';

describe('Contact section', () => {
  it('associates form labels with inputs and validates required fields', () => {
    render(<Contact data={portfolioData} />);

    expect(screen.getByLabelText('Name')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Project Type')).toBeInTheDocument();
    expect(screen.getByLabelText('Project Brief')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /send via email/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      /please fill in your name, email, and project brief/i
    );
  });

  it('shows validation error for an invalid email address', () => {
    render(<Contact data={portfolioData} />);

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Alex' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'not-an-email' } });
    fireEvent.change(screen.getByLabelText('Project Brief'), { target: { value: 'Need a site' } });
    fireEvent.click(screen.getByRole('button', { name: /send via email/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/valid email address/i);
  });
});

describe('Projects section', () => {
  it('renders valid external links with aria-labels and guards placeholder links', () => {
    render(<Projects data={portfolioData} />);

    expect(screen.getByRole('link', { name: /open to-do tracker live view/i })).toHaveAttribute(
      'href',
      'https://github.com/tamojit-123/to-do-tracker'
    );
    expect(screen.getAllByText('Coming Soon').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Demo Soon').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Private Repo').length).toBeGreaterThan(0);
  });
});
