-- ============================================================
--  Cấp quyền cho các role API của Supabase lên bảng tạo bằng SQL thô.
--  service_role: toàn quyền (bỏ qua RLS, dùng ở server).
--  authenticated: CRUD (RLS vẫn gác theo policy ở 0002).
--  anon: không cần (đọc theo token đi qua service_role ở server).
-- ============================================================

grant usage on schema public to anon, authenticated, service_role;

grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;

grant select, insert, update, delete
  on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Bảng/sequence tạo sau này cũng tự được cấp quyền.
alter default privileges in schema public
  grant all on tables to service_role;
alter default privileges in schema public
  grant all on sequences to service_role;
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
