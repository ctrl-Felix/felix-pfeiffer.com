import { links } from "@/config";
import AnalystWindow from "./analyst/AnalystWindow";
import AptitudeWindow from "./aptitude/AptitudeWindow";
import FinderWindow from "./FinderWindow";
import FlightsWindow from "./flights/FlightsWindow";
import { AnalystIcon, FinderIcon, FlightIcon, GithubIcon, MailIcon, MarkdownFileIcon, PathsIcon, ProfileIcon, ReaderIcon, RecruiterIcon, StatsIcon, SeoIcon, ShieldIcon, ToolsIcon } from "./Icons";
import MailWindow from "./MailWindow";
import PathsWindow from "./paths/PathsWindow";
import ProfileWindow from "./ProfileWindow";
import ReaderWindow from "./reader/ReaderWindow";
import RecruiterWindow from "./recruiter/RecruiterWindow";
import SecurityWindow from "./reader/SecurityWindow";
import SeoTrackerWindow from "./seo/SeoTrackerWindow";
import StatsWindow from "./stats/StatsWindow";
import TokenUsageWindow from "./tokens/TokenUsageWindow";
import VulnerabilityWindow from "./security/VulnerabilityWindow";
import ToolsApp from "./tools/ToolsApp";

export type App = {
  id: string;
  label: string;
  Icon: () => React.JSX.Element;
  href?: string;
  external?: boolean;
  hidden?: boolean;
  transient?: boolean;
  desktopIcon?: () => React.JSX.Element;
  desktopLabel?: string;
  desktopAnchor?: "bottom-right";
  window?: {
    Content: React.ComponentType;
    width: number;
    height: number;
    minWidth: number;
    minHeight: number;
  };
};

export const apps: App[] = [
  {
    id: "profile",
    label: "Profile",
    Icon: ProfileIcon,
    window: { Content: ProfileWindow, width: 880, height: 620, minWidth: 560, minHeight: 400 },
  },
  {
    id: "recruiter",
    label: "For recruiters",
    Icon: RecruiterIcon,
    transient: true,
    desktopLabel: "Are you a recruiter?",
    window: { Content: RecruiterWindow, width: 560, height: 600, minWidth: 360, minHeight: 360 },
  },
  { id: "github", label: "GitHub", Icon: GithubIcon, href: links.github, external: true },
  {
    id: "mail",
    label: "Mail",
    Icon: MailIcon,
    window: { Content: MailWindow, width: 640, height: 520, minWidth: 420, minHeight: 360 },
  },
  {
    id: "seo",
    label: "SEO and GEO Tracker",
    Icon: SeoIcon,
    transient: true,
    window: { Content: SeoTrackerWindow, width: 620, height: 640, minWidth: 340, minHeight: 320 },
  },
  {
    id: "tools",
    label: "Tools",
    Icon: ToolsIcon,
    transient: true,
    window: { Content: ToolsApp, width: 720, height: 560, minWidth: 420, minHeight: 340 },
  },
  {
    id: "analyst",
    label: "Financial Analyst",
    Icon: AnalystIcon,
    transient: true,
    window: { Content: AnalystWindow, width: 980, height: 700, minWidth: 420, minHeight: 360 },
  },
  {
    id: "flights",
    label: "Cheap Flights",
    Icon: FlightIcon,
    transient: true,
    window: { Content: FlightsWindow, width: 760, height: 640, minWidth: 380, minHeight: 360 },
  },
  {
    id: "reader",
    label: "Reader",
    Icon: ReaderIcon,
    transient: true,
    desktopIcon: MarkdownFileIcon,
    desktopLabel: "README.md",
    desktopAnchor: "bottom-right",
    window: { Content: ReaderWindow, width: 640, height: 480, minWidth: 360, minHeight: 280 },
  },
  {
    id: "security",
    label: "Security",
    Icon: ReaderIcon,
    transient: true,
    desktopIcon: MarkdownFileIcon,
    desktopLabel: "Security.md",
    desktopAnchor: "bottom-right",
    window: { Content: SecurityWindow, width: 640, height: 480, minWidth: 360, minHeight: 280 },
  },
  {
    id: "vulnerabilities",
    label: "Vulnerability Tracker",
    Icon: ShieldIcon,
    transient: true,
    window: { Content: VulnerabilityWindow, width: 680, height: 600, minWidth: 380, minHeight: 320 },
  },
  {
    id: "stats",
    label: "Stats",
    Icon: StatsIcon,
    transient: true,
    window: { Content: StatsWindow, width: 760, height: 640, minWidth: 420, minHeight: 360 },
  },
];

const finder: App = {
  id: "finder",
  label: "Finder",
  Icon: FinderIcon,
  window: { Content: FinderWindow, width: 560, height: 380, minWidth: 320, minHeight: 240 },
};

const pathsApp: App = {
  id: "paths",
  label: "Public Paths",
  Icon: PathsIcon,
  hidden: true,
  window: { Content: PathsWindow, width: 720, height: 540, minWidth: 420, minHeight: 340 },
};

const tokensApp: App = {
  id: "tokens",
  label: "Token Usage",
  Icon: StatsIcon,
  hidden: true,
  window: { Content: TokenUsageWindow, width: 460, height: 560, minWidth: 340, minHeight: 300 },
};

const aptitudeApp: App = {
  id: "aptitude",
  label: "Aptitude Practice",
  Icon: StatsIcon,
  hidden: true,
  window: { Content: AptitudeWindow, width: 720, height: 660, minWidth: 360, minHeight: 420 },
};

export const allApps = [finder, ...apps, pathsApp, tokensApp, aptitudeApp];

export const visibleApps = allApps.filter((app) => !app.hidden);
