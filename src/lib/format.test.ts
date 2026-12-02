import { describe, expect, it } from "vitest";
import { formatRupiah, formatTanggal, parseAngka } from "./format";

describe("formatRupiah", () => {
  it("memakai pemisah titik", () => {
    expect(formatRupiah(1250000)).toBe("Rp 1.250.000");
    expect(formatRupiah(0)).toBe("Rp 0");
  });
  it("negatif dan kosong", () => {
    expect(formatRupiah(-5000)).toBe("-Rp 5.000");
    expect(formatRupiah(null)).toBe("-");
  });
});

describe("parseAngka", () => {
  it("mengambil digit saja", () => {
    expect(parseAngka("Rp 25.000")).toBe(25000);
    expect(parseAngka("")).toBeUndefined();
    expect(parseAngka("abc")).toBeUndefined();
  });
  it("negatif hanya jika diizinkan", () => {
    expect(parseAngka("-500")).toBe(500);
    expect(parseAngka("-500", true)).toBe(-500);
  });
});

describe("formatTanggal", () => {
  it("format 2 Des 2026", () => {
    expect(formatTanggal(new Date(2026, 11, 2))).toBe("2 Des 2026");
    expect(formatTanggal(undefined)).toBe("-");
  });
});
