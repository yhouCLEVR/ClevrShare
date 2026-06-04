# User Journey Diagrams

## All major user interactions: pages → Convex functions → data flow (18 journeys)

## 1. First-Time User (Sign Up → Onboarding → Dashboard)

```mermaid
flowchart TD
    Start([User visits /]) --> AuthCheck{useConvexAuth: isAuthenticated?}
    AuthCheck -->|No| Landing["Landing Page: welcome + CTAs"]
    AuthCheck -->|Yes| RedirectDash["router.replace('/dashboard')"]

    Landing --> ClickSignUp["Click 'Sign Up'"]
    ClickSignUp --> SignUpPage["/sign-up → Custom sign-up form"]

    SignUpPage --> MethodChoice{Auth method?}
    MethodChoice -->|OAuth| OAuthFlow["signIn('github') or signIn('google')<br/>→ redirect to OAuth provider<br/>→ callback creates user"]
    MethodChoice -->|Password| PasswordFlow["signIn('password', { email, password, name, flow: 'signUp' })"]

    OAuthFlow --> ConvexCallback["afterUserCreatedOrUpdated callback"]
    PasswordFlow --> ConvexCallback
    ConvexCallback --> ProvisionUser["Auto-provision: roles=['employee'],<br/>onboardingCompleted=false, streakCount=0,<br/>emailDigestFrequency='weekly'"]
    ProvisionUser --> RedirectDash

    RedirectDash --> Middleware{"convexAuthNextjsMiddleware:<br/>isAuthenticated?"}
    Middleware -->|Yes| AppLayout["(app)/layout.tsx"]

    AppLayout --> ConvexAuth{"useConvexAuth() authenticated?"}
    ConvexAuth -->|Loading| Spinner["Show spinner"]
    ConvexAuth -->|Yes| GetUser["useQuery(api.users.getCurrentUser)<br/>→ getAuthUserId(ctx) → db.get(userId)"]

    GetUser --> OnboardingCheck{"onboardingCompleted?"}
    OnboardingCheck -->|false| Wizard["OnboardingWizard"]
    OnboardingCheck -->|true| Dashboard["Dashboard"]

    subgraph OnboardingSteps["Onboarding (5 steps)"]
        Wizard --> S1["1. Welcome"]
        S1 --> S2["2. Select job function<br/>useQuery(api.jobFunctions.list)"]
        S2 --> S3["3. Select domains (1-5)<br/>useQuery(api.domains.list)"]
        S3 --> S4["4. Select difficulty"]
        S4 --> S5["5. Email digest frequency"]
        S5 --> Finish["Click 'Get Started'"]
        Finish --> Complete["useMutation(api.users.completeOnboarding)<br/>Saves preferences + onboardingCompleted=true"]
    end

    Complete --> Dashboard
```

## 2. Article Reading & Engagement

```mermaid
flowchart TD
    subgraph Discovery["Entry Points"]
        D1["Dashboard → feed.getPersonalizedFeed"]
        D2["Explore → articles.list + filters"]
        D3["Domain Page → articles.list(domainId)"]
        D4["Bookmarks → bookmarks.list"]
        D5["Collection → collections.getById"]
        D6["Search → articles.search"]
        D7["Share Link → sharing.resolveShareLink → redirect"]
    end

    D1 & D2 & D3 & D4 & D5 & D6 & D7 --> ClickCard["Click Article Card"]
    ClickCard --> Modal["ArticleDetail Modal opens"]

    Modal --> Fetch["Parallel queries:<br/>articles.getById<br/>tags.getByArticle<br/>domains.list<br/>interactions.getForArticle<br/>interactions.getReactionCounts"]

    Fetch --> View["View: title, badges, description,<br/>curator note, tags, metadata"]

    View --> Actions{User Actions}

    Actions --> Read["Click 'Read Article'"]
    Read --> Track["interactions.recordClick<br/>→ upsert interaction (engLevel='clicked')<br/>→ article.viewCount++"]
    Read --> External["Opens URL in new tab"]

    Actions --> Like["Click Like"]
    Like --> DoLike["interactions.toggleLike<br/>→ toggle liked, auto-click if needed<br/>→ article.likeCount +/- 1<br/>→ recalc engagementLevel"]

    Actions --> Rate["Click Stars (1-5)"]
    Rate --> DoRate["interactions.setRating<br/>→ set rating<br/>→ recalc article.avgRating, ratingCount<br/>→ recalc engagementLevel"]

    Actions --> React["Click Reaction Emoji"]
    React --> DoReact["interactions.toggleReaction<br/>→ add/remove from reactions[]<br/>→ recalc engagementLevel"]

    Actions --> Share["Click Share"]
    Share --> DoShare["interactions.recordShare<br/>→ shared=true, article.shareCount++"]

    Actions --> Bookmark["Click Bookmark"]
    Bookmark --> DoBookmark["bookmarks.toggle<br/>→ insert or delete"]

    Actions --> MarkRead["Click 'Mark as Read' (primary action button)"]
    MarkRead --> DoMarkRead["interactions.toggleMarkAsRead<br/>→ toggle markedAsRead boolean"]

    Actions --> ContentLabel["Content-type-aware labels:<br/>'Read Article' / 'Watch Video' / 'Listen to Podcast'<br/>based on article.templateType"]

    subgraph EngLevels["Engagement Levels"]
        E1["none: no interaction"]
        E2["clicked: clicked only → 10% read time credit"]
        E3["partial: liked OR reactions → 50% credit"]
        E4["full: liked AND rated → 100% credit"]
    end
```

## 3. Content Creator: Article Management

```mermaid
flowchart TD
    CreatorPage["/creator"] --> Tabs{Tab?}

    Tabs --> MyArticles["My Articles"]
    Tabs --> CreateTab["Create New"]

    %% My Articles
    MyArticles --> FetchList["articles.list() + domains.list()"]
    FetchList --> StatusFilter["Filter by status"]
    StatusFilter --> Table["Table: Title, Domain, Status, Difficulty, Date, Actions"]

    Table --> Edit["Edit → ArticleForm (edit mode)"]
    Edit --> LoadArticle["articles.getById → prefill form"]
    LoadArticle --> SaveEdit["articles.update(id, ...)"]

    Table --> ChangeStatus["Status dropdown"]
    ChangeStatus --> Validate{"Valid transition?"}
    Validate -->|Yes| DoStatus["articles.updateStatus(id, newStatus)"]
    Validate -->|No| Error["Show error"]
    DoStatus --> IsPushed{"Pushed?"}
    IsPushed -->|Yes| UnsetPrev["Find prev pushed in domain → set 'published'"]
    IsPushed -->|No| Done["Done"]

    Table --> Delete["Delete → confirm dialog"]
    Delete --> DoDelete["articles.remove(id)<br/>→ delete article + articleTags"]

    %% Create New
    CreateTab --> Form["ArticleForm: title, url, description,<br/>curatorNote, domain, difficulty,<br/>templateType, readTime, tags"]
    Form --> NeedTag{"New tag?"}
    NeedTag -->|Yes| MakeTag["tags.create(name) → auto-slug"]
    NeedTag -->|No| Submit
    MakeTag --> Submit["articles.create(...)<br/>→ insert article + articleTag records"]
    Submit --> Toast["Success toast"]
```

## 4. Content Creator: Submissions Review

```mermaid
flowchart TD
    SubsPage["/creator/submissions"] --> FetchSubs["submissions.listPending()<br/>submissions.listReviewed()"]

    FetchSubs --> PendingTab["Pending Tab (with count)"]
    FetchSubs --> ReviewedTab["Reviewed Tab"]

    PendingTab --> PendingTable["Table: URL, Note, Domain, Submitter, Date"]

    PendingTable --> Approve["Click Approve"]
    Approve --> Note1["Optional review note"]
    Note1 --> DoApprove["submissions.approve(id, reviewNote?)"]

    PendingTable --> Reject["Click Reject"]
    Reject --> Note2["Optional review note"]
    Note2 --> DoReject["submissions.reject(id, reviewNote?)"]

    ReviewedTab --> ReviewedTable["Table: URL, Note, Domain, Submitter, Status, Review Note"]
```

## 5. Admin Management

```mermaid
flowchart TD
    Admin["/admin"] --> SeedBtn["Seed Data → seed.seedAll()<br/>→ domains.seed() + jobFunctions.seed()"]
    Admin --> Cards["Summary: domains, teams, jobFunctions, users counts"]

    Admin --> Users["/admin/users"]
    Admin --> Domains["/admin/domains"]
    Admin --> Teams["/admin/teams"]
    Admin --> JF["/admin/job-functions"]
    Admin --> NL["/admin/newsletters"]
    Admin --> Analytics["/admin/analytics"]

    %% Users
    Users --> UserTable["users.getAllUsers() + teams.list()"]
    UserTable --> EditUser["Edit → Dialog"]
    EditUser --> Roles["Role checkboxes → users.updateUserRoles()"]
    EditUser --> Team["Team dropdown → users.assignUserToTeam()"]

    %% Domains
    Domains --> DomainTable["domains.list()"]
    DomainTable --> CreateDomain["Add → domains.create()"]
    DomainTable --> EditDomain["Edit → domains.update()"]
    DomainTable --> DeleteDomain["Delete → domains.remove()"]

    %% Teams
    Teams --> TeamTable["teams.list()"]
    TeamTable --> CreateTeam["Add → teams.create()"]
    TeamTable --> EditTeam["Edit → teams.update()"]
    TeamTable --> DeleteTeam["Delete → teams.remove()<br/>→ clears teamId on members"]

    %% Newsletters
    NL --> NLList["newsletters.list()"]
    NLList --> GenDraft["Generate → newsletters.generateDraft()<br/>→ fetches articles in date range → generates HTML"]
    NLList --> EditDraft["Edit → newsletters.updateDraft()"]
    NLList --> ApproveDraft["Approve → newsletters.approve()"]
    NLList --> MarkSent["Mark Sent → newsletters.markSent()"]
```

## 6. Gamification & Leaderboard

```mermaid
flowchart TD
    subgraph Triggers["Engagement Actions (any interaction mutation)"]
        Click["recordClick"]
        LikeT["toggleLike"]
        RateT["setRating"]
        ShareT["recordShare"]
    end

    Click & LikeT & RateT & ShareT --> StreakCheck["gamification.updateStreak(userId)"]
    Click & LikeT & RateT & ShareT --> BadgeCheck["gamification.checkAndAwardBadges(userId)"]

    StreakCheck --> HasEngagement{"Today has partial/full engagement?"}
    HasEngagement -->|No| NoUpdate["No streak change"]
    HasEngagement -->|Yes| WasYesterday{"lastStreakDate = yesterday?"}
    WasYesterday -->|Yes| Increment["streakCount++ , lastStreakDate=today"]
    WasYesterday -->|No| Reset["streakCount=1, lastStreakDate=today"]

    BadgeCheck --> Eval["Evaluate 12 badge criteria"]
    subgraph Badges["Badge Criteria"]
        B1["first_open: 1+ clicks"]
        B2["first_full: 1+ full engagements"]
        B3["first_share: 1+ shares"]
        B4["streak_7/30/100: streak thresholds"]
        B5["read_100: 100+ clicks"]
        B6["rate_50: 50+ ratings"]
        B7["share_25: 25+ shares"]
        B8["expert_20/beginner_20: difficulty thresholds"]
        B9["all_domains: engaged in every active domain"]
    end
    Eval --> Award["Insert userBadges for newly earned"]

    %% Leaderboard
    LBPage["/leaderboard"] --> FetchLB["gamification.getLeaderboard(period, scope, teamId?, domainId?)"]

    FetchLB --> Score["Score: full=+3, partial=+1, clicked=+0, share=+1<br/>Multiplier: 7d=1.1x, 30d=1.25x"]
    Score --> Display["Ranked table: medals for top 3, current user highlighted"]

    %% Cron
    Cron["cron: daily 00:00 UTC"] --> StaleReset["gamification.resetStaleStreaks()<br/>streakCount=0 where lastStreakDate < yesterday"]
```

## 7. Collections & Bookmarks

```mermaid
flowchart TD
    %% Bookmarks
    BkPage["/bookmarks"] --> FetchBk["bookmarks.list()"]
    FetchBk --> BkGrid["Grid: article title, description, difficulty, date"]
    BkGrid --> RemoveBk["Click X → bookmarks.toggle(articleId)"]
    BkGrid --> ReadBk["Click Read → opens URL"]

    %% Collections
    CollPage["/collections"] --> FetchColl["collections.list() + users.getAllUsers()<br/>Returns: own + public + validated (deduped)"]
    FetchColl --> CollTabs["Tabs: My Collections | Discover"]
    CollTabs --> CollGrid["Collection cards with visibility badges<br/>+ owner name (from userMap lookup)"]

    CollGrid --> CreateColl["Create → Dialog"]
    CreateColl --> CollForm["Name, description, visibility"]
    CollForm --> DoCreate["collections.create()"]

    CollGrid --> Expand["Expand collection"]
    Expand --> FetchDetail["collections.getById()<br/>Returns articles with order"]
    FetchDetail --> ArticleList["Articles in collection<br/>+ read status indicators"]
    ArticleList --> ClickArticle["Click article row → opens ArticleDetail modal<br/>(not direct link)"]
    ArticleList --> RemoveArt["Remove → collections.removeArticle()"]

    CollGrid --> DeleteColl["Delete (owner only) → confirm"]
    DeleteColl --> DoDelete["collections.remove()<br/>→ deletes collectionArticles + collection"]

    CollGrid --> ValidateColl["Validate (contentCreator)"]
    ValidateColl --> DoValidate["collections.validate()<br/>→ visibility='validated', validatedBy=user"]

    CollGrid --> PromoteColl["Promote to Learning Path (contentCreator)"]
    PromoteColl --> PromoteForm["Select domain → collections.promoteToLearningPath()"]
```

## 8. Share Links

```mermaid
flowchart TD
    %% Generate
    Article["ArticleDetail Modal"] --> ClickShare["Click Share"]
    ClickShare --> GenLink["sharing.generateShareLink(articleId)"]
    GenLink --> Token["Generate token (timestamp+random)"]
    Token --> Insert["Insert shareLink record"]
    Insert --> UpdateInt["Update interaction: shared=true"]
    UpdateInt --> IncrCount["article.shareCount++"]
    IncrCount --> CopyLink["Return token → copy link to clipboard"]

    %% Resolve
    Recipient["Recipient clicks link"] --> SharedPage["/shared/[token]"]
    SharedPage --> Resolve["sharing.resolveShareLink(token)"]
    Resolve --> Found{"Token valid?"}
    Found -->|Yes| IncrClick["shareLink.clickCount++"]
    IncrClick --> Redirect["Redirect to /articles/[articleId]"]
    Found -->|No| ShowError["Error + link to dashboard"]
```

## 9. Profile & Preferences

```mermaid
flowchart TD
    ProfilePage["/profile"] --> Fetch["Parallel queries:<br/>users.getCurrentUser<br/>domains.list<br/>jobFunctions.list<br/>interactions.listMyInteractions<br/>gamification.getUserBadges"]

    Fetch --> Display["Display: avatar, name, email, roles,<br/>reading stats, engagement breakdown, badges"]

    Display --> EditSection["Preferences Form"]
    EditSection --> Fields["Name, interest domains, job functions,<br/>difficulty, digest frequency, leaderboard opt-in"]
    Fields --> Save["Click Save → users.updateProfile({...})"]
    Save --> Success["'Profile updated' toast (3s)"]
```

## 10. Personalized Feed Algorithm

```mermaid
flowchart TD
    Dash["/dashboard"] --> FeedQ["feed.getPersonalizedFeed()"]
    FeedQ --> GetUser["Get user: interestDomainIds, teamId"]

    GetUser --> S1["PUSHED CONTENT"]
    S1 --> Pushed["articles where status='pushed'<br/>→ filter by user domains<br/>→ max 3"]

    GetUser --> S2["PICK UP WHERE YOU LEFT OFF"]
    S2 --> Continue["interactions where engagementLevel='clicked'<br/>→ sort by clickedAt desc<br/>→ max 5"]

    GetUser --> S3["RECOMMENDED FOR YOU"]
    S3 --> Recent["articles published/pushed within 7 days"]
    Recent --> ScoreEach["Score: +3 domain match, +2 difficulty match,<br/>+1-3 recency, +5 if pushed"]
    ScoreEach --> SortScore["Sort desc → max 10"]

    GetUser --> S4["TRENDING THIS WEEK"]
    S4 --> Popular["articles within 7 days<br/>→ sort by viewCount + 2*likeCount + 3*shareCount<br/>→ max 10"]

    GetUser --> S5["WHAT YOUR TEAM IS READING"]
    S5 --> HasTeam{"teamId?"}
    HasTeam -->|No| Empty["Empty"]
    HasTeam -->|Yes| TeamReads["Teammates' 'full' engagements → max 5"]

    GetUser --> S6["EXPLORE DOMAINS"]
    S6 --> DomainSummaries["feed.getDomainSummaries()<br/>→ domain cards with article counts"]
```

## 11. Article Submission (Regular User)

```mermaid
flowchart TD
    User["User"] --> SubmitForm["Submit article: URL, note, suggested domain"]
    SubmitForm --> DoSubmit["submissions.submit() → status='pending'"]

    User --> ViewMine["View my submissions"]
    ViewMine --> ListMy["submissions.listMy()"]

    Creator["Content Creator"] --> ReviewPage["/creator/submissions"]
    ReviewPage --> Pending["submissions.listPending()"]

    Pending --> ApproveBtn["Approve + optional note"]
    ApproveBtn --> DoApprove["submissions.approve() → status='approved'"]

    Pending --> RejectBtn["Reject + optional note"]
    RejectBtn --> DoReject["submissions.reject() → status='rejected'"]
```

## 12. Newsletter Digest Management (Admin)

```mermaid
flowchart TD
    NLPage["/admin/newsletters"] --> FetchNL["newsletters.list()"]
    FetchNL --> NLTable["Table: Subject, Period, Status, Date"]

    NLTable --> GenBtn["Click 'Generate Draft'"]
    GenBtn --> GenForm["Select date range + subject"]
    GenForm --> DoGen["newsletters.generateDraft(periodStart, periodEnd, subject)<br/>→ fetches published articles in range<br/>→ generates HTML digest<br/>→ status='draft'"]

    NLTable --> EditBtn["Edit draft"]
    EditBtn --> EditForm["Edit subject, HTML content"]
    EditForm --> DoEdit["newsletters.updateDraft(id, ...)"]

    NLTable --> ApproveBtn["Approve"]
    ApproveBtn --> DoApprove["newsletters.approve(id)<br/>→ status='approved'"]

    NLTable --> SendBtn["Mark as Sent"]
    SendBtn --> DoSend["newsletters.markSent(id)<br/>→ status='sent', sentAt=now"]

    NLTable --> DeleteBtn["Delete draft"]
    DeleteBtn --> DoDelete["newsletters.deleteDraft(id)"]
```

## 13. Learning Path Browsing & Progress (Employee)

```mermaid
flowchart TD
    LPPage["/101s"] --> FetchPaths["learningPaths.list()<br/>+ learningPaths.getActiveDomainCounts()"]
    FetchPaths --> PathGrid["Grid of learning path cards<br/>name, domain, source count, duration, completion %<br/>+ version badge (v2, v3...)"]

    PathGrid --> FilterDomain["Filter by domain<br/>(only domains with active paths shown)"]
    FilterDomain --> FetchByDomain["learningPaths.list(domainId)"]

    PathGrid --> ClickPath["Click learning path card"]
    ClickPath --> DetailPage["/101s/[id]"]
    DetailPage --> FetchDetail["learningPaths.getById(id)<br/>+ learningPathProgress.getProgress(pathId)<br/>+ learningPathProgress.getUserCompletionInfo(pathId)<br/>+ learningPathProgress.getSocialProofForPath(pathId)"]

    FetchDetail --> SyncHistory["On first load: learningPathProgress.syncProgressFromReadingHistory(pathId)<br/>→ auto-completes sources already read outside LP"]
    SyncHistory --> ShowDetail["Path info + ordered source list<br/>each source shows: title, read time, status badge<br/>+ social proof: 'X% of [role] completed this'"]

    ShowDetail --> VersionCheck{"completionInfo.updatedSinceCompletion?"}
    VersionCheck -->|Yes| UpdateBanner["'Updated since you completed' banner<br/>+ Restart button"]
    UpdateBanner --> RestartPath["Click Restart → learningPathProgress.restartPath(pathId)<br/>→ deletes all progress + decrements completionCount"]
    VersionCheck -->|No| NormalView["Normal view"]

    ShowDetail --> ClickItem["Click a source to read"]
    ClickItem --> MarkStarted["learningPathProgress.markItemStarted(itemId)"]
    MarkStarted --> OpenArticle["Navigate to article detail"]

    OpenArticle --> BackToPath["Return to learning path"]
    BackToPath --> MarkComplete["Click 'Complete' on source<br/>→ opens ItemCompletionDialog<br/>(rate + reaction + mark complete atomically)"]
    MarkComplete --> DoComplete["interactions.rateAndCompleteLearningPathItem<br/>→ sets rating + marks LP item completed<br/>→ records completedOnVersion<br/>→ if all items done: completionCount++"]
    DoComplete --> UpdateProgress["Progress bar updates"]

    BackToPath --> UndoComplete["Click 'Undo' on completed source"]
    UndoComplete --> DoUndo["learningPathProgress.markItemIncomplete(itemId)<br/>→ reverts to not_started<br/>→ if was fully complete: completionCount--"]
```

## 14. Manager Assigns Resources to Team (Manager)

```mermaid
flowchart TD
    MgrPage["/manager/assignments"] --> FetchAssign["assignments.list()<br/>+ assignments.getCompletionDashboard()<br/>+ users.getAllUsers()"]
    FetchAssign --> Dashboard["Dashboard: total, completed, overdue, completion rate %<br/>+ per-employee breakdown with completion %"]

    Dashboard --> StatusTabs["Status tabs: All | Assigned | In Progress | Completed | Overdue | Ignored"]
    StatusTabs --> AssignTable["Table: Employee, Resource, Type, Due Date, Read status, Status, Created"]

    Dashboard --> CreateBtn["Click 'Create Assignment'"]
    CreateBtn --> AssignForm["B-09: Browsable resource picker dialog"]

    subgraph AssignPicker["Assignment Creation Dialog"]
        SelectEmployee["Select team member"]
        SelectType["Toggle: Article | Learning Path"]
        BrowseResources["Browse/search resources:<br/>assignments.listAssignableArticles() or<br/>assignments.listAssignableLearningPaths()<br/>+ domain filter + text search"]
        SelectResource["Click to select resource from list"]
        LPCompletion["F-04: If LP selected + user selected:<br/>assignments.getUserLpCompletion()<br/>→ shows existing completion %"]
        SetDueDate["Optional due date + notes"]
    end

    AssignForm --> SelectEmployee --> SelectType --> BrowseResources --> SelectResource --> LPCompletion --> SetDueDate
    SetDueDate --> DoCreate["assignments.create(assignedTo, resourceType, resourceId, dueDate, notes)<br/>→ INSERT assignment<br/>→ INSERT notification for assignee"]
    DoCreate --> ShowSuccess["Toast + table refreshes"]
```

## 15. Employee Reports a Problem

```mermaid
flowchart TD
    ArticleDetail["/articles/[id]"] --> ReportBtn["Click 'Report a Problem'"]
    ReportBtn --> ReportForm["Form: type (problem/stale_content/broken_link),<br/>description, severity"]
    ReportForm --> DoReport["resourceTasks.report(resourceId, type, description, severity)<br/>→ INSERT resourceTask<br/>→ INSERT notification for curator"]
    DoReport --> Confirmation["Toast: 'Report submitted'"]

    %% Employee tracks their reports
    History["/history"] --> FetchReports["resourceTasks.listForReporter()"]
    FetchReports --> ReportList["My Reports: description, status, resolution"]
```

## 16. Curator Manages Tasks

```mermaid
flowchart TD
    TaskPage["/creator/tasks"] --> FetchTasks["resourceTasks.listByCategory()<br/>+ resourceTasks.getStats()"]
    FetchTasks --> StatsBar["Stats: total, reported, in progress, closed"]
    FetchTasks --> TaskTable["Table: resource, type, reporter, severity, status, date"]

    TaskTable --> FilterStatus["Filter by status"]
    TaskTable --> ClickTask["Click task row"]
    ClickTask --> TaskDetail["Task detail: description, severity, reporter"]

    TaskDetail --> StartWork["Set 'In Progress'"]
    StartWork --> DoUpdateStatus["resourceTasks.updateStatus(id, 'in_progress')"]

    TaskDetail --> Resolve["Add resolution and close"]
    Resolve --> DoResolve["resourceTasks.addResolution(id, resolution)<br/>→ status='closed', resolvedAt=now<br/>→ INSERT notification for reporter"]
```

## 17. Subscription Management

```mermaid
flowchart TD
    DomainPage["Domain or /101s page"] --> SubBtn["Click 'Subscribe' bell icon"]
    SubBtn --> SubForm["Channel selection: in-app, email"]
    SubForm --> DoSub["subscriptions.subscribe(targetType, targetId, channels)<br/>→ upserts subscription"]

    ProfilePage["/profile"] --> FetchSubs["subscriptions.getUserSubscriptions()"]
    FetchSubs --> SubList["My Subscriptions: target name, type, channels"]
    SubList --> EditChannels["Edit channels"]
    EditChannels --> DoUpdate["subscriptions.subscribe() (upsert)"]
    SubList --> Unsub["Click 'Unsubscribe'"]
    Unsub --> DoUnsub["subscriptions.unsubscribe(targetType, targetId)<br/>→ DELETE subscription"]
```

## 18. My Tasks (Employee Task Management)

```mermaid
flowchart TD
    TaskPage["/my-tasks"] --> FetchTasks["assignments.getByUser()<br/>→ enriched with assignerName, resourceTitle,<br/>templateType, engagementLevel, lpCompleted"]
    FetchTasks --> Stats["Stats cards: Total, In Progress, Completed, Overdue"]
    FetchTasks --> Classify["Classify tasks into: active, snoozed, ignored"]

    Stats --> StatusTabs["Tabs: Active | All | Assigned | In Progress | Completed | Overdue"]
    StatusTabs --> TaskList["Task cards with:<br/>resource title, type badge, status badge,<br/>assigner name, due date, notes"]

    TaskList --> DynamicLabels["UX-02: Content-type-aware labels:<br/>'Read Article' / 'Watch Video' /<br/>'Listen to Podcast' / 'Start Learning Path'<br/>based on templateType"]

    TaskList --> StartTask["Click 'Start'"]
    StartTask --> DoStart["assignments.updateStatus(id, 'in_progress')"]

    TaskList --> UndoStart["Click 'Undo Start' (in_progress only)"]
    UndoStart --> DoRevert["assignments.updateStatus(id, 'assigned')"]

    TaskList --> CompleteTask["Click 'Mark Done'"]
    CompleteTask --> GateCheck{"F-06: Engagement gating"}
    GateCheck -->|"Article: engLevel = 'none'"| Blocked["Disabled + tooltip:<br/>'Open and read the article first'"]
    GateCheck -->|"LP: not all items done"| BlockedLP["Disabled + tooltip:<br/>'Complete all items first'"]
    GateCheck -->|"Passes"| DoComplete["assignments.updateStatus(id, 'completed')<br/>→ INSERT notification for manager"]

    TaskList --> SnoozeTask["Click 'Snooze'"]
    SnoozeTask --> SnoozeDialog["Snooze dialog: 3d / 7d / 14d / 30d"]
    SnoozeDialog --> DoSnooze["assignments.snooze(id, snoozeDurationMs)<br/>→ sets snoozedUntil timestamp"]

    TaskList --> IgnoreTask["Click 'Ignore'"]
    IgnoreTask --> DoIgnore["assignments.updateStatus(id, 'ignored')"]

    %% Snoozed section
    Classify --> SnoozedSection["Snoozed section (dimmed)<br/>shows snoozedUntil date"]

    %% Ignored section
    Classify --> IgnoredSection["Ignored section (collapsed)<br/>click to expand"]
    IgnoredSection --> RestoreTask["Click 'Restore'"]
    RestoreTask --> DoRestore["assignments.updateStatus(id, 'assigned')"]
```
