import type { LucideIcon } from 'lucide-react';
import { NavLink } from 'react-router';
import { cn } from '@/lib/utils';

export type SidebarSection = { to: string; label: string; icon: LucideIcon };

type SidebarLinkProps = { section: SidebarSection };

/**
 * A sidebar item (design system: the active item gets a `gold-soft` fill and a 3px `gold` bar).
 * Below 1024px only the icon shows; the label stays for screen readers. Planner and admin shells.
 */
export function SidebarLink({ section }: SidebarLinkProps) {
  const Icon = section.icon;
  return (
    <NavLink
      to={section.to}
      title={section.label}
      className={({ isActive }) =>
        cn(
          'flex h-10 items-center justify-center gap-3 rounded-sm border-l-3 px-2 text-label transition-colors duration-200 hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring lg:justify-start lg:px-3',
          isActive
            ? 'border-gold bg-gold-soft text-foreground'
            : 'border-transparent text-muted-foreground hover:text-foreground',
        )
      }
    >
      <Icon className="size-5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
      <span className="sr-only lg:not-sr-only">{section.label}</span>
    </NavLink>
  );
}
