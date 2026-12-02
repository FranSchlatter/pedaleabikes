import { describe, expect, it } from "vitest";
import {
    budgetRowTotal,
    budgetTotals,
    padRows,
    placeFromAddress,
    receiptTotal,
    unitsQuantity,
} from "./sheets";

describe("unitsQuantity", function () {
    it("lee números con coma decimal", function () {
        expect(unitsQuantity("2")).toBe(2);
        expect(unitsQuantity("1,5")).toBe(1.5);
    });

    it("texto como PAR o vacío cuenta como 1", function () {
        expect(unitsQuantity("PAR")).toBe(1);
        expect(unitsQuantity("")).toBe(1);
        expect(unitsQuantity("0")).toBe(1);
    });
});

describe("budgetTotals", function () {
    // La planilla de referencia del cliente.
    const rows = [
        { description: "Llanta r29 p/freno disco", units: "2", price: 35000 },
        { description: "Jgo. Mazas aluminio cassette", units: "PAR", price: 94200 },
        { description: "72 Rayos, armado y centrado", units: "2", price: 38000 },
        { description: "Asiento Gel MTB", units: "1", price: 26000 },
    ];

    it("suma unidades × precio (PAR = 1)", function () {
        expect(budgetRowTotal(rows[0])).toBe(70000);
        expect(budgetRowTotal(rows[1])).toBe(94200);
        expect(budgetTotals({ rows, discount: null })).toEqual({
            subtotal: 266200,
            discount: 0,
            total: 266200,
        });
    });

    it("descuenta y tolera filas sin precio", function () {
        expect(
            budgetTotals({
                rows: [...rows, { description: "Revisar", units: "1", price: null }],
                discount: 16200,
            }),
        ).toEqual({ subtotal: 266200, discount: 16200, total: 250000 });
    });
});

describe("receiptTotal", function () {
    it("no suma las filas informativas", function () {
        expect(
            receiptTotal([
                { quantity: "1", detail: "Bicicleta usada", amount: 520000, sums: true },
                { quantity: "", detail: "Valor de referencia NUEVA", amount: 780000, sums: false },
                { quantity: "", detail: "Nro de cuadro", amount: null, sums: true },
            ]),
        ).toBe(520000);
    });
});

describe("padRows / placeFromAddress", function () {
    it("rellena hasta el mínimo sin recortar", function () {
        expect(padRows([1, 2], 4)).toEqual([1, 2, null, null]);
        expect(padRows([1, 2, 3], 2)).toEqual([1, 2, 3]);
    });

    it("toma la ciudad de la dirección", function () {
        expect(placeFromAddress("Bartolomé Mitre 4701, Santa Fe")).toBe("Santa Fe");
        expect(placeFromAddress("Sin coma")).toBe("Santa Fe");
    });
});
