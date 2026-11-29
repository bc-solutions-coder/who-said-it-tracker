import { Link } from '@tanstack/react-router'

export function TagLinks({ tags }: { tags: string[] }) {
  if (tags.length === 0) return null
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
      {tags.map((tag) => (
        <li key={tag}>
          <Link
            to="/tags/$tag"
            params={{ tag }}
            className="rounded-full bg-stone-100 px-2.5 py-1 text-sm text-stone-600 hover:bg-amber-100 dark:bg-stone-800 dark:text-stone-300 dark:hover:bg-amber-900/40"
          >
            #{tag}
          </Link>
        </li>
      ))}
    </ul>
  )
}
