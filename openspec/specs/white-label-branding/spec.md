# white-label-branding Specification

## Purpose
Defines dynamic white-labeling of the application shell (sidebar, login screen, copyright notice, dynamic browser tab title, and neutral industry copy) and live text-only company headers across all printable documents and report views, including HQ-strict Facture Fiscale headers and conditional multi-warehouse Showroom headers on Bons de Caisse.

## Requirements

### Requirement: Dynamic White-Label Application Shell
The frontend SHALL dynamically render the configured company's branding across the entire application interface—top bar, login page, copyright notice, and browser tab title—without any hardcoded Bousfor strings or static Bousfor logo assets.

#### Scenario: Sidebar and top header display configured company identity
- **WHEN** an authenticated user loads any dashboard page
- **THEN** the top header displays `company.shortName` alongside the uploaded `company.logoDataUrl` rendered via an `<img>` element, or a styled initials badge derived from `company.shortName` when no logo is configured

#### Scenario: Login screen displays public company branding and dynamic copyright
- **WHEN** an unauthenticated user visits `/login`
- **THEN** the login card displays `company.shortName`, the uploaded logo (or initials badge fallback), `company.tagline` (if configured), and a copyright footer referencing the current year and `company.legalName`

#### Scenario: Browser tab title reflects configured short name
- **WHEN** a user navigates between routes or an Admin updates `company.shortName`
- **THEN** `document.title` updates immediately to `<Page Title> | <company.shortName>`

#### Scenario: Industry-specific hardcoded copy is removed
- **WHEN** any user views the login page, product catalog subtitle, or financial reports
- **THEN** hardcoded references to `"BOUSFOR"`, `"DISTRI-TOOLS DZ"`, and `"outillage industriel"` / `"quincaillerie"` are replaced by neutral commercial wording or the company's configured `activity` / `tagline`

### Requirement: Live Company Profile Propagation to Printable Documents
All printable documents SHALL read company identity live from the company store without printing a company logo and without requiring historical issuer snapshots on past records.

#### Scenario: Updating company profile immediately updates all documents
- **WHEN** an Admin changes the company's `legalName`, `capital`, `address`, `phone`, `email`, or fiscal IDs in `/admin/company`
- **THEN** opening or printing any new or previously created document (Facture Fiscale, Bon de Caisse, Pickup Slip, Transport Slip, Refund Voucher, Product Catalog, Price List, Financial Report, Stock Valuation, or Client Statement) immediately reflects the updated company header and footer

#### Scenario: Printable documents render text-only company headers
- **WHEN** a company has uploaded an application logo and a user opens any printable document
- **THEN** the document header renders clean text-only typography without embedding the company logo image

### Requirement: Headquarters-Strict Facture Fiscale Header and Legal Footer
`FactureDocument.vue` SHALL always display the company's headquarters contact information and fiscal identifiers (including `NIS`) rather than warehouse contact details, and SHALL omit empty optional lines cleanly.

#### Scenario: Facture Fiscale uses optional fiscal title override when set
- **WHEN** `company.factureName` is non-empty and a user opens a Facture Fiscale
- **THEN** the top heading displays `company.factureName`

#### Scenario: Facture Fiscale falls back to legal name when override is empty
- **WHEN** `company.factureName` is empty and a user opens a Facture Fiscale
- **THEN** the top heading displays `company.legalName`

#### Scenario: Facture Fiscale displays headquarters address, phone, and NIS
- **WHEN** a user opens a Facture Fiscale for a sale created in any warehouse
- **THEN** the header displays `company.address` and `company.phone` (headquarters, not the warehouse's name or phone), `company.activity` (if set), `AU CAPITAL DE: <company.capital>` (if set), `E-MAIL <company.email>` (if set), and the legal footer displays configured `RC`, `Art`, `IF` (`company.nif`), and `NIS` (`company.nis`) values

### Requirement: Conditional Multi-Warehouse Showroom Header on Bon de Caisse
`InvoiceDocument.vue` (Bon de Caisse) SHALL default to displaying the company's headquarters address and phone for single-location businesses, and SHALL only apply the automatic `SHOWROOM <Warehouse>` prefix and warehouse phone when multiple active warehouses exist and `company.showroomPrefixEnabled` is enabled.

#### Scenario: Single-warehouse deployment or showroom option disabled
- **WHEN** the installation has only 1 active warehouse OR `company.showroomPrefixEnabled` is `false`
- **THEN** `InvoiceDocument.vue` displays `company.legalName`, `company.address` (if configured, with NO `SHOWROOM` prefix), and `company.phone`

#### Scenario: Multi-warehouse deployment with showroom option enabled
- **WHEN** the installation has more than 1 active warehouse AND `company.showroomPrefixEnabled` is `true`
- **THEN** `InvoiceDocument.vue` displays `company.legalName`, `SHOWROOM <warehouseName>` (avoiding duplicate `SHOWROOM` prefix if already in the warehouse name), and the sale warehouse's phone number (falling back to `company.phone` if the warehouse has no phone)

### Requirement: Centralized Company Header Across Secondary Documents and Printable Reports
All secondary printable documents (`PickupSlipDocument.vue`, `TransportSlipDocument.vue`, `RefundDocument.vue`, `ProductCatalogDocument.vue`, `ProductPriceListDocument.vue`) and printable report views (`FinancialReportsView.vue`, `StockValuationView.vue`, `ClientProfileView.vue`) SHALL source their company name and activity subtitle from `useCompanyStore()` rather than hardcoded Bousfor defaults.

#### Scenario: Rendering secondary printable documents with configured company
- **WHEN** a user opens a Pickup Slip, Refund Voucher, Product Catalog, or Sales Price List preview
- **THEN** the header displays `company.legalName` and `company.activity` (omitting the subtitle line when `company.activity` is empty)

#### Scenario: Printing financial reports, stock valuation, or client statement
- **WHEN** a user prints from `FinancialReportsView.vue`, `StockValuationView.vue`, or `ClientProfileView.vue`
- **THEN** the print header displays `company.legalName` (and `company.shortName` on the P&L screen header) with no hardcoded `"EURL BOUSFOR HOSNA"` or `"DISTRI-TOOLS DZ"` text
