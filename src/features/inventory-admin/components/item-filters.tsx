import { SearchField } from '@/components/shared/search-field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { ItemFilter } from '../api/inventory-admin.api';
import type { InventoryCategory } from '../api/inventory-admin.schema';

type ItemFiltersProps = {
  filter: ItemFilter;
  categories: readonly InventoryCategory[];
  onCategory: (id: string | null) => void;
  onSearch: (q: string) => void;
  onVisibility: (visibility: ItemFilter['visibility']) => void;
};

const ALL = 'all';
const chip =
  'h-8 rounded-full border border-input px-3 text-label text-muted-foreground transition-colors duration-200 data-[state=on]:border-gold data-[state=on]:bg-gold-soft data-[state=on]:text-foreground';

/** Category, search and planner visibility. Every filter lives in the URL. */
export function ItemFilters({
  filter,
  categories,
  onCategory,
  onSearch,
  onVisibility,
}: ItemFiltersProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <Select
        value={filter.categoryId ?? ALL}
        onValueChange={(value) => {
          onCategory(value === ALL ? null : value);
        }}
      >
        <SelectTrigger aria-label="Category" className="h-10 w-full sm:w-64">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All categories</SelectItem>
          {categories.map((category) => (
            <SelectItem key={category.id} value={category.id}>
              {category.archivedAt ? `${category.name} (archived)` : category.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <SearchField
        id="item-search"
        label="Search items"
        placeholder="Search name, specs or description"
        value={filter.q}
        onSearch={onSearch}
      />
      <ToggleGroup
        type="single"
        aria-label="Planner visibility"
        value={filter.visibility ?? ALL}
        onValueChange={(value) => {
          // A single toggle group sends '' when the active item is pressed again: keep it on.
          if (value === '') return;
          onVisibility(value === 'shown' || value === 'hidden' ? value : null);
        }}
        className="gap-2"
      >
        <ToggleGroupItem value={ALL} className={chip}>
          All
        </ToggleGroupItem>
        <ToggleGroupItem value="shown" className={chip}>
          Shown
        </ToggleGroupItem>
        <ToggleGroupItem value="hidden" className={chip}>
          Hidden
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  );
}
