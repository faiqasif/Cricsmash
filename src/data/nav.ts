import type { LucideIcon } from "lucide-react";
import {
  FileQuestion,
  History,
  Medal,
  FolderOpen,
  Gamepad2,
  HelpCircle,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Settings,
  Swords,
  Trophy,
  Hash,
  ListOrdered,
  Newspaper,
  Target,
  UserRound,
  Users,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

export const navItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "App Overview", href: "/overview", icon: LayoutGrid },
  { label: "User Management", href: "/users", icon: Users },
  { label: "Category", href: "/categories", icon: FolderOpen },
  { label: "Players", href: "/players", icon: UserRound },
  { label: "Version Numbers", href: "/player-versions", icon: Hash },
  { label: "Player Questions", href: "/questions/player", icon: HelpCircle },
  { label: "FoR Templates", href: "/questions/fake-or-real-templates", icon: HelpCircle },
  { label: "Tournament", href: "/tournaments", icon: Trophy },
  { label: "General Questions", href: "/questions/general", icon: FileQuestion },
  { label: "Recent Matches", href: "/questions/recent", icon: History },
  { label: "Famous Matches", href: "/questions/famous", icon: Medal },
  { label: "Guess the Match", href: "/questions/guess-match", icon: Swords },
  { label: "Games", href: "/games", icon: Gamepad2 },
  { label: "Feed", href: "/feed", icon: Newspaper },
  { label: "Guess the Player Stats", href: "/games/guess-player-stats", icon: Target },
  { label: "Stat Version Numbers", href: "/guess-stat-versions", icon: ListOrdered },
  { label: "Settings", href: "/settings", icon: Settings },
];

export const logoutItem: NavItem = {
  label: "Logout",
  href: "/logout",
  icon: LogOut,
};
