## Why

The application currently hardcodes `EURL BOUSFOR GEN TRADING` branding, legal identifiers (RC, ART, IF), contact details, industry-specific copy ("outillage & quincaillerie"), and the default product brand (`WEHAND`) across the UI shell, backend defaults, and 10 printable document templates. To sell and deploy this software to other companies, administrators need a single, configurable company profile per installation that white-labels both the application experience and every generated document without code changes.

## What Changes

- **Singleton Company Settings Storage & API**: Add a `company_settings` table (Model A: one configurable company profile per installation) storing:
  - **Public branding**: `short_name` (sidebar, login, tab title), `tagline` (login subtitle), and optional `logo_data_url` (PNG/JPG/WebP/SVG, capped at 512 KB, stored in PostgreSQL for Render ephemeral-disk compatibility, with an initials badge fallback when unset).
  - **Legal & document identity**: `legal_name` (Raison sociale), optional `facture_name` (Intitulé Facture Fiscale override falling back to `legal_name`), `activity` (document subtitle), `capital`, HQ `address`, HQ `phone`, `email`, and fiscal identifiers `rc`, `nif`, `art`, `nis`.
  - **Operational preferences**: optional `default_brand` (blank by default) and `showroom_prefix_enabled` boolean toggle.
- **Security-Scoped Endpoints**: Expose `GET /api/company/public` (unauthenticated, returning only `shortName`, `tagline`, `logoDataUrl`, and `legalName` for the login page/copyright) alongside authenticated `GET /api/company` and admin-only `PUT /api/company` (with audit logging).
- **Admin Configuration Screen**: Add an `Administration → Entreprise` (`/admin/company`) settings view where Admins can edit all company fields, upload/remove the app logo, configure the multi-warehouse showroom option, and preview headers live.
- **Full App White-Labeling**: Replace all hardcoded Bousfor branding and static `logo.png` references across `DashboardLayout.vue`, `AuthLayout.vue`, `router/index.ts`, and `index.html`, and neutralize hardcoded industry copy.
- **Dynamic Document Headers (Text-Only)**: Wire all 10 printable document templates and printable report views to live company settings (no logo on printed documents; updating company settings immediately reflects on all documents, including historical ones):
  - **Facture Fiscale (`FactureDocument.vue`)**: Always displays HQ `address` and `phone`, `factureName || legalName`, `activity`, `capital`, `email`, and legal footer with `RC`, `Art`, `IF`, and `NIS`.
  - **Bon de Caisse (`InvoiceDocument.vue`)**: Displays HQ `address` and `phone` by default; when multiple active warehouses exist and `showroomPrefixEnabled` is enabled, displays `SHOWROOM <Warehouse>` and warehouse phone (falling back to HQ phone).
  - **All other slips, catalogs, and printable reports**: Read `legalName` / `shortName` and `activity` dynamically from the company store.
- **Configurable Default Product Brand**: Replace all hardcoded `'WEHAND'` defaults (DB column default, `POST /api/products`, Excel bulk import, and product modal) with `company_settings.default_brand` (blank by default), leaving existing product rows untouched.

## Capabilities

### New Capabilities
- `company-profile-settings`: Singleton company configuration schema, public vs. authenticated/admin API endpoints, logo upload validation and storage, and the Admin Company Settings management view.
- `white-label-branding`: Dynamic white-labeling of the application shell (sidebar, login, tab titles, initials fallback) and centralized dynamic company headers across all printable documents, including HQ-strict Facture Fiscale headers and conditional multi-warehouse Showroom headers on Bons de Caisse.

### Modified Capabilities
- `product-brand-default`: Replace hardcoded `'WEHAND'` default brand requirements in UI, API, and schema default with the configurable `company_settings.default_brand` setting (blank when unset) while preserving existing persisted product brands.
- `transfer-transport-slip`: Replace the hardcoded `EURL BOUSFOR GEN TRADING IMP.EXP` transport slip header requirement with the configured company profile's legal name and activity subtitle.

## Impact

- **Database**: New `company_settings` table in `backend/src/db/schema.ts` plus `ALTER TABLE products ALTER COLUMN brand SET DEFAULT ''` (no backfill on existing rows).
- **Backend**: New `backend/src/routes/company.routes.ts` mounted in `backend/src/server.ts`; updated default brand resolution in `backend/src/routes/product.routes.ts`.
- **Frontend**: New `company.service.ts`, `useCompanyStore`, and `frontend/src/views/admin/CompanySettingsView.vue`; updates to `router/index.ts`, `index.html`, `DashboardLayout.vue`, `AuthLayout.vue`, `ProductListView.vue`, `excelImport.service.ts`, 7 printable document components (`FactureDocument`, `InvoiceDocument`, `PickupSlipDocument`, `TransportSlipDocument`, `RefundDocument`, `ProductCatalogDocument`, `ProductPriceListDocument`), and 3 printable report views (`FinancialReportsView`, `StockValuationView`, `ClientProfileView`).
- **Scope Boundary**: Model A (single company per installation) only; multi-tenant / multi-company switching is explicitly out of scope for this change.
