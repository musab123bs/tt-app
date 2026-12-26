
# PHASE 8: NOTIFICATIONS, SOCIAL GRAPH & PLAYER ENGAGEMENT

## Project Context

We are developing a Table Tennis Player Records & Statistics Platform.

Existing technology:
- Next.js
- TypeScript (if configured)
- Existing headless database
- Existing authentication system
- Existing player profiles
- Existing match management and live scoring
- Existing player statistics and analytics
- Existing tournament management
- Existing Super Admin panel and platform management (Phase 7)

IMPORTANT:
First inspect the entire existing project architecture and implementations from Phases 1–7.

Reuse existing database models, APIs, services, components, authentication, scoring engine and analytics.

Do not recreate existing features.
Do not break existing player, match, scoring, statistics, tournament or admin functionality.

---

## 1. In-App Notification Center

Implement a real, user-facing notification system built on the existing `Notification` model.

Requirements:
- Every authenticated user has a notification inbox.
- The inbox lists notifications newest first with pagination.
- Each notification shows a type, title, body, optional link and relative time.
- Unread notifications are visually distinct.
- Users can mark a single notification as read and mark all as read.
- Unread count is shown in the top navigation without a full page reload.
- Notifications always belong to a single user. Admin-only broadcast notifications from Phase 7 must not leak into player inboxes.

API:
- `GET /api/notifications` — list with `page` and `onlyUnread` support.
- `POST /api/notifications/[notificationId]/read` — mark one read.
- `POST /api/notifications/read-all` — mark every unread notification read.
- `GET /api/notifications/unread-count` — unread count only.

UI:
- Notification bell in the top navigation with an unread badge.
- `/notifications` page with unread/all filters, mark read actions and empty states.

---

## 2. Notification Preferences

Users choose which events reach their inbox.

Requirements:
- Preferences are stored per user and default to "everything enabled".
- Supported categories: `MATCH`, `TOURNAMENT`, `CHALLENGE`, `FOLLOW`, `ACHIEVEMENT`, `ANNOUNCEMENT`, `MODERATION`, `REPORT`.
- Disabling a category prevents new notifications of that category from being created for that user.
- Moderation and report notifications cannot be disabled, because a player must always be informed about actions taken against them.
- Preferences are edited on the profile screen and saved through the API.

API:
- `GET /api/notifications/preferences`
- `PUT /api/notifications/preferences`

---

## 3. Event-Driven Notification Generation

Notifications are produced from real platform events, never from manual input.

- A match is completed → both players receive a result notification.
- A match is created for a player → the opponent receives a match invitation notification.
- A tournament a player registered for changes status → the player is notified.
- A report the player submitted changes status → the player is notified.
- A report the player submitted is resolved against them → a moderation notification is sent.
- A player follows another player → the followed player is notified.
- A challenge is sent → the challenged player is notified.
- A challenge is accepted or declined → the challenger is notified.
- An achievement is unlocked → the player is notified.
- A Super Admin publishes an announcement → every active player receives it, respecting preferences.
- Users who are suspended, restricted or deleted never receive notifications.

Every notification respects the recipient's preferences unless the notification is mandatory.

---

## 4. Super Admin Announcements

Super Admins broadcast platform announcements.

Requirements:
- A Super Admin can create an announcement with a title, body and optional expiry date.
- Announcements are delivered as in-app notifications to every active player.
- Announcements are recorded in the audit log.
- Players can see published announcements in a dedicated `/announcements` page.
- Expired announcements are hidden from the announcements page but remain in the audit trail.

API:
- `GET /api/admin/announcements` — list announcements (Super Admin only).
- `POST /api/admin/announcements` — publish an announcement (Super Admin only).
- `GET /api/announcements` — published announcements for players.

---

## 5. Follow Graph

Players can follow each other.

Requirements:
- A player can follow another player; following yourself is not allowed.
- Duplicate follows are rejected.
- Unfollowing removes the edge and is idempotent.
- A follow notifies the followed player once.
- Player profiles show follower and following counts and lists.
- The follow button reflects the current relationship and updates without a page reload.
- Suspended, restricted and deleted users cannot follow or be followed.

API:
- `POST /api/follows` — follow a player.
- `DELETE /api/follows` — unfollow a player.
- `GET /api/follows` — relationship status, follower and following lists for the signed-in player.

---

## 6. Activity Feed

A feed of activity from the players a user follows.

Requirements:
- The feed lists completed and scheduled matches involving followed players, newest first.
- The feed supports pagination and an optional player filter.
- Each entry shows the players, the result and a link to the match.
- Users without follows see a helpful empty state.

API:
- `GET /api/feed` — paginated activity feed.

UI:
- `/feed` page reachable from the top navigation.

---

## 7. Match Challenges

Players can challenge each other to a match.

Requirements:
- A player can send a challenge to another player with an optional message.
- A player cannot challenge themselves and cannot send a duplicate pending challenge.
- The challenged player can accept or decline a pending challenge.
- Accepting a challenge creates a real scheduled match with both players, using the existing match creation service and rules.
- Declining records the decision and notifies the challenger.
- A challenge can be cancelled by the challenger while it is pending.
- Challenges are listed as incoming and outgoing with their status.
- Suspended, restricted and deleted users can neither send nor answer challenges.

API:
- `GET /api/challenges` — incoming and outgoing challenges.
- `POST /api/challenges` — send a challenge.
- `POST /api/challenges/[challengeId]` — accept, decline or cancel.

UI:
- `/challenges` page with incoming and outgoing sections.
- "Challenge" action on the player profile page.

---

## 8. Achievements & Milestones

Players unlock achievements based on their real match statistics.

Required achievements:
- First win — complete a match and win it.
- Ten wins — win ten matches.
- Fifty wins — win fifty matches.
- Hundred matches played — complete one hundred matches.
- Unbeaten streak of five — win five matches in a row.
- Double digits — score ten points in a single game.
- Tournament champion — win a tournament.
- Social starter — follow five players.
- Well connected — receive ten followers.

Requirements:
- Achievements are evaluated from real match, tournament and social records.
- Unlocking an achievement is recorded once per player and never duplicated.
- The player sees progress towards the next milestone.
- The achievements page lists every achievement, with locked and unlocked states.
- Unlocking notifies the player.

API:
- `GET /api/achievements` — all achievements with the player's unlock state and progress.

UI:
- `/achievements` page.

---

## 9. Database Design

Add the following models and fields.

`Notification` (extend the existing model):
- `actorId String?` — the user that triggered the notification.
- `category String` — one of the preference categories.
- `metadata Json?` — non-sensitive structured context.
- Index on `userId, category, createdAt`.

`Follow`:
- `followerId`, `followingId`, `createdAt`.
- Unique index on `followerId, followingId`.

`MatchChallenge`:
- `inviterId`, `inviteeId`, `status`, `message`, `matchId`, `respondedAt`, `createdAt`.
- Status values: `PENDING`, `ACCEPTED`, `DECLINED`, `CANCELLED`.
- Unique index preventing more than one pending challenge per ordered pair.

`Achievement`:
- `code` (unique), `name`, `description`, `category`, `targetValue`, `sortOrder`.

`UserAchievement`:
- `userId`, `achievementId`, `unlockedAt`, `progress`.
- Unique index on `userId, achievementId`.

`NotificationPreference`:
- `userId` (unique), `categories Json`, `updatedAt`.

`Announcement`:
- `title`, `body`, `createdById`, `publishedAt`, `expiresAt`.

Existing enums are extended with the new notification categories and challenge statuses.

---

## 10. Authorization & Security

- Every Phase 8 API resolves the session server-side and rejects anonymous callers.
- Users may only read, update or delete their own notifications and preferences.
- A user may only accept, decline or cancel their own challenges.
- A user may only follow, unfollow and view relationships for themselves.
- Only Super Admins can publish announcements.
- Announcement creation is audited.
- Notification bodies never contain secrets, session tokens or admin notes.
- Suspended, restricted and deleted users are blocked from Phase 8 write operations.

---

## 11. UI/UX Requirements

- Follow the existing visual language: rounded cards, soft borders, blue accent `#0B82FF`.
- Every new page has loading, empty and error states.
- Destructive or irreversible actions ask for confirmation and state the consequence.
- The notification badge updates without a full page reload.
- Mobile layouts remain usable; the inbox and feed stack on small screens.

---

## 12. Testing & Validation

- Pure rule modules (notification preferences, follow rules, challenge transitions, achievement evaluation) are implemented as dependency-free modules with unit tests.
- Tests cover: preference defaults and mandatory categories, self-follow and duplicate follow rejection, challenge transition legality, achievement unlocking idempotency and progress calculation.
- Run TypeScript, ESLint, unit tests and the production build.
- Verify Phases 1–7 still work, including the admin panel and audit log.

---

## 13. Final Verification

After implementation:

1. Run database migrations.
2. Run TypeScript checks.
3. Run ESLint.
4. Run relevant automated tests.
5. Run the production build.
6. Fix all issues introduced by this phase.
7. Verify Phases 1–7 still work.
8. Verify authorization from both frontend and backend.

Do not use dummy data for real platform functionality.

Do not silently ignore errors.

---

## Expected Final Report

Provide:

1. Features implemented.
2. Pages and components created.
3. API routes created or modified.
4. Database models and migrations.
5. Authorization changes.
6. Tests performed and results.
7. Remaining bugs or limitations.
8. Manual setup instructions.

IMPORTANT:
Complete Phase 8 without breaking existing functionality from Phases 1–7.
