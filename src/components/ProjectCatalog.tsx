import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PROFILE } from "@/world/data";
import {
  GITHUB_ARCHIVE,
  PROJECT_GROUPS,
  type ProjectGroup,
} from "@/world/projects";
import "./project-catalog.css";

const catalogSections = [
  { id: "spine", label: "Fireside Group" },
  { id: "signal", label: "Music and AI" },
  { id: "vault", label: "Data and Developer Tools" },
  { id: "commons", label: "Web and Volunteer Work" },
] as const;

export function ProjectGroups({
  groups,
  nested = false,
}: {
  groups: readonly ProjectGroup[];
  nested?: boolean;
}) {
  const Heading = nested ? "h4" : "h3";
  return groups.map((group) => (
    <section className="project-group" key={group.title}>
      <Heading>{group.title}</Heading>
      {group.description && (
        <p className="project-group-description">{group.description}</p>
      )}
      <ul className="project-list">
        {group.projects.map((project) => (
          <li key={project.name}>
            <details>
              <summary>
                <span>{project.name}</span>
                {project.scope && <small>{project.scope}</small>}
              </summary>
              <div className="project-detail">
                <p>{project.description}</p>
                {project.links && (
                  <div className="project-links">
                    {project.links.map((link) => (
                      <a
                        key={link.href}
                        href={link.href}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`${link.label} for ${project.name}`}
                      >
                        {link.label}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </details>
          </li>
        ))}
      </ul>
    </section>
  ));
}

function searchGroups(
  groups: readonly ProjectGroup[],
  terms: string[],
  sectionLabel: string,
) {
  return groups.flatMap((group) => {
    const projects = group.projects.filter((project) => {
      const text =
        `${sectionLabel} ${group.title} ${group.description ?? ""} ${project.name} ${project.scope ?? ""} ${project.description}`.toLowerCase();
      return terms.every((term) => text.includes(term));
    });
    return projects.length ? [{ ...group, projects }] : [];
  });
}

export function ProjectCatalog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [section, setSection] = useState("all");
  const [query, setQuery] = useState("");
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const sections = catalogSections
    .filter(({ id }) => section === "all" || section === id)
    .map((item) => ({
      ...item,
      groups: searchGroups(PROJECT_GROUPS[item.id], terms, item.label),
    }))
    .filter((item) => item.groups.length > 0);
  const searchArchive =
    section === "archive" || (section === "all" && terms.length > 0);
  const archive = searchArchive
    ? GITHUB_ARCHIVE.map((group) => ({
        ...group,
        repositories: group.repositories.filter(({ name }) => {
          const text = `${group.title} ${name}`.toLowerCase();
          return terms.every((term) => text.includes(term));
        }),
      })).filter((group) => group.repositories.length > 0)
    : [];
  const count = sections.reduce(
    (total, item) =>
      total +
      item.groups.reduce((sum, group) => sum + group.projects.length, 0),
    0,
  );
  const archiveCount = archive.reduce(
    (total, group) => total + group.repositories.length,
    0,
  );
  const results = [
    count ? `${count} ${count === 1 ? "project" : "projects"}` : "",
    archiveCount
      ? `${archiveCount} ${archiveCount === 1 ? "archived repository" : "archived repositories"}`
      : "",
  ]
    .filter(Boolean)
    .join(" · ");

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  function close() {
    dialog.current?.close();
    onClose();
  }

  return (
    <dialog
      ref={dialog}
      className="project-dialog"
      aria-labelledby="project-catalog-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        close();
      }}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <div className="project-browser">
        <header className="project-browser-header">
          <div>
            <h2 id="project-catalog-title">Explore projects</h2>
            <p>
              Fireside Group apps, FDS/ISP/OSP operations, independent builds, and
              volunteer work.
            </p>
          </div>
          <button
            type="button"
            className="icon-control"
            onClick={close}
            aria-label="Close projects"
          >
            <X aria-hidden="true" />
          </button>
        </header>
        <div className="project-browser-controls">
          <label className="project-search">
            <Search aria-hidden="true" />
            <span className="sr-only">Search projects</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by project, department, FDS/ISP/OSP, or technology"
            />
          </label>
          <div
            className="project-filters"
            role="group"
            aria-label="Project categories"
          >
            {[
              { id: "all", label: "All projects" },
              ...catalogSections,
              { id: "archive", label: "GitHub archive" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={section === item.id}
                onClick={() => setSection(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div className="project-browser-body">
          <p className="project-result" role="status">
            {results || "No matching projects or repositories."}
          </p>
          {sections.map((item) => (
            <section
              className="project-chapter"
              key={item.id}
              aria-label={item.label}
            >
              {section === "all" && (
                <h3 className="project-chapter-title">{item.label}</h3>
              )}
              <ProjectGroups groups={item.groups} nested={section === "all"} />
            </section>
          ))}
          {archive.length > 0 && (
            <section className="project-chapter" aria-label="GitHub archive">
              <h3 className="project-chapter-title">GitHub archive</h3>
              {archive.map((group) => (
                <section className="project-group" key={group.title}>
                  <h4>{group.title}</h4>
                  <ul className="project-archive">
                    {group.repositories.map((repo) => (
                      <li key={repo.name}>
                        <a href={repo.href} target="_blank" rel="noreferrer">
                          {repo.name}
                        </a>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </section>
          )}
          <footer className="project-browser-footer">
            <a
              href={PROFILE.links[0].href + "?tab=repositories"}
              target="_blank"
              rel="noreferrer"
            >
              All GitHub repositories
            </a>
          </footer>
        </div>
      </div>
    </dialog>
  );
}
