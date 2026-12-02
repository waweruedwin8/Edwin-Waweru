import type { ProjectDistrictId } from "./projects";

export type Accent = "signal" | "hot";

export const GITHUB_USERNAME = "waweruedwin8";
export const GITHUB_PROFILE_URL = `https://github.com/${GITHUB_USERNAME}`;
export const RESUME_PDF_URL = "/EDWIN_WAWERU_Resume.pdf";
const publicHandle = "edwinwaweru";

export type Zone = {
  id: ProjectDistrictId;
  number: string;
  name: string;
  discipline: string;
  accent: Accent;
  position: readonly [number, number, number];
  beacon: readonly [number, number, number];
  hero: string;
  heroKind: string;
  summary: string;
  detail: string;
  tech: string[];
  xp: number;
  rootHz: number;
};

export const PROFILE = {
  first: "Edwin",
  last: "Waweru",
  role: "Software Engineer · Backend, Cloud and AI",
  location: "Nairobi, Kenya",
  handle: GITHUB_USERNAME,
  tagline: "Backend systems, field operations, and tools for making music.",
  bio: "I’m a software engineer in Nairobi and an AWS Certified Cloud Practitioner. My work spans REST APIs, SQL and NoSQL data, cloud infrastructure, and technical support. I use Python, JavaScript, and AWS to build services that teams can run and maintain.",
  links: [
    {
      label: "Email",
      handle: "waweruedwin8@gmail.com",
      href: "mailto:waweruedwin8@gmail.com",
    },
    {
      label: "GitHub",
      handle: `@${GITHUB_USERNAME}`,
      href: GITHUB_PROFILE_URL,
    },
    {
      label: "LinkedIn",
      handle: `@${publicHandle}`,
      href: `https://www.linkedin.com/in/${publicHandle}/`,
    },
    {
      label: "WhatsApp",
      handle: `@${publicHandle}`,
      href: `https://wa.me/${publicHandle}`,
    },
    {
      label: "DEV",
      handle: `@${publicHandle}`,
      href: `https://dev.to/${publicHandle}`,
    },
  ],
  certifications: [
    "AWS Certified Cloud Practitioner",
    "ISC2 Certified in Cybersecurity",
    "ALX Software Engineering",
  ],
  status: "Open to platform, AI and infrastructure roles",
} as const;

export const ZONES: Zone[] = [
  {
    id: "signal",
    number: "01",
    name: "Signal Tower",
    discipline: "Adaptive Music Systems",
    accent: "signal",
    position: [-21, 0, -4],
    beacon: [-21, 13, -4],
    hero: "Maestro AI",
    heroKind: "Adaptive music workspace",
    summary:
      "A music assistant for choral rehearsal, composition, and theory that opens the right tool as you describe what you need.",
    detail:
      "Natural-language requests bring up tools for voice-part practice, notation, or theory. Playback and note highlighting give musicians real-time feedback while they rehearse.",
    tech: ["React", "TypeScript", "Vite", "Gemini AI", "Tone.js"],
    xp: 120,
    rootHz: 146.83,
  },
  {
    id: "vault",
    number: "02",
    name: "Data Vault",
    discipline: "Built From Zero",
    accent: "hot",
    position: [21, 0, -44],
    beacon: [21, 11, -44],
    hero: "EdSQL",
    heroKind: "Relational engine, from scratch",
    summary:
      "A relational database engine written in Python, with its own parser, indexes, and joins.",
    detail:
      "EdSQL pairs a role-based CLI with a FastAPI and Jinja2 HR directory. Both interfaces use the same engine, including B-tree lookups, foreign-key constraints, and several join types.",
    tech: ["Python", "SQL Parser", "B-Tree Indexes", "REST API", "Jinja2"],
    xp: 120,
    rootHz: 110,
  },
  {
    id: "commons",
    number: "03",
    name: "The Commons",
    discipline: "Verified Infrastructure For Africa",
    accent: "signal",
    position: [-21, 0, -86],
    beacon: [-21, 15, -86],
    hero: "HonestSpace",
    heroKind: "Verified property rentals",
    summary:
      "A rental marketplace designed around scout-verified listings and authentic reviews.",
    detail:
      "Tenants can filter properties and review verified features. Separate roles let landlords publish listings, local scouts verify them, and administrators manage the marketplace.",
    tech: ["Django", "React", "PostgreSQL", "Redis"],
    xp: 120,
    rootHz: 174.61,
  },
  {
    id: "spine",
    number: "04",
    name: "The Spine",
    discipline: "Production Platform Operations",
    accent: "hot",
    position: [21, 0, -128],
    beacon: [21, 13, -128],
    hero: "Fireside Platform",
    heroKind: "Software for service and field operations",
    summary:
      "Internal applications supporting service tickets, warehouses, fleets, billing, and operational reporting.",
    detail:
      "My work includes the TicketOps lifecycle from assignment to closure, payment tracking and debtor-age reporting for Kenya and Uganda, and tools for tracking field activity and preparing weekly reports.",
    tech: ["Next.js", "TypeScript", "FastAPI", "PostgreSQL", "Argo CD"],
    xp: 120,
    rootHz: 130.81,
  },
];

export type Egg = {
  id: string;
  name: string;
  hint: string;
  lore: string;
  accent: Accent;
  position: readonly [number, number, number];
  xp: number;
};

export const EGGS: Egg[] = [
  {
    id: "tape",
    name: "Golden Tape",
    hint: "An alley behind the gate still hums amber.",
    lore: "Every console starts with a blank reel. This one is the first take — never deleted, only re-labelled.",
    accent: "hot",
    position: [-30, 3.4, 22],
    xp: 250,
  },
  {
    id: "null",
    name: "Null Island",
    hint: "A cyan hum rises from the right-hand drainage channel.",
    lore: "Where every database begins, and ends, at zero. I have met most of my best ideas at this coordinate.",
    accent: "signal",
    position: [32, 2.6, -30],
    xp: 250,
  },
  {
    id: "mony",
    name: "Mony",
    hint: "A violet glyph glows above a service door, off the left spur.",
    lore: "Forty-two degrees of stack overflow. Built in C, tested against Brainfuck, because of course it was.",
    accent: "hot",
    position: [-21, 7.4, -66],
    xp: 250,
  },
  {
    id: "ledger",
    name: "Rain Ledger",
    hint: "A lens in the downpour throws coral light on the east wall.",
    lore: "In this district every drop is metered, billed and reconciled by morning. I have seen the spreadsheet. It is worse than you think.",
    accent: "hot",
    position: [33, 3.6, -104],
    xp: 250,
  },
  {
    id: "longmix",
    name: "The Long Mix",
    hint: "Something is still transmitting past the last tower.",
    lore: "The take that was never cut. Five of five, and the district finally plays the full arrangement.",
    accent: "signal",
    position: [0, 4.2, -168],
    xp: 500,
  },
];

export const STACK = [
  { name: "Python", level: 94 },
  { name: "TypeScript", level: 92 },
  { name: "PostgreSQL", level: 88 },
  { name: "Docker", level: 86 },
  { name: "Next.js", level: 84 },
  { name: "AWS", level: 82 },
  { name: "React", level: 80 },
  { name: "Solidity", level: 68 },
] as const;

export const XP_BASE = 1720;
export const XP_CEILING = 4000;

export const MISSIONS: readonly { id: string; label: string }[] = [
  { id: "enter", label: "Enter the signal" },
  { id: "signal", label: "Reach the Signal Tower" },
  { id: "vault", label: "Reach the Data Vault" },
  { id: "commons", label: "Reach the Commons" },
  { id: "spine", label: "Reach the Spine" },
  { id: "eggs", label: "Recover all 5 hidden signals" },
  { id: "complete", label: "Full spectrum" },
];

export const RUMOURS = [
  "The towers here were raised from production incidents.",
  "Somewhere under the avenue runs a database that predates its schema.",
  "He rebuilt an ORM once. Then he rebuilt the ORM that rebuilt the first one.",
  "The rain is not decoration. It is the deployment pipeline.",
  "Nobody has ever found all five signals. The district is patient.",
] as const;

export const zoneById = (id: string): Zone | undefined =>
  ZONES.find((zone) => zone.id === id);
export const eggById = (id: string): Egg | undefined =>
  EGGS.find((egg) => egg.id === id);
