import portfolioData from '@/data/portfolio.json';
import { Navbar, Footer } from '@/components/layout';
import { Hero, About, Skills, Projects, Experience, Education, Testimonials, Contact } from '@/components/sections';

export default function Home() {
  return (
    <>
      <Navbar logo={portfolioData.greeting.logo_name} />
      <main className="flex-1">
        <Hero data={portfolioData} />
        <About data={portfolioData} />
        <Skills data={portfolioData} />
        <Projects data={portfolioData} />
        <Experience data={portfolioData} />
        <Education data={portfolioData} />
        <Testimonials data={portfolioData} />
        <Contact data={portfolioData} />
      </main>
      <Footer logo={portfolioData.greeting.logo_name} socialMediaLinks={portfolioData.socialMediaLinks} />
    </>
  );
}
