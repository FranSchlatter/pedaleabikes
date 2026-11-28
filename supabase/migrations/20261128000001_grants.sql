-- Permisos explícitos para la Data API.
-- Los proyectos nuevos de Supabase ya no otorgan privilegios por defecto a authenticated /
-- service_role sobre las tablas creadas por migraciones (el stack local sí lo hace, por eso
-- en local andaba y en producción no). La seguridad sigue en RLS: authenticated pasa por la
-- policy authenticated_all y anon no recibe nada.

grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

-- Las vistas son de solo lectura.
revoke insert, update, delete on public.v_account_balances, public.v_revenue_lines, public.v_low_stock
    from authenticated, service_role;

-- Tablas, secuencias y funciones que agreguen migraciones futuras.
alter default privileges in schema public
    grant select, insert, update, delete on tables to authenticated, service_role;
alter default privileges in schema public
    grant usage, select on sequences to authenticated, service_role;
alter default privileges in schema public
    grant execute on functions to authenticated, service_role;
alter default privileges in schema public
    revoke execute on functions from public, anon;
