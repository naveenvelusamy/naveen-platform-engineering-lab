export type PersonalProject = {
  slug: string;
  name: string;
  status: "In Development" | "Developed" | "Planned";
  category: string;
  description: string;
  logo: string;
  logoAlt: string;
  detailsHeading: string;
  technologies?: readonly string[];
  features?: readonly string[];
};

export const personalProjects: readonly PersonalProject[] = [
  {
    slug: "seyon",
    name: "SEYON",
    status: "In Development",
    category: "Personal AI Assistant",
    description:
      "I am developing a personal AI assistant that brings together intelligent automation, job discovery, application tracking, interview preparation and daily productivity.",
    logo: "/images/projects/seyon.png",
    logoAlt: "SEYON application logo",
    detailsHeading: "In development",
    features: [
      "Intelligent automation",
      "Job discovery and application tracking",
      "Interview preparation",
      "Daily productivity",
    ],
  },
  {
    slug: "the-new-you",
    name: "The New You",
    status: "Developed",
    category: "Personal iOS Application",
    description:
      "I designed and developed a personal iOS application to track daily habits, physical activity, mindfulness and personal wellbeing, with personalised goals, progress tracking and gamified rewards.",
    logo: "/images/projects/the-new-you.png",
    logoAlt: "The New You application logo",
    detailsHeading: "Features",
    technologies: [
      "Swift",
      "SwiftUI",
      "CoreMotion",
      "UserDefaults",
      "iOS",
    ],
    features: [
      "Daily habit tracking",
      "Step tracking",
      "Sleep and hydration tracking",
      "Meditation and journaling",
      "Daily planning and multiple user profiles",
      "Medals, streaks and achievement celebrations",
    ],
  },
  {
    slug: "spendwise",
    name: "Spendwise",
    status: "Planned",
    category: "Personal Finance Application",
    description:
      "A personal finance application planned to help users track daily expenses, understand spending behaviour and make informed purchasing decisions through a mindful spending matrix.",
    logo: "/images/projects/spendwise.png",
    logoAlt: "Spendwise application logo",
    detailsHeading: "Planned",
    features: ["Daily expense tracking", "Mindful spending matrix"],
  },
  {
    slug: "aks-reliability-lab",
    name: "AKS Reliability Lab",
    status: "Planned",
    category: "Platform Engineering",
    description:
      "An independent engineering lab to investigate Kubernetes reliability during node image upgrades, disruption budgets, autoscaling and infrastructure maintenance.",
    logo: "/images/projects/aks-reliability-lab-placeholder.svg",
    logoAlt: "Temporary logo placeholder for AKS Reliability Lab",
    detailsHeading: "Planned",
    technologies: [
      "Azure",
      "AKS",
      "Kubernetes",
      "Terraform",
      "Python",
      "Prometheus",
      "Grafana",
    ],
    features: [
      "Node image upgrades",
      "Disruption budgets",
      "Autoscaling",
      "Infrastructure maintenance",
    ],
  },
];
