/**
 * CLEVR Knowledge Hub - Brand Constants
 * Single source of truth for brand values used in code.
 */

export const CLEVR_COLORS = {
  darkNavy: "#203B4C",
  deepTeal: "#163D50",
  lightGray: "#EEEFEF",
  white: "#FFFFFF",
  tealBlue: "#94B8BF",
  mediumTeal: "#7DAAB4",
  coolGray: "#B1BEC4",
  warmTan: "#B9AC8D",
  coralPink: "#EE8D8F",
  slateBlue: "#5D7582",
} as const;

export const ENGAGEMENT_LEVELS = {
  none: { label: "Not opened", color: "#B1BEC4", ringClass: "ring-engagement-none", readCredit: 0 },
  clicked: { label: "Clicked", color: "#9AABB5", ringClass: "ring-engagement-clicked", readCredit: 0.1 },
  partial: { label: "Engaged", color: "#E8943A", ringClass: "ring-engagement-partial", readCredit: 0.5 },
  full: { label: "Fully rated", color: "#2DA85F", ringClass: "ring-engagement-full", readCredit: 1.0 },
  champion: { label: "Champion", color: "#EAB308", ringClass: "ring-engagement-champion", readCredit: 1.0 },
} as const;

export type EngagementLevel = keyof typeof ENGAGEMENT_LEVELS;

export const COMPLEXITY_LEVELS = {
  beginner: { label: "Beginner", color: "#2DA85F", dotClass: "dot-beginner" },
  intermediate: { label: "Intermediate", color: "#E8943A", dotClass: "dot-intermediate" },
  expert: { label: "Expert", color: "#D94545", dotClass: "dot-expert" },
} as const;

export type ComplexityLevel = keyof typeof COMPLEXITY_LEVELS;

export const TEMPLATES = {
  tutorial: { label: "Tutorial", icon: "BookOpen", accentClass: "accent-tutorial", color: "#94B8BF" },
  quickTip: { label: "Quick Tip", icon: "Zap", accentClass: "accent-quick-tip", color: "#B9AC8D" },
  article: { label: "Article", icon: "FileText", accentClass: "accent-article", color: "#163D50" },
  toolReview: { label: "Tool Review", icon: "Star", accentClass: "accent-tool-review", color: "#EE8D8F" },
  podcast: { label: "Podcast", icon: "Headphones", accentClass: "accent-podcast", color: "#5D7582" },
  video: { label: "Video", icon: "Play", accentClass: "accent-video", color: "#E8943A" },
  newsletter: { label: "Newsletter", icon: "Mail", accentClass: "accent-newsletter", color: "#203B4C" },
} as const;

export type TemplateType = keyof typeof TEMPLATES;

export const REACTION_CHIPS = {
  helpful: { label: "Helpful", icon: "ThumbsUp", color: "#94B8BF" },
  mustRead: { label: "Must-read", icon: "Star", color: "#EE8D8F" },
  practical: { label: "Practical", icon: "Wrench", color: "#7DAAB4" },
  mindBlown: { label: "Mind-blown", icon: "Lightbulb", color: "#B9AC8D" },
  tooBasic: { label: "Too Basic", icon: "ArrowDown", color: "#E8A87C" },
  tooAdvanced: { label: "Too Advanced", icon: "ArrowUp", color: "#C49BBB" },
} as const;

export type ReactionChipType = keyof typeof REACTION_CHIPS;

export const DEFAULT_DOMAINS = [
  { name: "Development", slug: "development", icon: "Code", color: "#94B8BF" },
  { name: "CSS / UI / UX", slug: "css-ui-ux", icon: "Palette", color: "#EE8D8F" },
  { name: "Testing", slug: "testing", icon: "TestTube", color: "#7DAAB4" },
  { name: "AI / ML", slug: "ai-ml", icon: "Brain", color: "#B9AC8D" },
  { name: "DevOps / Platform", slug: "devops-platform", icon: "Server", color: "#5D7582" },
  { name: "Architecture", slug: "architecture", icon: "Layers", color: "#203B4C" },
  { name: "Accessibility", slug: "accessibility", icon: "Eye", color: "#7DAAB4" },
  { name: "Performance", slug: "performance", icon: "Gauge", color: "#E8943A" },
  { name: "Management", slug: "management", icon: "Users", color: "#163D50" },
] as const;

export const DEFAULT_JOB_FUNCTIONS = [
  "Frontend Developer",
  "Backend Developer",
  "Full-Stack Developer",
  "UX Designer",
  "QA Engineer",
  "DevOps Engineer",
  "Project Manager",
  "Business Analyst",
  "Scrum Master",
  "Data Engineer",
  "Solution Architect",
] as const;

export const BADGES = {
  first_open: { label: "First Steps", description: "Open your first article", icon: "BookOpen" },
  first_full: { label: "Engaged Reader", description: "Complete a full engagement (green ring)", icon: "CheckCircle" },
  first_share: { label: "Champion Sharer", description: "Share your first article", icon: "Share2" },
  streak_7: { label: "Streak Starter", description: "7-day reading streak", icon: "Flame" },
  streak_30: { label: "Streak Master", description: "30-day reading streak", icon: "Flame" },
  streak_100: { label: "Streak Legend", description: "100-day reading streak", icon: "Trophy" },
  all_domains: { label: "Domain Explorer", description: "Read in every domain", icon: "Compass" },
  rate_50: { label: "Feedback Guru", description: "Rate 50 articles", icon: "Star" },
  playlist_starred: { label: "Curator's Pick", description: "Playlist starred by content creator", icon: "Award" },
  read_100: { label: "Bookworm", description: "Open 100 articles", icon: "Library" },
  share_25: { label: "Top Contributor", description: "Share 25 articles", icon: "Share" },
  expert_20: { label: "Expert Seeker", description: "Read 20 expert-level articles", icon: "GraduationCap" },
  beginner_20: { label: "Quick Learner", description: "Read 20 beginner-level articles", icon: "Rocket" },
  all_complexity: { label: "Well Rounded", description: "10+ articles at each complexity level", icon: "Target" },
} as const;

export type BadgeId = keyof typeof BADGES;

export const CHART_COLORS = [
  CLEVR_COLORS.tealBlue,
  CLEVR_COLORS.coralPink,
  CLEVR_COLORS.warmTan,
  CLEVR_COLORS.mediumTeal,
  CLEVR_COLORS.slateBlue,
  CLEVR_COLORS.darkNavy,
  CLEVR_COLORS.coolGray,
  CLEVR_COLORS.deepTeal,
];

export const USER_ROLES = ["employee", "contentCreator", "manager", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ARTICLE_STATUSES = ["draft", "scheduled", "published", "pushed", "archived", "deprecated"] as const;
export type ArticleStatus = (typeof ARTICLE_STATUSES)[number];

/** Valid article status transitions */
export const VALID_STATUS_TRANSITIONS: Record<string, string[]> = {
  draft: ["published", "scheduled"],
  scheduled: ["published", "draft"],
  published: ["pushed", "archived", "deprecated"],
  pushed: ["published", "archived"],
  deprecated: ["published", "archived"],
  archived: ["published"],
};

export const NAV_ITEMS = {
  all: [
    { label: "Home", href: "/dashboard", icon: "Home" },
    { label: "Explore", href: "/explore", icon: "Compass" },
    { label: "Learning Paths", href: "/101s", icon: "GraduationCap" },
    { label: "My Tasks", href: "/my-tasks", icon: "ClipboardCheck" },
    { label: "Bookmarks", href: "/bookmarks", icon: "Bookmark" },
    { label: "Collections", href: "/collections", icon: "FolderOpen" },
    { label: "History", href: "/history", icon: "Clock" },
    { label: "Leaderboard", href: "/leaderboard", icon: "Trophy" },
    { label: "Docs", href: "/docs", icon: "FileText" },
    { label: "Profile", href: "/profile", icon: "User" },
  ],
  contentCreator: [
    { label: "Creator Dashboard", href: "/creator", icon: "PenTool" },
    { label: "Tasks", href: "/creator/tasks", icon: "ClipboardList" },
  ],
  manager: [
    { label: "Team Analytics", href: "/manager/analytics", icon: "BarChart3" },
    { label: "Assignments", href: "/manager/assignments", icon: "ClipboardCheck" },
  ],
  admin: [
    { label: "Admin Panel", href: "/admin", icon: "Settings" },
  ],
} as const;

export const LEARNING_PATH_STATUSES = ["draft", "active", "archived"] as const;
export type LearningPathStatus = (typeof LEARNING_PATH_STATUSES)[number];

export const ASSIGNMENT_STATUSES = ["assigned", "in_progress", "completed", "overdue"] as const;
export type AssignmentStatus = (typeof ASSIGNMENT_STATUSES)[number];

export const TASK_STATUSES = ["reported", "in_progress", "closed"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_TYPES = ["problem", "suggestion", "stale_content", "broken_link"] as const;
export type TaskType = (typeof TASK_TYPES)[number];
