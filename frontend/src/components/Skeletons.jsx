export function SkeletonCard() {
  return (
    <div className="bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700 p-4 animate-pulse">
      <div className="h-3 w-24 bg-gray-300 dark:bg-gray-700 rounded"></div>
      <div className="mt-3 h-6 w-32 bg-gray-300 dark:bg-gray-700 rounded"></div>
    </div>
  )
}

export function SkeletonTable({ columns = 4, rows = 5 }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead className="bg-gray-50 dark:bg-gray-700">
          <tr>
            {Array.from({ length: columns }).map((_, i) => (
              <th key={i} className="text-left p-3">
                <div className="h-3 w-24 bg-gray-300 dark:bg-gray-700 rounded animate-pulse"></div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, r) => (
            <tr key={r} className="border-t border-gray-200 dark:border-gray-700">
              {Array.from({ length: columns }).map((_, c) => (
                <td key={c} className="p-3">
                  <div className="h-3 w-32 bg-gray-300 dark:bg-gray-700 rounded animate-pulse"></div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
