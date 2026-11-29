import { index, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  remoteUser: text('remote_user').notNull().unique(),
  email: text('email'),
  displayName: text('display_name').notNull(),
  createdAt: text('created_at').notNull(),
  lastSeenAt: text('last_seen_at').notNull(),
})
export type User = typeof users.$inferSelect

export const people = sqliteTable('people', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  nameKey: text('name_key').notNull().unique(),
  userId: text('user_id').references(() => users.id),
  createdBy: text('created_by')
    .notNull()
    .references(() => users.id),
  createdAt: text('created_at').notNull(),
})
export type PersonRow = typeof people.$inferSelect

export const quotes = sqliteTable(
  'quotes',
  {
    id: text('id').primaryKey(),
    personId: text('person_id')
      .notNull()
      .references(() => people.id),
    text: text('text').notNull(),
    context: text('context'),
    saidAt: text('said_at'),
    createdBy: text('created_by')
      .notNull()
      .references(() => users.id),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    deletedAt: text('deleted_at'),
  },
  (t) => [index('quotes_person_idx').on(t.personId)],
)
export type QuoteRow = typeof quotes.$inferSelect

export const tags = sqliteTable('tags', {
  id: text('id').primaryKey(),
  name: text('name').notNull().unique(),
})

export const quoteTags = sqliteTable(
  'quote_tags',
  {
    quoteId: text('quote_id')
      .notNull()
      .references(() => quotes.id),
    tagId: text('tag_id')
      .notNull()
      .references(() => tags.id),
  },
  (t) => [
    primaryKey({ columns: [t.quoteId, t.tagId] }),
    index('quote_tags_tag_idx').on(t.tagId),
  ],
)

/** Custom names for colour labels; a colour without a row uses its default name. */
export const labels = sqliteTable('labels', {
  color: text('color').primaryKey(),
  name: text('name').notNull(),
})

export const quoteLabels = sqliteTable(
  'quote_labels',
  {
    quoteId: text('quote_id')
      .notNull()
      .references(() => quotes.id),
    color: text('color').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.quoteId, t.color] }),
    index('quote_labels_color_idx').on(t.color),
  ],
)

export const reactions = sqliteTable(
  'reactions',
  {
    quoteId: text('quote_id')
      .notNull()
      .references(() => quotes.id),
    userId: text('user_id')
      .notNull()
      .references(() => users.id),
    emoji: text('emoji').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.quoteId, t.userId, t.emoji] })],
)
