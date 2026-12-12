-- Admin users, sessions and sign-in state are mutable (revoke, consume, confirm a second factor) but never deleted
-- by the app role. An admin who leaves is disabled, not deleted, so the audit log keeps pointing at a real row.
GRANT SELECT, INSERT, UPDATE ON "admin_users", "admin_sessions", "admin_oauth_states" TO erase_app;
