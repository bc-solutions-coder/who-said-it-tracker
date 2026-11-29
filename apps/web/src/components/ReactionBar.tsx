import { useOnline } from '../lib/online'
import { REACTION_EMOJI, type Quote } from '@wsi/shared'
import { useReaction } from '../lib/reactions'

export function ReactionBar({ quote }: { quote: Quote }) {
  const reaction = useReaction(quote.id)
  const online = useOnline()
  const disabled = Boolean(quote.deletedAt) || !online

  return (
    <div>
      <div
        className="flex flex-wrap gap-1.5"
        role="group"
        aria-label="Reactions"
      >
        {REACTION_EMOJI.map((emoji) => {
          const summary = quote.reactions.find((r) => r.emoji === emoji)
          const reacted = summary?.reacted ?? false
          return (
            <button
              key={emoji}
              type="button"
              aria-label={`React with ${emoji}`}
              aria-pressed={reacted}
              disabled={disabled}
              onClick={() => reaction.mutate({ emoji, on: !reacted })}
              className={`inline-flex min-h-9 items-center gap-1 rounded-full border px-2.5 text-sm transition-colors ${
                reacted
                  ? 'border-amber-500 bg-amber-100 dark:bg-amber-900/40'
                  : summary
                    ? 'border-stone-200 bg-white dark:border-stone-700 dark:bg-stone-900'
                    : 'border-transparent opacity-60 hover:opacity-100'
              }`}
            >
              <span aria-hidden>{emoji}</span>
              {summary && <span className="tabular-nums">{summary.count}</span>}
            </button>
          )
        })}
      </div>
      {reaction.isError && (
        <p role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
          Couldn't save your reaction. Try again.
        </p>
      )}
    </div>
  )
}

export function Reactors({ quote }: { quote: Quote }) {
  const withUsers = quote.reactions.filter((r) => r.users?.length)
  if (withUsers.length === 0) return null
  return (
    <section>
      <h2 className="mb-1 text-sm font-semibold tracking-wide text-stone-500 uppercase">
        Reactions
      </h2>
      <ul className="space-y-1 text-sm">
        {withUsers.map((r) => (
          <li key={r.emoji}>
            {r.emoji} {r.users!.map((u) => u.displayName).join(', ')}
          </li>
        ))}
      </ul>
    </section>
  )
}
