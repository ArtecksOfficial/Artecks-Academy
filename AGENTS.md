# Artecks Academy (academy.artecks.com)

The website where parents see classes, book, pay and follow their child's progress. Next.js 16, React 19, TypeScript, Tailwind. Vercel deploys it. This repo is **public**: anything you commit can be read by anyone.

## Rules that come first

1. **Merging to `main` puts it live.** Never push to `main` and never merge a PR yourself. Open a PR and wait until Issac says yes to that exact PR.
2. **One branch per change.** Start from the latest `main`. Keep the change small and leave unrelated code alone.
3. **Run the checks below before you open a PR,** and write in the PR what you ran and what happened. Say so plainly if something failed or was skipped.
4. **Never commit secrets,** customer details or children's details. Don't print environment values.
5. **Ask before** spending money, sending messages, deleting data, changing live settings or adding a paid service.
6. If you aren't sure, stop and ask. A short question is cheaper than a wrong change on the live site.

Issac reads English best. Keep PR descriptions short and in plain words: what changed, what you tested, what he should look at.

## Run and check

```
npm install --legacy-peer-deps
npm run dev          # local site
npm run typecheck
npm test
```

`next dev` rewrites `next-env.d.ts`. Restore it before you commit: `git checkout next-env.d.ts`.
Check the Vercel build on the PR too. It must succeed before a merge.

## Where things are

- `src/app/<page>/`: one folder per page. `src/app/components/`: shared parts
- `src/app/api/`: passes the browser's requests on to the Django server
- `src/lib/nav.ts`: menu for phone and computer. `src/app/components/SiteFooter.tsx`: footer
- `src/lib/prices.ts`, `src/lib/coins.ts`, `src/lib/starter-pack.ts`: prices, coins and the AI Starter Pack
- `ios/`: the iPhone app, built with Capacitor. Files ending `.ios.tsx` and `.web.tsx` are per platform

## Rules for this site

- Every text exists in Traditional Chinese and English (`useLanguage()`, usually `zh ? "..." : "..."`). Change both. New Chinese should be read by someone fluent.
- Most parents use a phone. Look at 390px wide first, then a computer. Nothing may scroll sideways.
- Prices, coins and ages come from the server where possible. If a rule is on both sides, change the server repo first and merge it first.
- Parents see "coins" (金幣). The code and database still say XP. Don't rename the code.
- No leaderboards and no comparing children.
- Kid Mode hides parent pages. Links marked `guardianOnly` must stay hidden there.
- Be extra careful with login, booking and payment pages. Say in the PR exactly how you tested them.

Last checked: Dec 23, 2026. If something here is wrong, fix it in the same PR.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
