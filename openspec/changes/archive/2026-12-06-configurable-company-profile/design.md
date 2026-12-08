## Context

The application is a multi-warehouse commercial distribution & POS system (Vue 3 + Pinia frontend, Express + PostgreSQL backend, deployed on Render). Currently, company branding, legal identifiers, industry copy, and the default product brand (`WEHAND`) are hardcoded directly into 14+ frontend/backend files and the PostgreSQL schema. There is no `company_settings` table or admin configuration UI.

To commercialize and sell the application to other companies (one deployment per buyer), the entire app experience and all 10 printable document templates must read dynamically from a single admin-editable company profile.

## Goals / Non-Goals

**Goals:**
- Provide a single, authoritative `company_settings` record per installation editable by `ADMIN` users via `/admin/company`.
- White-label the entire application UI (top header, sidebar, login screen, copyright notice, dynamic browser tab title, and neutral industry copy) including optional logo upload with an automatic initials badge fallback.
- Drive all 10 printable documents and printable report views from live company settings (text-only headers — no logo on printed documents), reflecting updates immediately without snapshotting issuer info on old invoices.
- Enforce headquarters-only address & phone on `Facture Fiscale` (including `NIS`), while giving multi-warehouse companies an opt-in `SHOWROOM` prefix toggle scoped strictly to `Bon de Caisse`.
- Replace hardcoded `'WEHAND'` defaults with an optional `default_brand` setting (blank by default) without mutating existing product rows.
- Keep fiscal identifiers behind authentication while exposing minimal public branding for the unauthenticated login page.

**Non-Goals:**
- Multi-tenant SaaS or multi-company switching within a single installation (would require `company_id` scoping across all tables, per-company invoice numbering, and cross-company RBAC — intentionally excluded as a separate future proposal if ever needed).
- Printing company logos on A4 documents / invoices.
- Historical issuer snapshotting on `factures` or `sales`.
- Per-company invoice/facture numbering sequences or currency/locale switching.

## Decisions

### 1. Singleton `company_settings` Table (`id = 1` CHECK constraint)
- **Choice**: Create a dedicated `company_settings` table constrained to a single row (`id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1)`) rather than a generic key-value `app_settings` table.
- **Rationale**: Strong SQL typing, clear column constraints, atomic single-row reads/updates, and straightforward TypeScript mapping. An `INSERT ... ON CONFLICT (id) DO NOTHING` seed during `initSchema()` guarantees the row always exists on fresh and upgraded databases with neutral defaults (`short_name = 'Mon Entreprise'`, `legal_name = 'Mon Entreprise'`, `default_brand = ''`, `showroom_prefix_enabled = FALSE`).
- **Alternatives considered**: Generic `(key, value)` JSONB table — rejected because typed columns make validation, defaults, and public/private field projection explicit and less error-prone.

### 2. Three Name Fields (`short_name`, `legal_name`, `facture_name`)
- **Choice**: Store `short_name` (UI chrome, sidebar, login, browser tab), `legal_name` (standard documents, Bons de Caisse, slips, catalogs, copyright), and optional `facture_name` (Facture Fiscale header, falling back to `legal_name` when blank).
- **Rationale**: Real-world Algerian commercial entities frequently display a distinct fiscal header (e.g., `... VENTE EN GROS`) on Factures Fiscales compared to their everyday commercial header (`... IMP.EXP`) and short brand name (`BOUSFOR HOSNA`). Adding the nullable `facture_name` now prevents a breaking schema migration later while remaining invisible to buyers who only need one legal name.

### 3. Logo Storage in PostgreSQL as Validated Base64 Data URL
- **Choice**: Store `logo_data_url TEXT` directly in `company_settings` (accepting `image/png`, `image/jpeg`, `image/webp`, or `image/svg+xml`, capped at 512 KB decoded / ~700 KB encoded).
- **Rationale**: Backend deployments run on Render, where local filesystem uploads are ephemeral and lost on every redeploy/restart. Storing a small logo in PostgreSQL requires zero external object storage (S3/R2), survives redeploys, and integrates cleanly with the existing `express.json({ limit: '10mb' })` middleware.
- **Security**: Validate MIME prefix and payload size server-side; render exclusively inside `<img :src="logoDataUrl">` (never `v-html`), which sandboxes SVG content against script execution. When `logo_data_url` is null/empty, render a styled initials badge computed from `short_name`.

### 4. Split Public vs. Authenticated API Endpoints
- **Choice**:
  - `GET /api/company/public` (and `/company/public`) — **unauthenticated**: returns strictly `{ shortName, legalName, tagline, logoDataUrl }`.
  - `GET /api/company` (and `/company`) — **authenticated** (`authenticate`): returns the full company profile including `factureName`, `activity`, `capital`, `address`, `phone`, `email`, `rc`, `nif`, `art`, `nis`, `defaultBrand`, `showroomPrefixEnabled`.
  - `PUT /api/company` (and `/company`) — **admin-only** (`authenticate`, `requireRole('ADMIN')`): validates fields, updates row `id = 1`, records an `audit_logs` entry (`action: 'UPDATE_COMPANY_SETTINGS'`), and returns the updated profile.
- **Rationale**: `AuthLayout.vue` and `router.afterEach` need branding before login, while fiscal IDs (`rc`, `nif`, `art`, `nis`, `capital`, `email`, `phone`) should remain behind authentication per `api-security-hardening`.

### 5. HQ vs. Showroom Header Resolution Rules
- **Facture Fiscale (`FactureDocument.vue`)**: Always renders `company.factureName || company.legalName`, `company.activity`, `company.capital`, `company.address` (HQ), `company.phone` (HQ), `company.email`, and legal footer `RC`, `Art`, `IF` (`company.nif`), `NIS` (`company.nis`). Warehouse name and warehouse phone are never substituted onto Facture Fiscale.
- **Bon de Caisse (`InvoiceDocument.vue`)**:
  - When `company.showroomPrefixEnabled` is `true` **and** the installation has more than 1 active warehouse: renders `SHOWROOM <warehouseName>` (avoiding double `SHOWROOM` prefix) and the sale warehouse's phone number (falling back to `company.phone` if the warehouse phone is blank).
  - Otherwise (single-warehouse deployments or toggle disabled): renders `company.address` (if present) and `company.phone` (HQ) with no `SHOWROOM` prefix.
- **Other Printable Documents**: `PickupSlipDocument`, `TransportSlipDocument`, `RefundDocument`, `ProductCatalogDocument`, `ProductPriceListDocument`, `FinancialReportsView`, `StockValuationView`, and `ClientProfileView` read `company.legalName` (or `company.shortName` where appropriate) and `company.activity` from `useCompanyStore()`, dropping hardcoded Bousfor and `DISTRI-TOOLS DZ` strings.

### 6. Configurable Default Brand & Schema Migration
- **Choice**: Alter `products.brand` default from `'WEHAND'` to `''` (`ALTER TABLE products ALTER COLUMN brand SET DEFAULT ''`) while leaving all existing rows untouched.
- **Backend**: `POST /api/products` and `POST /api/products/bulk-import` read `company_settings.default_brand` when an incoming item omits `brand` or passes whitespace; if `default_brand` is blank, persist `''`.
- **Frontend**: `ProductListView.vue` and `excelImport.service.ts` initialize empty brand fields from `companyStore.profile.defaultBrand` (empty string when unset) and update the placeholder from `"WEHAND"` to a neutral example (e.g., `"Ex: Marque"`).

### 7. Frontend Pinia Store & Hydration Lifecycle
- **Choice**: Create `useCompanyStore` (`frontend/src/stores/company.store.ts`) with `fetchPublicBranding()` (called on app startup in `main.ts` / `AuthLayout.vue`) and `fetchCompanyProfile()` (called on authenticated layout mount in `DashboardLayout.vue` and after login/save).
- **Document title reactivity**: `router.afterEach` and a watcher on `companyStore.shortName` update `document.title` to `${routeTitle} | ${companyStore.shortName}` so changes apply live without reloading the browser. `index.html` uses a neutral fallback `<title>Gestion Commerciale</title>`.

## Risks / Trade-offs

- **[SVG Logo XSS Risk]** → Never inject `logo_data_url` via `v-html`; render strictly inside `<img :src="...">`, enforce MIME whitelist (`image/png`, `image/jpeg`, `image/webp`, `image/svg+xml`) and 512 KB cap on both frontend and backend.
- **[Unconfigured Fresh Installation Empty Headers]** → Seed neutral defaults (`Mon Entreprise`) on schema init and conditionally omit empty optional rows (e.g., `v-if="companyCapital"`, `v-if="companyEmail"`, `v-if="companyAddress"`) in `FactureDocument.vue` and other templates so documents never print broken labels like `"AU CAPITAL DE: "` or `"E-MAIL "` with blank values.
- **[Existing Bousfor Deployment Upgrade]** → Existing databases upgrading to this change will initially receive the neutral seeded `company_settings` row until an Admin fills in their company details in `/admin/company`; document this clearly in release/deployment notes so an existing operator populates their profile right after upgrade.
- **[Extra Query on Product Creation / Bulk Import]** → `company_settings` is a 1-row primary-key lookup (`WHERE id = 1`), taking sub-millisecond time; bulk import fetches `default_brand` once per request before iterating rows.

## Migration Plan

1. Deploy backend with `initSchema()` creating `company_settings` (with singleton `id = 1` seed) and running `ALTER TABLE products ALTER COLUMN brand SET DEFAULT ''` (no data rewrite on existing `products` rows).
2. Mount `/api/company` and `/company` routes in `server.ts`.
3. Deploy frontend with `useCompanyStore`, `/admin/company`, updated layouts, router title hook, product forms, and all 10 printable templates.
4. On any existing deployment (such as Bousfor), an Admin opens `Administration → Entreprise` once and enters the company's branding, HQ contact details, fiscal IDs, optional default brand, and showroom preference.
5. **Rollback**: Reverting application code is non-destructive; `company_settings` remains harmlessly in PostgreSQL and existing product/invoice data is untouched.
