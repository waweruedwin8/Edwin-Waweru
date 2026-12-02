import {
  Braces,
  Cloud,
  Code2,
  Database,
  FileText,
  FolderOpen,
  Github,
  Linkedin,
  Mail,
  MapPin,
  MessageCircle,
  Newspaper,
  Play,
  Server,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { PortfolioMascot } from "@/components/PortfolioMascot";
import { PROFILE, RESUME_PDF_URL, ZONES } from "@/world/data";
import { PROJECT_GROUPS } from "@/world/projects";
import { COMPLETE_EGGS, COMPLETE_ZONES } from "@/world/score";
import { useWorld } from "@/world/store";
import "./portfolio-home.css";

const PROJECT_COUNT = Object.values(PROJECT_GROUPS).reduce(
  (total, groups) =>
    total + groups.reduce((count, group) => count + group.projects.length, 0),
  0,
);

const skills = [
  {
    label: "Frontend",
    detail: "React, Next.js",
    icon: Code2,
  },
  {
    label: "Backend",
    detail: "Python, Django, FastAPI, Node.js, Celery",
    icon: Braces,
  },
  {
    label: "Data",
    detail: "PostgreSQL, Redis, MongoDB, Amazon S3, REST and GraphQL",
    icon: Database,
  },
  {
    label: "Cloud and delivery",
    detail: "AWS, Docker, Kubernetes, CI/CD, Linux",
    icon: Cloud,
  },
  {
    label: "Infrastructure",
    detail: "Cloudflare, Nginx, RabbitMQ, Kafka, Prometheus, Grafana",
    icon: Server,
  },
];

const featured = [
  {
    id: "spine",
    label: "Fireside Group",
    title: "Field operations and reporting",
    description:
      "Ticket assignment and dispatch, field evidence, fleet workflows, and billing and reporting for teams in Kenya and Uganda.",
    stack: "TicketOps · FleetNow · Operations reporting",
  },
  {
    id: "vault",
    label: "Databases",
    title: "EdSQL",
    description:
      "A relational database built in Python with B-tree indexes, foreign keys, and joins. It powers an HR directory through FastAPI.",
    stack: "Python · FastAPI · SQL",
  },
  {
    id: "signal",
    label: "Music and AI",
    title: "Maestro AI",
    description:
      "An adaptive workspace for rehearsal and composition. Describe what you need and the interface opens the right notation, listening, or theory tool.",
    stack: "React · Generative UI · Music tools",
  },
  {
    id: "commons",
    label: "Web products",
    title: "HonestSpace",
    description:
      "A rental platform that helps people find scout-verified listings and gives tenants, landlords, and scouts their own workflows.",
    stack: "Django · React · PostgreSQL",
  },
] as const;

const experience = [
  {
    role: "Software Engineer",
    organization: "Fireside Group · Mastercard Foundation Associate Program",
    detail:
      "Build and support internal applications for project delivery, service tickets, collections, field activity, and executive reporting.",
  },
  {
    role: "Volunteer Backend Engineer",
    organization: "Habeas Dockets · IJTI",
    detail:
      "Contributed to the Django backend and document-tagging workflows for a public federal court docket collection.",
  },
  {
    role: "Software Engineering Intern",
    organization: "Momentum Labs",
    detail:
      "Worked on backend services, REST APIs, and cloud deployment workflows.",
  },
  {
    role: "Coding Instructor",
    organization: "Codingal",
    detail:
      "Taught Python, JavaScript, web fundamentals, and Scratch through hands-on projects.",
  },
];

const contactIcons = {
  Email: Mail,
  GitHub: Github,
  LinkedIn: Linkedin,
  WhatsApp: MessageCircle,
  DEV: Code2,
};

type LatestPost = { title: string; summary: string; slug: string };

export function Intro({
  onExplore,
  onGame,
  onGameIntent,
  latestPost,
}: {
  onExplore: () => void;
  onGame: () => void;
  onGameIntent: () => void;
  latestPost: LatestPost | null;
}) {
  const visited = useWorld((state) => state.visited.length);
  const eggs = useWorld((state) => state.visitedEggs.length);

  return (
    <main className="portfolio-home" id="portfolio-content" tabIndex={-1}>
      <div className="portfolio-hero intro-surface">
        <div className="portfolio-width portfolio-hero-inner">
          <div className="portfolio-introduction">
            <p className="portfolio-location">
              <MapPin aria-hidden="true" />
              {PROFILE.location}
            </p>
            <div className="portfolio-hero-identity">
              <h1>
                {PROFILE.first} <span>{PROFILE.last}</span>
              </h1>
              <PortfolioMascot />
            </div>
            <p className="portfolio-role">
              Backend and cloud software engineer
            </p>
            <p className="portfolio-lead">
              I build APIs, cloud services, and software that helps field teams
              get work done. Outside work, I build tools for musicians,
              developers, and renters.
            </p>
            <div className="portfolio-actions">
              <a
                href="#projects"
                className="intro-cta"
                data-mascot-react="projects"
              >
                <FolderOpen aria-hidden="true" />
                View projects
              </a>
              <a
                href={RESUME_PDF_URL}
                className="project-control"
                data-mascot-react="resume"
              >
                <FileText aria-hidden="true" />
                View résumé
              </a>
            </div>
          </div>

          <a
            href="#game"
            className="portfolio-game-art"
            data-mascot-react="game"
            onFocus={onGameIntent}
            onPointerEnter={onGameIntent}
          >
            <img
              src="/signal-district.webp"
              alt=""
              width="960"
              height="640"
              fetchPriority="high"
            />
            <span className="portfolio-game-art-label">
              <span>
                <strong>Enter the signal</strong>
                <span>Explore the playable portfolio</span>
              </span>
              <Play aria-hidden="true" />
            </span>
          </a>
        </div>
      </div>

      <section
        className="portfolio-width portfolio-about"
        aria-labelledby="about-heading"
      >
        <div className="portfolio-about-copy">
          <h2 id="about-heading">About me</h2>
          <p>{PROFILE.bio}</p>
          <p>
            At Fireside Group, I work on the systems that connect field teams
            with dispatch, fleet operations, and finance. I help investigate API
            issues, trace how data moves between tools, and document fixes. My
            independent work explores how software can serve everyday needs in
            African communities.
          </p>
        </div>
        <dl className="portfolio-skill-list" aria-label="Technical focus">
          {skills.map(({ label, detail, icon: Icon }) => (
            <div key={label}>
              <Icon aria-hidden="true" />
              <dt>{label}</dt>
              <dd>{detail}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section
        id="projects"
        tabIndex={-1}
        className="portfolio-width portfolio-section"
        aria-labelledby="project-heading"
      >
        <div className="portfolio-section-heading">
          <div>
            <h2 id="project-heading">Selected projects</h2>
            <p>Software for field teams, musicians, renters, and developers.</p>
          </div>
          <button
            type="button"
            className="project-control"
            data-mascot-react="projects"
            onClick={onExplore}
          >
            <FolderOpen aria-hidden="true" />
            Browse all {PROJECT_COUNT} projects
          </button>
        </div>
        <div className="portfolio-project-grid">
          {featured.map((project) => (
            <article
              key={project.id}
              className="portfolio-project console-panel"
            >
              <p className="portfolio-label">{project.label}</p>
              <h3>{project.title}</h3>
              <p className="portfolio-project-description">
                {project.description}
              </p>
              <p className="portfolio-project-stack">{project.stack}</p>
            </article>
          ))}
        </div>
      </section>

      <div className="portfolio-width portfolio-duet">
        <section
          id="game"
          tabIndex={-1}
          className="portfolio-feature console-panel"
          aria-labelledby="game-heading"
        >
          <div className="portfolio-feature-heading">
            <h2 id="game-heading">Enter the signal</h2>
          </div>
          <p>
            Explore a playable 3D city. The soundtrack changes as you visit the
            four project districts and search for {COMPLETE_EGGS} hidden
            signals.
          </p>
          <ul className="portfolio-districts" aria-label="Game districts">
            {ZONES.map((zone) => (
              <li key={zone.id}>{zone.name}</li>
            ))}
          </ul>
          <button
            id="play-game"
            type="button"
            data-mascot-react="game"
            onClick={onGame}
            onFocus={onGameIntent}
            onPointerEnter={onGameIntent}
            className="intro-cta"
          >
            <Play aria-hidden="true" />
            Play the game
          </button>
          <p className="portfolio-game-instructions">
            {visited > 0 || eggs > 0
              ? `Progress saved: ${visited}/${COMPLETE_ZONES} districts and ${eggs}/${COMPLETE_EGGS} signals.`
              : "Sound starts when you play. Move with WASD or the touch joystick."}
          </p>
        </section>

        <section
          className="portfolio-feature console-panel"
          aria-labelledby="featured-blog-heading"
        >
          <div className="portfolio-feature-heading">
            <h2 id="featured-blog-heading">Technical notes</h2>
          </div>
          {latestPost ? (
            <div className="portfolio-latest">
              <h3>
                <Link to="/blog/$slug" params={{ slug: latestPost.slug }}>
                  {latestPost.title}
                </Link>
              </h3>
              {latestPost.summary && <p>{latestPost.summary}</p>}
            </div>
          ) : (
            <p>
              Notes on backend systems, cloud infrastructure, and building
              products.
            </p>
          )}
          <Link to="/blog" className="project-control">
            <Newspaper aria-hidden="true" />
            Browse the blog
          </Link>
        </section>
      </div>

      <section
        id="resume"
        tabIndex={-1}
        className="portfolio-width portfolio-section"
        aria-labelledby="resume-heading"
      >
        <div className="portfolio-section-heading">
          <div>
            <h2 id="resume-heading">Résumé and experience</h2>
            <p>
              Backend development, cloud delivery, technical support, and
              teaching.
            </p>
          </div>
          <a
            href={RESUME_PDF_URL}
            download
            className="project-control"
            data-mascot-react="resume"
          >
            <FileText aria-hidden="true" />
            Download résumé PDF
          </a>
        </div>
        <div className="portfolio-resume-grid">
          <ol className="portfolio-experience console-panel">
            {experience.map((item) => (
              <li key={item.organization}>
                <h3>{item.role}</h3>
                <p className="portfolio-organization">{item.organization}</p>
                <p>{item.detail}</p>
              </li>
            ))}
          </ol>
          <div className="portfolio-credentials console-panel">
            <h3>Education</h3>
            <p>BSc Computer Science, in progress · Open University of Kenya</p>
            <p>Advanced Backend &amp; DevOps · ALX</p>
            <p>
              Diploma in Information Technology · East Africa Institute of
              Certified Studies
            </p>
            <h3>Certifications</h3>
            <ul>
              {PROFILE.certifications.map((certification) => (
                <li key={certification}>{certification}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section
        id="contact"
        tabIndex={-1}
        className="portfolio-width portfolio-section portfolio-contact"
        aria-labelledby="contact-heading"
      >
        <div className="portfolio-section-heading">
          <div>
            <h2 id="contact-heading">Contact me</h2>
            <p>
              Get in touch about backend, cloud, and platform engineering work.
            </p>
          </div>
        </div>
        <ul className="portfolio-contact-grid">
          {PROFILE.links.map((link) => {
            const Icon = contactIcons[link.label];
            return (
              <li key={link.label}>
                <a
                  className="portfolio-contact-link console-panel"
                  href={link.href}
                  data-mascot-react="contact"
                  target={link.label === "Email" ? undefined : "_blank"}
                  rel="noreferrer"
                >
                  <Icon aria-hidden="true" />
                  <span>
                    <strong>{link.label}</strong>
                    <span>{link.handle}</span>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
