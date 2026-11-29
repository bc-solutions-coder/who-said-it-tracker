import { useOnline } from '../lib/online'
import { REACTION_EMOJI, type Quote } from '@quotable/shared'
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
              className={`inline-flex min-h-9 items-center gap-1 rounded-full border-2 px-2.5 text-sm transition-all duration-200 ease-[cubic-bezier(.2,.9,.3,1.6)] active:scale-90 disabled:cursor-not-allowed ${
                reacted
                  ? 'scale-105 -rotate-3 border-stone-900 bg-highlight shadow-[2px_2px_0_var(--color-stone-900)] dark:border-stone-100 dark:bg-amber-500 dark:shadow-[2px_2px_0_var(--color-stone-100)]'
                  : summary
                    ? 'border-stone-300 bg-transparent hover:-rotate-2 dark:border-stone-700'
                    : 'border-transparent opacity-60 grayscale-[0.7] hover:scale-110 hover:opacity-100 hover:grayscale-0 dark:opacity-75'
              }`}
            >
              <span aria-hidden>{emoji}</span>
              {summary && (
                <span className="font-mono text-xs tabular-nums">
                  {summary.count}
                </span>
              )}
            </button>
          )
        })}
      </div>
      {reaction.isError && (
        <p
          role="alert"
          className="kicker mt-1.5 text-amber-600 dark:text-amber-400"
        >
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
      <h2 className="kicker mb-2 text-stone-500">Reactions</h2>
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
