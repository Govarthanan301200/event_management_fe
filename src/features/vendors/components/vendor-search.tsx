import { SearchField } from '@/components/shared/search-field';

type VendorSearchProps = {
  /** The search in the URL. */
  value: string;
  onSearch: (text: string) => void;
};

/** S3 search by name, city or phone. */
export function VendorSearch({ value, onSearch }: VendorSearchProps) {
  return (
    <SearchField
      id="vendor-search"
      label="Search vendors"
      placeholder="Search name, city or phone"
      value={value}
      onSearch={onSearch}
    />
  );
}
