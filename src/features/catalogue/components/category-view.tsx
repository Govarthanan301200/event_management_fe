import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { CatalogueCategory } from '../api/catalogue.schema';
import { categoryIcon } from '../lib/category-icons';
import { CategoryPanel } from './category-panel';

type CategoryViewProps = {
  category: CatalogueCategory;
  /** Every category, in order. */
  categories: CatalogueCategory[];
  onBack: () => void;
  onSwitch: (categoryId: string) => void;
};

/**
 * S2 opened category (Services redesign, user choice 2026-12-13): back to the grid, an icon
 * strip to hop between categories without going back, then the category's rules and services.
 */
export function CategoryView({ category, categories, onBack, onSwitch }: CategoryViewProps) {
  // Active categories, plus the open one if it is archived, so the strip always shows where you are.
  const strip = categories.filter((item) => !item.archivedAt || item.id === category.id);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Button variant="ghost" onClick={onBack} className="-ml-3">
          <ArrowLeft strokeWidth={1.5} aria-hidden="true" />
          All categories
        </Button>
        <span aria-hidden="true" className="hidden h-6 w-px bg-border sm:block" />
        <nav
          aria-label="Switch category"
          className="-mx-1 min-w-0 flex-1 overflow-x-auto px-1 py-1"
        >
          <ul className="flex gap-1.5">
            {strip.map((item) => (
              <li key={item.id}>
                <StripButton
                  category={item}
                  current={item.id === category.id}
                  onSwitch={onSwitch}
                />
              </li>
            ))}
          </ul>
        </nav>
      </div>
      {/* key: a different category starts with fresh dialog state. */}
      <CategoryPanel key={category.id} category={category} categories={categories} />
    </div>
  );
}

type StripButtonProps = {
  category: CatalogueCategory;
  current: boolean;
  onSwitch: (categoryId: string) => void;
};

function StripButton({ category, current, onSwitch }: StripButtonProps) {
  const { Icon } = categoryIcon(category.icon);
  return (
    <button
      type="button"
      aria-label={category.name}
      aria-current={current ? 'page' : undefined}
      title={category.name}
      onClick={() => {
        onSwitch(category.id);
      }}
      className={cn(
        'flex size-9 items-center justify-center rounded-sm border bg-card transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        current
          ? '[border-width:1.5px] border-gold bg-gold-soft text-gold'
          : 'border-border text-muted-foreground hover:border-input hover:text-foreground',
      )}
    >
      <Icon className="size-4.5" strokeWidth={1.5} aria-hidden="true" />
    </button>
  );
}
