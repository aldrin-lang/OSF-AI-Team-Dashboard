import Link from "next/link";
import { Bell } from "lucide-react";
import { getMyAreas, requireProfile, hasRole } from "@/lib/auth";
import { getServerSupabase } from "@/lib/supabase/server";
import { AppNav } from "@/components/app-nav";
import { MobileNav } from "@/components/mobile-nav";
import { RealtimeSync } from "@/components/realtime-sync";
import { MotionProvider } from "@/components/motion-provider";
import { Logo, LogoWordmark } from "@/components/logo";
import { CommandPalette } from "@/components/command-palette";
import { AskPedro } from "@/components/ask-pedro";
import { ThemeToggle } from "@/components/theme-toggle";
import { SidebarToggle } from "@/components/sidebar-toggle";
import { getService } from "@/lib/server/service";
import { getDeptSheets, getMirrorTabs } from "@/lib/server/mirror";
import { buildMenu } from "@/lib/departments";
import { DeptTabs } from "@/components/dept-tabs";
import { initials } from "@/lib/utils";
import { signOut } from "@/app/login/actions";
import { GUEST_ID } from "@/lib/open-view";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const profile = await requireProfile();
  const supabase = await getServerSupabase();

  // independent lookups run together (each one used to wait for the previous)
  const [areas, service, mirrors, deptSheets, { count }] = await Promise.all([
    getMyAreas(),
    getService(),
    getMirrorTabs(),
    getDeptSheets(),
    supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null),
  ]);
  const menu = buildMenu(areas, mirrors, deptSheets);

  return (
    <div className="flex min-h-screen" data-service={service}>
      <RealtimeSync />
      <aside className="side-rail sticky top-0 z-30 hidden h-screen w-[264px] shrink-0 flex-col overflow-hidden border-r border-line bg-surface transition-[width] duration-300 ease-[cubic-bezier(.2,.8,.2,1)] collapsed:w-[72px] md:flex dark:glass">
        <div className="relative flex h-16 items-center justify-between gap-2 border-b border-line pl-5 pr-3 collapsed:flex-col collapsed:justify-center collapsed:gap-0 collapsed:px-0">
          <LogoWordmark className="collapsed:hidden" />
          <Logo size={24} className="hidden collapsed:block" />
          <SidebarToggle />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-12 pt-4">
          <AppNav isManager={hasRole(profile, "manager")} menu={menu} service={service} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-line bg-surface/90 px-4 backdrop-blur md:px-8">
          <div className="flex items-center gap-1 md:hidden">
            <MobileNav isManager={hasRole(profile, "manager")} menu={menu} service={service} />
            <Logo size={24} />
          </div>
          <div className="hidden md:block">
            {areas.includes("clients") && <CommandPalette />}
          </div>
          <div className="ml-auto flex items-center gap-1.5 md:gap-3">
            <ThemeToggle />
            <Link
              href="/notifications"
              className="relative rounded-lg p-2 text-ink-muted hover:bg-fill-strong hover:text-ink"
              aria-label="Notifications"
            >
              <Bell className="h-[18px] w-[18px]" />
              {count ? (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-semibold text-white">
                  {count > 9 ? "9+" : count}
                </span>
              ) : null}
            </Link>
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-600">
                {profile.id === GUEST_ID ? "G" : initials(profile.full_name || profile.email)}
              </span>
              <div className="hidden text-right leading-tight sm:block">
                <p className="text-xs font-semibold text-ink">
                  {profile.full_name || profile.email}
                </p>
                <p className="text-[11px] capitalize text-ink-faint">{profile.role}</p>
              </div>
              <form action={signOut}>
                <button className="ml-1 text-xs font-medium text-ink-muted hover:text-ink">
                  Sign out
                </button>
              </form>
            </div>
          </div>
        </header>

        <main className="page-enter flex-1 px-4 py-6 md:px-8 md:py-7">
          <DeptTabs menu={menu} />
          <MotionProvider>{children}</MotionProvider>
        </main>
        <AskPedro firstName={profile.id === GUEST_ID ? "there" : (profile.full_name || "there").split(" ")[0]} />
      </div>
    </div>
  );
}
