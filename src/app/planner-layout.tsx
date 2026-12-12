import {
  Building2,
  CalendarCheck,
  CalendarDays,
  LayoutDashboard,
  List,
  ListTodo,
  LogOut,
  Package,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { Outlet } from 'react-router';
import { SidebarLink, type SidebarSection } from '@/components/shared/sidebar-link';
import { Button } from '@/components/ui/button';
import { MobileTabBar } from './mobile-tab-bar';
import { MobileTopBar } from './mobile-top-bar';
import { useAdminAccess } from './use-admin-access';
import { useSignOut } from './use-sign-out';

/**
 * Spec §3 sections, Dashboard first (Module 9, decision 2026-11-26). Inventory (Module 10) sits
 * right after Services (spec §16 "below Catalogue"; decision 2026-11-29). Today and Upcoming, the
 * mobile app's tabs, also work on the web (decision 2026-11-26).
 */
const mainSections: SidebarSection[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/events', label: 'Events', icon: CalendarDays },
  { to: '/today', label: 'Today', icon: CalendarCheck },
  { to: '/upcoming', label: 'Upcoming', icon: ListTodo },
  { to: '/vendors', label: 'Vendors', icon: Store },
  { to: '/settings', label: 'Services', icon: List },
  { to: '/inventory', label: 'Inventory', icon: Package },
];

/** The company's own profile sits apart, just above Sign out (user request 2026-11-29). */
const companySection: SidebarSection = {
  to: '/company',
  label: 'Company profile',
  icon: Building2,
};

/**
 * The S16 inventory console, for planners who are also admins (user request 2026-12-08). It has
 * its own sign-in (a separate session), so the link opens that if the admin isn't signed in there.
 */
const adminSection: SidebarSection = {
  to: '/admin',
  label: 'Admin console',
  icon: ShieldCheck,
};

/**
 * Planner web shell (design system: left sidebar on `surface-sunken`, active item with a
 * `gold-soft` fill and a 3px `gold` bar). Below 1024px the sidebar collapses to icons; below 640px
 * the bottom tab bar (Today · Upcoming · Events) replaces it (decision 2026-11-26).
 */
export function PlannerLayout() {
  const isAdmin = useAdminAccess();
  return (
    <div className="flex min-h-dvh">
      <aside
        data-sidebar
        className="sticky top-0 flex h-dvh w-14 shrink-0 flex-col border-r border-sidebar-border bg-sidebar py-4 text-sidebar-foreground max-sm:hidden lg:w-sidebar"
      >
        <div className="flex h-10 items-center px-2 lg:px-5">
          <span className="hidden text-title-serif font-display lg:inline">Wedding planner</span>
          <span className="mx-auto text-title-serif font-display lg:hidden" aria-hidden="true">
            W
          </span>
        </div>
        <nav aria-label="Main" className="mt-6 flex flex-1 flex-col gap-1 px-2 lg:px-3">
          {mainSections.map((section) => (
            <SidebarLink key={section.to} section={section} />
          ))}
        </nav>
        <nav aria-label="Account" className="flex flex-col gap-1 px-2 lg:px-3">
          {isAdmin ? <SidebarLink section={adminSection} /> : null}
          <SidebarLink section={companySection} />
          <SignOutButton />
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileTopBar />
        <main className="min-w-0 flex-1 px-4 pt-6 pb-24 sm:px-8 sm:py-8">
          <div className="mx-auto w-full max-w-content">
            <Outlet />
          </div>
        </main>
      </div>
      <MobileTabBar />
    </div>
  );
}

function SignOutButton() {
  const signOut = useSignOut();
  return (
    <Button
      variant="ghost"
      title="Sign out"
      className="h-10 w-full justify-center gap-3 rounded-md px-2 font-semibold text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-foreground focus-visible:ring-sidebar-ring/50 lg:justify-start lg:px-3"
      onClick={signOut}
    >
      <LogOut className="size-5" strokeWidth={1.5} aria-hidden="true" />
      <span className="sr-only lg:not-sr-only">Sign out</span>
    </Button>
  );
}
