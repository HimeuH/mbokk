# Mbokk — Digital Family Register (Senegal)
<!-- last-updated: 2026-12-22 -->
## Status

**Now:** Phases 0–7 complete. Phase 8 (offline) is next: only the manifest, icons and default service-worker caching exist. Phase 9 (SEO) has page titles only. Phase 10 is partial: the API is live on a shared OVH VPS (`docs/deploy-api.md`); `web/` is hosted on Vercel (configured there, not in this repo) and has no CI. Unchecked items in `docs/mvp-plan.md` are the backlog.

The phone app (`mobile/`) has all nine steps of `docs/mobile-plan.md` built, but has not been run on a real phone and is not in any store.

Phases 0–4 complete: scaffolding, DB schema/models/seeder, phone auth (invite links + PIN — Phase 2 revised 2026-07-24 to drop OTP/SMS entirely, see `docs/mvp-plan.md`), family-tree/people CRUD, and relationships/cross-family linking. Backend controllers use dedicated `FormRequest`/API `Resource`/`Policy` classes throughout, not inline validation. Every endpoint — success or error, thrown or manual — responds through one envelope via `ApiResponse`. `Person::wouldCreateCycle()` is now actually enforced (`StoreRelationshipRequest`), and cross-tree linking is verified working.

Phase 5 (`docs/mvp-plan.md:67`) is complete, backend and frontend — contributor writes now go through `edit_proposals` instead of a 403: `PersonController`/`RelationshipController` branch on `Gate::denies('create'|'update'|'delete', ...)`, falling back to `PersonPolicy::proposeCreate()`/`proposeOnPerson()` (any tree member) to create an `EditProposal` instead. `TreeMemberController` handles phone-based invites; `EditProposalController` handles the admin/owner approve|reject queue, replaying the stored payload through the same `Person`/`Relationship` models a direct write would use. `GET /trees/{slug}` now also returns the caller's `role`, which the frontend uses to gate the new `TreeMembers`/`EditProposalsQueue` components (owner/admin only); `PersonForm`/`PersonRelationships` mutations detect a 202 `EditProposal` response via `isEditProposal()` and show a pending-approval message instead of assuming the write applied.

Phase 6 (`docs/mvp-plan.md:74`) is complete — `SearchController` (`GET /search`, unauthenticated, public people/trees only) is distinct from Phase 4's auth-scoped `PersonSearchController`; `RelationshipFinderController` (`GET /people/{id}/relationship/{otherId}`) BFS-walks `relationships` as an undirected graph, gated by `PersonPolicy::view()` on both people. Frontend: `Nav` (global header, search bar — first real consumer of the `Nav.*` next-intl strings, mounted in `layout.tsx`), `/search` (SSR results page), `/relationship-finder` (authed, two person-pickers + path rendering). Both search controllers use `whereLike()`/`orWhereLike()`, not raw `ilike` — `ilike` is Postgres-only and breaks on the sqlite test DB (`phpunit.xml`); `whereLike()` compiles correctly on both. Don't reintroduce raw `ilike` in new search code.

Phase 7 (`docs/mvp-plan.md:79`) is complete — `FamilyTreeView` ports `mbacke-genealogy-app.tsx`'s tree visualization as a generalized, data-driven `/web` component: generation depth is computed via Kahn's algorithm over `parent_of` edges (correctly handles multi-parent people, unlike the reference file's static `generation` field), fed by `relationships` now included in `GET /trees/{slug}`'s response (only edges between two people already in that response — cross-tree links aren't laid out in the SVG). `PersonProfileController` (`GET /people/{id}`, public, numeric-constrained) serves the SSR `/people/[id]` profile page, only for `is_public` people, filtering relationships to public counterparts. `mbacke-genealogy-app.tsx` itself is untouched (Architecture Laws) — it remains scaffolding input, not a file to extend.

## Stack

Decided in `docs/mvp-plan.md` — do not re-debate these:

| Layer      | Tech                                              | Notes                                   |
|------------|----------------------------------------------------|------------------------------------------|
| Backend    | Laravel 13 (PHP 8.5) + Sanctum token auth          | — FINAL, over NestJS/Node                |
| Frontend   | Next.js 16 App Router + TypeScript + Tailwind v4   | — FINAL, over Vite/plain React. See `web/AGENTS.md` — breaking changes vs. older Next.js, read `node_modules/next/dist/docs/` before assuming an API |
| Mobile     | Expo + React Native + TypeScript, Expo Router      | `/mobile`, Android first, same API as the website. See `docs/mobile-plan.md` |
| DB         | PostgreSQL 16                                      | via `docker-compose.yml`, host port 5433 (5432 taken by local install) |
| Data layer | TanStack Query (client-side auth'd views)         |                                          |
| PWA        | Serwist + Dexie                                   | SW scaffolded (`web/src/app/sw.ts`); offline cache/queue logic is Phase 8 |
| Auth       | Phone number, via invite links + a PIN (Sanctum `HasApiTokens`) | no email, no OTP/SMS — app never sends messages, see `docs/mvp-plan.md` Phase 2 |
| i18n       | `next-intl`, scaffolded now, French-only content (`web/messages/fr.json`) | Wolof added post-MVP, no rewrite |
| Design     | shadcn/ui (`base` library, not Radix) + custom Indigo & Brass Ledger theme | — FINAL. shadcn is behavior-only (accessible primitives); its default visual theme is fully overridden in `web/src/app/globals.css` |
| Package mgr (web) | pnpm                                        | — FINAL, over npm/yarn. `web/package.json` pins `packageManager: pnpm@10.15.1` |
| Repo       | Monorepo: `/api` (Laravel), `/web` (Next.js), `/mobile` (Expo) |                                          |

## Commands

### Infra
```bash
docker compose up -d          # Postgres 16, host port 5433
```

### API (`/api`, run from that directory)
```bash
composer install
php artisan serve             # http://localhost:8000
php artisan migrate
php artisan migrate:fresh --seed   # drops all tables, reseeds the Mbacké lineage — dev only
composer run dev              # serve + queue:listen + pail, concurrently
composer run test             # php artisan test
```

### Web (`/web`, run from that directory)
```bash
pnpm install
pnpm dev                       # http://localhost:3000 (Turbopack)
pnpm lint
pnpm typecheck                 # tsc --noEmit
```

### Mobile (`/mobile`, run from that directory)
```bash
pnpm install
pnpm start                     # Expo dev server
pnpm typecheck && pnpm lint && pnpm test
```

### Checks (repo root)
```bash
make fix                       # Pint + eslint --fix
make install-hooks             # once per clone: pre-push hook running `make check`
```

```bash
# ⛔ Do not run autonomously — ask the developer to run and paste back errors:
# pnpm build   (web)  /  composer run test, php artisan test (api)
# make check   (runs the API tests, plus Pint and web lint/typecheck)
```

## Project Structure

- `api/` — Laravel 13 backend. Sanctum installed via `install:api`; `routes/api.php` is the real routes file (not `routes/web.php`).
  - `app/Models/` — `User` (phone + `pin_hash`, `HasApiTokens`), `FamilyTree`, `TreeMember`, `Person`, `Relationship`, `EditProposal`, `InviteToken` (single-use, expiring — how everyone but a first-tree bootstrapper logs in), `AccessRequest` (the self-serve "I lost access" ask — resolving one still means an admin re-invites the phone number, it doesn't grant access by itself). `Person::children()`/`parents()` are real `BelongsToMany` through the `relationships` pivot; `Person::spouses()` is a plain method (not a relation) merging both pivot directions since `spouse_of` has no canonical side. `Person::wouldCreateCycle($parentId, $childId)` is called from `StoreRelationshipRequest` before any `parent_of` insert — verified against real cross-tree data.
  - `app/Http/Controllers/` — `Auth/AuthController` (`register`, bootstrap-only account creation, trust-on-first-use; `login`, returning-user recovery by phone + PIN, added 2026-07-30 — refuses accounts with no `pin_hash` yet rather than trust-on-first-use setting one, since an existing account already has a real owner and letting anyone who knows the phone number set the PIN first would be account takeover, not just claiming an unclaimed number; `setPin`, `auth:sanctum`-gated, lets an already-authenticated user set their PIN proactively — also 2026-07-30, also refuses if `pin_hash` is already set, one-shot only, no "change PIN" flow yet), `InviteController` (`claim` — claiming a link is how everyone else logs in, no code involved), `FamilyTreeController` (`show()` also returns `relationships` — only edges between two people already in the `people` payload, for `FamilyTreeView` — plus the caller's `role`; still returns every person unpaginated, needed for the SVG tree layout), `PersonController` (`index`, added 2026-08-10 — paginated, fixed `PER_PAGE = 30` not client-controlled, ordered alphabetically by first/last name, manually building `meta` alongside the `PersonResource` collection since `ApiResponse::success()` wraps the payload itself rather than returning a resource collection directly, which is what triggers Laravel's automatic pagination-metadata injection; what `/trees/[slug]`'s "Liste" tab actually renders from, so a tree with thousands of people doesn't mean thousands of DOM rows — the "Arbre" SVG tab still needs the full unpaginated set from `FamilyTreeController::show()` to lay out the diagram at all, pagination doesn't help that one), `RelationshipController` (`index`/`store`/`destroy`, cross-tree by design), `PersonSearchController` (single-action, cross-tree person search for the "link to existing person" UI — `is_public` or own-tree scoped, distinct from `SearchController` below; optional `tree` query param, added 2026-08-10, narrows results to one slug — still only within the already-allowed scope, a strict subset, not a bypass; used by `PersonRelationships`' "uniquement dans cette famille" checkbox), `TreeMemberController` (`index`/`store` — invite by phone, `store()` issues a fresh single-use `InviteToken` every call, including re-inviting an existing member, which also auto-resolves any matching pending `AccessRequest`), `AccessRequestController` (`store` public/unauthenticated — the point is reaching someone with no session; `index`/`dismiss` owner/admin only, same `manageMembers` gate as `TreeMemberController`), `EditProposalController` (`index`/`approve`/`reject` — the latter two require a `pin` field, checked by the private `checkPin()` helper, not a `FormRequest`, since it's one field shared by both actions), `SearchController` (single-action, public/unauthenticated directory search — `GET /search`, outside the `auth:sanctum` group, public people + trees only), `RelationshipFinderController` (single-action, `GET /people/{id}/relationship/{other}`, BFS over `relationships` as an undirected graph, gated by `PersonPolicy::view()` on both people), `PersonProfileController` (single-action, `GET /people/{id}`, public/unauthenticated, numeric route constraint so it never shadows `/people/search`; only serves `is_public` people, filters relationships to public counterparts). All take `FormRequest` subclasses (except the plain `Request`-typed single-action controllers, gated via `Gate::authorize`/policy calls directly) and return API `Resource` classes — never inline `$request->validate()` or bare models in a JSON response; follow this pattern for new endpoints too.
  - `app/Http/Requests/` — one per write endpoint. `authorize()` on the Person/Relationship requests checks *both* the owner/admin ability (`create`/`update`) *and* the any-member propose ability (`proposeCreate`/`proposeOnPerson`) via `$this->user()->can(...)` — the controller then branches on `Gate::denies('create'|'update'|'delete', ...)` to decide whether to write directly or create an `EditProposal`. `StoreRelationshipRequest::withValidator()` is where cycle-prevention and duplicate-relationship checks live (not the controller), and it runs regardless of which path (direct write or proposal) the request ends up taking.
  - `app/Support/PhoneNumber.php` — one spelling per number (`+221771234567`). Every request taking a `phone` uses the `NormalizesPhone` trait; without it, an account registered with spaces cannot be found again.
  - `app/Policies/PersonPolicy.php` — `view()` (public, or tree member) gates reads; `create`/`update`/`delete` are owner/admin only. `proposeCreate()`/`proposeOnPerson()` are any-tree-member (including contributors) — that's the ability contributors actually pass, which is what routes their write into `edit_proposals` instead of a 403. Adding a relationship reuses `update`/`proposeOnPerson` on the *acting* (route) person — the target person's tree isn't checked for *edit* rights, that's the whole point of cross-family links. The target must still be *viewable* (`StoreRelationshipRequest`), and every endpoint returning relatives must filter each one, not just the person asked about — `Person::visibleTo($user)` is the query form of `view()`.
  - `app/Policies/FamilyTreePolicy.php` — `manageMembers()` (owner/admin only) gates inviting members and viewing/reviewing the proposals queue.
  - `app/Policies/EditProposalPolicy.php` — `review()` (owner/admin of the proposal's tree) gates approve/reject.
  - `app/Http/Resources/` — `UserResource`, `FamilyTreeResource`, `PersonResource`, `RelationshipResource`, `TreeMemberResource`, `EditProposalResource`. `PersonResource` computes `photo_url` from `photo_path` via `Storage::disk('public')->url()` — never expose `photo_path` directly to the frontend. It also has an optional `family_tree` field (`whenLoaded('owningFamilyTree')`) used only by search results, to disambiguate same-name people across trees. `EditProposalResource` flattens `payload` into `action`/`fields` for the frontend rather than exposing the raw JSON column.
  - `app/Http/Responses/ApiResponse.php` — `ApiResponse::success($data, $message, $status)` / `::error($message, $status, $errors)`. Every controller returns through this — never `response()->json()` directly. `success()` with `status: 204` returns a real empty body, not `{"data": null}`. Also has `authorizationMessage()` — see the `bootstrap/app.php` note below.
  - `bootstrap/app.php` — `withExceptions()` renders `ValidationException`/`AuthenticationException`/`ModelNotFoundException`/`NotFoundHttpException` through `ApiResponse::error()`. For 403s it renders `AccessDeniedHttpException`, **not** `AuthorizationException` — Laravel's `Handler::prepareException()` converts the latter to the former internally *before* `render()` callbacks run, so a naive `AuthorizationException` handler silently never fires (learned this the hard way — verify with a real curl 403, don't trust that the handler "should" work). Add new exception types here, not per-controller try/catch.
  - `lang/fr/validation.php` — French validation messages + `attributes` translations (phone → téléphone, etc.). Required because `APP_LOCALE=fr` — without this file Laravel falls back to raw untranslated keys like `"validation.required"`.
  - `app/Http/Controllers/PersonPosterController.php` — `GET /people/{id}/poster`, public route with *optional* auth (`$request->user('sanctum')`): children, grandchildren and paternal line, across trees. Anonymous callers get public people only; members also get their own trees' private people, flagged. The paternal line stops at a hidden ancestor, never skips one.
  - `database/seeders/SyllFamilySeeder.php` — the Syll family of Taïba, Arabic script only, transcribed from the family's posters; its docblock lists where the posters disagree. Re-runnable; `SEED_OWNER_PHONE` sets the owner. Don't add guessed Latin spellings.
  - `database/seeders/FamilyTreeSeeder.php` — not re-runnable (duplicates people). Rewritten 2026-07-30 to seed the real Mbacké ascendance (both branches up to the shared ancestor Mame Mahram Mbacké) plus Cheikh Ahmadou Bamba's sons as reported to the project, replacing the earlier `mbacke-genealogy-app.tsx`-derived placeholder khalife data. Every entry in `rawData()` — fathers and mothers alike — is a full top-level row with its own `id`/`pere_id`/`mere_id`/`gender`; no more matching a mother to a father's `conjoints` by name, which couldn't express a mother having her own recorded parents (e.g. Mame Diarra Bousso's own father and mother).
- `web/` — Next.js 16 App Router frontend.
  - `src/app/globals.css` — Indigo & Brass Ledger design tokens (`:root` / `.dark`), consumed by shadcn's `@theme` block. Change the palette here, nowhere else.
  - `src/app/layout.tsx` — font wiring (Fraunces/Source Serif 4/IBM Plex Mono, provisional Google Fonts pending real licensing) + `NextIntlClientProvider` + `QueryProvider` + the global `<Nav />` header (mounted above `{children}`, present on every route).
  - `src/components/nav.tsx` — global header: brand link, search bar (submits to `/search?q=`, first real consumer of the `Nav.*` next-intl strings in `messages/fr.json`), `<AuthStatus />`. Individual pages (e.g. `/trees`) still render their own content header below this — not a full de-duplication of every page header.
  - `src/app/search/page.tsx` — public, unauthenticated, server-rendered (Architecture Laws: public/SEO pages are SSR/SSG) results page for `GET /api/search`; reads `q` from the (Promise-typed, Next 15+ App Router) `searchParams` prop.
  - `src/app/relationship-finder/page.tsx` — authed client page (`useRequireAuth()`), two person-pickers (reusing `/api/people/search`, same pattern as `PersonRelationships`) feeding `GET /api/people/{id}/relationship/{other}`; renders the returned path as a list of human-readable steps. Linked from `AuthStatus`.
  - `src/app/people/[id]/page.tsx` — public, unauthenticated, server-rendered profile page for `GET /api/people/{id}`; `generateMetadata()` sets the page title. Has sibling `loading.tsx`/`error.tsx`/`not-found.tsx` (the latter triggered by `notFound()` on a 404 `ApiError`, i.e. a private or nonexistent person). Builds a `peopleById` map from the response's nested `relationships[].person`/`.related_person`, then calls the shared `categorizeRelationships()` (`src/lib/relationships.ts`) to split into Parents/Conjoint·e·s/Enfants, rendered as a responsive grid of `PersonCard`s — this card-based drill-down (tap a relative → their own profile → their relatives) is the primary way people are browsed, chosen over a pan/zoom canvas because it stays legible at any viewport width and scales to large polygamous family trees (Senegalese context) without becoming an unreadable map. Plain responsive grid (`grid-cols-1 sm:grid-cols-2...`), not a mobile-only special case.
  - `src/lib/relationships.ts` — `categorizeRelationships(relationships, personId, peopleById)`, shared between the public profile above and `TreePersonPanel` below. Takes an id→`Person` lookup rather than requiring nested objects, since the two callers' relationship payloads differ: the profile's are single-person and nest `person`/`related_person`, but the tree's bulk payload only carries ids (the `people` array already has the full objects — nesting them again per-edge would just duplicate the same data many times over).
  - `src/components/person-card.tsx` — the reusable card: photo or initial-letter avatar, name, optional role label + dates. Three render modes: default links to `/people/{id}` (public profile), `onClick` renders a plain button instead (authed in-tree drill-down, where a private person has no public profile to link to), `static` renders a non-interactive div (the panel's own focused-person header, which shouldn't link/button back to itself).
  - `src/components/family-tree-view.tsx` — generalized SVG tree view (ported from `mbacke-genealogy-app.tsx`'s `FamilyTreeView`), kept as a secondary "whole tree" overview, not the primary navigation (see `person-card.tsx` above for why). `computeDepths()` is Kahn's algorithm over `parent_of` edges — a person's depth is one more than the deepest of their parents already in the tree, so it's correct even for people with two parents both present (unlike the reference file's static `generation` field). Zoom in/out/reset only. Takes an optional `onSelectPerson` — when provided (as `/trees/[slug]` does), node clicks call it instead of navigating to the public `/people/{id}` profile, which would 404 for a private person. Node width is per-person (`estimateNodeWidth()`, added 2026-08-10, character-count estimate clamped between `MIN_NODE_WIDTH`/`MAX_NODE_WIDTH`), not a fixed constant — this app's actual names (Wolof/Arabic honorifics like "Cheikh Mouhamadou Lamine Bara Mbacké") badly overflowed a one-size box. `computeLayout()` sums each generation's own node widths + `NODE_GAP` rather than `count × fixed width`. The SVG's `height` is similarly content-proportional (`maxY`-derived, clamped) instead of a fixed pixel value — a fixed height with a `viewBox` that grows with generation count used to letterbox (empty bands top/bottom) once the two stopped matching.
  - `src/components/tree-person-panel.tsx` — the authed equivalent of the public profile's card drill-down, rendered inline below `FamilyTreeView` in `/trees/[slug]` instead of navigating (same reason as `onSelectPerson` above). Reuses `categorizeRelationships()` against the tree page's already-loaded `people`/`relationships` — no extra request. Clicking a relative card calls `onSelectPerson` again, drilling further into the same panel.
  - `src/app/login/page.tsx` — two modes: "register" (default; bootstrap-only, phone + name, creates the account via `POST /auth/register`) and "login" (returning user, phone + PIN via `POST /auth/login`). Someone newly invited into an existing tree never needs this page — they land on `src/app/invite/[token]/page.tsx` instead, which claims the link (`POST /invite/{token}`) behind an explicit tap (not auto-fired on load — chat apps pre-fetch link previews with a plain GET, which would otherwise burn the single-use token before a human opens it).
  - `src/components/pin-keypad.tsx` — the PIN sheet (`@base-ui/react/dialog`, indigo bottom sheet), reused by two mount points: `EditProposalsQueue`'s Valider/Rejeter buttons (`mode` depends on `me.has_pin` — `"create"` if unset, `"confirm"` otherwise) and `SetPinPrompt` below (always `mode="create"`, since it only ever renders pre-PIN).
  - `src/components/set-pin-prompt.tsx` — global, mounted in `layout.tsx` next to `<Nav />`, added 2026-07-30. Dismissible banner nudging an authenticated user with `has_pin: false` to set one via `POST /api/user/pin`, so `/auth/login` recovery works even for someone (typically a sole tree owner) who never triggers the lazy `EditProposalController::checkPin()` path by approving/rejecting a proposal. "Plus tard" only dismisses for the current mount (client-side nav), not persisted — reappears on a hard reload until a PIN actually gets set.
  - `src/app/trees/[slug]/request-access/page.tsx` — public, unauthenticated (no `useRequireAuth()`), the self-serve "I lost access" ask. Linked from `/login`'s fineprint and from each tree result on `/search`. `src/components/access-requests-queue.tsx` is the admin-facing side, mounted alongside `TreeMembers`/`EditProposalsQueue` — no PIN involved, that's scoped to proposal review only.
  - `src/app/trees/page.tsx`, `src/app/trees/[slug]/page.tsx` — "My trees" dashboard and tree detail (people list + add/edit/delete). Both call `useRequireAuth()` first. The detail page reads `role` from `GET /trees/{slug}` to compute `canManage` (owner/admin), which gates the `TreeMembers`/`EditProposalsQueue` sections; `is_member` (true for contributors too) still gates the add/edit/delete person UI, but those mutations now check `isEditProposal()` on the response to show a pending-approval message instead of assuming the write applied. The "Liste" tab's people (and its own `page` state) come from a *separate* paginated query (`["tree-people", slug, page]` → `GET /trees/{slug}/people`, added 2026-08-10), not from the same `["trees", slug]` query the "Arbre" tab's `people`/`relationships` still use unpaginated — `invalidate()` after a person mutation refreshes both query prefixes.
  - `src/components/person-form.tsx` — shared create/edit form; always submits `FormData` (not JSON) since photo upload is multipart. Edits spoof PUT via a `_method` field — the API route is genuinely `PUT`, but browsers can't multipart-upload on PUT, so the client POSTs with `_method: "PUT"` and Laravel's method-override handles the rest.
  - `src/components/person-relationships.tsx` — "current relations" list + two ways to add one, toggled by an "Existante"/"Nouvelle" switch: link to an existing person (search via `/api/people/search`, limited to this tree by default through the `tree={slug}` param; unticking "uniquement dans cette famille" searches across trees), or create a brand-new person (reuses `PersonForm` inline) and link them in the same action — the common case (a newborn, a known-but-unrecorded ancestor) that used to need a separate trip to create an orphaned person first. The `createAndLink` mutation chains `POST /trees/{slug}/people` then `POST /people/{id}/relationships`; if the person creation itself comes back as a proposal (contributor path), it stops there — a proposal can't reference another pending proposal, so linking has to wait until an admin approves the person. Embedded per-person on `/trees/[slug]`, takes `slug` as a prop; not its own route. All mutations are proposal-aware, same `isEditProposal()` pattern as the person-detail page.
  - `src/components/tree-members.tsx` — member list + phone-based invite form (admin/contributor role picker); calls `GET`/`POST /trees/{slug}/members`. Only mounted for owner/admin (`canManage`), takes `treeName` as a prop (from the parent page's already-loaded tree data) to build the WhatsApp message. Updated 2026-08-04: the raw invite URL is no longer shown as plain text — the primary action is a `wa.me` deep link prefilled with a message (tree name + link) addressed to the invited phone number, opened in the admin's own WhatsApp so *they* tap send (still not the app sending anything itself); "Copier le lien" remains as the fallback for any other channel (in person, SMS, a different messaging app).
  - `src/components/edit-proposals-queue.tsx` — pending-proposals list with approve/reject buttons (`GET /trees/{slug}/proposals`, `POST /proposals/{id}/approve|reject`); `proposalSummary()` renders a human-readable line from the proposal's `action`/`target_type`/`fields`. Only mounted for owner/admin.
  - `src/lib/api-client.ts` — `apiFetch()`, the only place that should build a request to the Laravel API; attaches the Bearer token automatically, skips the JSON `Content-Type` header when the body is `FormData`, and unwraps the `{success, data, message}` envelope every endpoint returns (see `ApiResponse` on the backend) — callers just get `data`'s shape back, or the raw body if there's no `data` key (e.g. a message-only response).
  - `src/lib/auth-token.ts` — localStorage-backed token get/set/clear. Fine because authed views are always client components (Architecture Laws) — never called from a server component.
  - `src/lib/use-require-auth.ts` — redirects to `/login` if no token; call at the top of any authed page.
  - `src/lib/types.ts` — shared `FamilyTree`/`Person`/`Relationship`/`TreeMember`/`EditProposal`/`SearchResults`/`RelationshipPathResult` TypeScript types, mirroring the API Resources. Update both sides together if a field changes. `isEditProposal()` is the type guard every write-mutation success handler uses to tell a direct write (resource returned, 2xx) from a contributor's proposal (`EditProposal` returned, 202).
  - `src/app/sw.ts` — Serwist service worker source (compiled to `public/sw.js`); offline caching logic itself is Phase 8.
  - `src/lib/offline-db.ts` — Dexie schema scaffold; tables are empty until Phase 8.
  - `src/i18n/request.ts`, `messages/fr.json` — next-intl scaffold, French-only.
  - `src/components/griot-mode.tsx` — full-screen, text-only story-card narration of a person's lineage; its "Maintenir pour écouter" control is deliberately inert, there is no audio. Copy lives in `src/lib/griot-narration.ts`. `griot-trigger.tsx` is the client wrapper that lets the SSR profile mount it.
  - `src/components/poster-studio.tsx` + `src/lib/poster/` — "Créer l'affiche", mounted on the public profile, `TreePersonPanel` and the list row. `content.ts` picks who and what is printed (privacy filter, numbering), `render.ts` draws on a canvas in the browser, `styles.ts` holds the four artwork palettes (deliberately outside `globals.css`). Names are always real text over drawn artwork — never AI-generated images, which misspell them; not Satori/`next/og` either, which can't shape Arabic. Files are rendered before the tap because iOS only opens the share sheet during one.
  - `src/lib/life-dates.ts` — `lifeDates()`, the only way to print a person's dates. A missing death date means "not recorded", never "alive": most people here are ancestors.
  - `src/lib/use-mounted.ts` — hydration-safe "mounted" flag; use it instead of `useEffect(() => setMounted(true), [])`, which fails lint.
- `mobile/` — Expo phone app (Expo Router). `pnpm` with a hoisted layout, separate from `web/`. CI: `.github/workflows/ci-mobile.yml`.
  - `src/theme/tokens.ts` — every colour, size and font; ESLint rejects hex values, `left`/`right` styles and React Native's own `Text` anywhere else.
  - `src/components/ui/` — the design system. `Avatar` draws a figure without a face when there is no photo: never invent what an ancestor looked like.
  - `src/lib/api.ts` — `api()`, the only place that calls the API; unwraps the envelope, signs out on a refused session. `src/lib/session.tsx` keeps the token in the phone's secure storage.
  - `src/lib/family.ts` — turns people + relationships into parents, spouses (several), children and generation order. `src/lib/person.ts` — the only way to print a name or dates. `src/lib/story.ts` — cuts a long `bio` into pages.
  - `src/lib/queries.ts` — `useFamily()`, `usePerson()`; query keys live in `query-options.ts`.
  - `src/app/(auth)/` signed-out screens, `(app)/` signed-in ones, `invite/[token]` either. An invitation is single-use: claim it on a tap, never on open.
  - `messages/fr.json` + `src/lib/i18n.tsx` — `use-intl`, same ICU format as the website's next-intl.
- `docker-compose.yml` — Postgres for local dev only. Production is `api/docker-compose.prod.yml`.
- `infra/deploy.sh` — server-side deploy script, installed by hand on the VPS (never by the pipeline). `infra/proxy/mbokk.conf` is the retired droplet's vhost, unused.
- `mbacke-genealogy-app.tsx` — original single-file demo, hardcoded to the Mbacké/Mouride lineage. Source of `familyDataStore` seed data (see Phase 1) and the tree-visualization UI to be generalized (see Phase 7). Do not extend this file further — it is scaffolding input, not the app.
- `docs/mvp-plan.md` — full decision log + phase-by-phase build plan. Treat locked decisions here as binding; treat unchecked phase items as the backlog.

## Architecture Laws

- NEVER build real-time collaborative editing — model is async propose/approve only (contributors propose, tree admin/owner approves).
- ALWAYS make privacy per-person, not per-tree — `people.is_public` defaults true, opt-out per individual.
- ALWAYS allow relationships to reference people owned by a *different* family tree — this is how cross-family links work; do not add a separate "link" table for this.
- NEVER let a person become their own ancestor — `StoreRelationshipRequest::withValidator()` calls `Person::wouldCreateCycle($parentId, $childId)` before any `parent_of` insert. Don't add a new relationship-writing path without the same check. The one exception is `Person::createWithRelative()` (`relative_id`/`relation`/`other_parent_id` on `POST /trees/{slug}/people`): a person who doesn't exist yet can't close a loop.
- Contributor writes ALWAYS go through `edit_proposals`; only owner/admin write directly to `people`/`relationships` — enforced via `PersonPolicy`. Adding a relationship checks the *acting* person's tree only, never the target's — that's what makes cross-family linking possible without needing rights on the other family's tree.
- Backend controllers ALWAYS use dedicated `FormRequest` + API `Resource` classes — no inline `$request->validate()`, no bare Eloquent models in a JSON response (see `app/Http/Controllers/`).
- Every API response ALWAYS goes through `ApiResponse::success()`/`::error()` (`app/Http/Responses/ApiResponse.php`) — never `response()->json()` directly in a controller. New exception types that should render as JSON errors get a handler in `bootstrap/app.php`, not a per-controller try/catch.
- Auth is phone-based ONLY — no email/password flow. The app NEVER sends SMS/WhatsApp/any message: joining an existing tree happens by claiming an admin-shared invite link (`InviteToken`, single-use, expiring), not a sent code; the only self-serve path is bootstrapping a brand-new first tree (`POST /auth/register`), which is trust-on-first-use and explicitly refuses to work on an already-registered phone number (that would make it an account-takeover backdoor around the invite-link model). `users.name` is nullable because the row can be created before a name exists (at invite time, or at bootstrap if left blank). A returning user with an already-registered phone recovers a session via `POST /auth/login` (phone + PIN, added 2026-07-30 to close the dead end where a sole tree owner who lost their token had no other admin to re-invite them) — but this is *not* self-serve login recovery in the OTP/password-reset sense: it only works once `pin_hash` is already set, and there is still no way to set or reset a PIN from an unauthenticated state. `AccessRequestController` remains the fallback for accounts with no PIN yet — it only makes the ask for a fresh invite, resolving one always still means a real admin action.
- A PIN (`users.pin_hash`) gates `EditProposalController::approve`/`reject` (where it's still trust-on-first-use set) **and**, as of 2026-07-30, `AuthController::login` (session recovery) — never an app-open lock, and `login` never sets a PIN itself, only checks one that already exists. Extending PIN usage further needs the same reasoning re-applied: is trust-on-first-use safe here, or does the target account already have a real owner who'd be taken over?
- Public person/search pages must be SSR/SSG (SEO-driven); authenticated tree-editing views are client-fetched (TanStack Query) — don't invert this.
- NEVER loosen the request regex in `infra/deploy.sh` or give CI a broader SSH key — the VPS is shared with other apps, and that script is the security boundary.
- NEVER publish a host port in `api/docker-compose.prod.yml`, and keep every container memory-capped — only the shared edge proxy faces the internet.
- Migrations must stay compatible with the previous release — an automatic rollback restores code, never schema.
- Do not architect for national scale — this is explicitly a small/personal-project-scale system for now.
- UI components are shadcn/ui (`base` library + Tailwind, copy-in) — do not pull in a separate styled component library (Mantine/Chakra/MUI) alongside it, and do not restore shadcn's default theme (see `web/src/app/globals.css`).

## Product and Design Rules

`docs/design-system.md` is the full reference; read it before building any screen.

- The register is mostly about people who have **died**. NEVER imply someone is alive because a date is missing, and never add social features (feed, chat, reactions).
- ALWAYS design for someone who cannot read: a face, an icon and a colour must be enough. Every icon still has a word beside it.
- One meaning per colour: orange = voice, green = yes/next/send, red = no/delete, indigo = Mbokk. Never decorative, never the only signal.
- One main action per screen. Touch targets 56 px (minimum 48), text never under 15 px.
- NEVER ship a control that does nothing — e.g. no listen button until a recording exists.
- Every screen handles loading, empty, error (with retry) and content.
- Missing facts are left out, never guessed: dates, genders, relationships, spellings.
- `/mobile`: colours, sizes and fonts come from `src/theme/tokens.ts`, components from `src/components/ui`, strings from `messages/`. Use `start`/`end`, not `left`/`right` — Wolof in Arabic letters reads right to left.

## Working Rules

- One pull request per topic, small enough to review in one sitting, and say in it what was checked and what was not.
- A deploy that says "success" is not proof: open the live page or endpoint before reporting it works.
- When a rule here stops being true, fix it in the same pull request.

## Coding Conventions

- `people.name_ar` is typed by the family and includes the title — never transliterate it automatically. `birth_order` is the rank among siblings.
- New backend code goes under `/api` (Laravel), website code under `/web` (Next.js), phone app code under `/mobile` (Expo) — never at repo root.
- Relationship rows use `type: parent_of | spouse_of`; spouse rows support polygamy (multiple `spouse_of` rows per person) — never model marriage as a single nullable spouse field.
- French-only user-facing strings for MVP, routed through `next-intl` scaffolding even though only one locale ships — don't hardcode strings that bypass i18n.

## Anti-patterns

- ❌ Real-time sync (websockets/CRDTs for tree editing) → ✅ async edit_proposals + approval
- ❌ Separate `family_links` table for cross-tree connections → ✅ `relationships` rows referencing people in another tree directly
- ❌ Single spouse field on `people` → ✅ multiple `spouse_of` relationship rows (polygamy support)
- ❌ Blocking/hardcoded English or French-only strings outside next-intl → ✅ scaffold via next-intl now, even for French-only MVP content
- ❌ Extending `mbacke-genealogy-app.tsx` in place → ✅ port its logic into `/web` as a generalized, data-driven component (Phase 7)
- ❌ Inline `$request->validate()` / returning raw models from a controller → ✅ `FormRequest` + API `Resource` (`app/Http/Requests/`, `app/Http/Resources/`)
- ❌ Ad-hoc role checks scattered in controllers → ✅ a `Policy` (see `PersonPolicy`), invoked from the `FormRequest::authorize()` or via `Gate::authorize()`
- ❌ `response()->json([...])` built ad-hoc per controller → ✅ `ApiResponse::success()`/`::error()` — one envelope shape everywhere
- ❌ Checking the *target* person's tree when adding a relationship → ✅ only check the acting (route) person's tree — the target may legitimately belong to another family
- ❌ A `render()` handler for `AuthorizationException` alone → ✅ handle `AccessDeniedHttpException` too (Laravel converts the former to the latter before dispatch)

## Key Files

- `docs/mvp-plan.md` — canonical source of decisions, data model, and phase checklist; consult before making any architectural choice.
- `docs/design-system.md` — meaning of colours, type, touch sizes and screen rules; `docs/mobile-plan.md` — the phone app's steps and what is deliberately left for later.
- `docs/deploy-api.md` — how the API is deployed, configured and rolled back; read before touching `infra/`, `api/Dockerfile`, `api/docker/` or the deploy workflow.
- `api/routes/api.php` — all backend routes live here, not `routes/web.php`.
- `api/config/cors.php` — origin allowlist, driven by `FRONTEND_URL`. Also read via `config('app.frontend_url')` (`api/config/app.php`) to build shareable invite links in `TreeMemberController@store` — same env var, two consumers.
- `api/app/Models/User.php` — has `HasApiTokens`; this is where Sanctum token issuance hangs off.
- `api/app/Models/Person.php` — `wouldCreateCycle()` cycle guard and the `children()`/`parents()`/`spouses()` relations; consult before touching relationship-writing code.
- `api/app/Policies/PersonPolicy.php` — the owner/admin write check + `view()` privacy gate, plus the `proposeCreate()`/`proposeOnPerson()` any-member abilities that route contributor writes into `edit_proposals`; every future Person/Relationship endpoint should reuse or mirror this.
- `api/app/Http/Requests/StoreRelationshipRequest.php` — cycle + duplicate validation; the reference implementation for any future relationship-writing endpoint.
- `api/app/Http/Controllers/EditProposalController.php` — `applyProposal()` is where an approved proposal's stored `payload` gets replayed into a real `Person`/`Relationship` write; the reference for adding a new proposable action.
- `web/next.config.ts` — wires the next-intl and Serwist build plugins (Serwist disabled outside `NODE_ENV=production` — Turbopack dev doesn't support it); both wrap the config object, order matters if a third plugin is added.
- `web/components.json` — shadcn/ui config (`base` library, not Radix).

## Environment

- `api/.env.example` — `FRONTEND_URL`/`SANCTUM_STATEFUL_DOMAINS` (Next.js origin, drives CORS), `DB_*` (Postgres on port 5433, see docker-compose note above).
- `web/` reads `NEXT_PUBLIC_API_URL` (Laravel origin); set it in `web/.env.local`. No `web/.env.example` is committed — `web/.gitignore` excludes `.env*`.
- `api/deploy/prod.env` — production config, SOPS/age-encrypted; only the server can decrypt it. Never commit a decrypted copy.
- PHP is pinned to an exact patch release in `api/Dockerfile` — security updates need an explicit bump.
- Ports: API on 8000, web on 3000, Postgres on 5433 (host) — not 5432, already taken locally.
- Start Postgres before running API migrations: `docker compose up -d` from the repo root.
