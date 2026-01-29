import { Link } from 'react-router-dom'

export default function EmptyState({ icon = '🧺', title, description, actionLabel, actionHref, onAction }) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700 p-8 text-center">
      <div className="text-4xl mb-2">{icon}</div>
      <div className="text-lg font-semibold mb-1">{title}</div>
      {description && <div className="text-sm text-gray-600 dark:text-gray-300 mb-4">{description}</div>}
      {actionLabel &&
        (actionHref ? (
          <Link className="px-4 py-2 rounded bg-blue-600 text-white" to={actionHref}>
            {actionLabel}
          </Link>
        ) : (
          <button className="px-4 py-2 rounded bg-blue-600 text-white" onClick={onAction}>
            {actionLabel}
          </button>
        ))}
    </div>
  )
}
