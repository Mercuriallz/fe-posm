import { describe, expect, it } from "vitest";
import { labelJumlah, namaJenisEvent, namaMetode, nadaSelisih, namaPerangkat, ringkasMetode } from "./transaksi";

describe("metode bayar", () => {
  it("nama dan ringkasan unik", () => {
    expect(namaMetode("CASH")).toBe("Tunai");
    expect(namaMetode("EWALLET")).toBe("EWALLET");
    expect(ringkasMetode([{ method: "CASH" }, { method: "QRIS" }, { method: "CASH" }])).toBe("Tunai + QRIS");
    expect(ringkasMetode([])).toBe("-");
  });
});

describe("nadaSelisih", () => {
  it("negatif = kurang, positif = lebih", () => {
    expect(nadaSelisih(-1000)).toBe("kurang");
    expect(nadaSelisih(500)).toBe("lebih");
    expect(nadaSelisih(0)).toBe("pas");
    expect(nadaSelisih(null)).toBe("belum");
  });
});

describe("namaPerangkat", () => {
  it("nama + kode; null aman", () => {
    expect(namaPerangkat({ name: "Kasir 1", code: "D1" })).toBe("Kasir 1 (D1)");
    expect(namaPerangkat(null)).toBe("Perangkat tidak dikenal");
  });
});

describe("namaJenisEvent", () => {
  it("terjemah jenis dikenal, sisanya apa adanya", () => {
    expect(namaJenisEvent("order.completed")).toBe("Transaksi selesai");
    expect(namaJenisEvent("x.y")).toBe("x.y");
  });
});

describe("labelJumlah", () => {
  it("menambah '+' bila masih ada halaman lanjutan", () => {
    expect(labelJumlah(7, false)).toBe("7");
    expect(labelJumlah(100, true)).toBe("100+");
  });
});
