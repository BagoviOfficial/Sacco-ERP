# Open-Source Dependency Policy

1. Use actively maintained open-source projects with public source code.
2. Verify licence and commercial-use compatibility before adoption.
3. Review recent releases, commits, security advisories and framework compatibility.
4. Pin exact versions and commit the lockfile.
5. No canary, beta, experimental or abandoned production dependencies.
6. Prefer established modules over custom infrastructure.
7. Keep dependency count small and remove unused packages.
8. Reassess dependencies during maintenance and major upgrades.

## Selected and candidate modules
| Need | Candidate | Licence / decision |
|---|---|---|
| Admin dashboard | Kiranism Next Shadcn Dashboard Starter v2 | MIT; selected as dashboard foundation |
| UI primitives | shadcn/ui + Base UI | Open source; use required components only |
| Icons | Lucide React 1.94.0 | ISC |
| Database | PostgreSQL | PostgreSQL Licence |\n| Framework | Next.js 16.5.3 | MIT; Active LTS line |\n| UI runtime | React / React DOM 19.3.1 | MIT |\n| Runtime | Node.js 26 LTS | MIT |\n| Type checking | TypeScript 6.0.3 | Apache-2.0; pinned for Next ESLint compatibility |\n| Validation | Zod 4.6.7 | MIT |\n| Auth adapter | Better Auth / Drizzle Adapter 1.7.30 | MIT |\n| PostgreSQL driver | pg 8.23.1 | MIT |
| ORM | Drizzle ORM 0.45 stable line | Apache-2.0; use stable 0.x, not release candidates |
| Authentication | Better Auth | MIT; verify framework support and advisories at integration |
| OCR engine | Tesseract 5.5.5 CLI | Apache-2.0; maintained native engine |
| Searchable PDF text | PDF.js 6.5.438 | Apache-2.0 |
| Scanned PDF rendering | Poppler utilities | Open source; install from supported OS packages |
| Spreadsheet import/export | Selection pending | Must pass maintenance, security and licence review before adoption |

Tesseract.js is not selected: its own documentation states that it does not support PDF input. Use the maintained Tesseract engine with a simple server-side process, and use PDF.js/Poppler for PDF handling.

## Explicit exclusions
- No mandatory paid dashboard, authentication or OCR provider.
- No closed-source proprietary module where a suitable maintained open-source alternative exists.
- No unmaintained template simply because it looks attractive.
- No third-party code copied without retaining required licence notices.

Dashboard source: https://github.com/Kiranism/next-shadcn-dashboard-starter
Live demo: https://shadcn-dashboard.kiranism.dev
