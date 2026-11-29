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
            className="inline-block border border-dashed border-stone-400 px-2 py-0.5 font-mono text-xs text-stone-600 transition-colors hover:border-solid hover:border-amber-500 hover:bg-amber-500 hover:text-stone-50 dark:border-stone-600 dark:text-stone-300"
          >
            #{tag}
          </Link>
        </li>
      ))}
    </ul>
  )
}
