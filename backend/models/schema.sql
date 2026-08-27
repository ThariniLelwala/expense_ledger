CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    display_name VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Ensure display_name column exists if table was created earlier without it
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='users' AND column_name='display_name'
    ) THEN
        ALTER TABLE users ADD COLUMN display_name VARCHAR(255);
        UPDATE users SET display_name = username WHERE display_name IS NULL;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_users_username_lower ON users (LOWER(username));
CREATE INDEX IF NOT EXISTS idx_users_display_name_lower ON users (LOWER(display_name));

CREATE TABLE IF NOT EXISTS ledgers (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    days INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ledger_members (
    id SERIAL PRIMARY KEY,
    ledger_id INTEGER REFERENCES ledgers(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255),
    invite_token VARCHAR(64) UNIQUE
);

-- Ensure user_id column exists if table was created earlier without it
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='ledger_members' AND column_name='user_id'
    ) THEN
        ALTER TABLE ledger_members ADD COLUMN user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='ledger_members' AND column_name='invite_token'
    ) THEN
        ALTER TABLE ledger_members ADD COLUMN invite_token VARCHAR(64) UNIQUE;
        UPDATE ledger_members SET invite_token = md5(random()::text || id::text || clock_timestamp()::text) WHERE invite_token IS NULL;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_ledger_members_invite_token ON ledger_members (invite_token);

CREATE TABLE IF NOT EXISTS expenses (
    id SERIAL PRIMARY KEY,
    ledger_id INTEGER REFERENCES ledgers(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    total_amount NUMERIC(10, 2) NOT NULL,
    payer_id INTEGER REFERENCES ledger_members(id) ON DELETE SET NULL,
    is_personal BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Ensure is_personal column exists if table was created earlier without it
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='expenses' AND column_name='is_personal'
    ) THEN
        ALTER TABLE expenses ADD COLUMN is_personal BOOLEAN DEFAULT FALSE;
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS expense_splits (
    id SERIAL PRIMARY KEY,
    expense_id INTEGER REFERENCES expenses(id) ON DELETE CASCADE,
    member_id INTEGER REFERENCES ledger_members(id) ON DELETE CASCADE,
    share_amount NUMERIC(10, 2) NOT NULL
);
