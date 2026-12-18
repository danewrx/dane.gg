import {
	uuid,
	varchar,
	text,
	boolean,
	timestamp,
	integer,
	pgSchema,
	primaryKey,
	uniqueIndex,
	type AnyPgColumn
} from 'drizzle-orm/pg-core';
import { relations, sql } from 'drizzle-orm';

// Create the website schema
export const websiteSchema = pgSchema('website');

// Users table (excluding for now as requested)
export const users = websiteSchema.table('users', {
	id: uuid('id').primaryKey().defaultRandom(),
	username: varchar('username', { length: 50 }).notNull().unique(),
	passwordHash: varchar('password_hash', { length: 255 }).notNull(),
	isAdmin: boolean('is_admin').default(false),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
	totpSecret: text('totp_secret'),
	totpEnabled: boolean('totp_enabled').default(false),
	themePreference: varchar('theme_preference', { length: 10 }).default('system'), // 'light', 'dark', 'system'
	accentColor: varchar('accent_color', { length: 7 }).default('#000000'), // Hex code
	adminFont: varchar('admin_font', { length: 100 }).notNull().default('Ubuntu'), // Google font name
	adminUseSystemFont: boolean('admin_use_system_font').notNull().default(false)
});

// TOTP backup codes table
export const totpBackupCodes = websiteSchema.table('totp_backup_codes', {
	id: uuid('id').primaryKey().defaultRandom(),
	userId: uuid('user_id')
		.notNull()
		.references(() => users.id, { onDelete: 'cascade' }),
	codeHash: varchar('code_hash', { length: 255 }).notNull(), // Hashed backup code
	used: boolean('used').default(false),
	usedAt: timestamp('used_at', { withTimezone: true }),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow()
});

// Posts table
export const posts = websiteSchema.table('posts', {
	id: uuid('id').primaryKey().defaultRandom(),
	title: varchar('title', { length: 255 }).notNull(),
	slug: varchar('slug', { length: 280 }).notNull().unique(),
	content: text('content').notNull(),
	thumbnail: varchar('thumbnail', { length: 255 }),
	thumbnailAlt: varchar('thumbnail_alt', { length: 200 }),
	seoDescription: varchar('seo_description', { length: 300 }),
	ogImage: varchar('og_image', { length: 500 }),
	published: boolean('published').default(false),
	publishedAt: timestamp('published_at', { withTimezone: true }),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow()
});

// Messages table
export const messages = websiteSchema.table('messages', {
	id: uuid('id').primaryKey().defaultRandom(),
	username: varchar('username', { length: 50 }).notNull(),
	content: text('content').notNull(),
	timestamp: timestamp('timestamp', { withTimezone: true }).defaultNow(),
	messageType: varchar('message_type', { length: 50 }).notNull(),
	messageColor: varchar('message_color', { length: 50 }),
	messageSource: varchar('message_source', { length: 20 }).default('web'), // 'web', 'discord', 'admin'
	discordMessageId: varchar('discord_message_id', { length: 100 }), // Discord message ID for syncing deletions
	clientUuid: uuid('client_uuid'),
	visitorId: varchar('visitor_id', { length: 36 })
});

// Project categories table
export const projectCategories = websiteSchema.table(
	'project_categories',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		name: varchar('name', { length: 50 }).notNull(),
		parentId: uuid('parent_id').references((): AnyPgColumn => projectCategories.id, {
			onDelete: 'restrict'
		}),
		displayOrder: integer('display_order').notNull().default(0),
		createdAt: timestamp('created_at', { withTimezone: true }).defaultNow()
	},
	(t) => [
		// Names are unique among siblings; the partial index covers top level (NULL parent_id).
		uniqueIndex('project_categories_top_level_name_unique')
			.on(t.name)
			.where(sql`${t.parentId} is null`),
		uniqueIndex('project_categories_parent_name_unique').on(t.parentId, t.name)
	]
);

// Projects table
export const projects = websiteSchema.table('projects', {
	id: uuid('id').primaryKey().defaultRandom(),
	title: varchar('title', { length: 100 }).notNull(),
	description: text('description').notNull(),
	categoryId: uuid('category_id')
		.notNull()
		.references(() => projectCategories.id),
	featured: boolean('featured').default(false),
	imageUrl: varchar('image_url', { length: 255 }),
	active: varchar('active', { length: 20 }).notNull().default('Active'),
	published: boolean('published').default(false),
	projectUrl: varchar('project_url', { length: 255 }),
	projectText: varchar('project_text', { length: 50 }).default('View Project'),
	projectIcon: varchar('project_icon', { length: 50 }),
	repoUrl: varchar('repo_url', { length: 255 }),
	repoText: varchar('repo_text', { length: 50 }).default('View Repository'),
	repoIcon: varchar('repo_icon', { length: 50 }),
	logoUrl: varchar('logo_url', { length: 255 }),
	logoBgColor: varchar('logo_bg_color', { length: 50 }),
	logoBorder: boolean('logo_border').default(false),
	showRepoStats: boolean('show_repo_stats').notNull().default(false),
	displayOrder: integer('display_order').notNull().default(0),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow()
});

// Tags table
export const tags = websiteSchema.table('tags', {
	id: uuid('id').primaryKey().defaultRandom(),
	title: varchar('title', { length: 50 }).notNull(),
	color: varchar('color', { length: 7 }).notNull(), // Hex code
	categoryId: uuid('category_id').references(() => projectCategories.id, { onDelete: 'set null' }), // Optional category grouping
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow()
});

// Project tags junction table
export const projectTags = websiteSchema.table(
	'project_tags',
	{
		projectId: uuid('project_id')
			.notNull()
			.references(() => projects.id, { onDelete: 'cascade' }),
		tagId: uuid('tag_id')
			.notNull()
			.references(() => tags.id, { onDelete: 'cascade' })
	},
	(table) => ({
		pk: primaryKey({ columns: [table.projectId, table.tagId] })
	})
);

// Visitor tracking table
export const visitorStats = websiteSchema.table('visitor_stats', {
	id: uuid('id').primaryKey().defaultRandom(),
	visitorId: varchar('visitor_id', { length: 36 }).notNull(),
	sessionId: varchar('session_id', { length: 36 }).notNull(),
	method: varchar('method', { length: 10 }).notNull(),
	path: varchar('path', { length: 500 }).notNull(),
	query: text('query'),
	statusCode: integer('status_code').notNull(),
	responseTime: integer('response_time').notNull(),
	contentLength: integer('content_length'),
	ipAddress: varchar('ip_address', { length: 45 }),
	userAgent: text('user_agent'),
	country: varchar('country', { length: 100 }),
	browser: varchar('browser', { length: 50 }),
	os: varchar('os', { length: 50 }),
	device: varchar('device', { length: 50 }),
	screenResolution: varchar('screen_resolution', { length: 20 }),
	language: varchar('language', { length: 10 }),
	referrer: text('referrer'),
	isVpn: boolean('is_vpn').default(false),
	timestamp: timestamp('timestamp', { withTimezone: true }).defaultNow()
});

// Blog tags table
export const blogTags = websiteSchema.table('blog_tags', {
	id: uuid('id').primaryKey().defaultRandom(),
	name: varchar('name', { length: 50 }).notNull().unique(),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow()
});

// Post tags junction table
export const postTags = websiteSchema.table(
	'post_tags',
	{
		postId: uuid('post_id')
			.notNull()
			.references(() => posts.id, { onDelete: 'cascade' }),
		tagId: uuid('tag_id')
			.notNull()
			.references(() => blogTags.id, { onDelete: 'cascade' })
	},
	(table) => ({
		pk: primaryKey({ columns: [table.postId, table.tagId] })
	})
);

// Site configuration table
export const siteConfig = websiteSchema.table('site_config', {
	id: uuid('id').primaryKey().defaultRandom(),
	key: varchar('key', { length: 100 }).notNull().unique(),
	value: text('value').notNull(),
	description: text('description'),
	dataType: varchar('data_type', { length: 20 }).notNull().default('string'),
	isActive: boolean('is_active').default(true),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow()
});

// Discord status table
export const discordStatus = websiteSchema.table('discord_status', {
	id: uuid('id').primaryKey().defaultRandom(),
	status: integer('status').notNull(),
	lastUpdate: timestamp('last_update', { withTimezone: true }).defaultNow(),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow()
});

// Tweet table
export const tweets = websiteSchema.table('tweets', {
	id: uuid('id').primaryKey().defaultRandom(),
	tweetId: varchar('tweet_id', { length: 50 }).notNull().unique(),
	content: text('content').notNull(),
	authorName: varchar('author_name', { length: 100 }).notNull(),
	authorUsername: varchar('author_username', { length: 50 }).notNull(),
	authorProfileImage: varchar('author_profile_image', { length: 500 }),
	authorProfileUrl: varchar('author_profile_url', { length: 500 }),
	tweetUrl: varchar('tweet_url', { length: 500 }),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow()
});

// Social links table
export const socialLinks = websiteSchema.table('social_links', {
	id: uuid('id').primaryKey().defaultRandom(),
	name: varchar('name', { length: 100 }).notNull(),
	// For linkType 'link' this is the URL to open; for 'copy' it is the text
	// (username, wallet address, ...) copied to the visitor's clipboard.
	url: varchar('url', { length: 500 }).notNull(),
	linkType: varchar('link_type', { length: 10 }).notNull().default('link'), // 'link' | 'copy'
	iconType: varchar('icon_type', { length: 20 }).notNull().default('coreui-brand'), // 'coreui-brand', 'svg-url', 'svg-inline', 'custom-text'
	iconName: varchar('icon_name', { length: 100 }),
	iconText: varchar('icon_text', { length: 50 }),
	svgUrl: varchar('svg_url', { length: 500 }),
	svgInline: text('svg_inline'),
	displayOrder: integer('display_order').notNull().default(0),
	isActive: boolean('is_active').default(true),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow()
});

// User uploads table
export const userUploads = websiteSchema.table('user_uploads', {
	id: uuid('id').primaryKey().defaultRandom(),
	userId: uuid('user_id')
		.notNull()
		.references(() => users.id, { onDelete: 'cascade' }),
	filename: varchar('filename', { length: 255 }).notNull(),
	originalName: varchar('original_name', { length: 255 }).notNull(),
	path: varchar('path', { length: 500 }).notNull(),
	size: integer('size').notNull(),
	mimetype: varchar('mimetype', { length: 100 }).notNull(),
	isExternal: boolean('is_external').default(false),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow()
});

// Uptime Kuma cache table
export const uptimeKumaMonitors = websiteSchema.table('uptime_kuma_monitors', {
	id: uuid('id').primaryKey().defaultRandom(),
	monitorId: integer('monitor_id').notNull().unique(), // monitor ID
	name: varchar('name', { length: 255 }).notNull(),
	customName: varchar('custom_name', { length: 255 }), // display name for site
	url: varchar('url', { length: 500 }),
	type: varchar('type', { length: 50 }).notNull(),
	status: varchar('status', { length: 20 }).notNull(), // up, down, pending, maintenance
	group: varchar('group', { length: 255 }),
	uptime: integer('uptime'), // Uptime percentage (0-100)
	avgResponseTime: integer('avg_response_time'), // Response time in milliseconds
	lastCheck: timestamp('last_check', { withTimezone: true }),
	lastUpdated: timestamp('last_updated', { withTimezone: true }).defaultNow().notNull(),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow()
});

// API Keys table for bot/external access
export const apiKeys = websiteSchema.table('api_keys', {
	id: uuid('id').primaryKey().defaultRandom(),
	name: varchar('name', { length: 100 }).notNull(),
	keyHash: varchar('key_hash', { length: 255 }).notNull(), // SHA-256 hash of the key
	keyPrefix: varchar('key_prefix', { length: 12 }).notNull().unique(),
	permissions: varchar('permissions', { length: 50 }).notNull().default('full'), // 'full', 'read', 'chat', 'webhooks'
	isActive: boolean('is_active').default(true),
	lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
	expiresAt: timestamp('expires_at', { withTimezone: true }),
	createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow()
});

// Custom Emojis table
export const emojis = websiteSchema.table('emojis', {
	id: uuid('id').primaryKey().defaultRandom(),
	name: varchar('name', { length: 50 }).notNull().unique(), // :emojiname: format (without colons)
	imageUrl: varchar('image_url', { length: 500 }).notNull(), // Path to emoji image or Discord CDN URL
	isCustom: boolean('is_custom').default(true), // true for custom, false for default Unicode emojis
	discordEmojiId: varchar('discord_emoji_id', { length: 30 }).unique(), // Set for Discord-synced emojis
	hidden: boolean('hidden').default(false).notNull(), // Manually hidden by admin
	deleted: boolean('deleted').default(false).notNull(), // Soft-delete (Discord removed or admin deleted)
	animated: boolean('animated').default(false).notNull(), // True for animated Discord emojis (GIF)
	createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow()
});

// Custom chat notification sounds
export const chatNotificationSounds = websiteSchema.table('chat_notification_sounds', {
	id: uuid('id').primaryKey().defaultRandom(),
	name: varchar('name', { length: 80 }).notNull().unique(),
	displayName: varchar('display_name', { length: 120 }).notNull(),
	soundUrl: varchar('sound_url', { length: 500 }).notNull(),
	createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow()
});

// Skill categories table
export const skillCategories = websiteSchema.table('skill_categories', {
	id: uuid('id').primaryKey().defaultRandom(),
	name: varchar('name', { length: 100 }).notNull().unique(),
	displayOrder: integer('display_order').notNull().default(0),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow()
});

// Skills table
export const skills = websiteSchema.table('skills', {
	id: uuid('id').primaryKey().defaultRandom(),
	name: varchar('name', { length: 100 }).notNull(),
	// Same icon model as social links; all null = frontend falls back to a name lookup
	iconType: varchar('icon_type', { length: 20 }),
	iconName: varchar('icon_name', { length: 100 }),
	iconText: varchar('icon_text', { length: 50 }),
	svgUrl: varchar('svg_url', { length: 500 }),
	svgInline: text('svg_inline'),
	categoryId: uuid('category_id')
		.notNull()
		.references(() => skillCategories.id, { onDelete: 'cascade' }),
	displayOrder: integer('display_order').notNull().default(0),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow()
});

// Certifications table
export const certifications = websiteSchema.table('certifications', {
	id: uuid('id').primaryKey().defaultRandom(),
	title: varchar('title', { length: 255 }).notNull(),
	earned: varchar('earned', { length: 50 }),
	endDate: varchar('end_date', { length: 50 }),
	isPresent: boolean('is_present').default(false),
	status: varchar('status', { length: 50 }).notNull().default('Active'),
	imageUrl: varchar('image_url', { length: 500 }),
	isExternal: boolean('is_external').default(false),
	displayOrder: integer('display_order').notNull().default(0),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow()
});

// Advertisement banners shown on the homepage right column
export const adverts = websiteSchema.table('adverts', {
	id: uuid('id').primaryKey().defaultRandom(),
	title: varchar('title', { length: 255 }).notNull().default(''),
	description: text('description'),
	imageUrl: varchar('image_url', { length: 500 }).notNull(),
	linkUrl: varchar('link_url', { length: 500 }).notNull().default(''),
	isActive: boolean('is_active').notNull().default(true),
	displayOrder: integer('display_order').notNull().default(0),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow()
});

// 88x31 buttons linking to other sites (top row of the homepage button banner)
export const buttonLinks = websiteSchema.table('button_links', {
	id: uuid('id').primaryKey().defaultRandom(),
	title: varchar('title', { length: 100 }).notNull().default(''),
	linkUrl: varchar('link_url', { length: 500 }).notNull(),
	imageUrl: varchar('image_url', { length: 500 }).notNull(),
	isActive: boolean('is_active').notNull().default(true),
	displayOrder: integer('display_order').notNull().default(0),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow()
});

// Contact emails table
export const contactEmails = websiteSchema.table('contact_emails', {
	id: uuid('id').primaryKey().defaultRandom(),
	description: text('description').notNull(),
	email: varchar('email', { length: 255 }).notNull(),
	displayOrder: integer('display_order').notNull().default(0),
	isActive: boolean('is_active').default(true),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow()
});

// Contact page settings table
export const contactPageSettings = websiteSchema.table('contact_page_settings', {
	id: uuid('id').primaryKey().defaultRandom(),
	key: varchar('key', { length: 100 }).notNull().unique(),
	value: text('value').notNull(),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow()
});

// Site themes table
// Theme categories
export const themeCategories = websiteSchema.table('theme_categories', {
	id: uuid('id').primaryKey().defaultRandom(),
	name: varchar('name', { length: 50 }).notNull().unique(),
	displayOrder: integer('display_order').notNull().default(0),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow()
});

export const themes = websiteSchema.table('themes', {
	id: uuid('id').primaryKey().defaultRandom(),
	name: varchar('name', { length: 100 }).notNull(),
	categoryId: uuid('category_id').references(() => themeCategories.id, { onDelete: 'set null' }),
	description: text('description'),
	isDefault: boolean('is_default').default(false),
	isVisible: boolean('is_visible').default(true),

	// Colors
	primaryColor: varchar('primary_color', { length: 50 }).default('#ffffff'),
	secondaryColor: varchar('secondary_color', { length: 50 }).default('#a1a1aa'),
	accentColor: varchar('accent_color', { length: 50 }).default('#6366f1'),
	backgroundColor: varchar('background_color', { length: 50 }).default('#0a0a0a'),
	surfaceColor: varchar('surface_color', { length: 50 }).default('#1a1a1a'),
	borderColor: varchar('border_color', { length: 50 }).default('#2a2a2a'),
	textPrimary: varchar('text_primary', { length: 50 }).default('#ffffff'),
	textSecondary: varchar('text_secondary', { length: 50 }).default('#a1a1aa'),
	textMuted: varchar('text_muted', { length: 50 }).default('#71717a'),

	// Background
	backgroundImage: varchar('background_image', { length: 500 }),
	backgroundImageExternal: boolean('background_image_external').default(false),
	backgroundOverlay: varchar('background_overlay', { length: 50 }).default('rgba(0, 0, 0, 0.7)'),
	backgroundBlur: integer('background_blur').default(0),
	backgroundPosition: varchar('background_position', { length: 50 }).default('center center'),
	backgroundSize: varchar('background_size', { length: 50 }).default('cover'),
	backgroundAttachment: varchar('background_attachment', { length: 20 }).default('fixed'),

	// Typography
	fontFamily: varchar('font_family', { length: 255 }).default('Inter'),
	headingFontFamily: varchar('heading_font_family', { length: 255 }).default('Inter'),
	fontScale: varchar('font_scale', { length: 10 }).default('1'),

	// Additional styling
	borderRadius: varchar('border_radius', { length: 20 }).default('8px'),
	widgetBorderRadius: varchar('widget_border_radius', { length: 20 }).default('8px'),

	customCss: text('custom_css'),

	scanlinesOpacity: varchar('scanlines_opacity', { length: 10 }).default('1').notNull(),
	overlayVignetteOpacity: varchar('overlay_vignette_opacity', { length: 10 })
		.default('0')
		.notNull(),
	overlayGridOpacity: varchar('overlay_grid_opacity', { length: 10 }).default('0').notNull(),
	overlayGrainOpacity: varchar('overlay_grain_opacity', { length: 10 }).default('0').notNull(),
	overlayGlareOpacity: varchar('overlay_glare_opacity', { length: 10 }).default('0').notNull(),
	overlayDarkenOpacity: varchar('overlay_darken_opacity', { length: 10 }).default('0').notNull(),

	displayOrder: integer('display_order').notNull().default(0),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow()
});

// Fonts table
export const fonts = websiteSchema.table('fonts', {
	id: uuid('id').primaryKey().defaultRandom(),
	name: varchar('name', { length: 255 }).notNull(),
	type: varchar('type', { length: 20 }).notNull(), // 'google' | 'custom'
	googleFontFamily: varchar('google_font_family', { length: 255 }), // Google: family name for API
	filePath: varchar('file_path', { length: 500 }), // Custom: /uploads/fonts/... or bundled /fonts/...
	displayOrder: integer('display_order').notNull().default(0),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow()
});

// Relations
export const projectsRelations = relations(projects, ({ one, many }) => ({
	category: one(projectCategories, {
		fields: [projects.categoryId],
		references: [projectCategories.id]
	}),
	projectTags: many(projectTags)
}));

export const projectCategoriesRelations = relations(projectCategories, ({ many }) => ({
	projects: many(projects)
}));

export const projectTagsRelations = relations(projectTags, ({ one }) => ({
	project: one(projects, {
		fields: [projectTags.projectId],
		references: [projects.id]
	}),
	tag: one(tags, {
		fields: [projectTags.tagId],
		references: [tags.id]
	})
}));

export const tagsRelations = relations(tags, ({ many }) => ({
	projectTags: many(projectTags)
}));

export const postsRelations = relations(posts, ({ many }) => ({
	postTags: many(postTags)
}));

export const blogTagsRelations = relations(blogTags, ({ many }) => ({
	postTags: many(postTags)
}));

export const postTagsRelations = relations(postTags, ({ one }) => ({
	post: one(posts, {
		fields: [postTags.postId],
		references: [posts.id]
	}),
	tag: one(blogTags, {
		fields: [postTags.tagId],
		references: [blogTags.id]
	})
}));

export const usersRelations = relations(users, ({ many }) => ({
	totpBackupCodes: many(totpBackupCodes),
	uploads: many(userUploads)
}));

export const totpBackupCodesRelations = relations(totpBackupCodes, ({ one }) => ({
	user: one(users, {
		fields: [totpBackupCodes.userId],
		references: [users.id]
	})
}));

export const userUploadsRelations = relations(userUploads, ({ one }) => ({
	user: one(users, {
		fields: [userUploads.userId],
		references: [users.id]
	})
}));

export const themeCategoriesRelations = relations(themeCategories, ({ many }) => ({
	themes: many(themes)
}));

export const themesRelations = relations(themes, ({ one }) => ({
	category: one(themeCategories, {
		fields: [themes.categoryId],
		references: [themeCategories.id]
	})
}));

export const skillCategoriesRelations = relations(skillCategories, ({ many }) => ({
	skills: many(skills)
}));

export const skillsRelations = relations(skills, ({ one }) => ({
	category: one(skillCategories, {
		fields: [skills.categoryId],
		references: [skillCategories.id]
	})
}));

// Type exports
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Post = typeof posts.$inferSelect;
export type NewPost = typeof posts.$inferInsert;
export type Message = typeof messages.$inferSelect;
export type NewMessage = typeof messages.$inferInsert;
export type Project = typeof projects.$inferSelect;
export type NewProject = typeof projects.$inferInsert;
export type ProjectCategory = typeof projectCategories.$inferSelect;
export type NewProjectCategory = typeof projectCategories.$inferInsert;
export type Tag = typeof tags.$inferSelect;
export type NewTag = typeof tags.$inferInsert;
export type ProjectTag = typeof projectTags.$inferSelect;
export type NewProjectTag = typeof projectTags.$inferInsert;

export type VisitorStat = typeof visitorStats.$inferSelect;
export type NewVisitorStat = typeof visitorStats.$inferInsert;
export type BlogTag = typeof blogTags.$inferSelect;
export type NewBlogTag = typeof blogTags.$inferInsert;
export type PostTag = typeof postTags.$inferSelect;
export type NewPostTag = typeof postTags.$inferInsert;
export type SiteConfig = typeof siteConfig.$inferSelect;
export type NewSiteConfig = typeof siteConfig.$inferInsert;
export type TotpBackupCode = typeof totpBackupCodes.$inferSelect;
export type NewTotpBackupCode = typeof totpBackupCodes.$inferInsert;
export type DiscordStatus = typeof discordStatus.$inferSelect;
export type NewDiscordStatus = typeof discordStatus.$inferInsert;
export type Tweet = typeof tweets.$inferSelect;
export type NewTweet = typeof tweets.$inferInsert;
export type SocialLink = typeof socialLinks.$inferSelect;
export type NewSocialLink = typeof socialLinks.$inferInsert;
export type UserUpload = typeof userUploads.$inferSelect;
export type NewUserUpload = typeof userUploads.$inferInsert;
export type UptimeKumaMonitorCache = typeof uptimeKumaMonitors.$inferSelect;
export type NewUptimeKumaMonitorCache = typeof uptimeKumaMonitors.$inferInsert;
export type ApiKey = typeof apiKeys.$inferSelect;
export type NewApiKey = typeof apiKeys.$inferInsert;
export type SkillCategory = typeof skillCategories.$inferSelect;
export type NewSkillCategory = typeof skillCategories.$inferInsert;
export type Skill = typeof skills.$inferSelect;
export type NewSkill = typeof skills.$inferInsert;
export type Certification = typeof certifications.$inferSelect;
export type NewCertification = typeof certifications.$inferInsert;
export type Advert = typeof adverts.$inferSelect;
export type NewAdvert = typeof adverts.$inferInsert;
export type ContactEmail = typeof contactEmails.$inferSelect;
export type NewContactEmail = typeof contactEmails.$inferInsert;
export type ContactPageSetting = typeof contactPageSettings.$inferSelect;
export type NewContactPageSetting = typeof contactPageSettings.$inferInsert;
export type ThemeCategory = typeof themeCategories.$inferSelect;
export type NewThemeCategory = typeof themeCategories.$inferInsert;
export type Theme = typeof themes.$inferSelect;
export type NewTheme = typeof themes.$inferInsert;
