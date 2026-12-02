-- Ajustes pedidos por el cliente (diciembre 2026).

-- Valor del inventario: además del costo (Σ stock × costo), el valor de venta (Σ stock × precio).
-- Cambia la forma del resultado, así que hay que recrear la función.
drop function if exists public.inventory_value();

create function public.inventory_value()
returns table (
    category_id uuid,
    category_name text,
    units bigint,
    value numeric,
    sale_value numeric
)
language sql
stable
set search_path = public, pg_temp
as $$
    select p.category_id, coalesce(c.name, 'Sin categoría'),
        sum(greatest(p.stock, 0)),
        sum(greatest(p.stock, 0) * p.cost),
        sum(greatest(p.stock, 0) * p.price)
    from public.products p
    left join public.categories c on c.id = p.category_id
    where p.active
    group by p.category_id, c.name
    order by 4 desc
$$;

revoke execute on function public.inventory_value() from public, anon;
grant execute on function public.inventory_value() to authenticated, service_role;

-- El cargo por guarda pasa de 30 a 15 días (solo si el pie del comprobante sigue con el texto
-- original; si el dueño ya lo cambió a mano, no se toca).
update public.settings
set receipt_footer = replace(receipt_footer, 'a los 30 días', 'a los 15 días')
where id = 1 and receipt_footer like '%guarda%';
