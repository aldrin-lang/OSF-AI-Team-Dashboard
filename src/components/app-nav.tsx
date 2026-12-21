"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useState } from "react";
import { LayoutGroup, motion } from "motion/react";
import {
  Users,
  BarChart3,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  UserSearch,
  Megaphone,
  PhoneCall,
  Mic,
  Wallet,
  Sheet as SheetIcon,
  Building2,
  Target,
  HeartHandshake,
  GraduationCap,
  RotateCcw,
  FileText,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { findActive, type DepartmentKey, type DeptMenu } from "@/lib/departments";
import type { Service } from "@/lib/service";
import { ServiceSwitch } from "@/components/service-switch";

// The menu follows the team's departments (like their Google Sheets); each one opens on
// its first sub-tab and the sub-tabs show above the page (DeptTabs).
const ICON: Record<DepartmentKey, typeof Users> = {
  today: BarChart3,
  marketing: Megaphone,
  sales: PhoneCall,
  recruitment: UserSearch,
  interviews: Mic,
  "va-managers": Users,
  accounts: Wallet,
};

// 21 Dec 2026: Pedro's tabs (read-only), same order as the Pedro app
const PEDRO_MENU: [string, string, typeof Users][] = [
  ["/pedro/office", "Office", Building2],
  ["/pedro/leads", "Leads & confirm calls", Target],
  ["/pedro/courtesy", "Courtesy calls", HeartHandshake],
  ["/pedro/interviews", "Initial interviews", GraduationCap],
  ["/pedro/winback", "Win-back", RotateCcw],
  ["/pedro/guides", "Guidelines & Top 5", FileText],
];

function itemClass(active: boolean) {
  return cn(
    "group relative flex h-10 items-center gap-2.5 rounded-[11px] px-3 text-[13.5px] font-semibold transition-colors duration-300 collapsed:justify-center collapsed:px-0",
    active ? "text-white" : "text-ink-muted hover:bg-fill hover:text-ink",
  );
}

/** The blue highlight glides from the old page's menu item to the new one. */
function ActivePill() {
  return (
    <motion.span
      layoutId="nav-active"
      transition={{ type: "spring", stiffness: 420, damping: 28, mass: 0.8 }}
      className="absolute inset-0 z-0 rounded-[11px] bg-gradient-to-r from-brand-400 to-brand-600 shadow-[0_8px_18px_-8px_rgba(29,78,216,0.6)]"
    />
  );
}

/** Pedro-style menu item: the icon sits in a small coloured square (blue = team, orange = personal). */
function NavLink({ href, label, icon: Icon, active, personal }: { href: string; label: string; icon: typeof Users; active: boolean; personal?: boolean }) {
  return (
    <Link href={href} title={label} className={itemClass(active)}>
      {active && <ActivePill />}
      <span
        className={cn(
          "relative z-10 grid h-[22px] w-[22px] shrink-0 place-items-center rounded-md transition-[background-color,color,transform] duration-300 group-hover:scale-110",
          active ? "bg-white/25 text-white" : personal ? "bg-[var(--personal-icon,#ffe2cf)] text-accent-600" : "bg-[var(--team-icon,#dce6fe)] text-brand-600",
        )}
      >
        <Icon className="h-[13px] w-[13px]" />
      </span>
      <span className="relative z-10 collapsed:hidden">{label}</span>
    </Link>
  );
}

export function AppNav({ isManager, menu, service }: { isManager: boolean; menu: DeptMenu[]; service: Service }) {
  const group = useId(); // the desktop rail and the mobile drawer each slide their own highlight
  const actual = usePathname();
  // Move the highlight the moment a menu item is clicked, not when the page arrives.
  const [clicked, setClicked] = useState<{ to: string; from: string } | null>(null);
  const pathname = clicked && clicked.from === actual ? clicked.to : actual;
  const activeDept = findActive(menu, pathname)?.dept.key ?? null;
  const onNavClick = (e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest("a");
    const to = a?.getAttribute("href");
    if (to && !e.metaKey && !e.ctrlKey && !e.shiftKey) setClicked({ to, from: actual });
  };

  return (
    <LayoutGroup id={group}>
      <nav className="flex flex-1 flex-col px-3 collapsed:px-2.5" onClickCapture={onNavClick}>
        <ServiceSwitch service={service} />
        <p className="px-3 pb-2 pt-1 text-[11px] font-bold uppercase tracking-[.07em] text-ink-faint collapsed:hidden">
          Departments
        </p>
        <div className="flex flex-col gap-1">
          {menu.map((d) => (
            <NavLink
              key={d.key}
              href={d.tabs[0].href}
              label={d.label}
              icon={ICON[d.key]}
              active={activeDept === d.key}
            />
          ))}
        </div>

        <p className="px-3 pb-2 pt-5 text-[11px] font-bold uppercase tracking-[.07em] text-ink-faint collapsed:mx-2 collapsed:mb-3 collapsed:mt-4 collapsed:h-px collapsed:overflow-hidden collapsed:bg-line collapsed:p-0 collapsed:text-transparent">
          Pedro
        </p>
        <div className="flex flex-col gap-1">
          {PEDRO_MENU.map(([href, label, icon]) => (
            <NavLink key={href} href={href} label={label} icon={icon} active={pathname.startsWith(href)} />
          ))}
        </div>

        <p className="px-3 pb-2 pt-5 text-[11px] font-bold uppercase tracking-[.07em] text-ink-faint collapsed:mx-2 collapsed:mb-3 collapsed:mt-4 collapsed:h-px collapsed:overflow-hidden collapsed:bg-line collapsed:p-0 collapsed:text-transparent">
          Workspace
        </p>
        <div className="flex flex-col gap-1">
          <NavLink href="/sheets" label="Sheets" icon={SheetIcon} active={pathname.startsWith("/sheets")} />
        </div>

        <p className="px-3 pb-2 pt-5 text-[11px] font-bold uppercase tracking-[.07em] text-ink-faint collapsed:mx-2 collapsed:mb-3 collapsed:mt-4 collapsed:h-px collapsed:overflow-hidden collapsed:bg-line collapsed:p-0 collapsed:text-transparent">
          Account
        </p>
        <div className="flex flex-col gap-1">
          <NavLink href="/my-desk" label="My desk" icon={LayoutDashboard} active={pathname.startsWith("/my-desk")} personal />
          {isManager && (
            <NavLink href="/admin" label="Admin" icon={ShieldCheck} active={pathname.startsWith("/admin")} />
          )}
          <NavLink href="/settings" label="Settings" icon={Settings} active={pathname.startsWith("/settings")} personal />
        </div>
      </nav>
    </LayoutGroup>
  );
}
