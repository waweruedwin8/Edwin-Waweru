import { GITHUB_USERNAME } from "./data";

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
  href: `https://github.com/${GITHUB_USERNAME}/${name}`,
});

const firesideRepo = (name: string) => ({
  label: "Fireside GitHub",
  href: `https://github.com/fireside101/${name}`,
});

const live = (href: string) => ({ label: "Visit site", href });

const ticketOps: Project = {
  name: "Tadhkara / TicketOps",
  scope: "Development and support · Fireside Group",
  description:
    "Internal service-ticket platform for assigning, dispatching, updating, evidencing, and closing field work. I contribute across the Next.js application and API, including ISP/FTTH, OSP, FDS, Admin workflows, and information exchange with FleetNow and fuel-control related workflows.",
  links: [live("https://tadhkara.firesideafrica.cloud")],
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
            "A responsive consultancy website for the Integriq brand with service pages, contact pathways, and a Cloudflare-hosted deployment.",
          links: [
            live("https://integriqsolutions.com/"),
            github("Integriq-Solutions"),
          ],
        },
        {
          name: "Fireside Group Website / App Portal",
          scope: "Related Fireside web presence",
          description:
            "Internal-facing Fireside Group web presence and app launcher for discovering company tools from a single portal.",
          links: [live("https://fireside.africa/")],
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
      description:
        "FDS covers fixed-data service delivery, deployment support, and operational reporting for Fireside teams.",
      projects: [
        ticketOps,
        {
          name: "FDS Operations Scoreboard",
          scope: "Team project · contribution · Fireside Group",
          description:
            "Departmental scoreboard for FDS Support, FDS Deployment, and FDS Overview. I contribute to views that help teams review work, follow operational progress, and prepare reports.",
          links: [live("https://scoreboard.firesideafrica.cloud")],
        },
        {
          name: "FDS Support and Deployment Workflows",
          scope: "Related Fireside workflows",
          description:
            "Operational workflows used in FDS for support handling, deployment tracking, weekly reporting, and escalation visibility across teams.",
        },
      ],
    },
    {
      title: "ISP · Internet Service Provider",
      description:
        "ISP covers internet service delivery, fiber/customer connectivity operations, field maintenance, and reporting across the service network.",
      projects: [
        {
          name: "ISP Operations Scoreboard",
          scope: "Team project · contribution · Fireside Group",
          description:
            "Shared operations view for ISP/FTTH work, CRQ/INC tracking, performance, and weekly reporting. It supports operational visibility and command-center workflows.",
          links: [live("https://scoreboard.firesideafrica.cloud")],
        },
        {
          name: "ISP and OSP Maintenance Work Tracker",
          scope: "Related Fireside tool",
          description:
            "Mobile and field workflow for recording network issues, tracking maintenance activity, attaching evidence, and reporting closure for ISP and OSP teams.",
        },
        {
          name: "Permit to Work and Toolbox Talk",
          scope: "Related Fireside tool",
          description:
            "Field safety workflow for work authorization, team briefings, check-ins, and operational safety records before field execution.",
        },
      ],
    },
    {
      title: "OSP · Outside Plant",
      description:
        "OSP covers the physical fiber/network plant outside central facilities: field infrastructure, deployment, maintenance, and on-site operational work.",
      projects: [
        {
          name: "OSP Operations Scoreboard",
          scope: "Team project · contribution · Fireside Group",
          description:
            "Departmental view for Outside Plant progress, field reporting, and operational follow-up across the physical fiber network.",
          links: [live("https://scoreboard.firesideafrica.cloud")],
        },
        {
          name: "Cross-border Field Operations",
          scope: "Built and deployed · Fireside Group",
          description:
            "Field tracking for Uganda operations, bringing team deployment and equipment usage into the Nairobi operations view for cross-border coordination.",
        },
      ],
    },
    {
      title: "Call IT and Technical Support",
      projects: [
        {
          name: "FirePhone",
          scope: "Team project · contribution · Fireside Group",
          description:
            "Call and ticket analytics platform for supervisors. It surfaces Yeastar CDR activity, ISP ticket context, trends, filters, exports, and audited recording access workflows.",
          links: [github("FirePhone")],
        },
        {
          name: "ICT Assist",
          scope: "Team project · contribution · Fireside Group",
          description:
            "Company-wide ICT help desk for service requests and technical support. Built with Next.js, FastAPI, and PostgreSQL/Supabase, with API-first ticketing for department-agnostic integrations.",
          links: [github("ICT-Assist")],
        },
        {
          name: "Call IT Ticket Ops",
          scope: "Operational workflow · Fireside Group",
          description:
            "Call IT ticket operations workflow for handling technical support requests, coordinating response, tracking status, and closing IT issues across teams.",
        },
        {
          name: "Linphone",
          scope: "Third-party tool I use",
          description:
            "SIP softphone used for voice calls and IT/support coordination in day-to-day operations.",
        },
      ],
    },
    {
      title: "Field Delivery, Warehouse, and Fleet",
      projects: [
        {
          name: "Job Management System",
          scope: "Built and maintained · Fireside Group",
          description:
            "Internal platform digitizing the project lifecycle from client enquiry and resource allocation to execution and invoicing.",
        },
        {
          name: "Warehouse Inventory System",
          scope: "Team project · contribution · Fireside Group",
          description:
            "Inventory operations platform covering stock-in, stock-out, requests, transfers, deliveries, gate control, approvals, and supplier-scoped warehouse records.",
          links: [live("https://warehouse.firesideafrica.cloud")],
        },
        {
          name: "FleetNow / Fleet Platform",
          scope: "Team project · contribution · Fireside Group",
          description:
            "Vehicle and trip tracking for field operations, integrating live GPS telemetry, ISP tickets, maintenance work, fuel records, and business vehicle data through a source-of-truth architecture.",
          links: [firesideRepo("fleet-now-platform")],
        },
        {
          name: "Fuel Control",
          scope: "Related Fireside tool",
          description:
            "Operational reporting for fuel receipts, maintenance activity, and spending, supporting accountability across fleet operations.",
        },
        {
          name: "Planning Project Tracker",
          scope: "Related Fireside tool",
          description:
            "Delivery dashboard for tracking project milestones, status, and planning visibility across operational teams.",
          links: [live("https://planning-tracker.firesideafrica.cloud")],
        },
        {
          name: "Fireside Group Mobile",
          scope: "Related Fireside tool",
          description:
            "Mobile application support for Fireside staff in the field, enabling operational access away from desktop workflows.",
        },
      ],
    },
    {
      title: "Billing, Reporting, and Internal Tools",
      projects: [
        {
          name: "Automated Billing and Collections",
          scope: "Built and maintained · Fireside Group",
          description:
            "Cross-border payment tracking and alert workflow for Kenya and Uganda, including debtor-age analysis to help teams review outstanding payments.",
        },
        {
          name: "Executive Dashboards",
          scope: "Delivered · Fireside Group",
          description:
            "Centralized weekly reporting on cost variance, project performance, and account health for executive leadership.",
        },
        {
          name: "Fireside Reports / Automated Reports",
          scope: "Related Fireside tools",
          description:
            "Weekly operations reporting, report presentation, exports, and automated report generation. Includes Report Manager workflows for preparing and distributing operational reports.",
          links: [firesideRepo("fs-automated-reports")],
        },
        {
          name: "Data Pull Studio",
          scope: "Team project · contribution · Fireside Group",
          description:
            "Operations data extraction interface with department/date-range selection, paginated previews, and Excel exports for reporting and analysis teams.",
        },
        {
          name: "Fireside Scorecard",
          scope: "Team project · contribution · Fireside Group",
          description:
            "KPI tracking and performance review workflow for teams, supporting structured scorekeeping and operational accountability.",
          links: [live("https://scorecard.firesideafrica.cloud")],
        },
        {
          name: "Fireside PI DB / People Directory",
          scope: "Team project · contribution · Fireside Group",
          description:
            "Personal information and vehicle source-of-truth system used for internal staff/vehicle records and operational lookups.",
          links: [
            live("https://fireside.firesideafrica.cloud"),
            firesideRepo("fireside-pi-db"),
          ],
        },
        {
          name: "Fireside Group App Portal",
          scope: "Related Fireside tool",
          description:
            "Central internal portal where staff can discover and launch Fireside applications from one place.",
          links: [firesideRepo("firesidegroup")],
        },
        {
          name: "Repo Manager",
          scope: "Team project · contribution · Fireside Group",
          description:
            "Bash utility for managing common Git workflows across multiple repositories, reducing repetitive developer operations.",
          links: [github("repo-manager")],
        },
        {
          name: "Operations Scoreboard",
          scope: "Team project · contribution · Fireside Group",
          description:
            "Cross-department operations scoreboard covering FTTH, OSP, FDS, and Premiour workflows, with role-based access, weekly snapshot workflows, and command-center operations.",
          links: [live("https://scoreboard.firesideafrica.cloud")],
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
  "University-of-Helsinki-Tech-Courses",
  "user_programming",
  "codingal_practice",
  "Backend_Development",
];

const otherRepositories = [
  "12-nights-of-code-web3_blockchain_etherium_solidity",
  "binary_trees",
  "C-",
  "closures",
  "demo-repo",
  "Fix_My_Code_Challenge",
  "git-friend-clone",
  "growing-futures",
  "harmonic-maestro",
  "interactive-melodies-showcase",
  "maestro-aiv",
  "mberi-tech-fullstack",
  "Mberi_Tech_Backend",
  "my_projects",
  "Object-Oriented-Programming_Java",
  "Rock-Paper-Scissors-",
  "role-insight-builder",
  "Shella-Environmental-Youth-Group",
  "test",
  GITHUB_USERNAME,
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
