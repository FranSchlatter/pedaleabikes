import { ArrowLeftIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/admin/ui/button";
import { Card, EmptyState, PageHeader, Stat } from "@/components/admin/ui/misc";
import { Table, TableWrap, Td, Th, Tr } from "@/components/admin/ui/table";
import { getDb } from "@/lib/admin/auth";
import {
    addMonths,
    currentMonthAR,
    dayBounds,
    formatDateTime,
    formatMonth,
    isValidMonth,
    monthBounds,
} from "@/lib/admin/dates";
import { formatARS, formatPct } from "@/lib/admin/money";
import { isUuid, param, type SearchParams } from "@/lib/admin/params";
import { ensure, fetchAll } from "@/lib/admin/queries";
import { normalize } from "@/lib/admin/search";

// Depende de la sesión: siempre por request.
export const instant = false;

export const metadata: Metadata = { title: "Detalle del ítem" };

const KIND_LABEL: Record<string, string> = {
    product: "Producto",
    service: "Servicio",
    labor: "Mano de obra",
    free: "Ítem libre",
};

// En qué órdenes y ventas se vendió un producto / servicio en el mes, y a qué cliente.
export default async function ReportItemPage({ searchParams }: { searchParams: SearchParams }) {
    const params = await searchParams;
    const db = await getDb();
    const month = isValidMonth(param(params, "mes")) ? param(params, "mes")! : currentMonthAR();
    const kind = param(params, "tipo") ?? "service";
    const productId = param(params, "producto");
    const serviceId = param(params, "servicio");
    const desc = param(params, "desc") ?? "";
    const { first, last } = monthBounds(month);

    const lines = (
        await fetchAll(function (from, to) {
            let q = db
                .from("v_revenue_lines")
                .select(
                    "source, source_id, source_number, occurred_at, kind, product_id, service_id, description, quantity, unit_price, unit_cost",
                )
                .gte("occurred_at", dayBounds(first).from)
                .lt("occurred_at", dayBounds(last).to)
                .order("occurred_at", { ascending: false })
                .range(from, to);
            if (isUuid(productId)) q = q.eq("product_id", productId);
            else if (isUuid(serviceId)) q = q.eq("service_id", serviceId);
            else q = q.eq("kind", kind).is("product_id", null).is("service_id", null);
            return q;
        })
    ).filter(function (l) {
        // Ítems sin id: se agrupan por descripción (sin distinguir mayúsculas), como el ranking.
        if (isUuid(productId) || isUuid(serviceId)) return true;
        return normalize(l.description ?? "") === normalize(desc);
    });

    const saleIds = [
        ...new Set(
            lines
                .filter(function (l) {
                    return l.source === "sale";
                })
                .map(function (l) {
                    return l.source_id!;
                }),
        ),
    ];
    const orderIds = [
        ...new Set(
            lines
                .filter(function (l) {
                    return l.source === "work_order";
                })
                .map(function (l) {
                    return l.source_id!;
                }),
        ),
    ];
    const [{ data: sales }, { data: orders }] = ensure(
        await Promise.all([
            saleIds.length
                ? db.from("sales").select("id, customers(id, name)").in("id", saleIds)
                : Promise.resolve({ data: [], error: null }),
            orderIds.length
                ? db
                      .from("work_orders")
                      .select("id, customers(id, name), bikes(brand, model)")
                      .in("id", orderIds)
                : Promise.resolve({ data: [], error: null }),
        ]),
    );
    const customerOf = new Map<string, { id: string; name: string } | null>();
    for (const s of sales ?? []) customerOf.set(s.id, s.customers);
    for (const o of orders ?? []) customerOf.set(o.id, o.customers);

    const title = lines[0]?.description ?? (desc || "Ítem");
    let quantity = 0;
    let revenue = 0;
    let cost = 0;
    for (const l of lines) {
        quantity += Number(l.quantity);
        revenue += Number(l.quantity) * Number(l.unit_price);
        cost += Number(l.quantity) * Number(l.unit_cost);
    }
    const margin = revenue - cost;

    function monthHref(m: string) {
        const query = new URLSearchParams();
        for (const [key, value] of Object.entries(params)) {
            if (typeof value === "string") query.set(key, value);
        }
        query.set("mes", m);
        return `/admin/reportes/item?${query.toString()}`;
    }

    return (
        <div className="space-y-4">
            <PageHeader
                title={title}
                plain
                description={
                    <>
                        {KIND_LABEL[lines[0]?.kind ?? kind] ?? "Ítem"} · {formatMonth(month)}
                        {isUuid(productId) ? (
                            <>
                                {" · "}
                                <Link
                                    href={`/admin/inventario/${productId}`}
                                    className="text-primary hover:underline"
                                >
                                    Ver producto
                                </Link>
                            </>
                        ) : null}
                    </>
                }
                actions={
                    <>
                        <Link
                            href={`/admin/reportes?mes=${month}`}
                            className={buttonVariants({ variant: "secondary" })}
                        >
                            <ArrowLeftIcon /> Reportes
                        </Link>
                        <Link
                            href={monthHref(addMonths(month, -1))}
                            className={buttonVariants({ variant: "secondary", size: "icon" })}
                            aria-label="Mes anterior"
                        >
                            <ChevronLeftIcon />
                        </Link>
                        <Link
                            href={monthHref(addMonths(month, 1))}
                            className={buttonVariants({ variant: "secondary", size: "icon" })}
                            aria-label="Mes siguiente"
                        >
                            <ChevronRightIcon />
                        </Link>
                    </>
                }
            />

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Stat label="Veces" value={lines.length} hint="Órdenes y ventas" />
                <Stat label="Cantidad" value={quantity} />
                <Stat label="Facturado" value={formatARS(revenue)} />
                <Stat
                    label="Margen"
                    value={formatARS(margin)}
                    hint={formatPct(revenue ? margin / revenue : null)}
                />
            </div>

            <Card>
                {lines.length === 0 ? (
                    <EmptyState
                        title={`Sin movimientos en ${formatMonth(month)}`}
                        description="Probá con otro mes."
                    />
                ) : (
                    <TableWrap>
                        <Table>
                            <thead>
                                <tr>
                                    <Th>Fecha</Th>
                                    <Th>Origen</Th>
                                    <Th>Cliente</Th>
                                    <Th className="text-right">Cant.</Th>
                                    <Th className="text-right">Precio unit.</Th>
                                    <Th className="text-right">Total</Th>
                                    <Th className="text-right">Margen</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {lines.map(function (l, i) {
                                    const isSale = l.source === "sale";
                                    const customer = customerOf.get(l.source_id!) ?? null;
                                    const total = Number(l.quantity) * Number(l.unit_price);
                                    const lineMargin =
                                        total - Number(l.quantity) * Number(l.unit_cost);
                                    return (
                                        <Tr key={`${l.source_id}-${i}`}>
                                            <Td className="whitespace-nowrap tabular-nums">
                                                {formatDateTime(l.occurred_at)}
                                            </Td>
                                            <Td className="whitespace-nowrap">
                                                <Link
                                                    href={
                                                        isSale
                                                            ? `/admin/ventas/${l.source_id}`
                                                            : `/admin/ordenes/${l.source_id}`
                                                    }
                                                    className="font-semibold text-primary hover:underline"
                                                >
                                                    {isSale ? "Venta" : "Orden"} #{l.source_number}
                                                </Link>
                                            </Td>
                                            <Td>
                                                {customer ? (
                                                    <Link
                                                        href={`/admin/clientes/${customer.id}`}
                                                        className="hover:underline"
                                                    >
                                                        {customer.name}
                                                    </Link>
                                                ) : (
                                                    <span className="text-muted">
                                                        Consumidor final
                                                    </span>
                                                )}
                                            </Td>
                                            <Td className="text-right tabular-nums">
                                                {l.quantity}
                                            </Td>
                                            <Td className="text-right tabular-nums">
                                                {formatARS(l.unit_price)}
                                            </Td>
                                            <Td className="text-right font-semibold tabular-nums">
                                                {formatARS(total)}
                                            </Td>
                                            <Td className="text-right tabular-nums text-muted">
                                                {formatARS(lineMargin)}
                                            </Td>
                                        </Tr>
                                    );
                                })}
                            </tbody>
                        </Table>
                    </TableWrap>
                )}
            </Card>
        </div>
    );
}
