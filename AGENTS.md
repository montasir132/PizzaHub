<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

# PizzaHub client

Single-package Next.js 16 (App Router) app — no monorepo/workspaces. Stack: React 19, Tailwind CSS v4, HeroUI v3, `motion` v15 + lucide-react, Better Auth with MongoDB.

## Commands

- `npm run dev` — dev server (Turbopack is the default; no flag needed)
- `npm run lint` — ESLint flat config (`eslint-config-next`); does **not** typecheck
- `npx tsc --noEmit` — typecheck (there is no npm script for it)
- `npm run build` — production build
- Verification order: `npm run lint` → `npx tsc --noEmit` → `npm run build`
- **No test runner is installed** — don't invent test commands or create test files.

## Structure (source root is `src/`, alias `@/*` → `./src/*`)

- `src/app/lib/auth.ts` — Better Auth server config: MongoDB adapter, email+password, Google social login, custom `role` field
- `src/app/lib/auth-client.ts` — `createAuthClient` for browser code
- `src/app/api/auth/[...all]/route.ts` — the only API route; every Better Auth endpoint flows through it (never add sibling auth routes)
- `src/app/globals.css` — Tailwind v4 is CSS-first: `@import "tailwindcss"` and there is **no** `tailwind.config.*`. Also imports `@heroui/styles` and defines brand CSS variables (`--primary`, `--secondary`, `--background`, …) — use these instead of hardcoded colors.

## Gotchas

- `next.config.ts` intentionally enables `experimental.agentFeedback` and `reactCompiler`; CSS is routed through the `@tailwindcss/turbopack` loader rule. Leave these on.
- `next/image` remote host allowlist is only `images.unsplash.com`. Any other remote image hostname must be added to `images.remotePatterns` or it fails.
- MongoDB URI in `src/app/lib/auth.ts` is **hardcoded** to `mongodb://localhost:27017/database` (the `MONGODB_URI` in `.env` is not used there). Auth needs a local MongoDB running.
- Env: gitignored `.env` at repo root, no `.env.example`. Keys: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `baseURL`, `MONGODB_URI`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`. Google login needs real credentials; `auth-client.ts` reads the lowercase `baseURL` key.
- Better Auth `role` values are the exact strings `["customer", "vendor ", "admin"]` — `"vendor "` has a trailing space (likely a bug). Confirm with the user before changing role values; existing data may depend on them.
- `disine.pdf` in the repo root (gitignored) is the visual design reference for the site.
- Homepage (`src/app/page.tsx`) is still a "coming soon" placeholder — the real UI is not built yet.
- Animation work: Motion skills live in `.opencode/skills/motion*` (also `.claude/`, `.copilot/`) and a remote Motion MCP is configured in `opencode.jsonc`. Prefer them over hand-rolled animation code.
- The `nextjs-agent-*` comment blocks above are machine-managed by `next dev` — don't edit or delete them; commit them with your work.
- Repo root is this directory; there are no CI workflows (`.github/` does not exist).
