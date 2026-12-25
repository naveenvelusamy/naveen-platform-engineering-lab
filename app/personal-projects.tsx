"use client";

import Image from "next/image";
import { useState } from "react";
import type { PersonalProject } from "../lib/personal-projects";
import styles from "./personal-projects.module.css";

export default function PersonalProjects({
  projects,
}: {
  projects: readonly PersonalProject[];
}) {
  const [expandedProject, setExpandedProject] = useState<string | null>(null);

  return (
    <section
      id="projects"
      className={styles.projectsSection}
      aria-labelledby="projects-heading"
    >
      <header className={styles.projectsHeader}>
        <p className={styles.projectsEyebrow}>Independent work</p>
        <h2 id="projects-heading">Personal Projects</h2>
      </header>

      <div className={styles.projectList}>
        {projects.map((project) => {
          const isExpanded = expandedProject === project.slug;
          const detailsId = `project-details-${project.slug}`;

          return (
            <article className={styles.project} key={project.slug}>
              <div className={styles.projectHeader}>
                <Image
                  className={styles.projectLogo}
                  src={project.logo}
                  alt={project.logoAlt}
                  width={44}
                  height={44}
                />
                <div className={styles.projectTitle}>
                  <h3>{project.name}</h3>
                  <p>
                    <span>{project.status}</span>
                    <span aria-hidden="true">·</span>
                    <span>{project.category}</span>
                  </p>
                </div>
                <button
                  className={styles.projectToggle}
                  type="button"
                  aria-expanded={isExpanded}
                  aria-controls={detailsId}
                  onClick={() =>
                    setExpandedProject(isExpanded ? null : project.slug)
                  }
                >
                  <span>{isExpanded ? "Hide details" : "View details"}</span>
                  <span
                    className={styles.projectToggleIcon}
                    aria-hidden="true"
                  >
                    {isExpanded ? "−" : "+"}
                  </span>
                </button>
              </div>
              <p className={styles.projectDescription}>{project.description}</p>
              <div
                id={detailsId}
                className={`${styles.projectDetails}${isExpanded ? ` ${styles.projectDetailsOpen}` : ""}`}
                aria-hidden={!isExpanded}
                inert={!isExpanded}
              >
                <div className={styles.projectDetailsInner}>
                  {project.technologies?.length ? (
                    <div className={styles.projectDetailGroup}>
                      <h4>Technology</h4>
                      <ul className={styles.projectTechnologies}>
                        {project.technologies.map((technology) => (
                          <li key={technology}>{technology}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {project.features?.length ? (
                    <div className={styles.projectDetailGroup}>
                      <h4>{project.detailsHeading}</h4>
                      <ul className={styles.projectFeatures}>
                        {project.features.map((feature) => (
                          <li key={feature}>{feature}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
