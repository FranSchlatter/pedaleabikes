import Image from "next/image";
import { PhoneIcon } from "lucide-react";
import { formatARS } from "@/lib/admin/money";
import {
    budgetRowTotal,
    budgetTotals,
    dateParts,
    padRows,
    receiptTotal,
    SOCIAL,
    type BudgetSheet,
    type ReceiptSheet,
} from "@/lib/admin/sheets";

export type SheetBusiness = {
    name: string;
    address: string;
    phone: string;
    email: string;
};

// Hoja A4 real (mm): en pantalla se ve igual que impresa. id="planilla" la usa el CSS de impresión.
function Sheet({ children }: { children: React.ReactNode }) {
    return (
        <div
            id="planilla"
            className="mx-auto box-border h-[297mm] w-[210mm] shrink-0 overflow-hidden bg-white px-[18mm] py-[14mm] font-sans text-[10.5pt] leading-snug text-black shadow-md [print-color-adjust:exact]"
        >
            {children}
        </div>
    );
}

function Logo({ size }: { size: string }) {
    return (
        <div
            className="flex shrink-0 items-center justify-center bg-[#1f2a2e] p-[2mm]"
            style={{ width: size, height: size }}
        >
            <Image src="/logo.png" alt="" width={298} height={267} className="h-auto w-full" />
        </div>
    );
}

function money(value: number) {
    return formatARS(value).replace(/\s/g, "");
}

// ---------------------------------------------------------------------------------------------
// Planilla presupuestaria
// ---------------------------------------------------------------------------------------------

export function BudgetPreview({
    sheet,
    business,
}: {
    sheet: BudgetSheet;
    business: SheetBusiness;
}) {
    const totals = budgetTotals(sheet);
    const rows = padRows(
        sheet.rows.filter(function (r) {
            return r.description.trim() || r.price !== null;
        }),
        14,
    );
    const [d, m, y] = dateParts(sheet.date);

    return (
        <Sheet>
            <header className="grid grid-cols-[35mm_1fr_35mm] items-start">
                <Logo size="33mm" />
                <div className="pt-[2mm] text-center font-bold">
                    <p className="text-[13pt]">Planilla presupuestaria</p>
                    <p className="mt-[4mm] text-[13pt]">{business.name}</p>
                    <p className="text-[13pt]">Bicicletería</p>
                </div>
                <span />
            </header>
            {business.email ? <p className="mt-[1mm]">Email: {business.email}</p> : null}
            <div className="mt-[2mm] text-right">
                {business.phone ? <p>Tel: {business.phone}</p> : null}
                {business.address ? <p>{business.address}</p> : null}
            </div>

            <div className="mt-[4mm] grid grid-cols-[1fr_0.7fr] border border-black font-bold">
                <div className="flex justify-between border-r border-black px-[2mm] py-[0.8mm]">
                    <span>Fecha del presupuesto:</span>
                    <span className="pr-[4mm]">{d && `${d}/${m}/${y}`}</span>
                </div>
                <div className="flex justify-between px-[2mm] py-[0.8mm]">
                    <span>Validez:</span>
                    <span className="pr-[4mm]">
                        {sheet.validityDays} {sheet.validityDays === 1 ? "día" : "días"}
                    </span>
                </div>
            </div>
            {sheet.note ? <p className="mt-[0.5mm]">{sheet.note}</p> : null}

            <div className="mt-[4mm] grid grid-cols-[1fr_0.75fr]">
                <p>Bicicleta: {sheet.bike}</p>
                <p>Cliente: {sheet.customer}</p>
            </div>

            <table className="mt-[3mm] w-full border-collapse border border-black text-center">
                <colgroup>
                    <col className="w-[50%]" />
                    <col className="w-[17%]" />
                    <col className="w-[18%]" />
                    <col className="w-[15%]" />
                </colgroup>
                <thead>
                    <tr className="h-[12mm] align-top font-bold">
                        <th className="border-b border-black px-[2mm] py-[1.5mm] text-left">
                            DESCRIPCIÓN
                        </th>
                        <th className="border-b border-black py-[1.5mm]">UNIDADES</th>
                        <th className="border-b border-black py-[1.5mm]">PRECIO</th>
                        <th className="border-b border-black py-[1.5mm]">TOTAL</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map(function (row, i) {
                        return (
                            <tr key={i} className="h-[11mm] align-top">
                                <td className="border border-black px-[2mm] py-[1.5mm]">
                                    {row?.description}
                                </td>
                                <td className="border border-black py-[1.5mm]">{row?.units}</td>
                                <td className="border border-black py-[1.5mm]">
                                    {row && row.price !== null ? money(row.price) : ""}
                                </td>
                                <td className="border border-black py-[1.5mm]">
                                    {row && row.price !== null ? money(budgetRowTotal(row)) : ""}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>

            <div className="mt-[9mm] flex justify-end border border-black px-[4mm] py-[2mm]">
                <dl className="grid w-[60mm] grid-cols-[1fr_auto] gap-x-[6mm] gap-y-[3mm]">
                    <dt>SUBTOTAL:</dt>
                    <dd className="text-right">{money(totals.subtotal)}</dd>
                    <dt>DESCUENTO:</dt>
                    <dd className="text-right">
                        {totals.discount ? `−${money(totals.discount)}` : "-------------"}
                    </dd>
                    <dt>TOTAL:</dt>
                    <dd className="text-right font-bold">{money(totals.total)}</dd>
                </dl>
            </div>
        </Sheet>
    );
}

// ---------------------------------------------------------------------------------------------
// Recibo X
// ---------------------------------------------------------------------------------------------

const RED = "#e2231a";

// Como en el talonario: dos columnas, con los rótulos abreviados del papel.
const IVA_COLUMNS = [
    [
        { value: "ri", label: "RESPONSABLE INSCRIPTO" },
        { value: "rni", label: "RESPONSABLE NO INSCRIPTO" },
    ],
    [
        { value: "mono", label: "RESP. MONOTRIBUTO" },
        { value: "exento", label: "EXENTO" },
        { value: "cf", label: "CONS. FINAL" },
    ],
];
// Los datos cargados van en azul, como en el recibo completado a mano.
const FILLED = "text-[#1f6fd1]";

function Check({ checked }: { checked: boolean }) {
    return (
        <span
            className={`inline-flex size-[3.4mm] items-center justify-center border border-black/50 text-[8pt] leading-none ${FILLED}`}
        >
            {checked ? "X" : ""}
        </span>
    );
}

function Line({ label, value, className }: { label: string; value: string; className?: string }) {
    return (
        <div className={`flex items-end gap-[1.5mm] ${className ?? ""}`}>
            <span className="shrink-0 font-semibold">{label}</span>
            <span className={`flex-1 border-b border-black/40 px-[2mm] ${FILLED}`}>
                {value || " "}
            </span>
        </div>
    );
}

function FacebookGlyph() {
    return (
        <svg viewBox="0 0 16 16" className="size-[3.6mm]" aria-hidden>
            <rect width="16" height="16" rx="2" fill="#000" />
            <path
                d="M10.6 16V9.9h2l.3-2.4h-2.3V6c0-.7.2-1.2 1.2-1.2H13V2.7a17 17 0 0 0-1.8-.1c-1.8 0-3 1.1-3 3.1v1.8h-2v2.4h2V16z"
                fill="#fff"
            />
        </svg>
    );
}

function InstagramGlyph() {
    return (
        <svg viewBox="0 0 16 16" className="size-[3.6mm]" aria-hidden>
            <rect width="16" height="16" rx="2" fill="#000" />
            <rect
                x="3.5"
                y="3.5"
                width="9"
                height="9"
                rx="2.5"
                fill="none"
                stroke="#fff"
                strokeWidth="1.3"
            />
            <circle cx="8" cy="8" r="2.1" fill="none" stroke="#fff" strokeWidth="1.3" />
            <circle cx="11" cy="5" r="0.7" fill="#fff" />
        </svg>
    );
}

export function ReceiptPreview({
    sheet,
    business,
}: {
    sheet: ReceiptSheet;
    business: SheetBusiness;
}) {
    const rows = padRows(
        sheet.rows.filter(function (r) {
            return r.detail.trim() || r.quantity.trim() || r.amount !== null;
        }),
        6,
    );
    const total = receiptTotal(sheet.rows);
    const [d, m, y] = dateParts(sheet.date);

    return (
        <Sheet>
            <header className="grid grid-cols-[1fr_auto_1fr] items-start">
                <div className="flex gap-[3mm]">
                    <Logo size="30mm" />
                    <div className="flex flex-col justify-between py-[3mm] text-[9pt]">
                        <ul className="space-y-[1.2mm]">
                            {business.phone ? (
                                <li className="flex items-center gap-[1.5mm]">
                                    <span className="flex size-[3.6mm] items-center justify-center rounded-[0.5mm] bg-black">
                                        <PhoneIcon className="size-[2.4mm] text-white" />
                                    </span>
                                    {business.phone}
                                </li>
                            ) : null}
                            <li className="flex items-center gap-[1.5mm]">
                                <FacebookGlyph /> {SOCIAL.facebook}
                            </li>
                            <li className="flex items-center gap-[1.5mm]">
                                <InstagramGlyph /> {SOCIAL.instagram}
                            </li>
                        </ul>
                        <p className="mt-[2mm] text-[8.5pt]">{business.address}</p>
                    </div>
                </div>
                <div className="flex flex-col items-center px-[4mm]">
                    <span className="flex size-[11mm] items-center justify-center border-2 border-black text-[22pt] font-black leading-none">
                        X
                    </span>
                    <span className="h-[11mm] w-px bg-black/40" />
                </div>
                <div className="pl-[2mm] pt-[1mm]">
                    <p className="text-[17pt] font-black tracking-tight">RECIBO</p>
                    <div className="mt-[4mm] flex items-center gap-[1.5mm] text-[12pt]">
                        <span className="mr-[1mm]">{sheet.place}</span>
                        {[d, m, y].map(function (part, i) {
                            return (
                                <span
                                    key={i}
                                    className={`min-w-[8mm] border border-black/30 px-[1mm] text-center text-[11pt] ${FILLED}`}
                                >
                                    {part || " "}
                                </span>
                            );
                        })}
                    </div>
                </div>
            </header>

            <section className="mt-[1mm] border border-black/50">
                <div className="space-y-[3mm] px-[3mm] pb-[3mm] pt-[5mm]">
                    <div className="grid grid-cols-[1fr_0.42fr] gap-x-[4mm]">
                        <Line label="Nombre:" value={sheet.name} />
                        <Line label="DNI:" value={sheet.dni} />
                    </div>
                    <div className="grid grid-cols-[1fr_0.6fr] gap-x-[4mm]">
                        <Line label="Domicilio:" value={sheet.address} />
                        <Line label="Localidad:" value={sheet.city} />
                    </div>
                </div>
                <div className="grid grid-cols-[1.15fr_1fr] border-t border-black/50 text-[7.5pt]">
                    <div className="flex items-center gap-[3mm] border-r border-black/50 px-[3mm] py-[2mm]">
                        <span className="text-[11pt] font-bold">IVA</span>
                        <div className="flex flex-1 justify-between gap-[3mm] text-[6.5pt]">
                            {IVA_COLUMNS.map(function (column, i) {
                                return (
                                    <div key={i} className="flex flex-col gap-[1.2mm]">
                                        {column.map(function (c) {
                                            return (
                                                <span
                                                    key={c.value}
                                                    className="flex items-center justify-end gap-[1.5mm] whitespace-nowrap"
                                                >
                                                    {c.label}
                                                    <Check checked={sheet.iva === c.value} />
                                                </span>
                                            );
                                        })}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                    <div className="space-y-[2mm] px-[3mm] py-[2mm]">
                        <p className="flex gap-[2mm] text-[9pt] font-bold">
                            CUIT: <span className={`font-normal ${FILLED}`}>{sheet.cuit}</span>
                        </p>
                        <p className="flex items-center gap-[2mm] text-[9pt] font-bold">
                            COND. DE VENTA:
                            <span className="flex items-center gap-[1mm] text-[8pt] font-normal">
                                Contado: <Check checked={sheet.condition === "contado"} />
                            </span>
                            <span className="ml-[3mm] flex items-center gap-[1mm] text-[8pt] font-normal">
                                Cta. Cte.: <Check checked={sheet.condition === "cta_cte"} />
                            </span>
                        </p>
                    </div>
                </div>
            </section>

            <div
                className="mt-[2mm] grid grid-cols-[14mm_1fr_29mm] text-[9pt] font-bold text-white"
                style={{ backgroundColor: RED }}
            >
                <span className="px-[2mm]">Cant.</span>
                <span className="text-center">Detalle</span>
                <span className="text-center">TOTAL</span>
            </div>
            <table className="mt-[2mm] w-full border-collapse border border-black/60 text-[10.5pt]">
                <colgroup>
                    <col className="w-[14mm]" />
                    <col />
                    <col className="w-[29mm]" />
                </colgroup>
                <tbody>
                    {rows.map(function (row, i) {
                        return (
                            <tr key={i} className="h-[6.4mm]">
                                <td
                                    className={`border-r border-black/60 border-b border-b-black/20 text-center ${FILLED}`}
                                >
                                    {row?.quantity}
                                </td>
                                <td
                                    className={`border-r border-black/60 border-b border-b-black/20 text-center ${FILLED}`}
                                >
                                    {row?.detail}
                                </td>
                                <td className={`border-b border-b-black/20 text-center ${FILLED}`}>
                                    {row && row.amount !== null ? money(row.amount) : ""}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>

            <div className="mt-[4mm] flex items-start justify-between gap-[6mm]">
                <p className={`pt-[1mm] ${FILLED}`}>{sheet.note}</p>
                <div className="flex shrink-0 items-center gap-[3mm]">
                    <span className="text-[11pt] font-black">TOTAL $</span>
                    <span
                        className={`min-w-[29mm] border border-black/60 px-[2mm] py-[1.5mm] text-center ${FILLED}`}
                    >
                        {money(total)}
                    </span>
                </div>
            </div>
        </Sheet>
    );
}
