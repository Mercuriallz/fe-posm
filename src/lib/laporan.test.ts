import { describe, expect, it } from "vitest";
import { geserTanggal, labelPerubahan, labelTanggalPendek, nilaiMaks, persenPerubahan, rentangPreset } from "./laporan";

describe("laporan", () => {
  it("geserTanggal melewati batas bulan dan tahun", () => {
    expect(geserTanggal("2026-03-01", -1)).toBe("2026-02-28");
    expect(geserTanggal("2026-12-31", 1)).toBe("2027-01-01");
    expect(geserTanggal("rusak", 1)).toBe("rusak");
  });

  it("rentangPreset", () => {
    expect(rentangPreset("hari-ini", "2026-12-08")).toEqual({ from: "2026-12-08", to: "2026-12-08" });
    expect(rentangPreset("7-hari", "2026-12-08")).toEqual({ from: "2026-12-02", to: "2026-12-08" });
    expect(rentangPreset("30-hari", "2026-12-08")).toEqual({ from: "2026-11-09", to: "2026-12-08" });
    expect(rentangPreset("bulan-ini", "2026-12-08")).toEqual({ from: "2026-12-01", to: "2026-12-08" });
  });

  it("persenPerubahan", () => {
    expect(persenPerubahan(150, 100)).toBe(50);
    expect(persenPerubahan(50, 100)).toBe(-50);
    expect(persenPerubahan(10, 0)).toBeNull();
    expect(labelPerubahan(null)).toBe("Belum ada pembanding");
    expect(labelPerubahan(0)).toBe("Sama seperti kemarin");
    expect(labelPerubahan(12)).toBe("+12% dari kemarin");
    expect(labelPerubahan(-5)).toBe("-5% dari kemarin");
  });

  it("label tanggal pendek dan nilai maks", () => {
    expect(labelTanggalPendek("2026-12-08")).toBe("8/12");
    expect(labelTanggalPendek("x")).toBe("x");
    expect(nilaiMaks([])).toBe(1);
    expect(nilaiMaks([{ net: 5 }, { net: 90 }])).toBe(90);
  });
});
