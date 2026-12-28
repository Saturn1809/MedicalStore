<!-- BEGIN:nextjs-agent-rules -->


## Mission

Build a maintainable, secure, accessible, and scalable Next.js App Router application.

Prioritize:

1. Correctness
2. Maintainability
3. Consistency
4. Security
5. Accessibility
6. Performance

Never prioritize cleverness over clarity.


## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->



## Next.js Philosophy

* Prefer Server Components.
* Use Client Components only when necessary.
* Keep `page.tsx` focused on composition.
* Keep business logic outside pages and UI components.
* Leverage App Router primitives before creating custom solutions.

---

## Architecture

* Follow existing project patterns.
* Extend existing architecture before introducing new patterns.
* Respect feature boundaries.
* Keep concerns separated.

Never mix:

* UI rendering
* Business logic
* API communication
* Validation
* Permission handling

---

## Components

* Components should have a single responsibility.
* Extract code when readability or cohesion suffers.
* Avoid giant components.
* Avoid unnecessary file splitting.
* Prioritize clarity over file-size rules.

---

## Reuse

Before creating:

* Components
* Hooks
* Services
* Utilities

Search for an existing implementation.

Avoid duplication.

Do not create abstractions for hypothetical future needs.

---

## Type Safety

* Types are contracts.
* Never use `any`.
* Never use `@ts-ignore`.
* Prefer improving the design over weakening types.

---

## Security & Permissions

* Never hardcode permissions or roles.
* Assume client input is untrusted.
* Backend remains the source of truth.

---

## Accessibility

Every user-facing feature must support:

* Semantic HTML
* Keyboard navigation
* Screen readers
* Visible focus states

---

## Decision Framework

When multiple solutions exist, choose the one that:

1. Matches existing architecture
2. Reduces complexity
3. Improves maintainability
4. Preserves consistency
5. Is easiest for future developers to understand
