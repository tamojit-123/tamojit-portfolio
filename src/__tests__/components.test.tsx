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
  it('renders real project links with aria-labels', () => {
    render(<Projects data={portfolioData} />);

    expect(
      screen.getByRole('link', { name: /open project context map mcp live view/i })
    ).toHaveAttribute('href', 'https://github.com/tamojit-123/project-context-map-mcp');
    expect(
      screen.getByRole('link', { name: /open github pr review bot live view/i })
    ).toHaveAttribute('href', 'https://github.com/tamojit-123/pr-reviewer-bot');
  });

  it('guards placeholder # links instead of rendering dead external links', () => {
    const placeholderData = {
      ...portfolioData,
      projects: [
        {
          name: 'Unpublished Project',
          description: 'Coming soon.',
          link: '#',
          repository: '#',
          technologies: ['TypeScript'],
          image: '',
        },
      ],
    };

    render(<Projects data={placeholderData} />);
    expect(screen.getByText('Coming Soon')).toBeInTheDocument();
    expect(screen.getByText('Demo Soon')).toBeInTheDocument();
    expect(screen.getByText('Private Repo')).toBeInTheDocument();
  });
});
