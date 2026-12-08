# product-brand-default Specification

## Purpose
Defines requirements and validation scenarios for the configurable default product brand (`company_settings.default_brand`, blank by default), its pre-population in the product creation modal, its editability for custom brand overrides, preservation during updates, and backend default fallbacks.
## Requirements
### Requirement: Default Product Brand Pre-population
When creating a product in the catalog interface, the system SHALL initialize the brand field from the configured `company_settings.default_brand` value (empty string when unset). The user interface SHALL pre-fill that configured default brand upon opening the creation modal instead of a hardcoded brand name.

#### Scenario: User opens the create product modal when a default brand is configured
- **WHEN** `company_settings.default_brand` is set to `"ACME"` and a user clicks "Nouveau Produit" in `ProductListView.vue`
- **THEN** the product modal opens with the "Marque" field populated with `"ACME"`

#### Scenario: User opens the create product modal when no default brand is configured
- **WHEN** `company_settings.default_brand` is empty and a user clicks "Nouveau Produit" in `ProductListView.vue`
- **THEN** the product modal opens with the "Marque" field empty and a neutral placeholder

#### Scenario: Brand field default is independent of existing catalog brands
- **WHEN** products exist in the catalog with various brands (or when no products exist)
- **THEN** opening the create product modal initializes the brand field strictly from `company_settings.default_brand` rather than selecting an existing catalog brand or hardcoding `"WEHAND"`

### Requirement: Editable Brand Selection and Custom Brand Creation
The brand field in the product creation and editing modal SHALL be an editable text input. Users SHALL be able to clear or change the brand value to any custom brand name, and submitting the form SHALL persist the entered brand.

#### Scenario: User creates product with configured default brand
- **WHEN** `company_settings.default_brand` is `"ACME"` and a user opens the create product modal and saves without modifying the pre-filled brand
- **THEN** the product is persisted with brand `"ACME"`

#### Scenario: User overrides the brand with a custom brand name
- **WHEN** a user opens the create product modal, enters `"BOSCH"`, and saves the form
- **THEN** the product is created with brand `"BOSCH"`
- **AND** the new brand appears in the catalog brand filter options

#### Scenario: User creates product with empty brand when no default is configured
- **WHEN** `company_settings.default_brand` is empty and a user saves a new product without entering a brand
- **THEN** the product is created with brand `""` without failing database constraints

### Requirement: Preservation of Existing Product Brand on Edit
When editing an existing product, the system SHALL pre-populate the brand field with the product's saved brand value without overwriting it with the default brand.

#### Scenario: User edits a product with a non-default brand
- **WHEN** a user opens the edit modal for an existing product with brand `"DEWALT"`
- **THEN** the modal displays `"DEWALT"` in the "Marque" field
- **AND** submitting the form preserves or updates the brand as modified by the user

### Requirement: Backend Default Fallback for Brand
When a product creation (`POST /api/products`) or bulk Excel import (`POST /api/products/bulk-import`) request omits `brand` or provides only whitespace, the backend SHALL assign the trimmed `company_settings.default_brand` value (or `""` if `default_brand` is empty). The database default for `products.brand` SHALL be `''`, while existing product rows MUST retain their persisted brand values during schema migration.

#### Scenario: Backend receives product creation without explicit brand when default is configured
- **WHEN** `company_settings.default_brand` is `"ACME"` and a client sends `POST /api/products` omitting `brand` or providing whitespace
- **THEN** the backend assigns `"ACME"` to the new product record

#### Scenario: Backend receives product creation without explicit brand when default is empty
- **WHEN** `company_settings.default_brand` is empty and a client sends `POST /api/products` or bulk-imports rows omitting `brand`
- **THEN** the backend assigns `""` to the new product record

#### Scenario: Schema migration preserves existing product brands
- **WHEN** the schema migration updates the `products.brand` column default to `''`
- **THEN** all previously stored products retain their existing brand values unchanged

