// Planillas imprimibles (presupuesto y recibo). Lógica pura, cubierta por sheets.test.ts.
import { parseARS } from "./money";

export type BudgetRow = {
    description: string;
    // Texto libre: "2", "1,5" o "PAR". Si no es un número, la fila cuenta como 1.
    units: string;
    price: number | null;
};

export type BudgetSheet = {
    date: string;
    validityDays: number;
    note: string;
    bike: string;
    customer: string;
    rows: BudgetRow[];
    discount: number | null;
};

export type ReceiptRow = {
    quantity: string;
    detail: string;
    amount: number | null;
    // Las filas informativas (p. ej. "Valor de referencia NUEVA") se muestran pero no suman.
    sums: boolean;
};

export const IVA_CONDITIONS = [
    { value: "ri", label: "Responsable inscripto" },
    { value: "rni", label: "Responsable no inscripto" },
    { value: "mono", label: "Resp. monotributo" },
    { value: "exento", label: "Exento" },
    { value: "cf", label: "Consumidor final" },
] as const;

export type IvaCondition = (typeof IVA_CONDITIONS)[number]["value"];

export type ReceiptSheet = {
    date: string;
    place: string;
    name: string;
    dni: string;
    address: string;
    city: string;
    iva: IvaCondition;
    cuit: string;
    condition: "contado" | "cta_cte";
    rows: ReceiptRow[];
    note: string;
};

function cents(value: number) {
    return Math.round(value * 100);
}

// Cantidad numérica de una fila: "2" → 2, "1,5" → 1.5, "PAR" o vacío → 1.
export function unitsQuantity(units: string) {
    const text = units.trim();
    if (!text) return 1;
    const n = parseARS(text);
    return n !== null && n > 0 ? n : 1;
}

export function budgetRowTotal(row: BudgetRow) {
    if (row.price === null) return 0;
    return cents(unitsQuantity(row.units) * row.price) / 100;
}

export function budgetTotals(sheet: Pick<BudgetSheet, "rows" | "discount">) {
    const subtotal =
        sheet.rows.reduce(function (s, r) {
            return s + cents(budgetRowTotal(r));
        }, 0) / 100;
    const discount = sheet.discount && sheet.discount > 0 ? sheet.discount : 0;
    return { subtotal, discount, total: (cents(subtotal) - cents(discount)) / 100 };
}

export function receiptTotal(rows: ReceiptRow[]) {
    return (
        rows.reduce(function (s, r) {
            return r.sums && r.amount !== null ? s + cents(r.amount) : s;
        }, 0) / 100
    );
}

// Rellena con filas vacías hasta `min`, como la planilla en papel.
export function padRows<T>(rows: T[], min: number): (T | null)[] {
    return [
        ...rows,
        ...Array.from({ length: Math.max(0, min - rows.length) }, function () {
            return null;
        }),
    ];
}

// "Bartolomé Mitre 4701, Santa Fe" → "Santa Fe" (lugar del recibo).
export function placeFromAddress(address: string) {
    const parts = address.split(",");
    return (parts.length > 1 ? parts[parts.length - 1] : "").trim() || "Santa Fe";
}

// Redes que aparecen en el recibo (no están en Configuración; se cambian acá).
export const SOCIAL = { facebook: "Pedalea BIKES", instagram: "@Pedalea_bikes" };

// "2026-11-03" → ["03", "11", "2026"].
export function dateParts(date: string) {
    const [y, m, d] = date.split("-");
    return [d ?? "", m ?? "", y ?? ""] as const;
}
