CREATE INDEX IF NOT EXISTS orders_pending ON orders(status,expires_at);
CREATE INDEX IF NOT EXISTS sessions_expiry ON admin_sessions(expires_at);
CREATE INDEX IF NOT EXISTS limits_expiry ON rate_limits(expires_at);
