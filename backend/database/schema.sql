-- users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    batch INTEGER NOT NULL CHECK (batch IN (1, 2))
);

-- seats table
CREATE TABLE IF NOT EXISTS seats (
    id SERIAL PRIMARY KEY,
    type VARCHAR(50) NOT NULL CHECK (type IN ('reserved', 'flexible'))
);

-- holidays table
CREATE TABLE IF NOT EXISTS holidays (
    date DATE PRIMARY KEY,
    name VARCHAR(255)
);

-- bookings table
CREATE TABLE IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    seat_id INTEGER NOT NULL REFERENCES seats(id),
    date DATE NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'booked' CHECK (status IN ('booked', 'released', 'no-show')),
    checked_in BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    -- Concurrency/Business logic constraints
    CONSTRAINT unique_user_booking_per_day UNIQUE (user_id, date),
    CONSTRAINT unique_seat_booking_per_day UNIQUE (seat_id, date)
);

-- audit_logs table
CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    action VARCHAR(255) NOT NULL,
    details JSONB,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for foreign keys and commonly queried columns
CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_seat_id ON bookings(seat_id);
CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(date);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);

-- Insert initial dummy data for seats
-- 40 reserved seats
INSERT INTO seats (type)
SELECT 'reserved' FROM generate_series(1, 40)
ON CONFLICT DO NOTHING;

-- 10 flexible seats
INSERT INTO seats (type)
SELECT 'flexible' FROM generate_series(1, 10)
ON CONFLICT DO NOTHING;

-- Insert a few sample users
INSERT INTO users (name, batch) VALUES ('Alice', 1), ('Bob', 2), ('Charlie', 1), ('Dave', 2) ON CONFLICT DO NOTHING;
