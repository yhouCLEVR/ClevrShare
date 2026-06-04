# Authentication Flow Diagram

## Full auth flow from login through session management (Convex Auth)

```mermaid
sequenceDiagram
    participant Browser
    participant NextMW as Next.js Middleware<br/>(src/middleware.ts)
    participant SignIn as /sign-in (page.tsx)
    participant SignUp as /sign-up (page.tsx)
    participant ConvexProv as ConvexAuthNextjsProvider<br/>(providers.tsx)
    participant AppLayout as (app)/layout.tsx
    participant ConvexAuth as Convex Auth Layer<br/>(auth.ts + auth.config.ts)
    participant AuthHelpers as authHelpers.ts guards
    participant UsersDB as users table
    participant AuthTables as Convex Auth tables<br/>(authAccounts, authSessions, etc.)

    Note over Browser,AuthTables: === UNAUTHENTICATED USER VISITS PROTECTED ROUTE ===

    Browser->>NextMW: GET /dashboard
    NextMW->>NextMW: createRouteMatcher checks:<br/>"/", "/sign-in", "/sign-up", "/dev(.*)", "/api/auth(.*)"
    NextMW->>NextMW: /dashboard NOT public → convexAuth.isAuthenticated()
    NextMW->>NextMW: Not authenticated → nextjsMiddlewareRedirect
    NextMW-->>Browser: 302 Redirect to /sign-in

    Note over Browser,AuthTables: === SIGN-IN FLOW (Password) ===

    Browser->>SignIn: GET /sign-in
    NextMW->>NextMW: /sign-in matches public route → pass through
    SignIn-->>Browser: Render custom sign-in UI<br/>(OAuth buttons + email/password form)

    Browser->>SignIn: Enter email + password + submit
    SignIn->>ConvexAuth: signIn("password", { email, password, flow: "signIn" })
    ConvexAuth->>AuthTables: Verify credentials against authAccounts

    alt Authentication Success
        ConvexAuth->>AuthTables: Create/refresh authSessions record
        ConvexAuth-->>SignIn: Session established
        SignIn-->>Browser: window.location.href = "/dashboard"
    else Authentication Failure
        ConvexAuth-->>SignIn: Error thrown
        SignIn-->>Browser: Show "Invalid email or password"
    end

    Note over Browser,AuthTables: === SIGN-IN FLOW (OAuth: GitHub/Google) ===

    Browser->>SignIn: Click "Continue with GitHub" / "Continue with Google"
    SignIn->>ConvexAuth: signIn("github") or signIn("google")
    ConvexAuth-->>Browser: Redirect to OAuth provider
    Browser->>Browser: Authenticate with GitHub/Google
    Browser->>ConvexAuth: OAuth callback with authorization code
    ConvexAuth->>AuthTables: Create/link authAccounts record
    ConvexAuth->>AuthTables: Create authSessions record

    alt New user (no existing users record)
        ConvexAuth->>UsersDB: Insert new user (name, email, image from OAuth)
        ConvexAuth->>ConvexAuth: afterUserCreatedOrUpdated callback fires
        ConvexAuth->>UsersDB: Patch user: roles=["employee"],<br/>onboardingCompleted=false, streakCount=0
    else Existing user
        ConvexAuth->>ConvexAuth: afterUserCreatedOrUpdated callback fires<br/>(existingUserId set → skips provisioning)
    end

    ConvexAuth-->>Browser: Redirect to /dashboard

    Note over Browser,AuthTables: === SIGN-UP FLOW (Password) ===

    Browser->>SignUp: GET /sign-up
    SignUp-->>Browser: Render custom sign-up UI
    Browser->>SignUp: Fill name, email, password + submit
    SignUp->>ConvexAuth: signIn("password", { email, password, name, flow: "signUp" })
    ConvexAuth->>UsersDB: Insert new user record
    ConvexAuth->>AuthTables: Create authAccounts (password credential)
    ConvexAuth->>AuthTables: Create authSessions
    ConvexAuth->>ConvexAuth: afterUserCreatedOrUpdated callback fires
    ConvexAuth->>UsersDB: Patch user: roles=["employee"],<br/>onboardingCompleted=false, streakCount=0,<br/>emailDigestFrequency="weekly"

    alt Test account (email contains "+clerk_test@")
        ConvexAuth->>ConvexAuth: ctx.scheduler.runAfter(0, internal.seed.autoAssignTestUserRole)
    end

    ConvexAuth-->>Browser: Redirect to /dashboard

    Note over Browser,AuthTables: === AUTHENTICATED ROUTE ACCESS ===

    Browser->>NextMW: GET /dashboard (with Convex Auth session)
    NextMW->>NextMW: convexAuth.isAuthenticated() → true
    NextMW-->>Browser: Pass through to page

    Note over Browser,AuthTables: === CONVEX CLIENT INITIALIZATION ===

    Browser->>ConvexProv: Mount ConvexAuthNextjsProvider
    ConvexProv->>ConvexProv: Init ConvexReactClient with NEXT_PUBLIC_CONVEX_URL
    ConvexProv->>ConvexProv: Session token managed by @convex-dev/auth/nextjs
    ConvexProv->>ConvexAuth: Send session token with every request
    ConvexAuth->>AuthTables: Validate session against authSessions table

    Note over Browser,AuthTables: === USER LOADING ((app)/layout.tsx) ===

    AppLayout->>ConvexProv: useConvexAuth()
    ConvexProv-->>AppLayout: { isAuthenticated: true, isLoading: false }
    AppLayout->>AuthHelpers: useQuery(api.users.getCurrentUser)
    AuthHelpers->>ConvexAuth: getAuthUserId(ctx) → returns userId directly
    ConvexAuth-->>AuthHelpers: userId (Convex document _id)
    AuthHelpers->>UsersDB: ctx.db.get(userId)

    alt User found
        UsersDB-->>AuthHelpers: User document
        AuthHelpers-->>AppLayout: User document
    else User not found
        AuthHelpers-->>AppLayout: null (try/catch returns null)
    end

    AppLayout-->>Browser: Render AppShell (sidebar + topbar + content)

    Note over Browser,AuthTables: === ONBOARDING GATE (dashboard/page.tsx) ===

    Browser->>Browser: Dashboard checks user.onboardingCompleted
    alt user.onboardingCompleted === false
        Browser-->>Browser: Render OnboardingWizard (inside AppShell)
    else user.onboardingCompleted === true
        Browser-->>Browser: Render dashboard feed sections
    end

    Note over Browser,AuthTables: === AUTH GUARD PATTERN (every Convex call) ===

    Browser->>AuthHelpers: Any query/mutation
    AuthHelpers->>AuthHelpers: requireAuth(ctx) / requireAdmin(ctx) / etc.
    AuthHelpers->>ConvexAuth: getAuthUserId(ctx)
    ConvexAuth->>AuthTables: Validate session

    alt Valid session → userId returned
        AuthHelpers->>UsersDB: ctx.db.get(userId)

        alt User found + role check passes
            AuthHelpers-->>Browser: Execute function + return result
        else User found + role check fails
            AuthHelpers-->>Browser: throw ForbiddenError
        else User not found
            AuthHelpers-->>Browser: throw NotFoundError
        end
    else No valid session
        AuthHelpers-->>Browser: throw AuthError
    end

    Note over Browser,AuthTables: === SIGN-OUT ===

    Browser->>ConvexAuth: useAuthActions() → signOut()
    ConvexAuth->>AuthTables: Invalidate authSessions record
    ConvexAuth-->>Browser: Session cleared
    Browser->>NextMW: GET /dashboard (no session)
    NextMW-->>Browser: 302 Redirect to /sign-in
```

## Landing Page Auth Check

```mermaid
sequenceDiagram
    participant Browser
    participant Landing as / (page.tsx)
    participant ConvexAuth as useConvexAuth()
    participant Router as useRouter()

    Browser->>Landing: GET /
    Landing->>ConvexAuth: Check isAuthenticated

    alt isAuthenticated === true
        Landing->>Router: router.replace("/dashboard")
        Router-->>Browser: Navigate to /dashboard
    else isAuthenticated === false
        Landing-->>Browser: Render welcome page with Sign In / Sign Up CTAs
    else isAuthenticated === undefined (loading)
        Landing-->>Browser: Loading state
    end
```

## Dev Login Flow (/dev/login)

```mermaid
sequenceDiagram
    participant Browser
    participant DevPage as /dev/login (page.tsx)
    participant ConvexAuth as Convex Auth<br/>(useAuthActions)
    participant AuthCallback as afterUserCreatedOrUpdated
    participant Seed as internal.seed.autoAssignTestUserRole

    Browser->>DevPage: GET /dev/login
    DevPage-->>Browser: Render 4 test account cards<br/>(Employee, Creator, Manager, Admin)

    Browser->>DevPage: Click role card (e.g., Admin)
    DevPage->>ConvexAuth: signIn("password", { email, password, flow: "signIn" })

    alt Account exists
        ConvexAuth-->>DevPage: Session established
        DevPage-->>Browser: router.push("/dashboard")
    else Account doesn't exist
        DevPage->>ConvexAuth: signIn("password", { email, password, name, flow: "signUp" })
        ConvexAuth->>AuthCallback: afterUserCreatedOrUpdated fires
        AuthCallback->>AuthCallback: Set roles=["employee"], onboardingCompleted=false
        AuthCallback->>Seed: scheduler.runAfter(0, autoAssignTestUserRole)<br/>(detects +clerk_test@ email → assigns correct role)
        ConvexAuth-->>DevPage: Session established
        DevPage-->>Browser: router.push("/dashboard")
    end
```

## Sidebar Role-Based Navigation

```mermaid
flowchart TD
    Sidebar["Sidebar Component"] --> FetchUser["useQuery(api.users.getCurrentUser)"]
    FetchUser --> CheckRoles{Check user.roles array}

    CheckRoles -->|"always"| NavAll["All Users:<br/>Home, Explore, Learning Paths, My Tasks,<br/>Bookmarks, Collections, History,<br/>Leaderboard, Docs, Profile"]
    CheckRoles -->|"contentCreator in roles"| NavCreator["Creator Section:<br/>Creator Dashboard, Tasks"]
    CheckRoles -->|"manager in roles"| NavManager["Manager Section:<br/>Team Analytics, Assignments"]
    CheckRoles -->|"admin in roles"| NavAdmin["Admin Section:<br/>Admin Panel"]

    NavAll --> FetchSubs["useQuery(api.subscriptions.getUserSubscriptions)<br/>+ useQuery(api.domains.list)"]
    FetchSubs --> HasSubs{"Subscribed domains?"}
    HasSubs -->|Yes| CatSection["My Categories section"]
    HasSubs -->|No| NoSubs["(no extra section)"]

    CatSection --> GroupDomains["groupDomainsByCategory():<br/>Split domain names by '/' separator"]
    GroupDomains --> TopLevel["Top-level items (no slash)<br/>→ flat links with # icon"]
    GroupDomains --> Grouped["Grouped items (has slash)<br/>→ collapsible category group<br/>e.g. 'Engineering / Frontend'"]
```

## Domain-Scoped Curator Authorization

```mermaid
sequenceDiagram
    participant Browser
    participant ConvexBE as Convex Backend
    participant AuthHelpers as authHelpers.ts guards
    participant UsersDB as users table

    Note over Browser,UsersDB: === CURATOR EDITS ARTICLE IN THEIR DOMAIN ===

    Browser->>ConvexBE: articles.update(articleId, {...})
    ConvexBE->>AuthHelpers: requireContentCreator(ctx)
    AuthHelpers->>AuthHelpers: getAuthUserId(ctx) → userId
    AuthHelpers->>UsersDB: ctx.db.get(userId)
    UsersDB-->>AuthHelpers: User with roles=["contentCreator"], curatorDomainIds=["domain1","domain2"]

    alt User has contentCreator role
        AuthHelpers-->>ConvexBE: User document (passes role check)
    else Not contentCreator or admin
        AuthHelpers-->>Browser: throw ForbiddenError
    end

    ConvexBE->>ConvexBE: assertDomainAccess(user, article.domainId)
    ConvexBE->>ConvexBE: Check user.curatorDomainIds

    alt article.domainId IN user.curatorDomainIds
        ConvexBE->>ConvexBE: Access granted → proceed with update
        ConvexBE-->>Browser: Updated article
    else article.domainId NOT in curatorDomainIds AND user is NOT admin
        ConvexBE-->>Browser: throw ForbiddenError("No access to this domain")
    else user is admin
        ConvexBE->>ConvexBE: Admins bypass domain check
        ConvexBE-->>Browser: Updated article
    end
```

## Team-Scoped Manager Authorization

```mermaid
sequenceDiagram
    participant Browser
    participant ConvexBE as Convex Backend
    participant AuthHelpers as authHelpers.ts guards
    participant UsersDB as users table
    participant TeamsDB as teams table

    Note over Browser,TeamsDB: === MANAGER ASSIGNS RESOURCE TO TEAM MEMBER ===

    Browser->>ConvexBE: assignments.create(assignedTo, resourceType, resourceId, ...)
    ConvexBE->>AuthHelpers: requireManager(ctx)
    AuthHelpers->>AuthHelpers: getAuthUserId(ctx) → userId
    AuthHelpers->>UsersDB: ctx.db.get(userId)
    UsersDB-->>AuthHelpers: Manager with roles=["manager"], teamId="teamA"

    alt User has manager role
        AuthHelpers-->>ConvexBE: Manager document
    else Not manager or admin
        AuthHelpers-->>Browser: throw ForbiddenError
    end

    ConvexBE->>TeamsDB: Get manager's team
    TeamsDB-->>ConvexBE: Team with managerIds including current user

    ConvexBE->>UsersDB: Get assignedTo user
    UsersDB-->>ConvexBE: Target user with teamId

    alt Target user.teamId matches manager's teamId
        ConvexBE->>ConvexBE: Team membership verified → proceed
        ConvexBE-->>Browser: Assignment created + notification sent
    else Target user not on manager's team AND user is NOT admin
        ConvexBE-->>Browser: throw ForbiddenError("Can only assign to team members")
    else user is admin
        ConvexBE->>ConvexBE: Admins bypass team check
        ConvexBE-->>Browser: Assignment created
    end
```

## Session Token Flow (Convex Auth)

```mermaid
sequenceDiagram
    participant Provider as ConvexAuthNextjsProvider
    participant ConvexClient as Convex React Client
    participant ConvexServer as Convex Server
    participant AuthTables as authSessions table

    Note over Provider,AuthTables: On every Convex request

    Provider->>Provider: Get session token from cookie
    Provider-->>ConvexClient: Session token (managed by @convex-dev/auth/nextjs)
    ConvexClient->>ConvexServer: API request + session token
    ConvexServer->>AuthTables: Validate session token

    alt Session valid
        ConvexServer->>ConvexServer: getAuthUserId(ctx) returns:<br/>userId (Convex _id from users table)
    else Session invalid/expired
        ConvexServer->>ConvexServer: getAuthUserId(ctx) returns null
    end
```

## Convex Auth Configuration

```mermaid
flowchart TD
    subgraph AuthConfig["auth.config.ts"]
        Config["providers: [{ domain: CONVEX_SITE_URL, applicationID: 'convex' }]"]
    end

    subgraph AuthSetup["auth.ts (convexAuth setup)"]
        Providers["providers: [Google, GitHub, Password]"]
        Callback["callbacks.afterUserCreatedOrUpdated"]
    end

    subgraph CallbackLogic["afterUserCreatedOrUpdated Logic"]
        direction TB
        Check1{"existingUserId?<br/>(returning user)"}
        Check1 -->|Yes| Skip["Return (no action)"]
        Check1 -->|No| NewUser["New user detected"]
        NewUser --> Patch["Patch user:<br/>roles=['employee']<br/>onboardingCompleted=false<br/>streakCount=0<br/>emailDigestFrequency='weekly'"]
        Patch --> TestCheck{"Email contains<br/>'+clerk_test@'?"}
        TestCheck -->|Yes| AutoRole["scheduler.runAfter(0,<br/>internal.seed.autoAssignTestUserRole)"]
        TestCheck -->|No| Done["Done"]
    end

    AuthSetup --> CallbackLogic
    AuthConfig --> AuthSetup
```
