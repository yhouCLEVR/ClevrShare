# Convex Functions Diagram

## All queries, mutations, and actions with table access and cross-function calls

```mermaid
flowchart TB
    subgraph AUTH_SETUP["auth.ts - Convex Auth Setup"]
        convexAuth["convexAuth({<br/>providers: [Google, GitHub, Password]<br/>})"]
        authExports["exports: auth, signIn, signOut,<br/>store, isAuthenticated"]
        afterCallback["afterUserCreatedOrUpdated callback<br/>→ provisions new users<br/>→ auto-assigns test roles"]
    end

    subgraph AUTH["authHelpers.ts - Auth Guards"]
        getAuthUserId["getAuthUserId(ctx) → userId"]
        getCurrentUserGuard["getCurrentUser(ctx)"]
        hasRole["hasRole(ctx, role)"]
        isAdmin["isAdmin(ctx)"]
        isContentCreator["isContentCreator(ctx)"]
        isManager["isManager(ctx)"]
        requireAuth["requireAuth(ctx)"]
        requireAdmin["requireAdmin(ctx)"]
        requireContentCreator["requireContentCreator(ctx)"]
        requireManager["requireManager(ctx)"]
    end

    subgraph ASSERT_DOMAIN["articles.ts / learningPaths.ts - Domain Access"]
        assertDomainAccess["assertDomainAccess(user, domainId)<br/>Checks user.curatorDomainIds<br/>(admins bypass)"]
    end

    subgraph USERS["users.ts"]
        direction TB
        users_getCurrentUser["query: getCurrentUser()"]
        users_getAllUsers["query: getAllUsers()"]
        users_updateProfile["mutation: updateProfile()"]
        users_completeOnboarding["mutation: completeOnboarding()"]
        users_updateUserRoles["mutation: updateUserRoles()"]
        users_assignCuratorDomains["mutation: assignCuratorDomains()"]
        users_assignUserToTeam["mutation: assignUserToTeam()"]
        users_getCuratorsForDomain["query: getCuratorsForDomain(domainId)"]
    end

    subgraph ARTICLES["articles.ts"]
        direction TB
        articles_list["query: list(domainId?, status?, difficulty?, limit?)"]
        articles_getById["query: getById(articleId)"]
        articles_search["query: search(searchText, domainId?, status?, difficulty?)"]
        articles_getByDomain["query: getByDomain(domainId, status?)"]
        articles_getPushedByDomain["query: getPushedByDomain(domainId)"]
        articles_getNeedsAttention["query: getNeedsAttention(domainId?)"]
        articles_create["mutation: create(title, url, ...)<br/>calls validateFieldLimits()"]
        articles_update["mutation: update(id, ...)<br/>calls validateFieldLimits()"]
        articles_updateStatus["mutation: updateStatus(id, newStatus)"]
        articles_remove["mutation: remove(id)"]
        articles_duplicate["mutation: duplicate(id)"]
        articles_validateFieldLimits["internal helper: validateFieldLimits(title?, description?, curatorNote?)<br/>enforces char limits: title≤150, desc≤500, note≤300"]
    end

    subgraph ARTICLEACTIONS["articleActions.ts (use node)"]
        aa_fetchUrlMetadata["action: fetchUrlMetadata(url)<br/>→ {success, title, description, image, error}"]
    end

    subgraph INTERACTIONS["interactions.ts"]
        direction TB
        interactions_getForArticle["query: getForArticle(articleId)"]
        interactions_getMyInteractions["query: getMyInteractions(articleIds[])"]
        interactions_listMyInteractions["query: listMyInteractions()"]
        interactions_getArticleEngagement["query: getArticleEngagement(articleId)"]
        interactions_getReactionCounts["query: getReactionCounts(articleId)"]
        interactions_getArticleFeedback["query: getArticleFeedback(articleId)"]
        interactions_recordClick["mutation: recordClick(articleId)"]
        interactions_toggleLike["mutation: toggleLike(articleId)"]
        interactions_setRating["mutation: setRating(articleId, rating)"]
        interactions_toggleReaction["mutation: toggleReaction(articleId, reaction)"]
        interactions_recordShare["mutation: recordShare(articleId)"]
        interactions_setTextFeedback["mutation: setTextFeedback(articleId, feedback)"]
        interactions_toggleMarkAsRead["mutation: toggleMarkAsRead(articleId)"]
        interactions_rateAndComplete["mutation: rateAndCompleteLearningPathItem(articleId, rating, pathId, itemId)"]
    end

    subgraph BOOKMARKS["bookmarks.ts"]
        bookmarks_toggle["mutation: toggle(articleId)"]
        bookmarks_list["query: list()"]
        bookmarks_listWithDomains["query: listWithDomains()"]
        bookmarks_isBookmarked["query: isBookmarked(articleId)"]
        bookmarks_getMyBookmarkedIds["query: getMyBookmarkedIds()"]
        bookmarks_getUnreadCount["query: getUnreadCount()"]
        bookmarks_listWithEngagement["query: listWithEngagement()"]
        bookmarks_toggleLearningPath["mutation: toggleLearningPath(learningPathId)"]
        bookmarks_isLPBookmarked["query: isLearningPathBookmarked(learningPathId)"]
        bookmarks_listLPBookmarks["query: listLearningPathBookmarks()"]
        bookmarks_getMyBookmarkedLPIds["query: getMyBookmarkedLearningPathIds()"]
    end

    subgraph COLLECTIONS["collections.ts"]
        collections_list["query: list(visibility?)"]
        collections_getById["query: getById(collectionId)"]
        collections_listMine["query: listMine()"]
        collections_getMyForArticle["query: getMyCollectionsForArticle(articleId)"]
        collections_create["mutation: create(name, description?, visibility)"]
        collections_update["mutation: update(id, ...)"]
        collections_remove["mutation: remove(id)"]
        collections_addArticle["mutation: addArticle(collectionId, articleId)"]
        collections_removeArticle["mutation: removeArticle(collectionId, articleId)"]
        collections_validate["mutation: validate(collectionId)"]
        collections_promoteToLP["mutation: promoteToLearningPath(collectionId, domainId)"]
    end

    subgraph SUBMISSIONS["submissions.ts"]
        submissions_submit["mutation: submit(url, note?, suggestedDomainId?)"]
        submissions_listPending["query: listPending()"]
        submissions_listMy["query: listMy()"]
        submissions_listReviewed["query: listReviewed()"]
        submissions_approve["mutation: approve(id, reviewNote?)"]
        submissions_reject["mutation: reject(id, reviewNote?)"]
    end

    subgraph TAGS["tags.ts"]
        tags_list["query: list()"]
        tags_getByArticle["query: getByArticle(articleId)"]
        tags_search["query: search(query)"]
        tags_create["mutation: create(name)"]
        tags_remove["mutation: remove(id)"]
    end

    subgraph DOMAINS["domains.ts"]
        domains_list["query: list()"]
        domains_getBySlug["query: getBySlug(slug)"]
        domains_search["query: search(query)"]
        domains_create["mutation: create(name, slug, ...)"]
        domains_update["mutation: update(id, ...)"]
        domains_remove["mutation: remove(id)"]
        domains_seed["mutation: seed()"]
    end

    subgraph TEAMS["teams.ts"]
        teams_list["query: list()"]
        teams_getMembers["query: getMembers(teamId)"]
        teams_create["mutation: create(name, managerIds[])"]
        teams_update["mutation: update(id, ...)"]
        teams_remove["mutation: remove(id)"]
    end

    subgraph JOBFUNCTIONS["jobFunctions.ts"]
        jf_list["query: list()"]
        jf_create["mutation: create(name)"]
        jf_remove["mutation: remove(id)"]
        jf_seed["mutation: seed()"]
    end

    subgraph GAMIFICATION["gamification.ts"]
        gam_seedBadges["mutation: seedBadges()"]
        gam_checkAndAwardBadges["mutation: checkAndAwardBadges(userId)"]
        gam_updateStreak["mutation: updateStreak(userId)"]
        gam_resetStaleStreaks["mutation: resetStaleStreaks()"]
        gam_getUserBadges["query: getUserBadges(userId?)"]
        gam_getLeaderboard["query: getLeaderboard(period, scope, teamId?, domainId?, limit?)"]
        gam_getBadgeProgress["query: getBadgeProgress(userId?)"]
    end

    subgraph NOTIFICATIONS["notifications.ts"]
        notif_create["internalMutation: create(userId, type, title, ...)"]
        notif_listForUser["query: listForUser(limit?)"]
        notif_getUnreadCount["query: getUnreadCount()"]
        notif_markAsRead["mutation: markAsRead(notificationId)"]
        notif_markAllAsRead["mutation: markAllAsRead()"]
        notif_deleteNotification["mutation: deleteNotification(notificationId)"]
    end

    subgraph FEED["feed.ts"]
        feed_getPersonalizedFeed["query: getPersonalizedFeed()"]
        feed_getDomainSummaries["query: getDomainSummaries()"]
    end

    subgraph ANALYTICS["analytics.ts"]
        analytics_getCreatorAnalytics["query: getCreatorAnalytics(period)"]
        analytics_getManagerAnalytics["query: getManagerAnalytics(period?)"]
        analytics_getTeamMemberDetail["query: getTeamMemberDetail(userId)"]
        analytics_getAdminAnalytics["query: getAdminAnalytics(period?)"]
    end

    subgraph NEWSLETTERS["newsletters.ts"]
        news_generateDraft["mutation: generateDraft(periodStart, periodEnd, subject)"]
        news_updateDraft["mutation: updateDraft(id, ...)"]
        news_approve["mutation: approve(id)"]
        news_markSent["mutation: markSent(id)"]
        news_deleteDraft["mutation: deleteDraft(id)"]
        news_list["query: list()"]
        news_getById["query: getById(id)"]
    end

    subgraph SCHEDULING["scheduling.ts"]
        sched_publishScheduled["mutation: publishScheduledArticles()"]
        sched_checkExpired["mutation: checkExpiredArticles()"]
    end

    subgraph SHARING["sharing.ts"]
        sharing_generateShareLink["mutation: generateShareLink(articleId)"]
        sharing_resolveShareLink["mutation: resolveShareLink(token)"]
        sharing_getShareLinksForArticle["query: getShareLinksForArticle(articleId)"]
        sharing_getMyShareLinks["query: getMyShareLinks()"]
    end

    subgraph FILES["files.ts + fileActions.ts"]
        files_storeFileMetadata["mutation: storeFileMetadata(...)"]
        files_deleteFile["mutation: deleteFile(fileId)"]
        files_getMyFiles["query: getMyFiles()"]
        fa_generateUploadUrl["action: generateUploadUrl (use node)"]
        fa_generateDownloadUrl["action: generateDownloadUrl (use node)"]
    end

    subgraph LEARNINGPATHS["learningPaths.ts"]
        lp_list["query: list(status?, domainId?, limit?)"]
        lp_getById["query: getById(pathId)"]
        lp_getByDomain["query: getByDomain(domainId)"]
        lp_getBySlug["query: getBySlug(slug)"]
        lp_getCreatorPaths["query: getCreatorPaths()"]
        lp_search["query: search(searchText)"]
        lp_create["mutation: create(name, domainId, ...)<br/>sets version=1"]
        lp_update["mutation: update(id, ...)<br/>notifies in-progress users if active"]
        lp_updateStatus["mutation: updateStatus(id, status)"]
        lp_addItem["mutation: addItem(pathId, articleId, ...)<br/>calls handleVersionIncrement on active paths"]
        lp_removeItem["mutation: removeItem(itemId)<br/>cleans up progress, calls handleVersionIncrement"]
        lp_reorderItems["mutation: reorderItems(pathId, itemIds[])<br/>calls handleVersionIncrement on active paths"]
        lp_getActiveDomainCounts["query: getActiveDomainCounts()<br/>→ {domainId: count}"]
        lp_handleVersionIncrement["internal helper: handleVersionIncrement(ctx, path, items, userId)<br/>increments version, snapshots items, notifies completed users"]
    end

    subgraph LPPROGRESS["learningPathProgress.ts"]
        lpp_getProgress["query: getProgress(pathId)"]
        lpp_getUserPathSummary["query: getUserPathSummary()"]
        lpp_getCompletionStats["query: getCompletionStats(pathId)"]
        lpp_markItemStarted["mutation: markItemStarted(itemId)"]
        lpp_markItemCompleted["mutation: markItemCompleted(itemId)<br/>stores completedOnVersion from path"]
        lpp_markItemIncomplete["mutation: markItemIncomplete(itemId)"]
        lpp_getSocialProofForPath["query: getSocialProofForPath(pathId)"]
        lpp_getSocialProofForArticle["query: getSocialProofForArticle(articleId)"]
        lpp_markItemCompletedByArticle["mutation: markItemCompletedByArticle(articleId)"]
        lpp_syncProgressFromReadingHistory["mutation: syncProgressFromReadingHistory(pathId)<br/>auto-completes steps from prior article engagement"]
        lpp_getUserCompletionInfo["query: getUserCompletionInfo(pathId)<br/>→ {isFullyCompleted, completedOnVersion, currentVersion, updatedSinceCompletion}"]
        lpp_restartPath["mutation: restartPath(pathId)<br/>deletes all progress, decrements completionCount"]
    end

    subgraph ASSIGNMENTS["assignments.ts"]
        assign_create["mutation: create(assignedTo, resourceType, resourceId, ...)"]
        assign_list["query: list(status?)"]
        assign_getByUser["query: getByUser()<br/>enriches with engagementLevel, lpCompleted"]
        assign_getCompletionDashboard["query: getCompletionDashboard()"]
        assign_updateStatus["mutation: updateStatus(id, status)<br/>validates engagement before completion<br/>allows in_progress→assigned, *→ignored"]
        assign_checkOverdue["mutation: checkOverdue()<br/>also clears expired snoozes"]
        assign_snooze["mutation: snooze(id, snoozeDurationMs)"]
        assign_unsnooze["mutation: unsnooze(id)"]
        assign_getUserLpCompletion["query: getUserLpCompletion(userId, pathId)<br/>→ {completionPercent, completedItems, totalItems}"]
        assign_listAssignableArticles["query: listAssignableArticles(domainId?, searchText?)"]
        assign_listAssignableLearningPaths["query: listAssignableLearningPaths(domainId?, searchText?)"]
    end

    subgraph RESOURCETASKS["resourceTasks.ts"]
        rt_report["mutation: report(type, resourceId, description, ...)"]
        rt_listByCategory["query: listByCategory(categoryId?, status?)"]
        rt_listByResource["query: listByResource(resourceId)"]
        rt_listForReporter["query: listForReporter()"]
        rt_getStats["query: getStats(categoryId?)"]
        rt_updateStatus["mutation: updateStatus(id, status)<br/>allows in_progress→reported (revert)"]
        rt_addResolution["mutation: addResolution(id, resolution)"]
        rt_getHighSeverityFlags["query: getHighSeverityFlags(articleIds[])<br/>→ flagged articleId[] with open high-severity tasks"]
    end

    subgraph SUBSCRIPTIONS["subscriptions.ts"]
        sub_subscribe["mutation: subscribe(targetType, targetId, channels)"]
        sub_unsubscribe["mutation: unsubscribe(targetType, targetId)"]
        sub_getUserSubscriptions["query: getUserSubscriptions()"]
        sub_isSubscribed["query: isSubscribed(targetType, targetId)"]
        sub_getSubscribersForTarget["query: getSubscribersForTarget(targetType, targetId)"]
        sub_getAvailableTargets["query: getAvailableTargets()"]
    end

    subgraph SEED["seed.ts + seedNewFeatures.ts"]
        seed_seedAll["mutation: seedAll()"]
        seed_seedTestUsers["mutation: seedTestUsers()"]
        seed_autoAssignRole["internalMutation: autoAssignTestUserRole()"]
        seed_seedNewFeatures["mutation: seedNewFeatures()"]
    end

    subgraph FEEDBACK["feedback.ts"]
        feedback_submit["mutation: submit(category, description, pageUrl?)"]
        feedback_list["query: list(status?)"]
        feedback_updateStatus["mutation: updateStatus(id, status, resolution?)"]
    end

    subgraph CRONS["crons.ts"]
        cron_daily["cron: daily 00:00 UTC → resetStaleStreaks"]
        cron_hourly["cron: hourly → publishScheduledArticles"]
        cron_daily_expired["cron: daily 01:00 UTC → checkExpiredArticles"]
    end

    subgraph TABLES["Database Tables (25 app + 6 auth)"]
        direction LR
        T_users[(users)]
        T_articles[(articles)]
        T_articleTags[(articleTags)]
        T_interactions[(userArticleInteractions)]
        T_domains[(domains)]
        T_tags[(tags)]
        T_teams[(teams)]
        T_jobFunctions[(jobFunctions)]
        T_collections[(collections)]
        T_collectionArticles[(collectionArticles)]
        T_bookmarks[(bookmarks)]
        T_submissions[(articleSubmissions)]
        T_shareLinks[(shareLinks)]
        T_notifications[(notifications)]
        T_badges[(badges)]
        T_userBadges[(userBadges)]
        T_newsletters[(newsletterDigests)]
        T_fileMetadata[(fileMetadata)]
        T_learningPaths[(learningPaths)]
        T_learningPathItems[(learningPathItems)]
        T_userLPProgress[(userLearningPathProgress)]
        T_assignments[(assignments)]
        T_resourceTasks[(resourceTasks)]
        T_subscriptions[(subscriptions)]
        T_feedbackItems[(feedbackItems)]
        T_learningPathBookmarks[(learningPathBookmarks)]
        T_authAccounts[(authAccounts)]
        T_authSessions[(authSessions)]
    end

    MinIO[(MinIO/S3)]

    %% ========== AUTH FLOW ==========
    convexAuth -->|"manages"| T_authAccounts
    convexAuth -->|"manages"| T_authSessions
    afterCallback -->|"provisions"| T_users
    afterCallback -->|"schedules"| seed_autoAssignRole
    getAuthUserId -->|"reads"| T_authSessions
    getCurrentUserGuard -->|"reads"| T_users

    %% ========== CROSS-FUNCTION CALLS ==========
    cron_daily -->|"triggers"| gam_resetStaleStreaks
    cron_hourly -->|"triggers"| sched_publishScheduled
    cron_daily_expired -->|"triggers"| sched_checkExpired
    seed_seedAll -->|"calls"| domains_seed
    seed_seedAll -->|"calls"| jf_seed

    %% ========== CASCADING WRITES ==========
    articles_create -->|"also writes"| T_articleTags
    articles_update -->|"also writes"| T_articleTags
    articles_remove -->|"also deletes"| T_articleTags
    articles_updateStatus -->|"if pushed: unsets prev"| T_articles
    articles_duplicate -->|"clones article + tags"| T_articles
    articles_duplicate -->|"clones article + tags"| T_articleTags

    collections_remove -->|"also deletes"| T_collectionArticles
    tags_remove -->|"also deletes"| T_articleTags
    teams_remove -->|"clears teamId"| T_users

    interactions_recordClick -->|"increments viewCount"| T_articles
    interactions_toggleLike -->|"updates likeCount"| T_articles
    interactions_setRating -->|"recalculates avgRating"| T_articles
    interactions_recordShare -->|"increments shareCount"| T_articles

    sharing_generateShareLink -->|"updates interaction"| T_interactions
    sharing_generateShareLink -->|"increments shareCount"| T_articles

    lpp_markItemCompleted -->|"increments completionCount"| T_learningPaths
    lp_addItem -->|"increments version on active"| T_learningPaths
    lp_removeItem -->|"increments version on active"| T_learningPaths
    lp_reorderItems -->|"increments version on active"| T_learningPaths
    assign_create -->|"triggers notification"| T_notifications
    assign_updateStatus -->|"notifies manager on completion"| T_notifications
    assign_list -.->|"R"| T_interactions

    %% ========== TABLE ACCESS (R = read, W = write, D = delete) ==========

    getCurrentUserGuard -.->|"R"| T_users
    assertDomainAccess -.->|"R (user.curatorDomainIds)"| T_users

    users_getCurrentUser -.->|"R"| T_users
    users_getAllUsers -.->|"R"| T_users
    users_updateProfile -->|"R/W"| T_users
    users_completeOnboarding -->|"R/W"| T_users
    users_updateUserRoles -->|"R/W"| T_users
    users_assignUserToTeam -->|"R/W"| T_users

    articles_list -.->|"R"| T_articles
    articles_list -.->|"R"| T_domains
    articles_getById -.->|"R"| T_articles
    articles_getById -.->|"R"| T_domains
    articles_getById -.->|"R"| T_users
    articles_getById -.->|"R"| T_articleTags
    articles_search -.->|"R"| T_articles
    articles_getNeedsAttention -.->|"R"| T_articles
    articles_getNeedsAttention -.->|"R"| T_resourceTasks
    articles_create -->|"W"| T_articles
    articles_update -->|"R/W"| T_articles
    articles_updateStatus -->|"R/W"| T_articles
    articles_remove -->|"D"| T_articles
    articles_duplicate -->|"R/W"| T_articles

    interactions_getForArticle -.->|"R"| T_interactions
    interactions_getMyInteractions -.->|"R"| T_interactions
    interactions_listMyInteractions -.->|"R"| T_interactions
    interactions_getArticleEngagement -.->|"R"| T_interactions
    interactions_getReactionCounts -.->|"R"| T_interactions
    interactions_getArticleFeedback -.->|"R"| T_interactions
    interactions_getArticleFeedback -.->|"R"| T_users
    interactions_recordClick -->|"R/W"| T_interactions
    interactions_toggleLike -->|"R/W"| T_interactions
    interactions_setRating -->|"R/W"| T_interactions
    interactions_toggleReaction -->|"R/W"| T_interactions
    interactions_recordShare -->|"R/W"| T_interactions
    interactions_setTextFeedback -->|"R/W"| T_interactions

    bookmarks_toggle -->|"R/W/D"| T_bookmarks
    bookmarks_list -.->|"R"| T_bookmarks
    bookmarks_list -.->|"R"| T_articles
    bookmarks_listWithDomains -.->|"R"| T_bookmarks
    bookmarks_listWithDomains -.->|"R"| T_articles
    bookmarks_listWithDomains -.->|"R"| T_domains
    bookmarks_isBookmarked -.->|"R"| T_bookmarks

    collections_list -.->|"R"| T_collections
    collections_getById -.->|"R"| T_collections
    collections_getById -.->|"R"| T_collectionArticles
    collections_getById -.->|"R"| T_articles
    collections_create -->|"W"| T_collections
    collections_update -->|"R/W"| T_collections
    collections_remove -->|"D"| T_collections
    collections_addArticle -->|"R/W"| T_collectionArticles
    collections_removeArticle -->|"D"| T_collectionArticles
    collections_validate -->|"R/W"| T_collections

    submissions_submit -->|"W"| T_submissions
    submissions_listPending -.->|"R"| T_submissions
    submissions_listPending -.->|"R"| T_users
    submissions_listMy -.->|"R"| T_submissions
    submissions_listReviewed -.->|"R"| T_submissions
    submissions_approve -->|"R/W"| T_submissions
    submissions_reject -->|"R/W"| T_submissions

    tags_list -.->|"R"| T_tags
    tags_getByArticle -.->|"R"| T_articleTags
    tags_getByArticle -.->|"R"| T_tags
    tags_search -.->|"R"| T_tags
    tags_create -->|"R/W"| T_tags
    tags_remove -->|"D"| T_tags

    domains_list -.->|"R"| T_domains
    domains_getBySlug -.->|"R"| T_domains
    domains_search -.->|"R"| T_domains
    domains_create -->|"W"| T_domains
    domains_update -->|"R/W"| T_domains
    domains_remove -->|"D"| T_domains
    domains_seed -->|"R/W"| T_domains

    teams_list -.->|"R"| T_teams
    teams_list -.->|"R"| T_users
    teams_getMembers -.->|"R"| T_users
    teams_create -->|"W"| T_teams
    teams_update -->|"R/W"| T_teams
    teams_remove -->|"D"| T_teams

    jf_list -.->|"R"| T_jobFunctions
    jf_create -->|"W"| T_jobFunctions
    jf_remove -->|"D"| T_jobFunctions
    jf_seed -->|"R/W"| T_jobFunctions

    gam_seedBadges -->|"R/W"| T_badges
    gam_checkAndAwardBadges -.->|"R"| T_badges
    gam_checkAndAwardBadges -.->|"R"| T_userBadges
    gam_checkAndAwardBadges -.->|"R"| T_interactions
    gam_checkAndAwardBadges -.->|"R"| T_articles
    gam_checkAndAwardBadges -.->|"R"| T_domains
    gam_checkAndAwardBadges -->|"W"| T_userBadges
    gam_updateStreak -.->|"R"| T_interactions
    gam_updateStreak -->|"W"| T_users
    gam_resetStaleStreaks -->|"R/W"| T_users
    gam_getUserBadges -.->|"R"| T_userBadges
    gam_getUserBadges -.->|"R"| T_badges
    gam_getLeaderboard -.->|"R"| T_users
    gam_getLeaderboard -.->|"R"| T_interactions
    gam_getLeaderboard -.->|"R"| T_articles

    notif_create -->|"W"| T_notifications
    notif_listForUser -.->|"R"| T_notifications
    notif_getUnreadCount -.->|"R"| T_notifications
    notif_markAsRead -->|"R/W"| T_notifications
    notif_markAllAsRead -->|"R/W"| T_notifications
    notif_deleteNotification -->|"D"| T_notifications

    feed_getPersonalizedFeed -.->|"R"| T_articles
    feed_getPersonalizedFeed -.->|"R"| T_users
    feed_getPersonalizedFeed -.->|"R"| T_interactions
    feed_getPersonalizedFeed -.->|"R"| T_domains
    feed_getDomainSummaries -.->|"R"| T_domains
    feed_getDomainSummaries -.->|"R"| T_articles

    analytics_getCreatorAnalytics -.->|"R"| T_articles
    analytics_getCreatorAnalytics -.->|"R"| T_interactions
    analytics_getManagerAnalytics -.->|"R"| T_users
    analytics_getManagerAnalytics -.->|"R"| T_interactions
    analytics_getManagerAnalytics -.->|"R"| T_articles
    analytics_getManagerAnalytics -.->|"R"| T_teams
    analytics_getAdminAnalytics -.->|"R"| T_users
    analytics_getAdminAnalytics -.->|"R"| T_articles
    analytics_getAdminAnalytics -.->|"R"| T_interactions
    analytics_getAdminAnalytics -.->|"R"| T_domains
    analytics_getAdminAnalytics -.->|"R"| T_teams

    news_generateDraft -.->|"R"| T_articles
    news_generateDraft -.->|"R"| T_domains
    news_generateDraft -->|"W"| T_newsletters
    news_updateDraft -->|"R/W"| T_newsletters
    news_approve -->|"R/W"| T_newsletters
    news_markSent -->|"R/W"| T_newsletters
    news_deleteDraft -->|"D"| T_newsletters
    news_list -.->|"R"| T_newsletters
    news_getById -.->|"R"| T_newsletters

    sched_publishScheduled -->|"R/W"| T_articles
    sched_checkExpired -->|"R/W"| T_articles

    sharing_generateShareLink -->|"W"| T_shareLinks
    sharing_resolveShareLink -->|"R/W"| T_shareLinks
    sharing_getShareLinksForArticle -.->|"R"| T_shareLinks
    sharing_getShareLinksForArticle -.->|"R"| T_users
    sharing_getMyShareLinks -.->|"R"| T_shareLinks
    sharing_getMyShareLinks -.->|"R"| T_articles

    files_storeFileMetadata -->|"W"| T_fileMetadata
    files_deleteFile -->|"R/D"| T_fileMetadata
    files_getMyFiles -.->|"R"| T_fileMetadata
    fa_generateUploadUrl -->|"presigned PUT"| MinIO
    fa_generateDownloadUrl -->|"presigned GET"| MinIO

    %% ========== NEW MODULE TABLE ACCESS ==========

    lp_list -.->|"R"| T_learningPaths
    lp_list -.->|"R"| T_domains
    lp_getById -.->|"R"| T_learningPaths
    lp_getById -.->|"R"| T_learningPathItems
    lp_getById -.->|"R"| T_articles
    lp_getById -.->|"R"| T_domains
    lp_getById -.->|"R"| T_users
    lp_getByDomain -.->|"R"| T_learningPaths
    lp_getBySlug -.->|"R"| T_learningPaths
    lp_getCreatorPaths -.->|"R"| T_learningPaths
    lp_search -.->|"R"| T_learningPaths
    lp_create -->|"W"| T_learningPaths
    lp_update -->|"R/W"| T_learningPaths
    lp_updateStatus -->|"R/W"| T_learningPaths
    lp_addItem -->|"R/W"| T_learningPathItems
    lp_addItem -->|"R/W"| T_learningPaths
    lp_addItem -->|"R"| T_userLPProgress
    lp_addItem -->|"W"| T_notifications
    lp_removeItem -->|"R/D"| T_learningPathItems
    lp_removeItem -->|"R/W"| T_learningPaths
    lp_removeItem -->|"R/D"| T_userLPProgress
    lp_removeItem -->|"W"| T_notifications
    lp_reorderItems -->|"R/W"| T_learningPathItems
    lp_reorderItems -->|"R/W"| T_learningPaths
    lp_reorderItems -->|"R"| T_userLPProgress
    lp_reorderItems -->|"W"| T_notifications
    lp_getActiveDomainCounts -.->|"R"| T_learningPaths
    lp_update -->|"R"| T_userLPProgress
    lp_update -->|"W"| T_notifications

    lpp_getProgress -.->|"R"| T_userLPProgress
    lpp_getProgress -.->|"R"| T_learningPathItems
    lpp_getUserPathSummary -.->|"R"| T_userLPProgress
    lpp_getUserPathSummary -.->|"R"| T_learningPaths
    lpp_getUserPathSummary -.->|"R"| T_learningPathItems
    lpp_getUserPathSummary -.->|"R"| T_domains
    lpp_getCompletionStats -.->|"R"| T_userLPProgress
    lpp_markItemStarted -->|"R/W"| T_userLPProgress
    lpp_markItemCompleted -->|"R/W"| T_userLPProgress
    lpp_markItemCompleted -.->|"R"| T_learningPathItems
    lpp_markItemCompleted -->|"R/W"| T_learningPaths

    assign_create -->|"W"| T_assignments
    assign_create -->|"W"| T_notifications
    assign_list -.->|"R"| T_assignments
    assign_list -.->|"R"| T_users
    assign_getByUser -.->|"R"| T_assignments
    assign_getByUser -.->|"R"| T_articles
    assign_getByUser -.->|"R"| T_learningPaths
    assign_getCompletionDashboard -.->|"R"| T_assignments
    assign_getCompletionDashboard -.->|"R"| T_users
    assign_updateStatus -->|"R/W"| T_assignments
    assign_updateStatus -.->|"R"| T_interactions
    assign_updateStatus -.->|"R"| T_learningPathItems
    assign_updateStatus -.->|"R"| T_userLPProgress
    assign_updateStatus -->|"W"| T_notifications
    assign_checkOverdue -->|"R/W"| T_assignments
    assign_snooze -->|"R/W"| T_assignments
    assign_unsnooze -->|"R/W"| T_assignments
    assign_getUserLpCompletion -.->|"R"| T_learningPathItems
    assign_getUserLpCompletion -.->|"R"| T_userLPProgress
    assign_listAssignableArticles -.->|"R"| T_articles
    assign_listAssignableArticles -.->|"R"| T_domains
    assign_listAssignableLearningPaths -.->|"R"| T_learningPaths
    assign_listAssignableLearningPaths -.->|"R"| T_learningPathItems
    assign_listAssignableLearningPaths -.->|"R"| T_domains
    assign_getByUser -.->|"R"| T_interactions
    assign_getByUser -.->|"R"| T_learningPathItems
    assign_getByUser -.->|"R"| T_userLPProgress

    rt_report -->|"W"| T_resourceTasks
    rt_listByCategory -.->|"R"| T_resourceTasks
    rt_listByCategory -.->|"R"| T_users
    rt_listByResource -.->|"R"| T_resourceTasks
    rt_listForReporter -.->|"R"| T_resourceTasks
    rt_getStats -.->|"R"| T_resourceTasks
    rt_updateStatus -->|"R/W"| T_resourceTasks
    rt_addResolution -->|"R/W"| T_resourceTasks
    rt_getHighSeverityFlags -.->|"R"| T_resourceTasks

    sub_subscribe -->|"R/W"| T_subscriptions
    sub_unsubscribe -->|"R/D"| T_subscriptions
    sub_getUserSubscriptions -.->|"R"| T_subscriptions
    sub_isSubscribed -.->|"R"| T_subscriptions
    sub_getSubscribersForTarget -.->|"R"| T_subscriptions
    sub_getSubscribersForTarget -.->|"R"| T_users

    feedback_submit -->|"W"| T_feedbackItems
    feedback_list -.->|"R"| T_feedbackItems
    feedback_updateStatus -->|"R/W"| T_feedbackItems

    bookmarks_toggleLearningPath -->|"R/W/D"| T_learningPathBookmarks
    bookmarks_listLPBookmarks -.->|"R"| T_learningPathBookmarks
    bookmarks_isLPBookmarked -.->|"R"| T_learningPathBookmarks

    users_getCuratorsForDomain -.->|"R"| T_users
    users_assignCuratorDomains -->|"R/W"| T_users

    interactions_toggleMarkAsRead -->|"R/W"| T_interactions
    interactions_rateAndComplete -->|"R/W"| T_interactions
    interactions_rateAndComplete -->|"R/W"| T_articles
    interactions_rateAndComplete -->|"R/W"| T_userLPProgress
    interactions_rateAndComplete -->|"R/W"| T_learningPaths

    bookmarks_getMyBookmarkedIds -.->|"R"| T_bookmarks
    bookmarks_getMyBookmarkedLPIds -.->|"R"| T_learningPathBookmarks

    collections_listMine -.->|"R"| T_collections
    collections_getMyForArticle -.->|"R"| T_collections
    collections_getMyForArticle -.->|"R"| T_collectionArticles

    analytics_getTeamMemberDetail -.->|"R"| T_users
    analytics_getTeamMemberDetail -.->|"R"| T_interactions
    analytics_getTeamMemberDetail -.->|"R"| T_articles

    sub_getAvailableTargets -.->|"R"| T_domains
    sub_getAvailableTargets -.->|"R"| T_learningPaths

    seed_seedTestUsers -->|"R/W"| T_users
    seed_seedNewFeatures -->|"R/W"| T_learningPaths
    seed_seedNewFeatures -->|"R/W"| T_learningPathItems
    seed_seedNewFeatures -->|"R/W"| T_assignments
    seed_seedNewFeatures -->|"R/W"| T_resourceTasks
    seed_seedNewFeatures -->|"R/W"| T_subscriptions

    lpp_markItemIncomplete -->|"R/W"| T_userLPProgress
    lpp_markItemIncomplete -.->|"R"| T_learningPathItems
    lpp_markItemIncomplete -->|"R/W"| T_learningPaths
    lpp_getSocialProofForPath -.->|"R"| T_userLPProgress
    lpp_getSocialProofForPath -.->|"R"| T_learningPathItems
    lpp_getSocialProofForPath -.->|"R"| T_users
    lpp_getSocialProofForPath -.->|"R"| T_jobFunctions
    lpp_getSocialProofForArticle -.->|"R"| T_interactions
    lpp_getSocialProofForArticle -.->|"R"| T_users
    lpp_getSocialProofForArticle -.->|"R"| T_jobFunctions
    lpp_markItemCompletedByArticle -->|"R/W"| T_userLPProgress
    lpp_markItemCompletedByArticle -.->|"R"| T_learningPathItems
    lpp_markItemCompletedByArticle -->|"R/W"| T_learningPaths
    lpp_syncProgressFromReadingHistory -->|"R/W"| T_userLPProgress
    lpp_syncProgressFromReadingHistory -.->|"R"| T_learningPathItems
    lpp_syncProgressFromReadingHistory -.->|"R"| T_interactions
    lpp_syncProgressFromReadingHistory -->|"R/W"| T_learningPaths
    lpp_getUserCompletionInfo -.->|"R"| T_userLPProgress
    lpp_getUserCompletionInfo -.->|"R"| T_learningPathItems
    lpp_getUserCompletionInfo -.->|"R"| T_learningPaths
    lpp_restartPath -->|"R/D"| T_userLPProgress
    lpp_restartPath -.->|"R"| T_learningPathItems
    lpp_restartPath -->|"R/W"| T_learningPaths

    collections_promoteToLP -->|"R"| T_collectionArticles
    collections_promoteToLP -->|"W"| T_learningPaths
    collections_promoteToLP -->|"W"| T_learningPathItems
```

## Permission Matrix

```mermaid
flowchart LR
    subgraph ROLES["User Roles"]
        employee["employee"]
        contentCreator["contentCreator"]
        manager["manager"]
        admin["admin"]
    end

    subgraph GUARDS["Auth Guards (authHelpers.ts)"]
        requireAuth["requireAuth<br/>(getAuthUserId → db.get)"]
        reqCC["requireContentCreator<br/>(contentCreator OR admin)"]
        reqCCDomain["requireContentCreator<br/>+ assertDomainAccess"]
        reqMgr["requireManager<br/>(manager OR admin)"]
        requireAdmin["requireAdmin"]
    end

    employee --> requireAuth
    contentCreator --> requireAuth
    contentCreator --> reqCC
    contentCreator --> reqCCDomain
    manager --> requireAuth
    manager --> reqMgr
    admin --> requireAuth
    admin --> reqCC
    admin --> reqCCDomain
    admin --> reqMgr
    admin --> requireAdmin

    requireAuth -->|"protects"| P1["All user queries/mutations:<br/>interactions, bookmarks, collections,<br/>submissions.submit/listMy, feed,<br/>notifications, sharing, files,<br/>learningPathProgress.*,<br/>assignments.getByUser/updateStatus/snooze/unsnooze,<br/>resourceTasks.report/listForReporter,<br/>subscriptions.*"]
    reqCC -->|"protects"| P2["articles.create/update/remove/updateStatus/duplicate<br/>articles.getNeedsAttention<br/>tags.remove<br/>submissions.listPending/approve/reject<br/>collections.validate<br/>analytics.getCreatorAnalytics<br/>learningPaths.create/update/updateStatus/addItem/removeItem/reorderItems<br/>resourceTasks.listByCategory/updateStatus/addResolution/getStats"]
    reqCCDomain -->|"protects"| P2b["Domain-scoped curator operations:<br/>article mutations check curatorDomainIds<br/>learningPath mutations check curatorDomainIds"]
    reqMgr -->|"protects"| P3["analytics.getManagerAnalytics<br/>assignments.create/list/getCompletionDashboard/checkOverdue<br/>assignments.getUserLpCompletion/listAssignableArticles/listAssignableLearningPaths"]
    requireAdmin -->|"protects"| P4["users.updateUserRoles/assignUserToTeam<br/>domains.create/update/remove/seed<br/>teams.create/update/remove<br/>jobFunctions.create/remove/seed<br/>seed.seedAll, gamification.seedBadges<br/>newsletters.*, analytics.getAdminAnalytics"]
```

## Article Status State Machine

```mermaid
stateDiagram-v2
    [*] --> draft : articles.create()
    draft --> published : updateStatus
    draft --> scheduled : updateStatus
    scheduled --> published : updateStatus OR publishScheduledArticles() cron
    scheduled --> draft : updateStatus
    published --> pushed : updateStatus (unsets prev pushed in same domain)
    published --> archived : updateStatus
    published --> deprecated : updateStatus OR checkExpiredArticles() cron
    pushed --> published : updateStatus
    pushed --> archived : updateStatus
    deprecated --> published : updateStatus
    deprecated --> archived : updateStatus
    archived --> published : updateStatus
```

## Learning Path Status State Machine

```mermaid
stateDiagram-v2
    [*] --> draft : learningPaths.create()
    draft --> active : updateStatus
    active --> archived : updateStatus
    archived --> active : updateStatus
```

## Assignment Status State Machine

```mermaid
stateDiagram-v2
    [*] --> assigned : assignments.create()
    assigned --> in_progress : updateStatus
    assigned --> overdue : checkOverdue (cron/manual)
    assigned --> completed : updateStatus (validates engagement)
    assigned --> ignored : updateStatus
    in_progress --> completed : updateStatus (validates engagement)
    in_progress --> assigned : updateStatus (revert)
    in_progress --> overdue : checkOverdue (cron/manual)
    in_progress --> ignored : updateStatus
    overdue --> in_progress : updateStatus
    overdue --> completed : updateStatus (validates engagement)
    overdue --> ignored : updateStatus
    ignored --> assigned : updateStatus (re-activate)
```

## Resource Task Status State Machine

```mermaid
stateDiagram-v2
    [*] --> reported : resourceTasks.report()
    reported --> in_progress : updateStatus
    reported --> closed : updateStatus
    in_progress --> closed : addResolution / updateStatus
    in_progress --> reported : updateStatus (revert, clears assignedTo)
```

## Learning Path Versioning

```mermaid
flowchart TD
    A["Curator modifies active LP<br/>(addItem / removeItem / reorderItems)"] --> B["handleVersionIncrement()"]
    B --> C["Snapshot current items as JSON"]
    C --> D["Increment path.version"]
    D --> E["Check for users who fully completed path"]
    E --> F{"Users completed<br/>on older version?"}
    F -->|Yes| G["Send 'Learning Path Updated' notification"]
    F -->|No| H["No notification needed"]
    I["User completes item"] --> J["Store completedOnVersion = current version"]
    K["getUserCompletionInfo()"] --> L{"maxCompletedVersion<br/>< currentVersion?"}
    L -->|Yes| M["Show 'Updated since completion' badge"]
    L -->|No| N["No badge"]
    O["restartPath()"] --> P["Delete all progress records"]
    P --> Q["Decrement completionCount if was fully completed"]
    R["syncProgressFromReadingHistory()"] --> S["Check article interactions for each LP item"]
    S --> T["Auto-complete fully read items<br/>Mark in-progress for partially read"]
    T --> U["Set autoCompleted=true on synced records"]
```
