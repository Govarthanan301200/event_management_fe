import { FolderTree, LogOut, MoreHorizontal, Package, Phone } from 'lucide-react';
import { Link, Outlet } from 'react-router';
import { SidebarLink, type SidebarSection } from '@/components/shared/sidebar-link';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAdminSignOut } from '../hooks/use-admin-sign-out';
import { OfflineBar } from './offline-bar';

/** Spec §16 S16 menu: Inventory items, Categories, Admin contacts. */
const sections: SidebarSection[] = [
  { to: '/admin/items', label: 'Inventory items', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/contacts', label: 'Admin contacts', icon: Phone },
];

/**
 * The admin console shell: the planner sidebar's look (one product), its own menu. Below 1024px
 * the sidebar shows icons; below 640px a top bar with a ⋯ menu replaces it (no tab bar).
 */
export function AdminLayout() {
  const signOut = useAdminSignOut();
  return (
    <div className="flex min-h-dvh">
      <aside
        data-sidebar
        className="sticky top-0 flex h-dvh w-14 shrink-0 flex-col border-r border-sidebar-border bg-sidebar py-4 text-sidebar-foreground max-sm:hidden lg:w-sidebar"
      >
        <div className="flex h-10 flex-col justify-center px-2 lg:px-5">
          <span className="hidden text-title-serif font-display lg:inline">Inventory admin</span>
          <span className="mx-auto text-title-serif font-display lg:hidden" aria-hidden="true">
            A
          </span>
        </div>
        <nav aria-label="Admin" className="mt-6 flex flex-1 flex-col gap-1 px-2 lg:px-3">
          {sections.map((section) => (
            <SidebarLink key={section.to} section={section} />
          ))}
        </nav>
        <div className="flex flex-col gap-1 px-2 lg:px-3">
          <Button
            variant="ghost"
            title="Sign out"
            className="h-10 w-full justify-center gap-3 rounded-md px-2 font-semibold text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-foreground focus-visible:ring-sidebar-ring/50 lg:justify-start lg:px-3"
            onClick={signOut}
          >
            <LogOut className="size-5" strokeWidth={1.5} aria-hidden="true" />
            <span className="sr-only lg:not-sr-only">Sign out</span>
          </Button>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background px-4 sm:hidden">
          <span className="text-title-serif font-display">Inventory admin</span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Menu" className="size-12">
                <MoreHorizontal className="size-6" strokeWidth={1.5} aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-48">
              {sections.map((section) => (
                <DropdownMenuItem key={section.to} asChild className="h-12">
                  <Link to={section.to}>{section.label}</Link>
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem className="h-12" onSelect={signOut}>
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        <OfflineBar />
        <main className="min-w-0 flex-1 px-4 pt-6 pb-16 sm:px-8 sm:py-8">
          <div className="mx-auto w-full max-w-content">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
