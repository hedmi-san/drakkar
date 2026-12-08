import { query } from './database.js';

export async function initSchema(): Promise<void> {
  try {
    await query(`CREATE EXTENSION IF NOT EXISTS pg_trgm;`);
  } catch (err) {
    console.warn('pg_trgm extension could not be enabled:', err);
  }

  await query(`
    CREATE TABLE IF NOT EXISTS roles (
      id SERIAL PRIMARY KEY,
      name VARCHAR(50) NOT NULL UNIQUE,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS warehouses (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      code VARCHAR(20) NOT NULL UNIQUE,
      location TEXT NOT NULL,
      contact_number VARCHAR(50),
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username VARCHAR(50) NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name VARCHAR(100) NOT NULL,
      role_id INTEGER NOT NULL REFERENCES roles(id),
      warehouse_id INTEGER REFERENCES warehouses(id) ON DELETE SET NULL,
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      reference VARCHAR(50) NOT NULL UNIQUE,
      name VARCHAR(255) NOT NULL,
      brand VARCHAR(100) NOT NULL DEFAULT '',
      description TEXT,
      purchase_price NUMERIC(14, 2) NOT NULL DEFAULT 0.0,
      sale_price NUMERIC(14, 2) NOT NULL DEFAULT 0.0,
      min_stock_alert INTEGER NOT NULL DEFAULT 1,
      unit VARCHAR(50) NOT NULL DEFAULT 'PIECE',
      box_size INTEGER NOT NULL DEFAULT 0,
      tva NUMERIC(5, 2) NOT NULL DEFAULT 19.00,
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS stock (
      id SERIAL PRIMARY KEY,
      warehouse_id INTEGER NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      physical_quantity INTEGER NOT NULL DEFAULT 0 CHECK(physical_quantity >= 0),
      reserved_quantity INTEGER NOT NULL DEFAULT 0 CHECK(reserved_quantity >= 0),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE(warehouse_id, product_id)
    );

    CREATE TABLE IF NOT EXISTS stock_movements (
      id SERIAL PRIMARY KEY,
      warehouse_id INTEGER NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      movement_type VARCHAR(50) NOT NULL,
      quantity_change INTEGER NOT NULL,
      reference VARCHAR(100) NOT NULL,
      notes TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS employees (
      id SERIAL PRIMARY KEY,
      warehouse_id INTEGER NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
      full_name VARCHAR(100) NOT NULL,
      national_id VARCHAR(50) NOT NULL,
      phone VARCHAR(50),
      position VARCHAR(100) NOT NULL,
      base_salary NUMERIC(14, 2) NOT NULL DEFAULT 0.0,
      status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
      active BOOLEAN NOT NULL DEFAULT TRUE,
      hire_date DATE NOT NULL DEFAULT CURRENT_DATE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS sales (
      id SERIAL PRIMARY KEY,
      invoice_number VARCHAR(50) NOT NULL UNIQUE,
      warehouse_id INTEGER NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id),
      employee_id INTEGER REFERENCES employees(id) ON DELETE SET NULL,
      customer_name VARCHAR(100) DEFAULT 'Standard Retail Customer',
      customer_phone VARCHAR(50),
      total_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.0,
      advance_deducted NUMERIC(14, 2) NOT NULL DEFAULT 0.0,
      status VARCHAR(50) NOT NULL DEFAULT 'COMPLETED',
      sale_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS sale_items (
      id SERIAL PRIMARY KEY,
      sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id),
      quantity INTEGER NOT NULL CHECK(quantity > 0),
      unit_price NUMERIC(14, 2) NOT NULL,
      subtotal NUMERIC(14, 2) NOT NULL
    );

    CREATE TABLE IF NOT EXISTS transfers (
      id SERIAL PRIMARY KEY,
      transfer_number VARCHAR(50) NOT NULL UNIQUE,
      source_warehouse_id INTEGER NOT NULL REFERENCES warehouses(id),
      destination_warehouse_id INTEGER NOT NULL REFERENCES warehouses(id),
      requested_by_user_id INTEGER NOT NULL REFERENCES users(id),
      status VARCHAR(50) NOT NULL DEFAULT 'REQUESTED',
      notes TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      approved_at TIMESTAMPTZ,
      confirmed_at TIMESTAMPTZ,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS transfer_items (
      id SERIAL PRIMARY KEY,
      transfer_id INTEGER NOT NULL REFERENCES transfers(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id),
      requested_quantity INTEGER NOT NULL CHECK(requested_quantity > 0),
      approved_quantity INTEGER NOT NULL DEFAULT 0 CHECK(approved_quantity >= 0)
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id SERIAL PRIMARY KEY,
      warehouse_id INTEGER NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
      category VARCHAR(100) NOT NULL,
      amount NUMERIC(14, 2) NOT NULL,
      description TEXT,
      expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS salaries (
      id SERIAL PRIMARY KEY,
      employee_id INTEGER NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
      warehouse_id INTEGER NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
      period VARCHAR(20) NOT NULL,
      base_salary NUMERIC(14, 2) NOT NULL,
      bonus1 NUMERIC(14, 2) NOT NULL DEFAULT 0.0,
      bonus2 NUMERIC(14, 2) NOT NULL DEFAULT 0.0,
      total_amount NUMERIC(14, 2) NOT NULL,
      payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      warehouse_id INTEGER REFERENCES warehouses(id) ON DELETE SET NULL,
      action VARCHAR(100) NOT NULL,
      entity_type VARCHAR(100) NOT NULL,
      entity_id VARCHAR(100) NOT NULL,
      old_values TEXT,
      new_values TEXT,
      description TEXT NOT NULL,
      ip_address VARCHAR(50),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS clients (
      id SERIAL PRIMARY KEY,
      code VARCHAR(50) NOT NULL UNIQUE,
      name VARCHAR(255) NOT NULL,
      phone VARCHAR(150),
      email VARCHAR(100),
      address TEXT,
      rc VARCHAR(100),
      nif VARCHAR(100),
      art VARCHAR(100),
      activite TEXT,
      nis VARCHAR(100),
      num_fiscal VARCHAR(100),
      opening_balance NUMERIC(14, 2) NOT NULL DEFAULT 0.0,
      current_balance NUMERIC(14, 2) NOT NULL DEFAULT 0.0,
      is_default BOOLEAN NOT NULL DEFAULT FALSE,
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS client_transactions (
      id SERIAL PRIMARY KEY,
      client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
      warehouse_id INTEGER NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
      type VARCHAR(50) NOT NULL,
      reference_type VARCHAR(50),
      reference_id INTEGER,
      debit NUMERIC(14, 2) NOT NULL DEFAULT 0.0 CHECK(debit >= 0),
      credit NUMERIC(14, 2) NOT NULL DEFAULT 0.0 CHECK(credit >= 0),
      running_balance NUMERIC(14, 2) NOT NULL,
      description TEXT NOT NULL,
      transaction_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      created_by INTEGER NOT NULL REFERENCES users(id),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS client_payments (
      id SERIAL PRIMARY KEY,
      payment_number VARCHAR(50) NOT NULL UNIQUE,
      client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
      warehouse_id INTEGER NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
      amount NUMERIC(14, 2) NOT NULL CHECK(amount > 0),
      payment_method VARCHAR(50) NOT NULL DEFAULT 'CASH',
      reference_number VARCHAR(100),
      payment_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      notes TEXT,
      transaction_id INTEGER REFERENCES client_transactions(id) ON DELETE RESTRICT,
      created_by INTEGER NOT NULL REFERENCES users(id),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS payment_allocations (
      id SERIAL PRIMARY KEY,
      payment_id INTEGER NOT NULL REFERENCES client_payments(id) ON DELETE CASCADE,
      sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
      allocated_amount NUMERIC(14, 2) NOT NULL CHECK(allocated_amount > 0),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS client_refunds (
      id SERIAL PRIMARY KEY,
      refund_number VARCHAR(50) NOT NULL UNIQUE,
      client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
      warehouse_id INTEGER NOT NULL REFERENCES warehouses(id) ON DELETE RESTRICT,
      amount NUMERIC(14, 2) NOT NULL CHECK(amount > 0),
      refund_method VARCHAR(50) NOT NULL DEFAULT 'CASH',
      notes TEXT,
      transaction_id INTEGER REFERENCES client_transactions(id) ON DELETE RESTRICT,
      created_by INTEGER NOT NULL REFERENCES users(id),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS sale_fulfillment_lines (
      id SERIAL PRIMARY KEY,
      sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id),
      quantity INTEGER NOT NULL CHECK(quantity > 0),
      unit_price NUMERIC(14, 2) NOT NULL,
      subtotal NUMERIC(14, 2) NOT NULL,
      origin_warehouse_id INTEGER NOT NULL REFERENCES warehouses(id),
      fulfillment_warehouse_id INTEGER NOT NULL REFERENCES warehouses(id),
      payment_warehouse_id INTEGER NOT NULL REFERENCES warehouses(id),
      fulfillment_status VARCHAR(50) NOT NULL DEFAULT 'PENDING_PICKUP',
      payment_status VARCHAR(50) NOT NULL DEFAULT 'PAID',
      pickup_voucher_code VARCHAR(50) NOT NULL UNIQUE,
      fulfilled_at TIMESTAMPTZ,
      fulfilled_by_user_id INTEGER REFERENCES users(id),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS stock_reservations (
      id SERIAL PRIMARY KEY,
      fulfillment_line_id INTEGER NOT NULL REFERENCES sale_fulfillment_lines(id) ON DELETE CASCADE,
      warehouse_id INTEGER NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      reserved_quantity INTEGER NOT NULL CHECK(reserved_quantity > 0),
      status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
      expires_at TIMESTAMPTZ NOT NULL,
      cancelled_at TIMESTAMPTZ,
      fulfilled_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id SERIAL PRIMARY KEY,
      warehouse_id INTEGER NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
      actor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      type VARCHAR(50) NOT NULL,
      title VARCHAR(255) NOT NULL,
      message TEXT NOT NULL,
      link VARCHAR(255),
      metadata JSONB DEFAULT '{}',
      is_read BOOLEAN NOT NULL DEFAULT FALSE,
      read_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS factures (
      id SERIAL PRIMARY KEY,
      sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE RESTRICT,
      facture_number VARCHAR(50) NOT NULL UNIQUE,
      facture_date DATE NOT NULL DEFAULT CURRENT_DATE,
      client_id INTEGER REFERENCES clients(id) ON DELETE SET NULL,
      client_name VARCHAR(255) NOT NULL,
      client_address TEXT,
      client_rc VARCHAR(100),
      client_nif VARCHAR(100),
      client_art VARCHAR(100),
      client_activite TEXT,
      client_nis VARCHAR(100),
      reglement VARCHAR(50) NOT NULL DEFAULT 'Espèce',
      total_ht NUMERIC(14, 2) NOT NULL DEFAULT 0.0,
      total_tva NUMERIC(14, 2) NOT NULL DEFAULT 0.0,
      timbre NUMERIC(14, 2) NOT NULL DEFAULT 0.0,
      total_remise NUMERIC(14, 2) NOT NULL DEFAULT 0.0,
      total_ttc NUMERIC(14, 2) NOT NULL DEFAULT 0.0,
      situation VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
      situation_notes TEXT,
      situation_date TIMESTAMPTZ,
      moyen_transport VARCHAR(100),
      camion_numero VARCHAR(50),
      chauffeur VARCHAR(100),
      created_by INTEGER NOT NULL REFERENCES users(id),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS facture_items (
      id SERIAL PRIMARY KEY,
      facture_id INTEGER NOT NULL REFERENCES factures(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id),
      code VARCHAR(50) NOT NULL,
      designation VARCHAR(255) NOT NULL,
      um VARCHAR(50) NOT NULL DEFAULT 'PCS',
      tva_rate NUMERIC(5, 2) NOT NULL DEFAULT 19.00,
      quantity INTEGER NOT NULL CHECK(quantity > 0),
      unit_price NUMERIC(14, 2) NOT NULL,
      remise_pct NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
      total NUMERIC(14, 2) NOT NULL
    );

    CREATE TABLE IF NOT EXISTS company_settings (
      id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
      short_name VARCHAR(100) NOT NULL DEFAULT 'Mon Entreprise',
      legal_name VARCHAR(255) NOT NULL DEFAULT 'Mon Entreprise',
      facture_name VARCHAR(255) NOT NULL DEFAULT '',
      tagline VARCHAR(255) NOT NULL DEFAULT '',
      activity VARCHAR(255) NOT NULL DEFAULT '',
      capital VARCHAR(100) NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT '',
      phone VARCHAR(150) NOT NULL DEFAULT '',
      email VARCHAR(150) NOT NULL DEFAULT '',
      rc VARCHAR(100) NOT NULL DEFAULT '',
      nif VARCHAR(100) NOT NULL DEFAULT '',
      art VARCHAR(100) NOT NULL DEFAULT '',
      nis VARCHAR(100) NOT NULL DEFAULT '',
      logo_data_url TEXT,
      default_brand VARCHAR(100) NOT NULL DEFAULT '',
      showroom_prefix_enabled BOOLEAN NOT NULL DEFAULT FALSE,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

  `);

  // Migrations for existing databases
  await query(`
    ALTER TABLE sales ADD COLUMN IF NOT EXISTS employee_id INTEGER REFERENCES employees(id) ON DELETE SET NULL;
    ALTER TABLE sales ADD COLUMN IF NOT EXISTS client_id INTEGER REFERENCES clients(id) ON DELETE SET NULL;
    ALTER TABLE sales ADD COLUMN IF NOT EXISTS payment_status VARCHAR(50) NOT NULL DEFAULT 'PAID';
    ALTER TABLE sales ADD COLUMN IF NOT EXISTS paid_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.0;
    ALTER TABLE sales ADD COLUMN IF NOT EXISTS advance_deducted NUMERIC(14, 2) NOT NULL DEFAULT 0.0;
    ALTER TABLE sales ADD COLUMN IF NOT EXISTS origin_warehouse_id INTEGER REFERENCES warehouses(id);
    ALTER TABLE sales ADD COLUMN IF NOT EXISTS has_inter_warehouse_fulfillment BOOLEAN NOT NULL DEFAULT FALSE;
    UPDATE sales SET paid_amount = total_amount WHERE paid_amount = 0 AND status = 'COMPLETED';
    UPDATE sales SET paid_amount = total_amount WHERE paid_amount > total_amount;
    UPDATE payment_allocations pa SET allocated_amount = LEAST(pa.allocated_amount, s.total_amount) FROM sales s WHERE pa.sale_id = s.id;
    ALTER TABLE employees ADD COLUMN IF NOT EXISTS status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE';
    UPDATE employees SET status = CASE WHEN active = FALSE THEN 'TERMINATED' ELSE 'ACTIVE' END WHERE status IS NULL OR status = '';
    ALTER TABLE products ADD COLUMN IF NOT EXISTS box_size INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE products ADD COLUMN IF NOT EXISTS tva NUMERIC(5, 2) NOT NULL DEFAULT 19.00;
    ALTER TABLE products DROP COLUMN IF EXISTS category;
    ALTER TABLE products ALTER COLUMN min_stock_alert SET DEFAULT 1;
    ALTER TABLE products ADD COLUMN IF NOT EXISTS facture_price NUMERIC(14, 2) DEFAULT NULL;
    ALTER TABLE clients ADD COLUMN IF NOT EXISTS rc VARCHAR(100);
    ALTER TABLE clients ADD COLUMN IF NOT EXISTS nif VARCHAR(100);
    ALTER TABLE clients ADD COLUMN IF NOT EXISTS art VARCHAR(100);
    ALTER TABLE clients ADD COLUMN IF NOT EXISTS activite TEXT;
    ALTER TABLE clients ADD COLUMN IF NOT EXISTS nis VARCHAR(100);
    ALTER TABLE clients ADD COLUMN IF NOT EXISTS num_fiscal VARCHAR(100);
    ALTER TABLE clients ALTER COLUMN phone TYPE VARCHAR(150);
    ALTER TABLE factures ADD COLUMN IF NOT EXISTS client_nis VARCHAR(100);
    ALTER TABLE products ALTER COLUMN brand SET DEFAULT '';
  `);

  // Ensure singleton company settings row exists with neutral defaults
  await query(`
    INSERT INTO company_settings (id, short_name, legal_name, default_brand, showroom_prefix_enabled)
    VALUES (1, 'Mon Entreprise', 'Mon Entreprise', '', FALSE)
    ON CONFLICT (id) DO NOTHING;
  `);

  // Ensure default walk-in client exists
  await query(`
    INSERT INTO clients (code, name, phone, email, address, opening_balance, current_balance, is_default, active)
    VALUES ('CLT-COMPTOIR', 'Client Passager / Comptoir', 'N/A', '', 'Comptoir Vente Directe', 0.0, 0.0, TRUE, TRUE)
    ON CONFLICT (code) DO NOTHING;
  `);

  // Performance composite indexes
  await query(`
    CREATE INDEX IF NOT EXISTS idx_sales_sale_date_wh ON sales(sale_date, warehouse_id);
    CREATE INDEX IF NOT EXISTS idx_sales_created_at_wh ON sales(created_at, warehouse_id);
    CREATE INDEX IF NOT EXISTS idx_sales_employee_id ON sales(employee_id);
    CREATE INDEX IF NOT EXISTS idx_sales_client_id ON sales(client_id);
    CREATE INDEX IF NOT EXISTS idx_sales_payment_status ON sales(payment_status);
    CREATE INDEX IF NOT EXISTS idx_sales_advance_deducted ON sales(advance_deducted);
    CREATE INDEX IF NOT EXISTS idx_sales_origin_wh ON sales(origin_warehouse_id);
    CREATE INDEX IF NOT EXISTS idx_clients_code ON clients(code);
    CREATE INDEX IF NOT EXISTS idx_clients_name ON clients(name);
    CREATE INDEX IF NOT EXISTS idx_clients_active ON clients(active);
    CREATE INDEX IF NOT EXISTS idx_clients_rc ON clients(rc);
    CREATE INDEX IF NOT EXISTS idx_clients_art ON clients(art);
    CREATE INDEX IF NOT EXISTS idx_clients_num_fiscal ON clients(num_fiscal);
    CREATE INDEX IF NOT EXISTS idx_client_transactions_client_date ON client_transactions(client_id, transaction_date);
    CREATE INDEX IF NOT EXISTS idx_client_transactions_client_wh_date ON client_transactions(client_id, warehouse_id, transaction_date);
    CREATE INDEX IF NOT EXISTS idx_clients_trgm_search ON clients USING gin ((name || ' ' || code || ' ' || COALESCE(phone, '')) gin_trgm_ops);
    CREATE INDEX IF NOT EXISTS idx_client_transactions_wh ON client_transactions(warehouse_id);
    CREATE INDEX IF NOT EXISTS idx_client_transactions_ref ON client_transactions(reference_type, reference_id);
    CREATE INDEX IF NOT EXISTS idx_client_payments_client_date ON client_payments(client_id, payment_date);
    CREATE INDEX IF NOT EXISTS idx_client_payments_wh ON client_payments(warehouse_id);
    CREATE INDEX IF NOT EXISTS idx_client_refunds_client_id ON client_refunds(client_id);
    CREATE INDEX IF NOT EXISTS idx_client_refunds_wh ON client_refunds(warehouse_id);
    CREATE INDEX IF NOT EXISTS idx_client_refunds_created ON client_refunds(created_at);
    CREATE INDEX IF NOT EXISTS idx_payment_allocations_payment_id ON payment_allocations(payment_id);
    CREATE INDEX IF NOT EXISTS idx_payment_allocations_sale_id ON payment_allocations(sale_id);
    CREATE INDEX IF NOT EXISTS idx_employees_status_wh ON employees(status, warehouse_id);
    CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id ON sale_items(sale_id);
    CREATE INDEX IF NOT EXISTS idx_sale_fulfillment_lines_sale ON sale_fulfillment_lines(sale_id);
    CREATE INDEX IF NOT EXISTS idx_sale_fulfillment_lines_wh_status ON sale_fulfillment_lines(fulfillment_warehouse_id, fulfillment_status);
    CREATE INDEX IF NOT EXISTS idx_sale_fulfillment_lines_voucher ON sale_fulfillment_lines(pickup_voucher_code);
    CREATE INDEX IF NOT EXISTS idx_stock_reservations_wh_prod ON stock_reservations(warehouse_id, product_id, status);
    CREATE INDEX IF NOT EXISTS idx_stock_reservations_status_expires ON stock_reservations(status, expires_at);
    CREATE INDEX IF NOT EXISTS idx_stock_reservations_line ON stock_reservations(fulfillment_line_id);
    CREATE INDEX IF NOT EXISTS idx_stock_movements_created_wh ON stock_movements(created_at, warehouse_id);
    CREATE INDEX IF NOT EXISTS idx_stock_movements_type_created ON stock_movements(movement_type, created_at);
    CREATE INDEX IF NOT EXISTS idx_transfers_created_wh ON transfers(created_at, source_warehouse_id, destination_warehouse_id);
    CREATE INDEX IF NOT EXISTS idx_transfers_status_created ON transfers(status, created_at);
    CREATE INDEX IF NOT EXISTS idx_transfer_items_transfer_id ON transfer_items(transfer_id);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_created_wh ON audit_logs(created_at, warehouse_id);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_action_created ON audit_logs(action, created_at);
    CREATE INDEX IF NOT EXISTS idx_stock_product_id ON stock(product_id);
    CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);
    CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand);
    CREATE INDEX IF NOT EXISTS idx_products_sale_price ON products(sale_price);
    CREATE INDEX IF NOT EXISTS idx_products_purchase_price ON products(purchase_price);
    CREATE INDEX IF NOT EXISTS idx_products_search ON products(reference, name, brand);
    CREATE INDEX IF NOT EXISTS idx_notifications_wh_read_created ON notifications(warehouse_id, is_read, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_factures_sale_id ON factures(sale_id);
    CREATE INDEX IF NOT EXISTS idx_factures_client_id ON factures(client_id);
    CREATE INDEX IF NOT EXISTS idx_factures_number ON factures(facture_number);
    CREATE INDEX IF NOT EXISTS idx_factures_date ON factures(facture_date);
    CREATE INDEX IF NOT EXISTS idx_factures_situation ON factures(situation);
    CREATE INDEX IF NOT EXISTS idx_facture_items_facture_id ON facture_items(facture_id);
  `);
}
