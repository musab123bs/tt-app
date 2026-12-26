export type AchievementMetric =
  | "wins"
  | "matches"
  | "streak"
  | "points"
  | "tournaments"
  | "following"
  | "followers";

export type AchievementCategory = "MATCHES" | "WINS" | "STREAK" | "POINTS" | "TOURNAMENT" | "SOCIAL";

export type AchievementDefinition = {
  code: string;
  name: string;
  description: string;
  category: AchievementCategory;
  metric: AchievementMetric;
  targetValue: number;
  sortOrder: number;
};

export type AchievementStats = {
  wins: number;
  matches: number;
  streak: number;
  points: number;
  tournaments: number;
  following: number;
  followers: number;
};

/**
 * The achievement catalogue. Every entry is derived from real match,
 * tournament or social records — nothing is stored as a manual claim.
 */
export const ACHIEVEMENT_DEFINITIONS: readonly AchievementDefinition[] = [
  {
    code: "FIRST_WIN",
    name: "First win",
    description: "Complete a match and win it.",
    category: "WINS",
    metric: "wins",
    targetValue: 1,
    sortOrder: 10,
  },
  {
    code: "TEN_WINS",
    name: "Ten wins",
    description: "Win ten matches.",
    category: "WINS",
    metric: "wins",
    targetValue: 10,
    sortOrder: 20,
  },
  {
    code: "FIFTY_WINS",
    name: "Fifty wins",
    description: "Win fifty matches.",
    category: "WINS",
    metric: "wins",
    targetValue: 50,
    sortOrder: 30,
  },
  {
    code: "HUNDRED_MATCHES",
    name: "Century of matches",
    description: "Complete one hundred matches.",
    category: "MATCHES",
    metric: "matches",
    targetValue: 100,
    sortOrder: 40,
  },
  {
    code: "FIVE_WIN_STREAK",
    name: "On a tear",
    description: "Win five matches in a row.",
    category: "STREAK",
    metric: "streak",
    targetValue: 5,
    sortOrder: 50,
  },
  {
    code: "DOUBLE_DIGITS",
    name: "Double digits",
    description: "Score ten points in a single game.",
    category: "POINTS",
    metric: "points",
    targetValue: 10,
    sortOrder: 60,
  },
  {
    code: "TOURNAMENT_CHAMPION",
    name: "Champion",
    description: "Win a tournament.",
    category: "TOURNAMENT",
    metric: "tournaments",
    targetValue: 1,
    sortOrder: 70,
  },
  {
    code: "SOCIAL_STARTER",
    name: "Social starter",
    description: "Follow five players.",
    category: "SOCIAL",
    metric: "following",
    targetValue: 5,
    sortOrder: 80,
  },
  {
    code: "WELL_CONNECTED",
    name: "Well connected",
    description: "Receive ten followers.",
    category: "SOCIAL",
    metric: "followers",
    targetValue: 10,
    sortOrder: 90,
  },
];

export function getAchievementDefinition(code: string): AchievementDefinition | undefined {
  return ACHIEVEMENT_DEFINITIONS.find((definition) => definition.code === code);
}

export function metricValue(stats: AchievementStats, metric: AchievementMetric): number {
  return stats[metric];
}

/**
 * Progress is capped at the target so a player with fifty wins shows a
 * completed milestone rather than an ever growing number.
 */
export function achievementProgress(
  definition: AchievementDefinition,
  stats: AchievementStats,
): { progress: number; unlocked: boolean } {
  const value = metricValue(stats, definition.metric);
  const progress = Math.max(0, Math.min(value, definition.targetValue));
  return { progress, unlocked: value >= definition.targetValue };
}
