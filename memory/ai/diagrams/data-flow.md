# Data Flow Diagram

## How data moves: client → Convex functions → database → real-time subscriptions → client

## Master Architecture

```mermaid
flowchart TB
    subgraph CLIENT["Browser (Next.js App Router)"]
        direction TB

        subgraph PROVIDERS["Provider Stack (layout.tsx)"]
            ConvexProv["ConvexAuthNextjsProvider<br/>(@convex-dev/auth/nextjs)<br/>Session-based auth"]
        end

        subgraph PAGES["Pages ('use client')"]
            Dashboard & Explore & Articles & Profile
            Bookmarks & Collections & Leaderboard
            Creator & Admin & SharedLink
            LearningPaths & History & CreatorTasks & ManagerAssignments & MyTasks
        end

        subgraph HOOKS["React Hooks"]
            useQuery["useQuery(api.mod.fn, args)<br/>→ reactive subscription<br/>→ auto-reruns on data change<br/>→ 'skip' to disable"]
            useMutation["useMutation(api.mod.fn)<br/>→ async function<br/>→ throws on error"]
            useAction["useAction(api.mod.fn)<br/>→ async function<br/>→ for external API calls"]
            useAuthActions["useAuthActions()<br/>(@convex-dev/auth/react)<br/>→ signIn, signOut"]
        end
    end

    subgraph CONVEX["Convex Server Runtime"]
        direction TB

        subgraph AUTH_LAYER["Auth Layer"]
            AuthTS["auth.ts<br/>convexAuth({ providers: [Google, GitHub, Password] })<br/>exports: auth, signIn, signOut, store, isAuthenticated"]
            AuthConfig["auth.config.ts<br/>Self-referencing CONVEX_SITE_URL"]
            AuthHelpers["authHelpers.ts<br/>getAuthUserId(ctx) → userId<br/>requireAuth/Admin/CC/Manager"]
            AuthCallback["afterUserCreatedOrUpdated callback<br/>Auto-provisions new users:<br/>roles=['employee'], onboardingCompleted=false"]
        end

        subgraph AUTH_TABLES["Convex Auth Tables"]
            AT1[(authAccounts)] & AT2[(authSessions)]
            AT3[(authRefreshTokens)] & AT4[(authVerificationCodes)]
            AT5[(authVerifiers)] & AT6[(authRateLimits)]
        end

        subgraph QUERIES["Queries (reactive, read-only)"]
            Q1["users: getCurrentUser, getAllUsers"]
            Q2["articles: list, getById, search, getByDomain, getPushedByDomain, getNeedsAttention"]
            Q3["interactions: getForArticle, getMyInteractions, listMyInteractions,<br/>getArticleEngagement, getReactionCounts, getArticleFeedback"]
            Q4["bookmarks: list, listWithDomains, isBookmarked"]
            Q5["collections: list, getById"]
            Q6["submissions: listPending, listMy, listReviewed"]
            Q7["tags: list, getByArticle, search"]
            Q8["domains: list, getBySlug, search"]
            Q9["teams: list, getMembers"]
            Q10["jobFunctions: list"]
            Q11["gamification: getUserBadges, getLeaderboard"]
            Q12["notifications: listForUser, getUnreadCount"]
            Q13["feed: getPersonalizedFeed, getDomainSummaries"]
            Q14["analytics: getCreatorAnalytics, getManagerAnalytics, getAdminAnalytics"]
            Q15["newsletters: list, getById"]
            Q16["sharing: getShareLinksForArticle, getMyShareLinks"]
            Q17["files: getMyFiles"]
            Q18["learningPaths: list, getById, getByDomain, getBySlug, getCreatorPaths, search,<br/>getActiveDomainCounts"]
            Q19["learningPathProgress: getProgress, getUserPathSummary, getCompletionStats,<br/>getUserCompletionInfo"]
            Q20["assignments: list, getByUser, getCompletionDashboard,<br/>getUserLpCompletion, listAssignableArticles, listAssignableLearningPaths"]
            Q21["resourceTasks: listByCategory, listByResource, listForReporter, getStats,<br/>getHighSeverityFlags"]
            Q22["subscriptions: getUserSubscriptions, isSubscribed, getSubscribersForTarget"]
            Q23["feedback: list"]
            Q24["bookmarks: getUnreadCount, listWithEngagement, isLearningPathBookmarked, listLearningPathBookmarks"]
            Q25["learningPathProgress: getSocialProofForPath, getSocialProofForArticle"]
            Q26["gamification: getBadgeProgress"]
            Q27["users: getCuratorsForDomain"]
        end

        subgraph MUTATIONS["Mutations (transactional, read/write)"]
            M1["users: updateProfile, completeOnboarding,<br/>updateUserRoles, assignCuratorDomains, assignUserToTeam"]
            M2["articles: create, update, updateStatus, remove, duplicate"]
            M3["interactions: recordClick, toggleLike, setRating,<br/>toggleReaction, recordShare, setTextFeedback,<br/>rateAndCompleteLearningPathItem"]
            M4["bookmarks: toggle"]
            M5["collections: create, update, remove, addArticle,<br/>removeArticle, validate"]
            M6["submissions: submit, approve, reject"]
            M7["tags: create, remove"]
            M8["domains: create, update, remove, seed"]
            M9["teams: create, update, remove"]
            M10["jobFunctions: create, remove, seed"]
            M11["gamification: seedBadges, checkAndAwardBadges,<br/>updateStreak, resetStaleStreaks"]
            M12["notifications: markAsRead, markAllAsRead, delete<br/>(create is internalMutation)"]
            M13["sharing: generateShareLink, resolveShareLink"]
            M14["newsletters: generateDraft, updateDraft, approve, markSent, deleteDraft"]
            M15["scheduling: publishScheduledArticles, checkExpiredArticles"]
            M16["files: storeFileMetadata, deleteFile"]
            M17["seed: seedAll, seedTestUsers, seedNewFeatures"]
            M18["learningPaths: create, update, updateStatus, addItem, removeItem, reorderItems"]
            M19["learningPathProgress: markItemStarted, markItemCompleted,<br/>syncProgressFromReadingHistory, restartPath"]
            M20["assignments: create, updateStatus, checkOverdue, snooze, unsnooze"]
            M21["resourceTasks: report, updateStatus, addResolution"]
            M22["subscriptions: subscribe, unsubscribe"]
            M23["feedback: submit, updateStatus"]
            M24["bookmarks: toggleLearningPath"]
            M25["interactions: toggleMarkAsRead"]
            M26["learningPathProgress: markItemIncomplete, markItemCompletedByArticle"]
            M27["collections: promoteToLearningPath"]
        end

        subgraph ACTIONS["Actions (side effects)"]
            A1["fileActions: generateUploadUrl, generateDownloadUrl<br/>(use node - MinIO client)"]
            A2["articleActions: fetchUrlMetadata<br/>(use node - fetches OG/meta tags from URL)"]
        end

        subgraph CRON["Cron"]
            CronDaily["Daily 00:00 UTC → gamification.resetStaleStreaks"]
            CronHourly["Hourly → scheduling.publishScheduledArticles"]
            CronDailyExpiry["Daily 01:00 UTC → scheduling.checkExpiredArticles"]
        end

        subgraph DB["Database (25 app tables)"]
            T1[(users)] & T2[(articles)] & T3[(articleTags)]
            T4[(userArticleInteractions)] & T5[(domains)] & T6[(tags)]
            T7[(teams)] & T8[(jobFunctions)] & T9[(collections)]
            T10[(collectionArticles)] & T11[(bookmarks)] & T12[(articleSubmissions)]
            T13[(shareLinks)] & T14[(notifications)] & T15[(badges)]
            T16[(userBadges)] & T17[(newsletterDigests)] & T18[(fileMetadata)]
            T19[(learningPaths)] & T20[(learningPathItems)] & T21[(userLearningPathProgress)]
            T22[(assignments)] & T23[(resourceTasks)] & T24[(subscriptions)]
            T25[(feedbackItems)] & T26[(learningPathBookmarks)]
        end
    end

    subgraph EXTERNAL["External"]
        MinIO["MinIO / S3"]
        OAuth["GitHub / Google OAuth"]
    end

    %% Client → Convex
    PAGES --> useQuery & useMutation & useAction
    useAuthActions -->|"signIn/signOut"| AuthTS
    useQuery -->|"WebSocket subscription"| QUERIES
    useMutation -->|"RPC"| MUTATIONS
    useAction -->|"RPC"| ACTIONS

    %% Auth
    ConvexProv -->|"session token"| AuthTS
    AuthTS --> AUTH_TABLES
    AuthTS --> AuthCallback
    AuthCallback -->|"provisions new users"| T1
    AuthHelpers --> QUERIES & MUTATIONS

    %% OAuth
    AuthTS -->|"OAuth flow"| OAuth

    %% Data access
    QUERIES -.->|"read"| DB
    MUTATIONS -->|"read/write"| DB
    ACTIONS -->|"presigned URLs"| MinIO
    CronDaily -->|"triggers"| M11
    CronHourly -->|"triggers"| M15
    CronDailyExpiry -->|"triggers"| M15

    %% Real-time loop
    DB -->|"change notification"| QUERIES
    QUERIES -->|"re-execute"| useQuery
    useQuery -->|"new data → re-render"| PAGES
```

## Real-Time Subscription Flow

```mermaid
sequenceDiagram
    participant Comp as React Component
    participant Hook as useQuery
    participant WS as WebSocket
    participant RT as Convex Runtime
    participant DB as Database

    Note over Comp,DB: === INITIAL SUBSCRIPTION ===
    Comp->>Hook: useQuery(api.articles.list, {status:"published"})
    Hook->>WS: Subscribe with args
    WS->>RT: Register subscription
    RT->>DB: Execute query
    DB-->>RT: Results
    RT-->>WS: Initial data
    WS-->>Hook: Data
    Hook-->>Comp: Render with data

    Note over Comp,DB: === ANOTHER CLIENT WRITES ===
    participant Other as Other Client
    Other->>RT: useMutation(api.articles.updateStatus)(id,"pushed")
    RT->>DB: Write articles table
    DB-->>RT: Committed

    RT->>RT: Detect: articles table changed
    RT->>RT: Find subscriptions reading articles
    RT->>DB: Re-execute affected queries
    DB-->>RT: Updated results
    RT-->>WS: Push new data
    WS-->>Hook: Updated data
    Hook-->>Comp: Re-render automatically

    Note over Comp,DB: No polling needed - instant updates
```

## Mutation with Cascading Writes

```mermaid
sequenceDiagram
    participant UI as Component
    participant Mut as useMutation
    participant RT as Convex Runtime
    participant DB as Database
    participant Subs as Subscriptions

    UI->>UI: User clicks "Like"
    UI->>Mut: toggleLike({ articleId })
    Mut->>RT: RPC: interactions.toggleLike

    RT->>RT: requireAuth(ctx) via getAuthUserId(ctx)
    RT->>DB: Read interaction (by_user_and_article)

    alt Exists
        DB-->>RT: Existing interaction
        RT->>RT: Toggle liked, recalc engagementLevel + readingTimeCredit
        RT->>DB: Patch interaction
    else Not exists
        RT->>DB: Insert interaction (clicked=true, liked=true)
    end

    RT->>DB: Read article (current likeCount)
    RT->>DB: Patch article (likeCount +/- 1, viewCount++)
    DB-->>RT: All writes committed atomically
    RT-->>Mut: Success
    Mut-->>UI: Promise resolves

    Note over Subs: Tables changed: userArticleInteractions, articles
    RT->>Subs: Re-run affected queries
    Note over UI: All subscribed components update:<br/>like count, engagement level,<br/>leaderboard, feed sections
```

## File Upload Data Flow

```mermaid
sequenceDiagram
    participant Browser
    participant FU as file-upload component
    participant Action as fileActions (action, use node)
    participant MinIO as MinIO / S3
    participant Mut as files.ts (mutation)
    participant DB as Database

    Browser->>FU: Select file
    FU->>FU: Validate size <= 100MB, determine fileType

    FU->>Action: useAction(api.fileActions.generateUploadUrl)
    Action->>Action: storageKey = uploads/{fileType}/{userId}/{ts}_{name}
    Action->>MinIO: presignedPutObject(bucket, key, 3600s)
    MinIO-->>Action: Presigned PUT URL
    Action-->>FU: {presignedUrl, storageKey, ...}

    FU->>MinIO: XHR PUT file bytes (with progress tracking)
    MinIO-->>FU: 200 OK

    FU->>Mut: useMutation(api.files.storeFileMetadata)
    Mut->>Mut: requireAuth(ctx) via getAuthUserId(ctx)
    Mut->>DB: Insert fileMetadata
    DB-->>Mut: ID
    Mut-->>FU: Success

    Note over FU: files.getMyFiles subscription updates automatically

    Browser->>FU: Click download
    FU->>Action: useAction(api.fileActions.generateDownloadUrl)
    Action->>MinIO: presignedGetObject(bucket, key)
    MinIO-->>Action: Presigned GET URL
    Action-->>FU: URL
    FU->>Browser: Open URL
```

## Page → Query Subscription Map

```mermaid
flowchart LR
    subgraph PAGES["Pages"]
        P1["Dashboard"]
        P2["Explore"]
        P3["Domain Detail"]
        P4["Article Detail"]
        P5["Profile"]
        P6["Bookmarks"]
        P7["Collections"]
        P8["Leaderboard"]
        P9["Creator"]
        P10["Creator Submissions"]
        P11["Admin"]
        P12["Admin Users"]
        P13["Admin Domains"]
        P14["Shared Link"]
        P15["Creator Analytics"]
        P16["Manager Analytics"]
        P17["Admin Analytics"]
        P18["Admin Teams"]
        P19["Admin Job Functions"]
        P20["Admin Newsletters"]
        P21["101s (Learning Paths)"]
        P22["101s Detail"]
        P23["History"]
        P24["Creator Tasks"]
        P25["Manager Assignments"]
        P26["Admin Feedback"]
        P27["My Tasks"]
    end

    subgraph SUBS["Subscriptions"]
        S1["users.getCurrentUser"]
        S2["feed.getPersonalizedFeed"]
        S3["feed.getDomainSummaries"]
        S4["articles.list"]
        S5["articles.getById"]
        S7["domains.list"]
        S8["domains.getBySlug"]
        S9["tags.getByArticle"]
        S10["interactions.getForArticle"]
        S11["interactions.getReactionCounts"]
        S12["interactions.listMyInteractions"]
        S13["bookmarks.list"]
        S14["collections.list"]
        S15["collections.getById"]
        S16["gamification.getUserBadges"]
        S17["gamification.getLeaderboard"]
        S18["notifications.listForUser"]
        S19["notifications.getUnreadCount"]
        S20["users.getAllUsers"]
        S21["teams.list"]
        S22["jobFunctions.list"]
        S23["submissions.listPending"]
        S24["submissions.listReviewed"]
        S25["analytics.getCreatorAnalytics"]
        S26["analytics.getManagerAnalytics"]
        S27["analytics.getAdminAnalytics"]
        S28["newsletters.list"]
        S29["sharing.resolveShareLink"]
        S30["learningPaths.list"]
        S31["learningPaths.getById"]
        S32["learningPathProgress.getProgress"]
        S33["learningPathProgress.getUserPathSummary"]
        S34["assignments.list"]
        S35["assignments.getByUser"]
        S36["assignments.getCompletionDashboard"]
        S37["resourceTasks.listByCategory"]
        S38["resourceTasks.getStats"]
        S39["resourceTasks.listForReporter"]
        S40["subscriptions.getUserSubscriptions"]
        S41["feedback.list"]
        S42["learningPathProgress.getUserCompletionInfo"]
        S43["learningPathProgress.getSocialProofForPath"]
        S44["learningPaths.getActiveDomainCounts"]
        S45["assignments.listAssignableArticles"]
        S46["assignments.listAssignableLearningPaths"]
        S47["assignments.getUserLpCompletion"]
    end

    P1 --> S1 & S2 & S3 & S33
    P2 --> S4 & S7
    P3 --> S8 & S4
    P4 --> S5 & S9 & S7 & S10 & S11
    P5 --> S1 & S7 & S22 & S12 & S16 & S40
    P6 --> S13
    P7 --> S1 & S14 & S15 & S20
    P8 --> S1 & S7 & S17
    P9 --> S1 & S4 & S7
    P10 --> S1 & S23 & S24 & S7
    P11 --> S1 & S7 & S21 & S22 & S20
    P12 --> S1 & S20 & S21
    P13 --> S1 & S7
    P14 --> S29
    P15 --> S1 & S25
    P16 --> S1 & S26
    P17 --> S1 & S27
    P18 --> S1 & S21
    P19 --> S1 & S22
    P20 --> S1 & S28
    P21 --> S1 & S30 & S7 & S44
    P22 --> S1 & S31 & S32 & S7 & S42 & S43
    P23 --> S1 & S35 & S39 & S12
    P24 --> S1 & S37 & S38
    P25 --> S1 & S34 & S36 & S20 & S7 & S45 & S46 & S47
    P26 --> S1 & S41
    P27 --> S35

    %% Global (always active via Topbar)
    S18 -.->|"NotificationList"| P1
    S19 -.->|"NotificationBell"| P1
```

## Cross-Table Write Cascades

```mermaid
flowchart TD
    subgraph Cascades["Mutations and Their Side Effects"]

        subgraph C1["articles.remove(id)"]
            C1a["DELETE articles[id]"]
            C1b["DELETE all articleTags where articleId=id"]
        end

        subgraph C2["articles.updateStatus(id, 'pushed')"]
            C2a["PATCH articles[id] status='pushed'"]
            C2b["FIND prev pushed in same domain → set 'published'"]
        end

        subgraph C3["interactions.recordClick(articleId)"]
            C3a["UPSERT userArticleInteractions"]
            C3b["articles[articleId].viewCount++"]
        end

        subgraph C4["interactions.toggleLike(articleId)"]
            C4a["UPSERT userArticleInteractions"]
            C4b["articles[articleId].likeCount +/- 1"]
            C4c["articles[articleId].viewCount++ (if auto-click)"]
        end

        subgraph C5["interactions.setRating(articleId, rating)"]
            C5a["UPSERT userArticleInteractions"]
            C5b["RECALC articles[articleId].avgRating, ratingCount"]
        end

        subgraph C6["interactions.recordShare(articleId)"]
            C6a["UPSERT userArticleInteractions (shared=true)"]
            C6b["articles[articleId].shareCount++, viewCount++"]
        end

        subgraph C7["sharing.generateShareLink(articleId)"]
            C7a["INSERT shareLinks"]
            C7b["UPSERT userArticleInteractions (shared=true)"]
            C7c["articles[articleId].shareCount++"]
        end

        subgraph C8["collections.remove(id)"]
            C8a["DELETE all collectionArticles where collectionId=id"]
            C8b["DELETE collections[id]"]
        end

        subgraph C9["tags.remove(id)"]
            C9a["DELETE all articleTags where tagId=id"]
            C9b["DELETE tags[id]"]
        end

        subgraph C10["teams.remove(id)"]
            C10a["PATCH all users where teamId=id → teamId=undefined"]
            C10b["DELETE teams[id]"]
        end

        subgraph C11["gamification.checkAndAwardBadges(userId)"]
            C11a["READ badges, userBadges, interactions, articles, domains"]
            C11b["INSERT userBadges for newly earned"]
        end

        subgraph C12["gamification.resetStaleStreaks() (daily cron)"]
            C12a["FIND users where lastStreakDate < yesterday AND streakCount > 0"]
            C12b["PATCH users streakCount=0"]
        end

        subgraph C13["seed.seedAll()"]
            C13a["domains.seed() → INSERT domains if table empty"]
            C13b["jobFunctions.seed() → INSERT jobFunctions if table empty"]
        end

        subgraph C14["assignments.create(assignedTo, resourceType, resourceId, ...)"]
            C14a["INSERT assignments"]
            C14b["INSERT notifications (for assignee: 'New Assignment')"]
        end

        subgraph C15["assignments.updateStatus(id, 'completed')"]
            C15a["PATCH assignments status='completed', completedAt=now"]
            C15b["INSERT notifications (for manager: 'Assignment Completed')"]
        end

        subgraph C16["learningPathProgress.markItemCompleted(itemId)"]
            C16a["UPSERT userLearningPathProgress status='completed'"]
            C16b["CHECK if all items in path completed"]
            C16c["IF all done: PATCH learningPaths completionCount++"]
        end

        subgraph C17["resourceTasks.report(resourceId, type, description, ...)"]
            C17a["INSERT resourceTasks"]
            C17b["INSERT notifications (for curator: 'New problem report')"]
        end

        subgraph C18["resourceTasks.addResolution(id, resolution)"]
            C18a["PATCH resourceTasks status='closed', resolution, resolvedAt"]
            C18b["INSERT notifications (for reporter: 'Issue resolved')"]
        end

        subgraph C19["assignments.checkOverdue()"]
            C19a["FIND assignments where status IN (assigned, in_progress) AND dueDate < now"]
            C19b["PATCH assignments status='overdue'"]
            C19c["CLEAR snoozedUntil on expired snoozes"]
        end

        subgraph C20["learningPaths.addItem / removeItem / reorderItems (active path)"]
            C20a["INSERT/DELETE/REORDER learningPathItems"]
            C20b["PATCH learningPaths version++ , previousVersionSnapshot"]
            C20c["INSERT notifications for users who completed the path"]
            C20d["removeItem: DELETE userLearningPathProgress for removed item"]
        end

        subgraph C21["assignments.snooze(id, snoozeDurationMs)"]
            C21a["PATCH assignments snoozedUntil = now + duration"]
        end

        subgraph C22["learningPathProgress.restartPath(pathId)"]
            C22a["DELETE all userLearningPathProgress for user+path"]
            C22b["IF was fully completed: PATCH learningPaths completionCount--"]
        end

        subgraph C23["learningPathProgress.syncProgressFromReadingHistory(pathId)"]
            C23a["READ userArticleInteractions for each LP item article"]
            C23b["INSERT userLearningPathProgress (autoCompleted=true)"]
            C23c["IF all now completed: PATCH learningPaths completionCount++"]
        end
    end
```

## Assignment Status State Machine

```mermaid
stateDiagram-v2
    [*] --> assigned
    assigned --> in_progress: Start
    assigned --> completed: Direct completion (with engagement gate)
    assigned --> ignored: Ignore
    in_progress --> completed: Mark Done (with engagement gate)
    in_progress --> assigned: Undo Start
    in_progress --> ignored: Ignore
    overdue --> completed: Mark Done (with engagement gate)
    overdue --> in_progress: Start
    overdue --> ignored: Ignore
    ignored --> assigned: Restore

    note right of overdue: Set by cron when dueDate < now
    note right of ignored: Hidden from active list
```

## Resource Task Status State Machine

```mermaid
stateDiagram-v2
    [*] --> reported
    reported --> in_progress: Start Work
    reported --> closed: Add Resolution
    in_progress --> closed: Add Resolution
    in_progress --> reported: Revert to Reported
```
