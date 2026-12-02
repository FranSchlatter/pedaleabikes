import type { Metadata } from "next";
import { SheetsEditor, type SheetType } from "@/components/admin/sheets/SheetsEditor";
import { PageHeader } from "@/components/admin/ui/misc";
import { getDb } from "@/lib/admin/auth";
import { toArDate, todayAR } from "@/lib/admin/dates";
import { bikeLabel } from "@/lib/admin/labels";
import { formatNumber } from "@/lib/admin/money";
import { isUuid, param, type SearchParams } from "@/lib/admin/params";
import { ensure, getSettings } from "@/lib/admin/queries";
import { placeFromAddress, type BudgetSheet, type ReceiptSheet } from "@/lib/admin/sheets";

// Depende de la sesión: siempre por request.
export const instant = false;

export const metadata: Metadata = { title: "Planillas" };

const BUDGET_NOTE = "Presupuesto sujeto a verificación al desarme del rodado.";
const RECEIPT_NOTE = "Garantía 1 mes por defectos de fábrica";

// Planilla presupuestaria y recibo, listos para imprimir o guardar en PDF. Se pueden abrir
// vacíos o precargados desde una orden (?orden=) o una venta (?venta=).
export default async function SheetsPage({ searchParams }: { searchParams: SearchParams }) {
    const params = await searchParams;
    const db = await getDb();
    const orderId = param(params, "orden");
    const saleId = param(params, "venta");
    const settings = await getSettings(db);
    const today = todayAR();

    const budget: BudgetSheet = {
        date: today,
        validityDays: 15,
        note: BUDGET_NOTE,
        bike: "",
        customer: "",
        rows: [{ description: "", units: "1", price: null }],
        discount: null,
    };
    const receipt: ReceiptSheet = {
        date: today,
        place: placeFromAddress(settings.address),
        name: "",
        dni: "",
        address: "",
        city: "",
        iva: "cf",
        cuit: "",
        condition: "contado",
        rows: [{ quantity: "1", detail: "", amount: null, sums: true }],
        note: RECEIPT_NOTE,
    };

    if (isUuid(orderId)) {
        const { data: order } = ensure(
            await db
                .from("work_orders")
                .select(
                    "labor_amount, customers(name), bikes(brand, model, wheel_size, bike_type, color), work_order_items(description, quantity, unit_price, created_at)",
                )
                .eq("id", orderId)
                .maybeSingle(),
        );
        if (order) {
            const items = [...order.work_order_items].sort(function (a, b) {
                return a.created_at.localeCompare(b.created_at);
            });
            budget.customer = order.customers?.name ?? "";
            budget.bike = bikeLabel(order.bikes);
            budget.rows = [
                ...items.map(function (i) {
                    return {
                        description: i.description,
                        units: formatNumber(i.quantity),
                        price: Number(i.unit_price),
                    };
                }),
                ...(Number(order.labor_amount) > 0
                    ? [
                          {
                              description: "Mano de obra",
                              units: "1",
                              price: Number(order.labor_amount),
                          },
                      ]
                    : []),
            ];
            if (budget.rows.length === 0)
                budget.rows = [{ description: "", units: "1", price: null }];
        }
    }

    if (isUuid(saleId)) {
        const { data: sale } = ensure(
            await db
                .from("sales")
                .select(
                    "occurred_at, customers(name), sale_items(description, quantity, unit_price)",
                )
                .eq("id", saleId)
                .maybeSingle(),
        );
        if (sale) {
            receipt.date = toArDate(sale.occurred_at);
            receipt.name = sale.customers?.name ?? "";
            receipt.rows = sale.sale_items.map(function (i) {
                return {
                    quantity: formatNumber(i.quantity),
                    detail: i.description,
                    amount: i.quantity * Number(i.unit_price),
                    sums: true,
                };
            });
        }
    }

    const requested = param(params, "tipo");
    const initialType: SheetType =
        requested === "recibo" || (requested !== "presupuesto" && isUuid(saleId))
            ? "recibo"
            : "presupuesto";

    return (
        <div>
            <PageHeader
                title="Planillas"
                description="Completá los datos, revisá la vista previa e imprimí o guardá en PDF. Los datos del negocio salen de Configuración."
            />
            <SheetsEditor
                business={{
                    name: settings.business_name,
                    address: settings.address,
                    phone: settings.phone,
                    email: settings.email,
                }}
                initialType={initialType}
                initialBudget={budget}
                initialReceipt={receipt}
            />
        </div>
    );
}
