import { classNames } from '@/lib/utils';
import Spinner from './Spinner';

export function Table({ columns, data, loading, emptyMessage = 'No records found.', rowKey = 'id' }) {
  if (loading) {
    return (
      <div className="py-16">
        <Spinner size="lg" />
      </div>
    );
  }
  if (!data?.length) {
    return (
      <div className="py-16 text-center text-sm text-slate-500">{emptyMessage}</div>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-slate-200">
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className={classNames(
                  'px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap',
                  col.align === 'right' && 'text-right',
                  col.align === 'center' && 'text-center',
                  col.headerClassName
                )}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {data.map((row, idx) => (
            <tr key={row[rowKey] ?? idx} className="hover:bg-slate-50/70 transition-colors">
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={classNames(
                    'px-4 py-3.5 text-sm text-slate-700 whitespace-nowrap',
                    col.align === 'right' && 'text-right',
                    col.align === 'center' && 'text-center',
                    col.className
                  )}
                >
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default Table;
