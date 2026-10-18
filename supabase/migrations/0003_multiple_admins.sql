-- Allow more than one Studio admin (e.g. owner + support account).
-- Access is still controlled entirely by rows in admin_users (managed by `npm run seed:admin`).
drop index if exists public.admin_users_singleton;
