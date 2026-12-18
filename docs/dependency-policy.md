# Open-Source Dependency Policy

1. Use actively maintained open-source projects with public source code.
2. Verify licence and commercial-use compatibility before adoption.
3. Review recent releases, commits, security advisories and framework compatibility.
4. Pin exact versions and commit the lockfile.
5. No canary, beta, experimental or abandoned production dependencies.
6. Prefer established modules over custom infrastructure.
7. Keep dependency count small and remove unused packages.
8. Reassess dependencies during maintenance and major upgrades.

## Initial shortlist — verify before installation
| Need | Candidate | Licence |
|---|---|---|
| Admin dashboard | Kiranism Next Shadcn Dashboard Starter | MIT |
| UI primitives | shadcn/ui + Base UI | Open source |
| Icons | Lucide React | ISC |
| Database | PostgreSQL | PostgreSQL Licence |
| ORM | Drizzle ORM | MIT |
| Validation | Zod | MIT |
| Authentication | Better Auth | MIT |
| XLSX | ExcelJS | MIT |
| Image OCR | Tesseract.js | Apache-2.0 |
| Searchable PDF text | PDF.js | Apache-2.0 |
| QR generation | qrcode | MIT |

No mandatory paid dashboard, authentication or OCR provider. Retain third-party licence notices when reusing code.
