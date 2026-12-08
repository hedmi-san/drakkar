## MODIFIED Requirements

### Requirement: Printable Transport Slip Generation
The system SHALL provide a printable logistics document ("Bon de transport") for inter-warehouse transfers that have been approved, displaying the configured company profile's legal name and activity subtitle.

#### Scenario: Rendering transfer details on the transport slip
- **WHEN** an authorized user opens the transport slip for an approved transfer
- **THEN** the system displays the configured company header (`company.legalName` and optional `company.activity`), the document title "BON DE TRANSPORT", the transfer number, the creation/approval date, the source warehouse name and code, and the destination warehouse name and code

#### Scenario: Displaying item reference, name, and approved quantity
- **WHEN** the transport slip manifest is rendered
- **THEN** it displays each item included in the transfer with its product reference code, product name, and strictly the approved quantity entered by the source warehouse (`approvedQuantity`), excluding items where approved quantity is zero

#### Scenario: Dual signature zones
- **WHEN** the transport slip is printed
- **THEN** it includes dedicated signature blocks for the source warehouse handler ("Visa & Signature Expéditeur") and the destination warehouse receiver ("Visa & Signature Réceptionnaire")
