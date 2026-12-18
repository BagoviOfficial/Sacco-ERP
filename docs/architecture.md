# Architecture Decisions

## Application shape
One Next.js App Router application, one PostgreSQL database and clearly separated domain modules. This is a modular monolith. Avoid microservices and unnecessary abstraction until operational evidence justifies them.

## Technology direction
- Next.js 16 Active LTS, stable patch only
- React 19, TypeScript and Node.js 26 Active LTS
- PostgreSQL
- Drizzle ORM and drizzle-kit
- Zod validation
- Better Auth, subject to compatibility and security review
- shadcn/ui with Base UI primitives and Tailwind CSS 4
- Kiranism Next Shadcn Dashboard Starter as the MIT-licensed dashboard foundation
- Spreadsheet library selected after a current maintenance/licence review
- Tesseract OCR engine 5.5.5 installed as a server utility
- PDF.js for text extraction from searchable PDFs; Poppler utilities may render scanned PDFs for Tesseract
- QRCode library for QR generation
- Provider adapters for M-Pesa, SMS and WhatsApp

## Dashboard
Adopt the actively maintained, MIT-licensed Kiranism Next Shadcn Dashboard Starter. It targets Next.js 16, React 19 and Tailwind CSS 4. Retain useful dashboard patterns; remove demo pages and paid-provider lock-in. Do not make Clerk or another paid service mandatory.
Source: https://github.com/Kiranism/next-shadcn-dashboard-starter

## Data and security principles
- Person identity, membership, truck ownership and parcel-store operation are separate relationships.
- Compliance records belong to vehicles.
- Customer/service access is independent of membership.
- Uploaded files are private and accessed only through authorised routes.
- OCR output is untrusted input and requires human review.
- Provider secrets are encrypted and never committed.
- Audit membership, ownership, compliance approval, payment and permission changes.
- Validate file extension, MIME type, size and content; use generated storage keys.
