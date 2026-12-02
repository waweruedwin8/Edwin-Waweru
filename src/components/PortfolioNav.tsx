import { Link, useRouterState } from "@tanstack/react-router";
import type { MouseEvent } from "react";
import { ThemeControl } from "./ThemeControl";
import "./portfolio-nav.css";

type PortfolioNavProps = {
  onGame?: () => void;
  onHome?: () => void;
  onSection?: (section: "projects" | "resume" | "contact") => void;
  inGame?: boolean;
};

function runAction(
  event: MouseEvent<HTMLAnchorElement>,
  action: (() => void) | undefined,
) {
  if (
    !action ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return;
  }

  event.preventDefault();
  action();
}

export function PortfolioNav({
  onGame,
  onHome,
  onSection,
  inGame = false,
}: PortfolioNavProps) {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const inBlog = pathname === "/blog" || pathname.startsWith("/blog/");

  return (
    <header className="portfolio-nav">
      <div className="portfolio-nav-inner">
        <Link
          className="portfolio-nav-brand"
          to="/"
          aria-label="Edwin Waweru home"
          onClick={(event) => runAction(event, onHome)}
        >
          Edwin <span>Waweru</span>
        </Link>
        <nav className="portfolio-nav-links" aria-label="Main navigation">
          <a
            href="/#game"
            data-mascot-react="game"
            aria-current={inGame ? "location" : undefined}
            onClick={(event) => runAction(event, onGame)}
          >
            Game
          </a>
          <a
            href="/#projects"
            data-mascot-react="projects"
            onClick={(event) =>
              runAction(event, onSection && (() => onSection("projects")))
            }
          >
            Projects
          </a>
          <Link to="/blog" aria-current={inBlog ? "page" : undefined}>
            Blogs
          </Link>
          <a
            href="/#resume"
            data-mascot-react="resume"
            onClick={(event) =>
              runAction(event, onSection && (() => onSection("resume")))
            }
          >
            Resume
          </a>
          <a
            href="/#contact"
            data-mascot-react="contact"
            onClick={(event) =>
              runAction(event, onSection && (() => onSection("contact")))
            }
          >
            Contact me
          </a>
        </nav>
        <div className="portfolio-nav-settings">
          <ThemeControl showLabel />
        </div>
      </div>
    </header>
  );
}
