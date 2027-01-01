# Graph Report - orgchart  (2027-01-01)

## Corpus Check
- Corpus is ~18,412 words - fits in a single context window. You may not need a graph.

## Summary
- 437 nodes · 1305 edges · 15 communities
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 40 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Admin and Team UI
- Org Data and Email APIs
- Authentication and Sessions
- Server Actions and Mutations
- Product Docs and Next.js Rules
- Dependencies and Lint Config
- Org Chart Visualization
- Database Photos and Seed
- TypeScript Compiler Config
- Globe Icon Asset
- Window Icon Asset
- File Icon Asset
- App Layout and Fonts
- Next.js Logo Asset
- Vercel Logo Asset

## God Nodes (most connected - your core abstractions)
1. `getDb()` - 67 edges
2. `getCurrentUser()` - 39 edges
3. `getPerson()` - 26 edges
4. `next` - 22 edges
5. `getPersonForUser()` - 19 edges
6. `revalidateAll()` - 18 edges
7. `normalizeEmail()` - 18 edges
8. `compilerOptions` - 16 edges
9. `MyTeamPage()` - 14 edges
10. `AppHeader()` - 14 edges

## Surprising Connections (you probably didn't know these)
- `AcceptInviteForm()` --indirect_call--> `acceptInviteAction()`  [INFERRED]
  src/components/AuthForms.tsx → src/app/actions.ts
- `ResetPasswordForm()` --indirect_call--> `resetPasswordAction()`  [INFERRED]
  src/components/AuthForms.tsx → src/app/actions.ts
- `AddEmailForm()` --indirect_call--> `addEmailAction()`  [INFERRED]
  src/components/AddEmailForm.tsx → src/app/actions.ts
- `EmailUploadForm()` --indirect_call--> `uploadEmailListAction()`  [INFERRED]
  src/components/EmailUploadForm.tsx → src/app/actions.ts
- `RemoveEmailButton()` --indirect_call--> `removeEmailAction()`  [INFERRED]
  src/components/RemoveEmailButton.tsx → src/app/actions.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **First-use Onboarding Flow** — readme_admin_account, readme_job_titles, readme_approved_emails, readme_root_person, readme_invite_link, readme_resource_owner [EXTRACTED 1.00]
- **Team Editing Permissions** — readme_job_titles, readme_subtree, readme_resource_owner, readme_my_team, readme_manage_team, readme_view_only_people, readme_admin [EXTRACTED 1.00]
- **Next.js Agent Guidance Workflow** — agents_nextjs, agents_next_dist_docs, agents_deprecation_notices, agents_next_dev, agents_nextjs_agent_upgrade, agents_experimental_agentupgrade [EXTRACTED 1.00]
- **Document Icon Visual Metaphor** — public_file_file_icon, public_file_document, public_file_folded_corner, public_file_text_lines [EXTRACTED 1.00]
- **Wireframe Globe Icon Composition** — public_globe_circular_outline, public_globe_meridians, public_globe_parallels [EXTRACTED 1.00]
- **Next.js Brand Lockup** — public_next_logo, public_next_wordmark, public_next_nextjs, public_next_javascript [EXTRACTED 1.00]
- **Vercel brand mark identity** — public_vercel_vercel_logo, public_vercel_vercel, public_vercel_upward_triangle [INFERRED 0.85]
- **Application Window Chrome** — public_window_window, public_window_application_window, public_window_rounded_window_frame, public_window_title_bar, public_window_window_controls, public_window_content_pane [EXTRACTED 1.00]

## Communities (15 total, 0 thin omitted)

### Community 0 - "Admin and Team UI"
Cohesion: 0.07
Nodes (49): nextConfig, next, react, logoutAction(), EmailsPage(), AdminPage(), AdminTeamPage(), TitlesPage() (+41 more)

### Community 1 - "Org Data and Email APIs"
Cohesion: 0.09
Nodes (55): GET(), GET(), GET(), GET(), InvitePage(), clearUserSessions(), getLatestPasswordResetForUser(), getUserByEmail() (+47 more)

### Community 2 - "Authentication and Sessions"
Cohesion: 0.10
Nodes (47): completeAdminCredentialsAction(), loginAction(), setupAdminAction(), LoginPage(), HomePage(), ResetPasswordPage(), SetupPage(), AcceptInviteForm() (+39 more)

### Community 3 - "Server Actions and Mutations"
Cohesion: 0.14
Nodes (43): acceptInviteAction(), addEmailAction(), addReportAction(), applyPhoto(), canManageDirectReport(), createPasswordResetAction(), createTitleAction(), deleteReportAction() (+35 more)

### Community 4 - "Product Docs and Next.js Rules"
Cohesion: 0.08
Nodes (38): Next.js Breaking Changes, Deprecation Notices, generate-agent-files.js, next build, next dev, node_modules/next/dist/docs/, Next.js, Next.js Agent Rules (+30 more)

### Community 5 - "Dependencies and Lint Config"
Cohesion: 0.06
Nodes (34): eslintConfig, dependencies, better-sqlite3, next, react, react-dom, devDependencies, eslint (+26 more)

### Community 6 - "Org Chart Visualization"
Cohesion: 0.10
Nodes (31): ChartPage(), applyBranches(), avatarSize(), cardWidth(), ChartBranch(), ChartCard(), collectIds(), CopyEmailButton() (+23 more)

### Community 7 - "Database Photos and Seed"
Cohesion: 0.11
Nodes (24): better-sqlite3, allowEmail(), Database, ensureTitle(), EXISTING, getPersonByEmail(), getUserByEmail(), hashPassword() (+16 more)

### Community 8 - "TypeScript Compiler Config"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 9 - "Globe Icon Asset"
Cohesion: 0.33
Nodes (7): Circular Globe Outline, Globe SVG Icon, Globe Meridians, Globe Parallels, 16x16 UI Icon, Wireframe Globe, World Symbol

### Community 10 - "Window Icon Asset"
Cohesion: 0.29
Nodes (6): Application Window, Empty Window Content Pane, Rounded Window Frame, Window Title Bar, Window Icon, Window Control Dots

### Community 11 - "File Icon Asset"
Cohesion: 0.47
Nodes (5): create-next-app Default Asset, Document, File Icon, Folded Corner, Text Lines

### Community 12 - "App Layout and Fonts"
Cohesion: 0.33
Nodes (3): geistMono, geistSans, metadata

### Community 13 - "Next.js Logo Asset"
Cohesion: 0.80
Nodes (4): JavaScript, Next.js Logo, Next.js, Next.js Wordmark

### Community 14 - "Vercel Logo Asset"
Cohesion: 0.83
Nodes (4): Next.js public static asset, Upward-pointing white triangle, Vercel, Vercel Logo

## Knowledge Gaps
- **20 isolated node(s):** `react-dom`, `@tailwindcss/turbopack`, `@types/better-sqlite3`, `@types/node`, `@types/react` (+15 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 93 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `Admin and Team UI` to `Org Data and Email APIs`, `Authentication and Sessions`, `Server Actions and Mutations`, `Dependencies and Lint Config`, `Org Chart Visualization`, `Database Photos and Seed`, `App Layout and Fonts`?**
  _High betweenness centrality (0.124) - this node is a cross-community bridge._
- **What connects `react-dom`, `@tailwindcss/turbopack`, `@types/better-sqlite3` to the rest of the system?**
  _20 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Admin and Team UI` be split into smaller, more focused modules?**
  _Cohesion score 0.07243243243243243 - nodes in this community are weakly interconnected._
- **Why does `getDb()` connect `Org Data and Email APIs` to `Admin and Team UI`, `Authentication and Sessions`, `Server Actions and Mutations`, `Org Chart Visualization`, `Database Photos and Seed`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Should `Org Data and Email APIs` be split into smaller, more focused modules?**
  _Cohesion score 0.09360126916975145 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Admin and Team UI` to `Authentication and Sessions`, `Dependencies and Lint Config`, `Org Chart Visualization`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Should `Authentication and Sessions` be split into smaller, more focused modules?**
  _Cohesion score 0.10437710437710437 - nodes in this community are weakly interconnected._