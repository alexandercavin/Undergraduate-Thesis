import { relations } from "drizzle-orm";
import {
  pgTable,
  text,
  integer,
  timestamp,
  varchar,
  boolean
} from "drizzle-orm/pg-core";

//
// USERS TABLE
//
export const users = pgTable("users", {
  userId: text("user_id").primaryKey(),
  userName: text("user_name").notNull().default("User"),
  userImageSrc: text("user_image_src").notNull().default("/logo.svg"),
  points: integer("points").default(0),
});

//
// BOOKS TABLE (Saved or Recommended Books)
//
export const savedRecommendedBooks = pgTable("saved_recommended_books", {
  bookId: text("book_id").primaryKey(),
  bookTitle: text("book_title").notNull(),
  authors: text("authors").notNull(),
  genre: text("genre"),
  description: text("description"),
  image: text("image"),
  previewLink: text("preview_link"),
  pages: integer("pages"),
});

//
// JOIN TABLE: users <-> savedRecommendedBooks
//
export const userSavedBooks = pgTable("user_saved_books", {
  userId: text("user_id")
    .notNull()
    .references(() => users.userId),
  bookId: text("book_id")
    .notNull()
    .references(() => savedRecommendedBooks.bookId),
  savedAt: timestamp("saved_at").defaultNow(),
  isCompleted: boolean("is_completed").default(false),
});

export const claimedQuests = pgTable("claimed_quests", {
  userId: varchar("user_id", { length: 256 }).notNull(),
  chunkId: varchar("chunk_id", { length: 256 }).notNull(),
  claimedAt: timestamp("claimed_at").defaultNow(),
  bookId: varchar("book_id", { length: 256 }).notNull(),
});

export const rewardClaims = pgTable("reward_claims", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.userId),
  rewardName: text("reward_name").notNull(),
  pointUsed: integer("point_used").notNull(),
  rewardItemId: text("reward_item_id").references(() => shopItems.id),
  claimedAt: timestamp("claimed_at").defaultNow(),
});

export const shopItems = pgTable("shop_items", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  image: text("image"),
  cost: integer("cost").notNull(),
});

export const userRelations = relations(users, ({ many }) => ({
  savedBooks: many(userSavedBooks),
  claimedRewards: many(rewardClaims),
}));

export const bookRelations = relations(savedRecommendedBooks, ({ many }) => ({
  savedByUsers: many(userSavedBooks),
}));

export const userSavedBooksRelations = relations(userSavedBooks, ({ one }) => ({
  user: one(users, {
    fields: [userSavedBooks.userId],
    references: [users.userId],
  }),
  book: one(savedRecommendedBooks, {
    fields: [userSavedBooks.bookId],
    references: [savedRecommendedBooks.bookId],
  }),
}));

export const rewardClaimsRelations = relations(rewardClaims, ({ one }) => ({
  user: one(users, {
    fields: [rewardClaims.userId],
    references: [shopItems.id],
  }),
}));

export const shopItemsRelations = relations(shopItems, ({ many }) => ({
  claims: many(rewardClaims),
}));
