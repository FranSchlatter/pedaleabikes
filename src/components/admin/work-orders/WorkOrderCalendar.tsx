import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/admin/ui/button";
import { cn } from "@/lib/admin/cn";
import { addDays, addMonths, formatMonth, monthBounds, toArDate, todayAR } from "@/lib/admin/dates";
import { statusLabel } from "@/lib/admin/types";

export type CalendarOrder = {
    id: string;
    number: number;
    status: string;
    received_at: string;
    customer: string;
};

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

// Borde izquierdo por estado (mismos tonos que StatusBadge).
const STATUS_BORDER: Record<string, string> = {
    recibida: "border-l-line-strong",
    presupuestada: "border-l-warning",
    en_reparacion: "border-l-primary",
    lista: "border-l-success",
    entregada: "border-l-ink",
    cancelada: "border-l-danger",
};

// Calendario mensual de órdenes por fecha de ingreso. En pantallas chicas se muestra como
// agenda (solo los días con órdenes) porque una grilla de 7 columnas no entra.
export function WorkOrderCalendar({ month, orders }: { month: string; orders: CalendarOrder[] }) {
    const { first, last } = monthBounds(month);
    const today = todayAR();
    const byDay = new Map<string, CalendarOrder[]>();
    for (const o of orders) {
        const day = toArDate(o.received_at);
        byDay.set(day, [...(byDay.get(day) ?? []), o]);
    }

    // Lunes = 0.
    const offset = (new Date(`${first}T12:00:00Z`).getUTCDay() + 6) % 7;
    const daysInMonth = Number(last.slice(8, 10));
    const cells: (string | null)[] = [
        ...Array.from({ length: offset }, function () {
            return null;
        }),
        ...Array.from({ length: daysInMonth }, function (_, i) {
            return addDays(first, i);
        }),
    ];
    while (cells.length % 7 !== 0) cells.push(null);

    const daysWithOrders = [...byDay.keys()].sort();

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold capitalize">{formatMonth(month)}</h2>
                <div className="flex items-center gap-2">
                    <span className="text-sm text-muted">
                        {orders.length} {orders.length === 1 ? "orden" : "órdenes"} ingresadas
                    </span>
                    <Link
                        href={`/admin/ordenes?vista=calendario&mes=${addMonths(month, -1)}`}
                        className={buttonVariants({ variant: "secondary", size: "icon" })}
                        aria-label="Mes anterior"
                    >
                        <ChevronLeftIcon />
                    </Link>
                    <Link
                        href="/admin/ordenes?vista=calendario"
                        className={buttonVariants({ variant: "secondary" })}
                    >
                        Hoy
                    </Link>
                    <Link
                        href={`/admin/ordenes?vista=calendario&mes=${addMonths(month, 1)}`}
                        className={buttonVariants({ variant: "secondary", size: "icon" })}
                        aria-label="Mes siguiente"
                    >
                        <ChevronRightIcon />
                    </Link>
                </div>
            </div>

            {/* Grilla (tablet y escritorio) */}
            <div className="hidden overflow-hidden rounded-lg border border-line bg-line md:block">
                <div className="grid grid-cols-7 gap-px">
                    {WEEKDAYS.map(function (d) {
                        return (
                            <div
                                key={d}
                                className="bg-canvas px-2 py-1.5 text-center text-[11px] font-bold uppercase tracking-wide text-muted"
                            >
                                {d}
                            </div>
                        );
                    })}
                    {cells.map(function (day, i) {
                        if (!day) return <div key={`empty-${i}`} className="bg-canvas/60" />;
                        const list = byDay.get(day) ?? [];
                        return (
                            <div
                                key={day}
                                className={cn(
                                    "flex min-h-28 flex-col gap-1 bg-surface p-1.5",
                                    day === today && "ring-2 ring-inset ring-primary",
                                )}
                            >
                                <span
                                    className={cn(
                                        "text-xs font-semibold tabular-nums",
                                        day === today ? "text-primary" : "text-muted",
                                    )}
                                >
                                    {Number(day.slice(8, 10))}
                                </span>
                                {list.slice(0, 4).map(function (o) {
                                    return <OrderChip key={o.id} order={o} />;
                                })}
                                {list.length > 4 ? (
                                    <span className="px-1 text-[11px] text-muted">
                                        +{list.length - 4} más
                                    </span>
                                ) : null}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Agenda (celular) */}
            <div className="space-y-2 md:hidden">
                {daysWithOrders.length === 0 ? (
                    <p className="rounded-lg border border-line bg-surface px-4 py-8 text-center text-sm text-muted">
                        No ingresaron órdenes este mes.
                    </p>
                ) : (
                    daysWithOrders.map(function (day) {
                        return (
                            <section
                                key={day}
                                className="rounded-lg border border-line bg-surface p-2"
                            >
                                <h3 className="mb-1 px-1 text-xs font-bold uppercase tracking-wide text-muted">
                                    {new Intl.DateTimeFormat("es-AR", {
                                        weekday: "long",
                                        day: "numeric",
                                        timeZone: "UTC",
                                    }).format(new Date(`${day}T12:00:00Z`))}
                                </h3>
                                <div className="flex flex-col gap-1">
                                    {byDay.get(day)!.map(function (o) {
                                        return <OrderChip key={o.id} order={o} />;
                                    })}
                                </div>
                            </section>
                        );
                    })
                )}
            </div>
        </div>
    );
}

function OrderChip({ order }: { order: CalendarOrder }) {
    return (
        <Link
            href={`/admin/ordenes/${order.id}`}
            title={`#${order.number} · ${order.customer} · ${statusLabel(order.status)}`}
            className={cn(
                "block truncate rounded border border-line border-l-4 bg-canvas px-1.5 py-0.5 text-xs hover:border-primary hover:bg-info-soft",
                STATUS_BORDER[order.status] ?? "border-l-line-strong",
                order.status === "cancelada" && "text-muted line-through",
            )}
        >
            <span className="font-bold tabular-nums">#{order.number}</span> {order.customer}
        </Link>
    );
}
