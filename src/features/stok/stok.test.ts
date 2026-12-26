import { describe, expect, it } from "vitest";
import { parseJumlah, susunStokMasuk } from "./stok";

describe("stok masuk", () => {
  it("jumlah menerima koma/titik, menolak nol, huruf, dan lebih dari 3 desimal", () => {
    expect(parseJumlah("1,5")).toBe(1.5);
    expect(parseJumlah("2000")).toBe(2000);
    expect(parseJumlah("0")).toBeUndefined();
    expect(parseJumlah("1,2345")).toBeUndefined();
    expect(parseJumlah("abc")).toBeUndefined();
  });

  it("menyusun item; harga kosong jadi 0; bahan ganda dan baris kosong ditolak", () => {
    const a = { ingredientId: "a", qty: "10", unitCost: undefined };
    expect(susunStokMasuk([a])).toEqual({ items: [{ ingredientId: "a", qty: 10, unitCost: 0 }] });
    expect(susunStokMasuk([a, a])).toHaveProperty("galat");
    expect(susunStokMasuk([{ ...a, ingredientId: "" }])).toHaveProperty("galat");
    expect(susunStokMasuk([])).toHaveProperty("galat");
  });
});
