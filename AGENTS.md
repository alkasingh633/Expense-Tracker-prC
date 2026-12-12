# Project rules

- Use generated shadcn/ui components for interactive controls, tables, cards, badges, dialogs, selects, alerts, tabs, sidebars, tooltips, and empty states. Add components with `npx shadcn@latest add <name>`.
- Keep page styling in Tailwind utilities and semantic CSS variables. Do not add page CSS files or hardcode UI colors.
- Write frontend code in TypeScript. Keep `strict` enabled in `frontend/tsconfig.json`.
- Use TanStack Query for server state. Use React Hook Form, Zod, and shadcn Field primitives for forms.
- Use shadcn Sonner for notifications and `lib/format.ts` for money and date formatting.
- Define categories and payment methods once in `frontend/src/lib/constants.ts` and mirror them in backend validation.
- Label inputs, give icon-only buttons accessible names, use focus-managed shadcn dialogs, and include non-color income/expense indicators.
- Validate all backend bodies and query strings with Zod. Build Mongoose filters from validated/whitelisted data and scope all user data by the authenticated user.
- Never return password hashes or authentication tokens in JSON. Set the auth token only in the httpOnly cookie; retain Bearer support for tests.
- Before finishing a phase, run frontend lint, typecheck, build, and tests, and backend tests once the backend suite is present.
- Do not leave dead imports, commented-out code, console calls, or unused styles/dependencies.
