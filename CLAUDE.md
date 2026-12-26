# Issue Board

This file is read at the start of every Claude Code session. Keep it short.

## Token efficiency rules

Goal: minimise unnecessary token use, API cost and context without compromising code quality.

**Before every action, ask: is this necessary to complete the user's request? If not, don't do it.**

1. **Model selection:** Haiku for simple tasks and quick questions. Sonnet for everyday coding, debugging and implementation. Opus only for complex reasoning, architecture and difficult problems.
2. **Context:** Don't scan the entire project unnecessarily; inspect only files relevant to the current task. Don't read generated folders (`node_modules`, `dist`, `build`). Don't reread files already understood. Use `/compact` when a conversation gets lengthy. Start a new conversation for an unrelated task.
3. **Coding:** Identify the relevant files before changing anything. Make targeted changes, not whole-file rewrites. Preserve existing functionality and architecture. Don't modify unrelated components. Avoid unnecessary refactoring or feature additions. Reuse existing components, functions and styles.
4. **Testing:** Run only tests relevant to the change. Don't run the full suite repeatedly, or rerun passing tests unless something changed. Report errors concisely.
5. **Communication:** Keep responses short and factual. No lengthy explanations of straightforward changes. Don't repeat what is established. Summarise what changed, which files were modified and any outstanding issues. Ask questions only when clarification is genuinely necessary.
6. **Documentation:** Keep the project guide below up to date. Update it when a significant architectural change occurs.
7. **Task management:** Break large tasks into small independent stages: understand the requirement, identify relevant files, implement, run targeted tests, report completion. Skip unnecessary planning or investigation for straightforward tasks.

Prioritise efficient execution, minimal context, targeted code changes and reliable results.

## Project guide

**Overview:** Community issue tracker for Huntingdon Terrace. Residents report issues with a photo and follow their status; reports go out by email or WhatsApp.

**Stack:** Next.js 15 (App Router, Turbopack), React 19, TypeScript, Tailwind 4, Framer Motion. Airtable stores the issues, Cloudinary the photos, nodemailer sends email, whatsapp-web.js sends WhatsApp messages. No tests.

**Key files**
- `src/app/page.tsx`: the main screen. `src/app/email-management/`: email reports.
- `src/app/api/issues/route.ts`: reads and writes issues. The other `src/app/api/` routes send reports.
- `src/lib/config.ts`: Airtable and Cloudinary settings. `src/lib/weekly-report.ts`, `email-service.ts`, `email-scheduler.ts`, `scheduler.ts`: reports. `src/lib/whatsapp-service.ts`: WhatsApp.

**Never read or search** the hidden folders in the root (names starting with a dot).

**Conventions:** Categories and statuses must match the Airtable fields (see `README.md`). Keep server settings out of names that start with `NEXT_PUBLIC_`.

**Build and deploy:** `npm install`, `npm run dev` (port 3000), `npm run build`, `npm run lint`. Pushes to `main` deploy to Vercel. Don't run `auto-save.sh`: it commits and pushes every 5 minutes.

**Settings:** `AIRTABLE_API_KEY`, `AIRTABLE_BASE_ID`, `AIRTABLE_TABLE_NAME`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM`, `EMAIL_RECIPIENT`, `NEXT_PUBLIC_CLOUDINARY_*`.

**Limitations:** WhatsApp sending needs a computer that stays on; it can't run on Vercel. This repository is public: never commit sign-in sessions, keys or residents' details.
