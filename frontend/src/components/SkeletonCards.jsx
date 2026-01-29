export default function SkeletonCards({ count = 4 }) {
  return (
    <div className={`grid gap-4 md:grid-cols-${Math.min(count, 4)}`}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700 p-4 animate-pulse"
        >
          <div className="h-3 w-28 bg-gray-200 dark:bg-gray-700 rounded mb-3"></div>
          <div className="h-6 w-20 bg-gray-200 dark:bg-gray-700 rounded"></div>
        </div>
      ))}
    </div>
  )
}
