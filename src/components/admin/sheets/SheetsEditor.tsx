"use client";

import { FileTextIcon, PlusIcon, PrinterIcon, ReceiptTextIcon, Trash2Icon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/admin/ui/button";
import { Field, Input, Label, NativeSelect, Textarea } from "@/components/admin/ui/input";
import { Card, CardHeader } from "@/components/admin/ui/misc";
import { MoneyInput } from "@/components/admin/ui/money-input";
import { cn } from "@/lib/admin/cn";
import {
    IVA_CONDITIONS,
    type BudgetRow,
    type BudgetSheet,
    type IvaCondition,
    type ReceiptRow,
    type ReceiptSheet,
} from "@/lib/admin/sheets";
import { BudgetPreview, ReceiptPreview, type SheetBusiness } from "./SheetPreviews";

export type SheetType = "presupuesto" | "recibo";

// Al imprimir solo se ve la hoja: el resto del panel queda oculto y la página es A4 sin márgenes
// (la hoja ya trae los suyos).
const PRINT_CSS = `
@media print {
    @page { size: A4; margin: 0; }
    body * { visibility: hidden !important; }
    #planilla, #planilla * { visibility: visible !important; }
    #planilla { position: fixed; left: 0; top: 0; box-shadow: none !important; margin: 0 !important; }
    .sheet-fit { zoom: 1 !important; }
    html, body { background: #fff !important; }
}
`;

export function SheetsEditor({
    business,
    initialType,
    initialBudget,
    initialReceipt,
}: {
    business: SheetBusiness;
    initialType: SheetType;
    initialBudget: BudgetSheet;
    initialReceipt: ReceiptSheet;
}) {
    const [type, setType] = useState<SheetType>(initialType);
    const [budget, setBudget] = useState(initialBudget);
    const [receipt, setReceipt] = useState(initialReceipt);

    return (
        <div className="space-y-4">
            <style>{PRINT_CSS}</style>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex rounded-md border border-line-strong bg-surface p-0.5 text-sm font-semibold">
                    <TabButton
                        active={type === "presupuesto"}
                        onClick={function () {
                            setType("presupuesto");
                        }}
                    >
                        <FileTextIcon className="size-4" /> Planilla presupuestaria
                    </TabButton>
                    <TabButton
                        active={type === "recibo"}
                        onClick={function () {
                            setType("recibo");
                        }}
                    >
                        <ReceiptTextIcon className="size-4" /> Recibo
                    </TabButton>
                </div>
                <Button
                    onClick={function () {
                        window.print();
                    }}
                >
                    <PrinterIcon /> Imprimir / guardar PDF
                </Button>
            </div>

            <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,26rem)_1fr]">
                {type === "presupuesto" ? (
                    <BudgetForm value={budget} onChange={setBudget} />
                ) : (
                    <ReceiptForm value={receipt} onChange={setReceipt} />
                )}
                <div className="min-w-0">
                    <p className="mb-2 text-xs text-muted">
                        Vista previa (A4). Para PDF, elegí “Guardar como PDF” como impresora.
                    </p>
                    <FitToWidth>
                        {type === "presupuesto" ? (
                            <BudgetPreview sheet={budget} business={business} />
                        ) : (
                            <ReceiptPreview sheet={receipt} business={business} />
                        )}
                    </FitToWidth>
                </div>
            </div>
        </div>
    );
}

// La hoja mide 210 mm (≈ 794 px); en pantalla se achica para entrar en el espacio disponible.
// Al imprimir el CSS de impresión la devuelve a tamaño real.
const SHEET_PX = 794;

function FitToWidth({ children }: { children: React.ReactNode }) {
    const ref = useRef<HTMLDivElement>(null);
    const [zoom, setZoom] = useState(1);

    useEffect(function () {
        const el = ref.current;
        if (!el) return;
        const observer = new ResizeObserver(function (entries) {
            const width = entries[0]?.contentRect.width ?? SHEET_PX;
            setZoom(Math.min(1, width / SHEET_PX));
        });
        observer.observe(el);
        return function () {
            observer.disconnect();
        };
    }, []);

    return (
        <div ref={ref} className="rounded-lg border border-line bg-canvas p-3">
            <div className="sheet-fit" style={{ zoom }}>
                {children}
            </div>
        </div>
    );
}

function TabButton({
    active,
    onClick,
    children,
}: {
    active: boolean;
    onClick: () => void;
    children: React.ReactNode;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={cn(
                "flex items-center gap-1.5 rounded px-3 py-1.5",
                active ? "bg-ink text-chalk" : "text-muted hover:text-ink",
            )}
        >
            {children}
        </button>
    );
}

// ---------------------------------------------------------------------------------------------
// Presupuesto
// ---------------------------------------------------------------------------------------------

function BudgetForm({
    value,
    onChange,
}: {
    value: BudgetSheet;
    onChange: (v: BudgetSheet) => void;
}) {
    function set<K extends keyof BudgetSheet>(key: K, v: BudgetSheet[K]) {
        onChange({ ...value, [key]: v });
    }
    function setRow(index: number, patch: Partial<BudgetRow>) {
        set(
            "rows",
            value.rows.map(function (r, i) {
                return i === index ? { ...r, ...patch } : r;
            }),
        );
    }

    return (
        <Card>
            <CardHeader title="Datos del presupuesto" />
            <div className="grid gap-3 p-4 sm:grid-cols-2">
                <Field label="Fecha" htmlFor="b-date">
                    <Input
                        id="b-date"
                        type="date"
                        value={value.date}
                        onChange={function (e) {
                            set("date", e.target.value);
                        }}
                    />
                </Field>
                <Field label="Validez (días)" htmlFor="b-valid">
                    <Input
                        id="b-valid"
                        type="number"
                        min={1}
                        value={value.validityDays}
                        onChange={function (e) {
                            set("validityDays", Math.max(1, Number(e.target.value) || 1));
                        }}
                    />
                </Field>
                <Field label="Cliente" htmlFor="b-customer">
                    <Input
                        id="b-customer"
                        value={value.customer}
                        onChange={function (e) {
                            set("customer", e.target.value);
                        }}
                    />
                </Field>
                <Field label="Bicicleta" htmlFor="b-bike">
                    <Input
                        id="b-bike"
                        value={value.bike}
                        placeholder="Ej.: SLP 10 Pro rod. 29"
                        onChange={function (e) {
                            set("bike", e.target.value);
                        }}
                    />
                </Field>
                <Field label="Aclaración" htmlFor="b-note" className="sm:col-span-2">
                    <Textarea
                        id="b-note"
                        className="min-h-14"
                        value={value.note}
                        onChange={function (e) {
                            set("note", e.target.value);
                        }}
                    />
                </Field>
            </div>

            <div className="border-t border-line p-4">
                <div className="mb-2 flex items-center justify-between">
                    <Label>Ítems</Label>
                    <Button
                        size="sm"
                        variant="secondary"
                        onClick={function () {
                            set("rows", [
                                ...value.rows,
                                { description: "", units: "1", price: null },
                            ]);
                        }}
                    >
                        <PlusIcon /> Fila
                    </Button>
                </div>
                <div className="space-y-2">
                    {value.rows.map(function (row, i) {
                        return (
                            <div
                                key={i}
                                className="grid grid-cols-[1fr_4rem_7rem_auto] items-center gap-1.5"
                            >
                                <Input
                                    aria-label={`Descripción fila ${i + 1}`}
                                    placeholder="Descripción"
                                    value={row.description}
                                    onChange={function (e) {
                                        setRow(i, { description: e.target.value });
                                    }}
                                />
                                <Input
                                    aria-label={`Unidades fila ${i + 1}`}
                                    title="Número o texto (p. ej. PAR)"
                                    className="text-center"
                                    value={row.units}
                                    onChange={function (e) {
                                        setRow(i, { units: e.target.value });
                                    }}
                                />
                                <MoneyInput
                                    aria-label={`Precio fila ${i + 1}`}
                                    value={row.price}
                                    onValueChange={function (v) {
                                        setRow(i, { price: v });
                                    }}
                                />
                                <Button
                                    size="icon-sm"
                                    variant="ghost"
                                    aria-label={`Quitar fila ${i + 1}`}
                                    onClick={function () {
                                        set(
                                            "rows",
                                            value.rows.filter(function (_, j) {
                                                return j !== i;
                                            }),
                                        );
                                    }}
                                >
                                    <Trash2Icon />
                                </Button>
                            </div>
                        );
                    })}
                </div>
                <p className="mt-2 text-xs text-muted">
                    Unidades acepta texto como “PAR”: en ese caso la fila suma el precio una vez.
                </p>
                <Field label="Descuento" className="mt-3 max-w-48">
                    <MoneyInput
                        value={value.discount}
                        onValueChange={function (v) {
                            set("discount", v);
                        }}
                    />
                </Field>
            </div>
        </Card>
    );
}

// ---------------------------------------------------------------------------------------------
// Recibo
// ---------------------------------------------------------------------------------------------

function ReceiptForm({
    value,
    onChange,
}: {
    value: ReceiptSheet;
    onChange: (v: ReceiptSheet) => void;
}) {
    function set<K extends keyof ReceiptSheet>(key: K, v: ReceiptSheet[K]) {
        onChange({ ...value, [key]: v });
    }
    function setRow(index: number, patch: Partial<ReceiptRow>) {
        set(
            "rows",
            value.rows.map(function (r, i) {
                return i === index ? { ...r, ...patch } : r;
            }),
        );
    }

    return (
        <Card>
            <CardHeader title="Datos del recibo" />
            <div className="grid gap-3 p-4 sm:grid-cols-2">
                <Field label="Fecha" htmlFor="r-date">
                    <Input
                        id="r-date"
                        type="date"
                        value={value.date}
                        onChange={function (e) {
                            set("date", e.target.value);
                        }}
                    />
                </Field>
                <Field label="Lugar" htmlFor="r-place">
                    <Input
                        id="r-place"
                        value={value.place}
                        onChange={function (e) {
                            set("place", e.target.value);
                        }}
                    />
                </Field>
                <Field label="Nombre" htmlFor="r-name">
                    <Input
                        id="r-name"
                        value={value.name}
                        onChange={function (e) {
                            set("name", e.target.value);
                        }}
                    />
                </Field>
                <Field label="DNI" htmlFor="r-dni">
                    <Input
                        id="r-dni"
                        value={value.dni}
                        onChange={function (e) {
                            set("dni", e.target.value);
                        }}
                    />
                </Field>
                <Field label="Domicilio" htmlFor="r-address">
                    <Input
                        id="r-address"
                        value={value.address}
                        onChange={function (e) {
                            set("address", e.target.value);
                        }}
                    />
                </Field>
                <Field label="Localidad" htmlFor="r-city">
                    <Input
                        id="r-city"
                        value={value.city}
                        onChange={function (e) {
                            set("city", e.target.value);
                        }}
                    />
                </Field>
                <Field label="IVA" htmlFor="r-iva">
                    <NativeSelect
                        id="r-iva"
                        value={value.iva}
                        onChange={function (e) {
                            set("iva", e.target.value as IvaCondition);
                        }}
                    >
                        {IVA_CONDITIONS.map(function (c) {
                            return (
                                <option key={c.value} value={c.value}>
                                    {c.label}
                                </option>
                            );
                        })}
                    </NativeSelect>
                </Field>
                <Field label="CUIT" htmlFor="r-cuit">
                    <Input
                        id="r-cuit"
                        value={value.cuit}
                        onChange={function (e) {
                            set("cuit", e.target.value);
                        }}
                    />
                </Field>
                <Field label="Condición de venta" htmlFor="r-cond">
                    <NativeSelect
                        id="r-cond"
                        value={value.condition}
                        onChange={function (e) {
                            set("condition", e.target.value as ReceiptSheet["condition"]);
                        }}
                    >
                        <option value="contado">Contado</option>
                        <option value="cta_cte">Cuenta corriente</option>
                    </NativeSelect>
                </Field>
            </div>

            <div className="border-t border-line p-4">
                <div className="mb-2 flex items-center justify-between">
                    <Label>Detalle</Label>
                    <Button
                        size="sm"
                        variant="secondary"
                        onClick={function () {
                            set("rows", [
                                ...value.rows,
                                { quantity: "", detail: "", amount: null, sums: true },
                            ]);
                        }}
                    >
                        <PlusIcon /> Fila
                    </Button>
                </div>
                <div className="space-y-2">
                    {value.rows.map(function (row, i) {
                        return (
                            <div
                                key={i}
                                className="grid grid-cols-[3rem_1fr_7rem_auto_auto] items-center gap-1.5"
                            >
                                <Input
                                    aria-label={`Cantidad fila ${i + 1}`}
                                    className="text-center"
                                    value={row.quantity}
                                    onChange={function (e) {
                                        setRow(i, { quantity: e.target.value });
                                    }}
                                />
                                <Input
                                    aria-label={`Detalle fila ${i + 1}`}
                                    placeholder="Detalle"
                                    value={row.detail}
                                    onChange={function (e) {
                                        setRow(i, { detail: e.target.value });
                                    }}
                                />
                                <MoneyInput
                                    aria-label={`Importe fila ${i + 1}`}
                                    value={row.amount}
                                    onValueChange={function (v) {
                                        setRow(i, { amount: v });
                                    }}
                                />
                                <label
                                    className="flex items-center gap-1 text-xs text-muted"
                                    title="Destildá para filas informativas (no suman al total)"
                                >
                                    <input
                                        type="checkbox"
                                        checked={row.sums}
                                        onChange={function (e) {
                                            setRow(i, { sums: e.target.checked });
                                        }}
                                    />
                                    Suma
                                </label>
                                <Button
                                    size="icon-sm"
                                    variant="ghost"
                                    aria-label={`Quitar fila ${i + 1}`}
                                    onClick={function () {
                                        set(
                                            "rows",
                                            value.rows.filter(function (_, j) {
                                                return j !== i;
                                            }),
                                        );
                                    }}
                                >
                                    <Trash2Icon />
                                </Button>
                            </div>
                        );
                    })}
                </div>
                <p className="mt-2 text-xs text-muted">
                    Destildá “Suma” en las filas informativas (p. ej. valor de referencia o número
                    de cuadro).
                </p>
                <Field label="Nota al pie" htmlFor="r-note" className="mt-3">
                    <Input
                        id="r-note"
                        value={value.note}
                        onChange={function (e) {
                            set("note", e.target.value);
                        }}
                    />
                </Field>
            </div>
        </Card>
    );
}
