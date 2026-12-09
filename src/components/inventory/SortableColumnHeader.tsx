import { ArrowUpDown } from 'lucide-react';

interface SortableColumnHeaderProps<TKey extends string> {
  readonly columnKey: TKey;
  readonly label: string;
  readonly activeKey: TKey;
  readonly ascending: boolean;
  readonly align?: 'left' | 'right';
  readonly className?: string;
  readonly onSort: (key: TKey) => void;
}

function resolveAriaSort(
  isActive: boolean,
  ascending: boolean
): 'ascending' | 'descending' | 'none' {
  if (!isActive) {
    return 'none';
  }
  return ascending ? 'ascending' : 'descending';
}

/** Reusable accessible table column header with aria-sort state. */
export function SortableColumnHeader<TKey extends string>({
  columnKey,
  label,
  activeKey,
  ascending,
  align = 'left',
  className = 'py-3 px-3',
  onSort,
}: SortableColumnHeaderProps<TKey>) {
  const ariaSort = resolveAriaSort(activeKey === columnKey, ascending);

  return (
    <th
      scope="col"
      aria-sort={ariaSort}
      className={`${className} ${align === 'right' ? 'text-right' : ''}`}
    >
      <button
        type="button"
        onClick={() => onSort(columnKey)}
        className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
      >
        <span>{label}</span>
        <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
      </button>
    </th>
  );
}
