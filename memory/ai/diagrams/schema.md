# Schema ER Diagram

## All Tables and Relationships in convex/schema.ts (25 app tables + Convex Auth tables)

```mermaid
erDiagram
    users {
        Id _id PK
        string name "optional"
        string email "optional, index: by_email"
        number emailVerificationTime "optional (Convex Auth)"
        string image "optional (Convex Auth)"
        boolean isAnonymous "optional (Convex Auth)"
        string avatarUrl "optional"
        string_array roles "employee|contentCreator|manager|admin"
        Id teamId FK "optional, index: by_team"
        Id_array jobFunctionIds FK "optional"
        Id_array interestDomainIds FK "optional"
        Id_array curatorDomainIds FK "optional"
        string preferredDifficulty "optional: beginner|intermediate|expert"
        array domainDifficulties "optional, [{domainId, difficulty}]"
        boolean onboardingCompleted "optional"
        number streakCount "optional"
        string lastStreakDate "optional, YYYY-MM-DD"
        string emailDigestFrequency "optional: daily|weekly|none"
        number createdAt "optional"
        number updatedAt "optional"
    }

    authAccounts {
        Id _id PK
        Id userId FK "references users._id"
        string provider "github|google|password"
        string providerAccountId "unique per provider"
        string secret "optional, hashed password"
    }

    authSessions {
        Id _id PK
        Id userId FK "references users._id"
        string sessionToken "unique"
        number expirationTime
    }

    authRefreshTokens {
        Id _id PK
        Id sessionId FK "references authSessions._id"
        string refreshToken "unique"
        number expirationTime
    }

    authVerificationCodes {
        Id _id PK
        string code
        string email "optional"
        number expirationTime
        boolean used
    }

    authVerifiers {
        Id _id PK
        string sessionId "optional"
        string signature "optional"
    }

    authRateLimits {
        Id _id PK
        string key
        number count
        number lastAttempt
    }

    articles {
        Id _id PK
        string title "searchIndex: search_articles"
        string url
        string description "optional"
        string curatorNote "optional"
        Id domainId FK "index: by_domain, by_domain_and_status"
        string difficulty "beginner|intermediate|expert"
        string templateType "tutorial|quickTip|deepDive|toolReview|externalLink|video|blog|newsletter|article|podcast"
        boolean isInternal "optional"
        array targetRoles "optional, [{jobFunctionId, relevanceScore(1-5)}]"
        string coverImage "optional"
        number estimatedReadTime "minutes"
        string status "draft|scheduled|published|pushed|archived|deprecated"
        number scheduledFor "optional, timestamp"
        number expiryDate "optional, timestamp"
        Id createdBy FK "index: by_created_by"
        Id submittedBy FK "optional"
        number viewCount "optional, denormalized"
        number likeCount "optional, denormalized"
        number avgRating "optional, denormalized"
        number ratingCount "optional, denormalized"
        number shareCount "optional, denormalized"
        number createdAt
        number updatedAt
    }

    articleTags {
        Id _id PK
        Id articleId FK "index: by_article"
        Id tagId FK "index: by_tag"
    }

    userArticleInteractions {
        Id _id PK
        Id userId FK "index: by_user, by_user_and_article, by_user_and_engagement"
        Id articleId FK "index: by_article, by_user_and_article"
        boolean clicked "optional"
        number clickedAt "optional"
        boolean liked "optional"
        number rating "optional, 1-5"
        string_array reactions "optional"
        boolean shared "optional"
        string engagementLevel "none|clicked|partial|full"
        number readingTimeCredit "optional, minutes"
        string textFeedback "optional"
        boolean markedAsRead "optional"
        number createdAt
        number updatedAt
    }

    domains {
        Id _id PK
        string name
        string slug UK "index: by_slug"
        string icon "optional"
        string color "optional"
        string description "optional"
        boolean isActive "optional"
        number createdAt
        number updatedAt "optional"
    }

    tags {
        Id _id PK
        string name "index: by_name"
        string slug UK "index: by_slug"
        Id createdBy FK "optional"
        number createdAt
    }

    teams {
        Id _id PK
        string name "index: by_name"
        Id_array managerIds FK
        number createdAt
        number updatedAt "optional"
    }

    jobFunctions {
        Id _id PK
        string name "index: by_name"
        number createdAt
    }

    collections {
        Id _id PK
        string name
        string description "optional"
        Id createdBy FK "index: by_created_by"
        string visibility "private|public|validated; index: by_visibility"
        Id validatedBy FK "optional"
        number createdAt
        number updatedAt
    }

    collectionArticles {
        Id _id PK
        Id collectionId FK "index: by_collection"
        Id articleId FK "index: by_article"
        number order
        number addedAt
    }

    bookmarks {
        Id _id PK
        Id userId FK "index: by_user, by_user_and_article"
        Id articleId FK "index: by_user_and_article"
        number createdAt
    }

    articleSubmissions {
        Id _id PK
        string url
        string note "optional"
        Id suggestedDomainId FK "optional"
        Id submittedBy FK "index: by_submitted_by"
        string status "pending|approved|rejected; index: by_status"
        Id reviewedBy FK "optional"
        string reviewNote "optional"
        Id articleId FK "optional, set on approval"
        number createdAt
        number updatedAt
    }

    shareLinks {
        Id _id PK
        Id articleId FK "index: by_article"
        Id sharedBy FK "index: by_shared_by"
        string token UK "index: by_token"
        number clickCount "optional"
        number createdAt
    }

    notifications {
        Id _id PK
        Id userId FK "index: by_user, by_user_and_read"
        string type
        string title
        string message "optional"
        string linkTo "optional"
        string relatedId "optional"
        boolean isRead "index: by_user_and_read"
        number createdAt
    }

    badges {
        Id _id PK
        string badgeId UK "index: by_badge_id"
        string label
        string description
        string icon
        string criteria "optional"
        number createdAt
    }

    userBadges {
        Id _id PK
        Id userId FK "index: by_user, by_user_and_badge"
        Id badgeId FK "index: by_user_and_badge"
        number earnedAt
    }

    newsletterDigests {
        Id _id PK
        number periodStart
        number periodEnd
        string subject
        string htmlContent
        string status "draft|approved|sent; index: by_status"
        number sentAt "optional"
        Id createdBy FK "optional"
        number createdAt
    }

    fileMetadata {
        Id _id PK
        string fileName
        string storageKey
        string mimeType
        number size
        string fileType "audio|document|image; index: by_file_type"
        Id createdBy FK "index: by_created_by"
        number createdAt
    }

    learningPaths {
        Id _id PK
        string name
        string slug UK "index: by_slug"
        string description "optional"
        Id domainId FK "index: by_domain"
        array targetRoles "optional, [{jobFunctionId, relevanceScore(1-5)}]"
        string status "draft|active|archived; index: by_status"
        number estimatedDuration "optional, minutes"
        string coverImage "optional"
        number completionCount "optional, denormalized"
        number lastRefreshDate "optional, timestamp"
        number version "optional, defaults to 1"
        string previousVersionSnapshot "optional, JSON of previous items"
        Id createdBy FK "index: by_created_by"
        number createdAt
        number updatedAt
    }

    learningPathItems {
        Id _id PK
        Id pathId FK "index: by_path"
        Id articleId FK "index: by_article"
        number order
        string notes "optional"
        number estimatedTime "optional, minutes"
    }

    userLearningPathProgress {
        Id _id PK
        Id userId FK "index: by_user, by_user_and_path, by_user_and_item"
        Id pathId FK "index: by_path, by_user_and_path"
        Id itemId FK "index: by_user_and_item"
        string status "not_started|in_progress|completed"
        number startedAt "optional"
        number completedAt "optional"
        boolean autoCompleted "optional, true if synced from reading history"
        number completedOnVersion "optional, LP version at completion time"
    }

    assignments {
        Id _id PK
        Id assignedBy FK "index: by_assigned_by"
        Id assignedTo FK "index: by_assigned_to"
        string resourceType "article|learningPath"
        string resourceId "ID of article or learning path"
        number dueDate "optional, timestamp"
        string status "assigned|in_progress|completed|overdue|ignored; index: by_status"
        number completedAt "optional"
        string notes "optional"
        number snoozedUntil "optional, timestamp when snooze expires"
        number createdAt
        number updatedAt
    }

    resourceTasks {
        Id _id PK
        string type "problem|suggestion|stale_content|broken_link"
        Id resourceId FK "index: by_resource"
        Id reportedBy FK "index: by_reported_by"
        Id categoryId FK "optional, index: by_category"
        string description
        string severity "optional: low|medium|high"
        string status "reported|in_progress|closed; index: by_status"
        Id assignedTo FK "optional"
        string resolution "optional"
        number resolvedAt "optional"
        number createdAt
        number updatedAt
    }

    subscriptions {
        Id _id PK
        Id userId FK "index: by_user"
        string targetType "domain|learningPath"
        string targetId "index: by_target(targetType,targetId)"
        string_array channels "inApp|email"
        number createdAt
    }

    feedbackItems {
        Id _id PK
        Id userId FK "index: by_user"
        string category "bug|suggestion|question"
        string description
        string page "optional, URL path"
        string status "new|reviewed|resolved; index: by_status"
        number createdAt
    }

    learningPathBookmarks {
        Id _id PK
        Id userId FK "index: by_user, by_user_and_path"
        Id learningPathId FK "index: by_user_and_path"
        number createdAt
    }

    %% === Convex Auth Relationships ===

    users ||--o{ authAccounts : "userId"
    users ||--o{ authSessions : "userId"
    authSessions ||--o{ authRefreshTokens : "sessionId"

    %% === App Relationships (original 17 tables) ===

    users ||--o{ articles : "createdBy"
    users ||--o{ userArticleInteractions : "userId"
    users ||--o{ bookmarks : "userId"
    users ||--o{ collections : "createdBy"
    users ||--o{ userBadges : "userId"
    users ||--o{ notifications : "userId"
    users ||--o{ shareLinks : "sharedBy"
    users ||--o{ fileMetadata : "createdBy"
    users ||--o{ articleSubmissions : "submittedBy"
    users ||--o{ newsletterDigests : "createdBy"
    users }o--o| teams : "teamId"

    articles ||--o{ userArticleInteractions : "articleId"
    articles ||--o{ articleTags : "articleId"
    articles ||--o{ collectionArticles : "articleId"
    articles ||--o{ bookmarks : "articleId"
    articles ||--o{ shareLinks : "articleId"
    articles }o--|| domains : "domainId"

    tags ||--o{ articleTags : "tagId"

    collections ||--o{ collectionArticles : "collectionId"
    collections }o--o| users : "validatedBy"

    badges ||--o{ userBadges : "badgeId"

    articleSubmissions }o--o| domains : "suggestedDomainId"
    articleSubmissions }o--o| users : "reviewedBy"
    articleSubmissions }o--o| articles : "articleId"

    teams }o--o{ users : "managerIds (array ref)"
    users }o--o{ jobFunctions : "jobFunctionIds (array ref)"
    users }o--o{ domains : "interestDomainIds (array ref)"

    %% === Relationships (6 new tables) ===

    users ||--o{ learningPaths : "createdBy"
    domains ||--o{ learningPaths : "domainId"
    learningPaths ||--o{ learningPathItems : "pathId"
    articles ||--o{ learningPathItems : "articleId"

    users ||--o{ userLearningPathProgress : "userId"
    learningPaths ||--o{ userLearningPathProgress : "pathId"
    learningPathItems ||--o{ userLearningPathProgress : "itemId"

    users ||--o{ assignments : "assignedBy"
    users ||--o{ assignments : "assignedTo"

    users ||--o{ resourceTasks : "reportedBy"
    users ||--o{ resourceTasks : "assignedTo"
    domains ||--o{ resourceTasks : "categoryId"

    users ||--o{ subscriptions : "userId"

    %% === Relationships (2 new tables) ===

    users ||--o{ feedbackItems : "userId"
    users ||--o{ learningPathBookmarks : "userId"
    learningPaths ||--o{ learningPathBookmarks : "learningPathId"
```

## Index Summary

| Table | Index Name | Fields | Type |
|-------|-----------|--------|------|
| users | by_email | email | lookup |
| users | by_team | teamId | lookup |
| articles | by_domain | domainId | lookup |
| articles | by_status | status | lookup |
| articles | by_created_by | createdBy | lookup |
| articles | by_domain_and_status | domainId, status | compound |
| articles | search_articles | title (search), domainId+status+difficulty (filter) | full-text search |
| articleTags | by_article | articleId | lookup |
| articleTags | by_tag | tagId | lookup |
| userArticleInteractions | by_user | userId | lookup |
| userArticleInteractions | by_article | articleId | lookup |
| userArticleInteractions | by_user_and_article | userId, articleId | compound |
| userArticleInteractions | by_user_and_engagement | userId, engagementLevel | compound |
| domains | by_slug | slug | unique |
| tags | by_slug | slug | unique |
| tags | by_name | name | lookup |
| teams | by_name | name | lookup |
| jobFunctions | by_name | name | lookup |
| collections | by_created_by | createdBy | lookup |
| collections | by_visibility | visibility | lookup |
| collectionArticles | by_collection | collectionId | lookup |
| collectionArticles | by_article | articleId | lookup |
| bookmarks | by_user | userId | lookup |
| bookmarks | by_user_and_article | userId, articleId | compound |
| articleSubmissions | by_status | status | lookup |
| articleSubmissions | by_submitted_by | submittedBy | lookup |
| shareLinks | by_token | token | unique |
| shareLinks | by_article | articleId | lookup |
| shareLinks | by_shared_by | sharedBy | lookup |
| notifications | by_user | userId | lookup |
| notifications | by_user_and_read | userId, isRead | compound |
| badges | by_badge_id | badgeId | unique |
| userBadges | by_user | userId | lookup |
| userBadges | by_user_and_badge | userId, badgeId | compound |
| newsletterDigests | by_status | status | lookup |
| fileMetadata | by_created_by | createdBy | lookup |
| fileMetadata | by_file_type | fileType | lookup |
| learningPaths | by_slug | slug | unique |
| learningPaths | by_domain | domainId | lookup |
| learningPaths | by_status | status | lookup |
| learningPaths | by_created_by | createdBy | lookup |
| learningPathItems | by_path | pathId | lookup |
| learningPathItems | by_article | articleId | lookup |
| userLearningPathProgress | by_user | userId | lookup |
| userLearningPathProgress | by_path | pathId | lookup |
| userLearningPathProgress | by_user_and_path | userId, pathId | compound |
| userLearningPathProgress | by_user_and_item | userId, itemId | compound |
| assignments | by_assigned_by | assignedBy | lookup |
| assignments | by_assigned_to | assignedTo | lookup |
| assignments | by_status | status | lookup |
| resourceTasks | by_resource | resourceId | lookup |
| resourceTasks | by_reported_by | reportedBy | lookup |
| resourceTasks | by_category | categoryId | lookup |
| resourceTasks | by_status | status | lookup |
| subscriptions | by_user | userId | lookup |
| subscriptions | by_target | targetType, targetId | compound |
| feedbackItems | by_user | userId | lookup |
| feedbackItems | by_status | status | lookup |
| learningPathBookmarks | by_user | userId | lookup |
| learningPathBookmarks | by_user_and_path | userId, learningPathId | compound |

Note: Convex Auth tables (`authAccounts`, `authSessions`, `authRefreshTokens`, `authVerificationCodes`, `authVerifiers`, `authRateLimits`) have their own internal indexes managed by the `@convex-dev/auth` library.
