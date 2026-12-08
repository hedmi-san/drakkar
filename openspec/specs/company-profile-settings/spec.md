# company-profile-settings Specification

## Purpose
Defines the singleton per-installation company profile storage (`company_settings`), split public branding vs. authenticated profile API endpoints, logo upload validation, and the Admin Company Settings management view.

## Requirements

### Requirement: Singleton Company Profile Storage
The system SHALL persist a single configurable company profile per installation in a `company_settings` database table constrained to one record (`id = 1`), initialized with neutral placeholder defaults when created on a fresh database.

The stored profile SHALL include:
- `short_name` (required display name for app chrome, sidebar, login screen, and browser tab)
- `legal_name` (required legal name / Raison sociale for printed documents and copyright notice)
- `facture_name` (optional override header for Facture Fiscale, falling back to `legal_name` when empty)
- `tagline` (optional short application subtitle shown on the login screen)
- `activity` (optional business activity subtitle shown on printed documents)
- `capital` (optional share capital string shown on Facture Fiscale)
- `address` (optional headquarters address)
- `phone` (optional headquarters phone numbers)
- `email` (optional headquarters email address)
- `rc`, `nif`, `art`, `nis` (optional fiscal and commercial registration identifiers)
- `logo_data_url` (optional base64 data URI for the application UI logo)
- `default_brand` (optional default product brand, blank by default)
- `showroom_prefix_enabled` (boolean flag, `false` by default)

#### Scenario: Fresh database initialization seeds neutral company profile
- **WHEN** `initSchema()` runs against a new database with no `company_settings` row
- **THEN** the system creates the `company_settings` table and inserts the singleton row (`id = 1`) with neutral non-Bousfor defaults (`short_name = 'Mon Entreprise'`, `legal_name = 'Mon Entreprise'`, `default_brand = ''`, `showroom_prefix_enabled = FALSE`, and empty optional legal fields)

#### Scenario: Re-running schema initialization preserves configured company data
- **WHEN** `initSchema()` runs against a database that already has a configured `company_settings` row
- **THEN** existing company profile values remain unmodified

### Requirement: Public Branding Endpoint for Unauthenticated Access
The backend SHALL expose an unauthenticated endpoint (`GET /api/company/public` and `GET /company/public`) returning ONLY public UI branding fields (`shortName`, `legalName`, `tagline`, `logoDataUrl`) so the login screen and browser title render before authentication without exposing fiscal or internal settings.

#### Scenario: Unauthenticated client fetches public branding
- **WHEN** an unauthenticated user visits `/login` and the frontend requests `GET /api/company/public`
- **THEN** the server responds with HTTP 200 containing `shortName`, `legalName`, `tagline`, and `logoDataUrl`
- **AND** the response MUST NOT include `rc`, `nif`, `art`, `nis`, `capital`, `email`, `phone`, `address`, `defaultBrand`, or `showroomPrefixEnabled`

### Requirement: Authenticated Company Profile Read and Admin Update API
The backend SHALL expose `GET /api/company` (and `GET /company`) to all authenticated users to retrieve the full company profile, and `PUT /api/company` (and `PUT /company`) restricted exclusively to `ADMIN` users to update the company profile with server-side validation and audit logging.

#### Scenario: Authenticated non-admin reads full company profile
- **WHEN** an authenticated `MANAGER` or `CASHIER` requests `GET /api/company`
- **THEN** the server returns HTTP 200 with the complete company profile so all documents and forms render accurately

#### Scenario: Non-admin attempts to update company profile
- **WHEN** an authenticated user without the `ADMIN` role sends `PUT /api/company`
- **THEN** the server rejects the request with HTTP 403 Forbidden

#### Scenario: Admin updates company profile with valid data
- **WHEN** an `ADMIN` sends `PUT /api/company` with valid `shortName`, `legalName`, optional fiscal fields (`rc`, `nif`, `art`, `nis`), HQ contact details, `defaultBrand`, and `showroomPrefixEnabled`
- **THEN** the server persists the updates to row `id = 1`, records an audit log entry with old and new values, and returns HTTP 200 with the updated profile

#### Scenario: Admin submits empty required name fields
- **WHEN** an `ADMIN` sends `PUT /api/company` with an empty or whitespace-only `shortName` or `legalName`
- **THEN** the server rejects the request with HTTP 400 Bad Request and a clear validation message

### Requirement: Application Logo Upload Validation and Storage
The system SHALL allow `ADMIN` users to upload an optional application UI logo stored in `company_settings.logo_data_url`, or clear the logo back to `null`, while enforcing strict MIME type and payload size validation.

#### Scenario: Admin uploads a valid logo image
- **WHEN** an `ADMIN` uploads a PNG, JPEG, WebP, or SVG image not exceeding 512 KB via the Company Settings form and saves
- **THEN** the backend validates the data URI MIME prefix and decoded byte size, persists `logo_data_url` in PostgreSQL, and returns the saved logo in both `/api/company` and `/api/company/public`

#### Scenario: Admin uploads an unsupported file type or oversized logo
- **WHEN** an `ADMIN` attempts to upload a non-image file or an image larger than 512 KB
- **THEN** the frontend prevents submission with a validation error and the backend independently rejects invalid MIME prefixes or payloads exceeding 512 KB with HTTP 400

#### Scenario: Admin removes an existing logo
- **WHEN** an `ADMIN` clicks the remove logo action and saves the Company Settings form
- **THEN** `logo_data_url` is set to `null` and the UI falls back to the generated initials badge

### Requirement: Admin Company Settings Management Page
The frontend SHALL provide an admin-only view at `/admin/company` linked under the `ADMINISTRATION` sidebar section (`Entreprise`) allowing administrators to view and edit all company profile fields, manage the optional app logo, toggle the multi-warehouse showroom option, and preview the resulting app brand and document headers before saving.

#### Scenario: Admin navigates to Company Settings
- **WHEN** an `ADMIN` user clicks "Entreprise" under the Administration sidebar menu
- **THEN** the application navigates to `/admin/company`, loads the current company profile, and displays form sections for Identity & App Branding, Headquarters & Contact, Fiscal Identifiers (RC, NIF/IF, ART, NIS), Operational Preferences (Default Brand, Showroom toggle), and live header previews

#### Scenario: Non-admin attempts to visit `/admin/company`
- **WHEN** a non-admin user navigates directly to `/admin/company`
- **THEN** the router guard redirects the user to `/dashboard`
