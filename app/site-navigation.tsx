"use client";

import { useEffect, useState } from "react";

const navItems = [
  { label: "About", href: "/#about", section: "about" },
  { label: "Experience", href: "/#experience", section: "experience" },
  { label: "Achievements", href: "/#achievements", section: "achievements" },
  { label: "Engineering Work", href: "/engineering-work", page: "engineering-work" },
  { label: "Personal Projects", href: "/#projects", section: "projects" },
  { label: "Learning Lab", href: "/topics/python-setup" },
  { label: "Writing", href: "/#writing", section: "writing" },
] as const;

type SiteNavigationProps = {
  currentPage?: "home" | "engineering-work";
};

export default function SiteNavigation({
  currentPage = "home",
}: SiteNavigationProps) {
  const [activeSection, setActiveSection] = useState<string | null>(null);

  useEffect(() => {
    if (currentPage !== "home") return;

    const sections = navItems
      .filter((item) => "section" in item)
      .map((item) => document.getElementById(item.section))
      .filter((section): section is HTMLElement => section !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleSection = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (first, second) =>
              sections.findIndex((section) => section === second.target) -
              sections.findIndex((section) => section === first.target),
          )[0];

        if (visibleSection) setActiveSection(visibleSection.target.id);
      },
      { rootMargin: "-24% 0px -68% 0px", threshold: 0 },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [currentPage]);

  return (
    <nav className="site-nav" aria-label="Main navigation">
      {navItems.map((item, index) => {
        const isCurrentPage =
          "page" in item && item.page === currentPage;
        const isCurrentSection =
          "section" in item && item.section === activeSection;
        const isActive = isCurrentPage || isCurrentSection;

        return (
          <a
            key={item.label}
            href={item.href}
            aria-current={isCurrentPage ? "page" : isCurrentSection ? "location" : undefined}
            className={`site-nav-link${isActive ? " site-nav-link-active" : ""}`}
            onClick={() => {
              if ("section" in item) setActiveSection(item.section);
            }}
          >
            <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            {item.label}
          </a>
        );
      })}
    </nav>
  );
}
