CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE product (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE cost_category (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL UNIQUE,
    parent_id UUID REFERENCES cost_category(id),
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE supplier (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TYPE purchase_type AS ENUM ('LICENSE', 'EQUIPMENT', 'MAINTENANCE');

CREATE TABLE purchase (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    supplier_id UUID NOT NULL REFERENCES supplier(id),
    cost_category_id UUID NOT NULL REFERENCES cost_category(id),
    purchase_type purchase_type NOT NULL,
    description TEXT,
    amount DECIMAL(18,2) NOT NULL CHECK (amount > 0),
    currency VARCHAR(3) DEFAULT 'RUB',
    purchase_date DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TYPE driver_type AS ENUM ('EQUAL', 'FIXED_SHARE');

CREATE TABLE allocation_rule (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    driver_type driver_type NOT NULL,
    cost_category_id UUID REFERENCES cost_category(id),
    purchase_type purchase_type,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE rule_target (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rule_id UUID NOT NULL REFERENCES allocation_rule(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES product(id),
    share_percent DECIMAL(5,2) NOT NULL CHECK (share_percent >= 0 AND share_percent <= 100),
    UNIQUE (rule_id, product_id)
);

CREATE TABLE calculation_run (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'PENDING',
    unallocated_count INTEGER,
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE allocated_cost (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    calculation_run_id UUID NOT NULL REFERENCES calculation_run(id),
    purchase_id UUID NOT NULL REFERENCES purchase(id),
    product_id UUID NOT NULL REFERENCES product(id),
    rule_id UUID NOT NULL REFERENCES allocation_rule(id),
    source_amount DECIMAL(18,2) NOT NULL,
    allocated_amount DECIMAL(18,2) NOT NULL,
    allocation_percent DECIMAL(5,2) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_purchase_date ON purchase(purchase_date);
CREATE INDEX idx_purchase_type ON purchase(purchase_type);
CREATE INDEX idx_allocated_run ON allocated_cost(calculation_run_id);
CREATE INDEX idx_allocated_product ON allocated_cost(product_id);
