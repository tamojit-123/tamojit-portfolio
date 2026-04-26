export interface PortfolioData {
  settings: {
    isSplash: boolean;
  };
  greeting: {
    title: string;
    logo_name: string;
    nickname: string;
    subTitle: string;
    resumeLink: string;
    portfolio_repository: string;
  };
  socialMediaLinks: SocialLink[];
  about: {
    title: string;
    description: string;
    avatar: string;
  };
  skills: SkillCategory[];
  projects: Project[];
  experience: Experience[];
  education: Education[];
  testimonials: Testimonial[];
  contact: {
    title: string;
    subtitle: string;
    description: string;
    email: string;
    phone: string;
    location: string;
    availability: string;
  };
}

export interface SocialLink {
  name: string;
  link: string;
  fontAwesomeIcon: string;
  backgroundColor: string;
}

export interface SkillCategory {
  title: string;
  fileName: string;
  skills: string[];
  softwareSkills: SoftwareSkill[];
}

export interface SoftwareSkill {
  skillName: string;
  fontAwesomeClassname: string;
  style: {
    color: string;
  };
}

export interface Project {
  name: string;
  description: string;
  link: string;
  repository: string;
  technologies: string[];
  image: string;
}

export interface Experience {
  title: string;
  company: string;
  duration: string;
  description: string[];
  companyUrl: string;
}

export interface Education {
  degree: string;
  institution: string;
  duration: string;
  description: string;
  logo: string;
}

export interface Testimonial {
  name: string;
  role: string;
  image: string;
  text: string;
}
