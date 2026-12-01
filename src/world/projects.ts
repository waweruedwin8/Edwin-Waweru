export type Project = {
  name: string;
  description: string;
  scope?: string;
  links?: readonly { label: string; href: string }[];
};

export type ProjectGroup = {
  title: string;
  description?: string;
  projects: readonly Project[];
};

const github = (name: string) => ({
  label: "GitHub",
  href: `https://github.com/waweruedwin8/${name}`,
});

const live = (href: string) => ({ label: "Visit site", href });

const ticketOps: Project = {
  name: "Tadhkara / TicketOps",
  scope: "Development and support",
  description:
    "Service-ticket workflows for assigning and dispatching jobs, updating status, collecting field evidence, and closing work. I contribute across the application and API, including information exchange with FleetNow and related fuel-control workflows.",
};

export type ProjectDistrictId = "signal" | "vault" | "commons" | "spine";

export const PROJECT_GROUPS: Record<
  ProjectDistrictId,
  readonly ProjectGroup[]
> = {
  signal: [
    {
      title: "Music and generative interfaces",
      projects: [
        {
          name: "Maestro AI",
          description:
            "An adaptive music workspace for rehearsal, composition, and theory. Natural-language requests open the right tool, from voice-part practice and notation to rhythmic playback and interactive exercises.",
          links: [
            live("https://maestro-ai-studio-v30.lovable.app/"),
            github("maestro-ai"),
          ],
        },
        {
          name: "TAMBO Maestro AI",
          description:
            "An early experiment with Tambo for conversational music interfaces.",
          links: [github("TAMBO_Maestro-AI")],
        },
      ],
    },
  ],
  vault: [
    {
      title: "Data systems and developer tools",
      projects: [
        {
          name: "EdSQL RDBMS and HR Directory",
          description:
            "A relational engine written in Python with B-tree indexing, foreign-key enforcement, and inner, left, and cross joins. A role-based CLI and FastAPI/Jinja2 HR dashboard share the same data.",
          links: [github("EdSQL-RDBMS")],
        },
        {
          name: "GraphQL CRM",
          description:
            "A Django and Graphene CRM project that exposes customer and order records through a GraphQL API.",
          links: [github("alx-backend-graphql_crm")],
        },
        {
          name: "ALX Files Manager",
          scope: "Course project",
          description:
            "A Node.js backend for authentication and file management using MongoDB and Redis.",
          links: [github("alx-files_manager")],
        },
        {
          name: "ALX Travel App",
          scope: "Course project",
          description:
            "A Django backend starter for travel listings and API development.",
          links: [github("alx_travel_app")],
        },
        {
          name: "Airbnb Clone Backend",
          scope: "Course project",
          description:
            "Backend design and documentation for a rental booking platform.",
          links: [github("airbnb-clone-project")],
        },
        {
          name: "Monty",
          description:
            "A C interpreter for Monty bytecode with stack and queue operations.",
          links: [github("monty")],
        },
      ],
    },
  ],
  commons: [
    {
      title: "Web products and volunteer work",
      projects: [
        {
          name: "HonestSpace",
          description:
            "A rental marketplace built around scout-verified listings, authentic reviews, amenity badges, and advanced search. Separate tenant, landlord, scout, and admin roles support verification and listing management.",
          links: [
            live("https://honestspace.lovable.app/"),
            github("alx-project-nexus"),
          ],
        },
        {
          name: "WaterWise",
          description:
            "Community water-conservation app for tracking usage, setting alerts, and sharing conservation tips.",
          links: [github("WaterWise")],
        },
        {
          name: "AdFriend",
          description:
            "An Express and Firebase backend for habit tracking and reminders.",
          links: [github("AdFriend")],
        },
        {
          name: "GreenXchange",
          scope: "Collaborative prototype",
          description:
            "A sustainability prototype with a React front end and blockchain smart contracts.",
          links: [github("GreenXchange")],
        },
        {
          name: "Earlier Portfolio",
          description: "A personal website from my earlier front-end work.",
          links: [github("Portifolio_projects")],
        },
        {
          name: "Edwin Waweru Portfolio",
          description:
            "This music-console portfolio, with a playable district, an interactive soundtrack, and a searchable project catalog.",
          links: [github("Edwin-Waweru")],
        },
        {
          name: "Integriq Solutions",
          description:
            "A responsive consultancy website with seven service pages that help prospective clients understand the company's offerings and make contact.",
          links: [live("https://integriqsolutions.com/")],
        },
        {
          name: "Habeas Dockets",
          scope: "Volunteer backend contributor · IJTI",
          description:
            "Contributed to the Django backend and LLM-assisted document tagging for the Immigration Justice Transparency Initiative’s public federal court docket collection.",
          links: [live("https://ijti.us/habeas-dockets/")],
        },
      ],
    },
  ],
  spine: [
    {
      title: "FDS · Fixed Data Services",
      projects: [
        ticketOps,
        {
          name: "FDS Operations Scoreboard",
          scope: "Team project · contribution",
          description:
            "A departmental view for reviewing FDS work, following operational progress, and preparing reports.",
        },
      ],
    },
    {
      title: "ISP · Internet Service Provider",
      description:
        "Service delivery, field maintenance, and reporting for the fiber network.",
      projects: [
        {
          name: "ISP Operations Scoreboard",
          scope: "Team project · contribution",
          description:
            "A shared view of ISP operations and performance used for tracking work and weekly reporting.",
        },
        {
          name: "ISP and OSP Maintenance Work Tracker",
          scope: "Related Fireside tool",
          description:
            "Mobile workflow for recording field issues, tracking maintenance, attaching evidence, and reporting closure.",
        },
        {
          name: "Permit to Work and Toolbox Talk",
          scope: "Related Fireside tool",
          description:
            "Field check-ins and records for work authorization and team safety briefings.",
        },
      ],
    },
    {
      title: "OSP · Outside Plant",
      projects: [
        {
          name: "OSP Operations Scoreboard",
          scope: "Team project · contribution",
          description:
            "A departmental view of field progress and reporting for the physical fiber network.",
        },
        {
          name: "Cross-border field operations",
          scope: "Built and deployed",
          description:
            "Field tracking for Uganda that brings team deployment and equipment usage into the Nairobi operations view.",
        },
      ],
    },
    {
      title: "Call IT and technical support",
      projects: [
        {
          name: "FirePhone",
          scope: "Team project · contribution",
          description:
            "Call and ticket analytics for supervisors, with activity breakdowns, trends, and exports.",
        },
        {
          name: "ICT Assist",
          scope: "Team project · contribution",
          description:
            "Company-wide ICT help desk for service requests and technical support using Next.js, FastAPI, and PostgreSQL.",
        },
        {
          name: "Linphone",
          scope: "Third-party tool I use",
          description:
            "A SIP softphone I use for voice calls and IT support coordination.",
        },
      ],
    },
    {
      title: "Field delivery, warehouse, and fleet",
      projects: [
        {
          name: "Job Management System",
          scope: "Built and maintained",
          description:
            "Digitized the project lifecycle from client enquiry and resource allocation to execution and invoicing.",
        },
        {
          name: "Warehouse Inventory System",
          scope: "Team project · contribution",
          description:
            "Inventory operations covering stock, requests, transfers, deliveries, and approvals.",
        },
        {
          name: "FleetNow",
          scope: "Team project · contribution",
          description:
            "Vehicle and trip tracking for field operations, with related service tickets and fuel activity.",
        },
        {
          name: "Fuel Control",
          scope: "Related Fireside tool",
          description:
            "Operational reporting for fuel receipts, maintenance activity, and spending.",
        },
        {
          name: "Planning Project Tracker",
          scope: "Related Fireside tool",
          description:
            "Delivery dashboard for tracking project milestones and status.",
        },
        {
          name: "Fireside Group Mobile",
          scope: "Related Fireside tool",
          description: "Flutter app supporting Fireside staff in the field.",
        },
      ],
    },
    {
      title: "Billing, reporting, and internal tools",
      projects: [
        {
          name: "Automated Billing and Collections",
          scope: "Built and maintained",
          description:
            "Kenya and Uganda payment tracking, alerts, and debtor-age analysis for reviewing outstanding payments.",
        },
        {
          name: "Executive Dashboards",
          scope: "Delivered",
          description:
            "Centralized weekly reporting on cost variance, project performance, and account health.",
        },
        {
          name: "Fireside Reports and Automated Reports",
          scope: "Related Fireside tools",
          description:
            "Weekly operations reporting, report presentation, and exports, with automated report generation.",
        },
        {
          name: "Data Pull Studio",
          scope: "Team project · contribution",
          description:
            "Department and date-range selection, paginated data previews, and Excel exports for operations teams.",
        },
        {
          name: "Fireside Scorecard",
          scope: "Team project · contribution",
          description:
            "KPI tracking and performance review workflows for teams.",
        },
        {
          name: "People Directory",
          scope: "Team project · contribution",
          description:
            "Internal staff and vehicle directory used to look up operational records.",
        },
        {
          name: "Fireside Group App Portal",
          scope: "Related Fireside tool",
          description:
            "Central starting point for staff to find company applications.",
        },
        {
          name: "Repo Manager",
          scope: "Team project · contribution",
          description:
            "A Bash utility that guides developers through common Git workflows across multiple repositories.",
        },
      ],
    },
  ],
};

const learningRepositories = [
  "airbnb-clone-project",
  "AirBnB_clone",
  "AirBnB_clone_v2",
  "alx-airbnb-database",
  "alx-airbnb-project-documentation",
  "alx-backend-javascript",
  "alx-backend-python",
  "alx-higher_level_programming",
  "alx-interview",
  "alx-low_level_programming",
  "alx-system_engineering-devops",
  "alx-zero_day",
  "Cpp_Practice",
  "odin-recepies",
  "power_learn_project_scholaship",
  "sorting_algorithms",
  "University-of-Helsinki-Fullstack-Open",
  "user_programming",
];

const otherRepositories = [
  "12-nights-of-code-web3_blockchain_etherium_solidity",
  "Backend_Development",
  "binary_trees",
  "C-",
  "closures",
  "Fix_My_Code_Challenge",
  "my_projects",
  "Object-Oriented-Programming_Java",
  "Rock-Paper-Scissors-",
  "test",
  "waweruedwin8",
];

const forks = [
  "Adamur-Tribe-12-Nights-of-Code",
  "build-your-own-x",
  "css-exercises",
  "FireForm",
  "gods-eye-view",
  "javascript-exercises",
  "reactjs-interview-questions",
  "se-assignment-2-introduction-to-software-engineering-waweruedwin8",
  "tambo-AI-music-solfa-companion",
  "ultimate-solidity-course-for-complete-beginners",
];

const featuredRepositories = new Set(
  Object.values(PROJECT_GROUPS).flatMap((groups) =>
    groups.flatMap((group) =>
      group.projects.flatMap(
        (project) =>
          project.links
            ?.filter((link) => link.label === "GitHub")
            .map((link) => link.href) ?? [],
      ),
    ),
  ),
);

export const GITHUB_ARCHIVE = [
  { title: "Coursework and examples", names: learningRepositories },
  { title: "Profile and other repositories", names: otherRepositories },
  { title: "Forked repositories", names: forks },
].map(({ title, names }) => ({
  title,
  repositories: names
    .map((name) => ({ name, href: github(name).href }))
    .filter(({ href }) => !featuredRepositories.has(href)),
}));
