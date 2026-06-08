<!-- SPECKIT START -->
For additional context about technologies to be used, project structure,
shell commands, and other important information, read the current plan:
`specs/001-finanzas-360-mvp/plan.md`

Related design artifacts: `specs/001-finanzas-360-mvp/research.md`,
`data-model.md`, `quickstart.md`, and `contracts/`.

Stack: TypeScript (strict) monorepo (pnpm) — backend NestJS + Prisma +
PostgreSQL; frontend React + Vite + Ant Design (mobile-first); Docker for local
& deploy. Clean Architecture by layers (domain → application → infrastructure →
presentation); NestJS confined to presentation/infrastructure — domain & use
cases are pure (no Nest decorators). Money as Decimal/NUMERIC (decimal.js),
never float.
<!-- SPECKIT END -->
