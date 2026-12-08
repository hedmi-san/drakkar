## 1. Database Schema & Backend API

- [x] 1.1 Add singleton `company_settings` table (`id = 1` CHECK constraint) with neutral default row seed (`INSERT ... ON CONFLICT (id) DO NOTHING`) and alter `products.brand` column default to `''` (preserving existing rows) in `backend/src/db/schema.ts`
- [x] 1.2 Create `backend/src/routes/company.routes.ts` implementing `GET /public` (unauthenticated branding projection: `shortName`, `legalName`, `tagline`, `logoDataUrl`), `GET /` (authenticated full profile), and `PUT /` (`ADMIN`-only update with required-name validation, logo MIME/512 KB size validation, and `audit_logs` entry)
- [x] 1.3 Mount `companyRoutes` at `/api/company` and `/company` in `backend/src/server.ts`
- [x] 1.4 Update `POST /api/products` and `POST /api/products/bulk-import` in `backend/src/routes/product.routes.ts` to resolve blank/omitted `brand` from `company_settings.default_brand` (falling back to `''`) instead of hardcoded `'WEHAND'`

## 2. Frontend Store, Service & Types

- [x] 2.1 Add `CompanyProfile` and `PublicCompanyBranding` interfaces to `frontend/src/types/index.ts` (or equivalent types file)
- [x] 2.2 Create `frontend/src/services/company.service.ts` with `getPublicBranding()`, `getCompanyProfile()`, and `updateCompanyProfile()`
- [x] 2.3 Create `frontend/src/stores/company.store.ts` (`useCompanyStore`) exposing reactive profile state, computed helpers (`displayName`, `legalName`, `factureHeaderName`, `initials`), `fetchPublicBranding()`, `fetchCompanyProfile()`, and `saveCompanyProfile()`
- [x] 2.4 Hydrate `companyStore.fetchPublicBranding()` on app startup (`main.ts` / `AuthLayout.vue`) and `companyStore.fetchCompanyProfile()` on authenticated app mount (`DashboardLayout.vue`) and post-login

## 3. Admin Company Settings UI

- [x] 3.1 Create `frontend/src/views/admin/CompanySettingsView.vue` with form sections for Identity & App Branding (`shortName`, `legalName`, optional `factureName`, `tagline`, `activity`, optional logo upload/remove with 512 KB & PNG/JPG/WebP/SVG validation and initials fallback preview), Headquarters & Contact (`address`, `phone`, `email`, `capital`), Fiscal Identifiers (`rc`, `nif`, `art`, `nis`), Operational Preferences (`defaultBrand`, `showroomPrefixEnabled` with multi-warehouse explanation), and live previews for the app header, Facture Fiscale header, and Bon de Caisse header
- [x] 3.2 Register admin-only route `/admin/company` (`meta: { requiresAdmin: true, title: 'Paramètres Entreprise' }`) in `frontend/src/router/index.ts` and add the `Entreprise` link under `ADMINISTRATION` in `frontend/src/layouts/DashboardLayout.vue`

## 4. App Shell White-Labeling & Product Brand Default

- [x] 4.1 Update `frontend/src/layouts/DashboardLayout.vue` to render `companyStore.shortName` and `companyStore.logoDataUrl` (with an initials badge fallback when unset) instead of hardcoded `BOUSFOR HOSNA` and static `logo.png`
- [x] 4.2 Update `frontend/src/layouts/AuthLayout.vue` to render `companyStore.shortName`, logo/initials badge, `companyStore.tagline`, and dynamic `© <year> <legalName>` copyright footer instead of hardcoded Bousfor copy and `logo.png`
- [x] 4.3 Update `frontend/index.html` with a neutral default `<title>` and update `frontend/src/router/index.ts` (`afterEach` + reactive title sync) to format `document.title` as `${title} | ${companyStore.shortName}`
- [x] 4.4 Replace hardcoded `'WEHAND'` defaults and industry-specific subtitle in `frontend/src/views/products/ProductListView.vue` and `frontend/src/services/excelImport.service.ts` with `companyStore.profile.defaultBrand` (empty when unset) and neutral copy

## 5. Printable Document & Report Templates

- [x] 5.1 Update `frontend/src/components/sales/FactureDocument.vue` to read `factureHeaderName`, `activity`, `capital`, HQ `address`, HQ `phone`, `email`, `rc`, `art`, `nif`, and `nis` live from `useCompanyStore()`, omitting empty optional lines and never printing warehouse address/phone or a logo
- [x] 5.2 Update `frontend/src/components/sales/InvoiceDocument.vue` to read `legalName`, HQ `address`, and HQ `phone` from `useCompanyStore()`, applying `SHOWROOM <Warehouse>` and warehouse phone (with HQ phone fallback) only when multiple active warehouses exist and `showroomPrefixEnabled` is `true`
- [x] 5.3 Update `PickupSlipDocument.vue`, `TransportSlipDocument.vue`, `RefundDocument.vue`, `ProductCatalogDocument.vue`, and `ProductPriceListDocument.vue` to read `legalName` and `activity` from `useCompanyStore()`, omitting empty subtitles and removing hardcoded Bousfor/quincaillerie strings
- [x] 5.4 Update print headers and neutral copy in `FinancialReportsView.vue`, `StockValuationView.vue`, and `ClientProfileView.vue` to use `useCompanyStore()` and remove hardcoded `EURL BOUSFOR HOSNA`, `BOUSFOR HOSNA`, and `DISTRI-TOOLS DZ` text

## 6. Verification

- [x] 6.1 Build both backend (`npm run build`) and frontend (`npm run build`) with zero TypeScript or bundler errors
- [x] 6.2 Verify API security & validation: `GET /api/company/public` exposes only public branding fields, `PUT /api/company` enforces `ADMIN` role + required fields + logo MIME/size limits and writes an audit log
- [x] 6.3 Verify end-to-end UI & print flows: updating company settings in `/admin/company` immediately updates sidebar, login page, tab title, Facture Fiscale (HQ info + NIS), Bon de Caisse (HQ vs multi-warehouse SHOWROOM toggle), all secondary documents/reports, and default product brand creation/import
- [x] 6.4 Run a codebase search to confirm zero remaining hardcoded `BOUSFOR`, `DISTRI-TOOLS`, `bousfor.hosna`, or hardcoded `WEHAND` defaults in `frontend/src`, `frontend/index.html`, and `backend/src`
