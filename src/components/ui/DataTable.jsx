import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import Table from './Table';
import Pagination from './Pagination';
import { searchItems, paginate, filterItems, sortItems } from '@/lib/utils';
import { classNames } from '@/lib/utils';

/**
 * Reusable data table with search, filtering, sorting, and pagination.
 * - searchFields: fields to match against the search query
 * - filters: { key, label, options: [{value,label}] }
 * - sortable: array of column keys that can be sorted
 */
export default function DataTable({
  columns,
  data = [],
  loading,
  searchFields = [],
  searchPlaceholder = 'Search…',
  filters = [],
  sortable = [],
  pageSize = 8,
  emptyMessage,
  rowKey = 'id',
  onRowClick,
}) {
  const [query, setQuery] = useState('');
  const [filterValues, setFilterValues] = useState({});
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('asc');
  const [page, setPage] = useState(1);

  const processed = useMemo(() => {
    let result = [...data];
    if (query && searchFields.length) result = searchItems(result, query, searchFields);
    if (Object.keys(filterValues).length) result = filterItems(result, filterValues);
    if (sortKey) result = sortItems(result, sortKey, sortDir);
    return result;
  }, [data, query, filterValues, sortKey, sortDir]);

  const totalPages = Math.ceil(processed.length / pageSize);
  const currentPage = Math.min(page, totalPages || 1);
  const pageData = paginate(processed, currentPage, pageSize);

  const handleSort = (key) => {
    if (!sortable.includes(key)) return;
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  return (
    <div className="rounded-2xl bg-white ring-1 ring-slate-200/70 shadow-sm overflow-hidden">
      {(searchFields.length > 0 || filters.length > 0) && (
        <div className="flex flex-col sm:flex-row gap-3 p-4 border-b border-slate-100">
          {searchFields.length > 0 && (
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder={searchPlaceholder}
                className="block w-full rounded-lg border-0 bg-white pl-10 pr-3 py-2.5 text-sm text-slate-900 ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-sky-600"
              />
            </div>
          )}
          {filters.map((f) => (
            <select
              key={f.key}
              value={filterValues[f.key] ?? 'all'}
              onChange={(e) => {
                setFilterValues((v) => ({ ...v, [f.key]: e.target.value }));
                setPage(1);
              }}
              className="rounded-lg border-0 bg-white px-3 py-2.5 text-sm text-slate-900 ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-inset focus:ring-sky-600 sm:w-44"
            >
              <option value="all">{f.label}</option>
              {f.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          ))}
        </div>
      )}

      <Table
        columns={columns.map((col) =>
          sortable.includes(col.key)
            ? {
                ...col,
                header: (
                  <button
                    onClick={() => handleSort(col.key)}
                    className="flex items-center gap-1 hover:text-slate-700"
                  >
                    {col.header}
                    <span className="text-slate-400">
                      {sortKey === col.key ? (sortDir === 'asc' ? '▲' : '▼') : '↕'}
                    </span>
                  </button>
                ),
              }
            : col
        )}
        data={pageData}
        loading={loading}
        emptyMessage={emptyMessage}
        rowKey={rowKey}
      />

      <Pagination
        page={currentPage}
        totalPages={totalPages}
        onPageChange={setPage}
        total={processed.length}
      />
    </div>
  );
}
