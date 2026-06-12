import {
  pgTable,
  text,
  timestamp,
  integer,
  boolean,
  jsonb,
  real,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// ---------------------------------------------------------------------------
// Auth tables (unchanged)
// ---------------------------------------------------------------------------

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name"),
  email: text("email").notNull().unique(),
  emailVerified: timestamp("email_verified", { mode: "date" }),
  image: text("image"),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
});

export const accounts = pgTable(
  "accounts",
  {
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (table) => ({
    providerIdx: uniqueIndex("accounts_provider_idx").on(table.provider, table.providerAccountId),
  })
);

export const sessions = pgTable("sessions", {
  sessionToken: text("session_token").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (table) => ({
    compoundKey: uniqueIndex("vt_identifier_token_idx").on(table.identifier, table.token),
  })
);

// ---------------------------------------------------------------------------
// Storage providers — one row per connected Drive/account
// ---------------------------------------------------------------------------

export const storageProviders = pgTable(
  "storage_providers",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    /** "gdrive" | "dropbox" | "onedrive" | "local" */
    type: text("type").notNull(),
    /** Human label shown in the UI, e.g. "Personal Drive", "Church Drive" */
    displayName: text("display_name").notNull(),
    accessToken: text("access_token").notNull(),
    refreshToken: text("refresh_token"),
    tokenExpiresAt: timestamp("token_expires_at", { mode: "date" }),
    /** Optional: scope the scan to a specific folder ID */
    rootFolderId: text("root_folder_id"),
    /** Drive account email/name for display */
    accountEmail: text("account_email"),
    accountName: text("account_name"),
    isActive: boolean("is_active").notNull().default(true),
    lastSyncedAt: timestamp("last_synced_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => ({
    userIdx: index("storage_providers_user_idx").on(table.userId),
  })
);

// ---------------------------------------------------------------------------
// Media items — one row per unique piece of content (not per file)
// ---------------------------------------------------------------------------

export const mediaItems = pgTable(
  "media_items",
  {
    id: text("id").primaryKey(),
    /** Which provider this file lives on */
    providerId: text("provider_id").notNull().references(() => storageProviders.id, { onDelete: "cascade" }),
    /** The actual file ID on the provider (Drive file ID, etc.) */
    fileId: text("file_id").notNull(),
    /** Full path on provider, e.g. "Family/2024/Christmas/video.mp4" */
    filePath: text("file_path").notNull(),

    // Display metadata
    title: text("title").notNull(),
    /** "Family" | "Church" | "Events" | "Creative" | "Travel" | "Uncategorized" */
    category: text("category").notNull().default("Uncategorized"),
    subcategory: text("subcategory"),
    year: integer("year"),
    tags: jsonb("tags").$type<string[]>().default([]),

    /** How metadata was assigned: "path" | "ai" | "manual" */
    metadataSource: text("metadata_source").notNull().default("path"),
    confidence: real("confidence"),

    // File info
    filename: text("filename").notNull(),
    size: integer("size").notNull().default(0),
    mimeType: text("mime_type"),
    resolution: text("resolution"),
    codec: text("codec"),

    /** "pending" | "categorized" | "needs_review" */
    status: text("status", {
      enum: ["pending", "categorized", "needs_review"],
    }).notNull().default("pending"),

    addedAt: timestamp("added_at", { mode: "date" }).notNull().defaultNow(),
    lastScannedAt: timestamp("last_scanned_at", { mode: "date" }),
  },
  (table) => ({
    providerIdx: index("media_items_provider_idx").on(table.providerId),
    categoryIdx: index("media_items_category_idx").on(table.category),
    statusIdx: index("media_items_status_idx").on(table.status),
    titleIdx: index("media_items_title_idx").on(table.title),
    fileIdx: uniqueIndex("media_items_file_idx").on(table.providerId, table.fileId),
  })
);

// ---------------------------------------------------------------------------
// Watch progress
// ---------------------------------------------------------------------------

export const watchProgress = pgTable(
  "watch_progress",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    mediaItemId: text("media_item_id").notNull().references(() => mediaItems.id, { onDelete: "cascade" }),
    position: real("position").notNull().default(0),
    duration: real("duration").notNull().default(0),
    completed: boolean("completed").notNull().default(false),
    lastWatchedAt: timestamp("last_watched_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => ({
    userMediaIdx: uniqueIndex("watch_progress_user_media_idx").on(table.userId, table.mediaItemId),
    userIdx: index("watch_progress_user_idx").on(table.userId),
    lastWatchedIdx: index("watch_progress_last_watched_idx").on(table.lastWatchedAt),
  })
);

// ---------------------------------------------------------------------------
// Scan jobs
// ---------------------------------------------------------------------------

export const scanJobs = pgTable("scan_jobs", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  providerId: text("provider_id").references(() => storageProviders.id, { onDelete: "set null" }),
  status: text("status", { enum: ["queued", "running", "completed", "failed"] }).notNull().default("queued"),
  totalFiles: integer("total_files").notNull().default(0),
  processedFiles: integer("processed_files").notNull().default(0),
  categorizedFiles: integer("categorized_files").notNull().default(0),
  errorFiles: integer("error_files").notNull().default(0),
  startedAt: timestamp("started_at", { mode: "date" }),
  completedAt: timestamp("completed_at", { mode: "date" }),
  error: text("error"),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// App settings (per user, non-provider stuff)
// ---------------------------------------------------------------------------

export const settings = pgTable("settings", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }).unique(),
  defaultQuality: text("default_quality").notNull().default("1080p"),
  preferredLanguage: text("preferred_language").notNull().default("en"),
  autoScan: boolean("auto_scan").notNull().default(false),
  scanInterval: integer("scan_interval").notNull().default(24),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// Inferred types
// ---------------------------------------------------------------------------

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type StorageProvider = typeof storageProviders.$inferSelect;
export type NewStorageProvider = typeof storageProviders.$inferInsert;
export type MediaItem = typeof mediaItems.$inferSelect;
export type NewMediaItem = typeof mediaItems.$inferInsert;
export type WatchProgress = typeof watchProgress.$inferSelect;
export type NewWatchProgress = typeof watchProgress.$inferInsert;
export type ScanJob = typeof scanJobs.$inferSelect;
export type NewScanJob = typeof scanJobs.$inferInsert;
export type Settings = typeof settings.$inferSelect;
export type NewSettings = typeof settings.$inferInsert;
