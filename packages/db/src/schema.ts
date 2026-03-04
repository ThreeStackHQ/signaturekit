import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  integer,
  boolean,
  jsonb,
  pgEnum,
  primaryKey,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// ── Enums ──────────────────────────────────────────────────────────────

export const planEnum = pgEnum("plan", ["free", "indie", "pro"]);

export const memberRoleEnum = pgEnum("member_role", [
  "owner",
  "admin",
  "member",
]);

export const signRequestStatusEnum = pgEnum("sign_request_status", [
  "pending",
  "signed",
  "declined",
  "expired",
  "voided",
]);

// ── Workspaces ─────────────────────────────────────────────────────────

export const workspaces = pgTable("workspaces", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 64 }).unique().notNull(),
  plan: planEnum("plan").default("free").notNull(),
  requestCount: integer("request_count").default(0).notNull(),
  requestLimit: integer("request_limit").default(3).notNull(),
  stripeCustomerId: varchar("stripe_customer_id", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ── Users ──────────────────────────────────────────────────────────────

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: varchar("email", { length: 255 }).unique().notNull(),
  passwordHash: text("password_hash").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ── Workspace Members ──────────────────────────────────────────────────

export const workspaceMembers = pgTable(
  "workspace_members",
  {
    workspaceId: uuid("workspace_id")
      .references(() => workspaces.id, { onDelete: "cascade" })
      .notNull(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    role: memberRoleEnum("role").default("member").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.workspaceId, t.userId] })]
);

// ── API Keys ───────────────────────────────────────────────────────────

export const apiKeys = pgTable("api_keys", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id")
    .references(() => workspaces.id, { onDelete: "cascade" })
    .notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  keyHash: varchar("key_hash", { length: 64 }).unique().notNull(),
  keyPrefix: varchar("key_prefix", { length: 12 }).notNull(),
  revokedAt: timestamp("revoked_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ── Sign Requests ──────────────────────────────────────────────────────

export const signRequests = pgTable("sign_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id")
    .references(() => workspaces.id, { onDelete: "cascade" })
    .notNull(),
  apiKeyId: uuid("api_key_id")
    .references(() => apiKeys.id)
    .notNull(),
  documentUrl: text("document_url").notNull(),
  documentR2Key: text("document_r2_key"),
  signerEmail: varchar("signer_email", { length: 255 }).notNull(),
  signerName: varchar("signer_name", { length: 255 }).notNull(),
  token: uuid("token")
    .default(sql`gen_random_uuid()`)
    .unique()
    .notNull(),
  status: signRequestStatusEnum("status").default("pending").notNull(),
  fields: jsonb("fields")
    .$type<
      Array<{
        type: "signature" | "date" | "initials" | "text";
        page: number;
        x: number;
        y: number;
        w: number;
        h: number;
      }>
    >()
    .notNull(),
  signedPdfR2Key: text("signed_pdf_r2_key"),
  signedPdfUrl: text("signed_pdf_url"),
  expiresAt: timestamp("expires_at").notNull(),
  signedAt: timestamp("signed_at"),
  declinedAt: timestamp("declined_at"),
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  signatureDataUrl: text("signature_data_url"),
  signatureMethod: varchar("signature_method", { length: 10 }),
  declineReason: text("decline_reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ── Webhooks ───────────────────────────────────────────────────────────

export const webhooks = pgTable("webhooks", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id")
    .references(() => workspaces.id, { onDelete: "cascade" })
    .notNull(),
  url: text("url").notNull(),
  secret: varchar("secret", { length: 64 }).notNull(),
  events: jsonb("events").$type<string[]>().notNull(),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ── Webhook Deliveries ─────────────────────────────────────────────────

export const webhookDeliveries = pgTable("webhook_deliveries", {
  id: uuid("id").defaultRandom().primaryKey(),
  webhookId: uuid("webhook_id")
    .references(() => webhooks.id, { onDelete: "cascade" })
    .notNull(),
  signRequestId: uuid("sign_request_id").references(() => signRequests.id),
  event: varchar("event", { length: 100 }).notNull(),
  payload: jsonb("payload").notNull(),
  responseStatus: integer("response_status"),
  attempts: integer("attempts").default(0).notNull(),
  lastAttemptAt: timestamp("last_attempt_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ── Subscriptions ──────────────────────────────────────────────────────

export const subscriptions = pgTable("subscriptions", {
  id: uuid("id").defaultRandom().primaryKey(),
  workspaceId: uuid("workspace_id")
    .references(() => workspaces.id, { onDelete: "cascade" })
    .unique()
    .notNull(),
  stripeCustomerId: varchar("stripe_customer_id", { length: 255 }).notNull(),
  stripePriceId: varchar("stripe_price_id", { length: 255 }).notNull(),
  stripeSubscriptionId: varchar("stripe_subscription_id", {
    length: 255,
  })
    .unique()
    .notNull(),
  status: varchar("status", { length: 50 }).notNull(),
  plan: planEnum("plan").notNull(),
  currentPeriodEnd: timestamp("current_period_end").notNull(),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
