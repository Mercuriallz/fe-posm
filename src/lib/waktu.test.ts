import { describe, expect, it } from "vitest";
import { awalHariISO, formatWaktu, rentangTanggal, tanggalHariIni } from "./waktu";

describe("formatWaktu", () => {
  it("menggeser ke zona outlet dan memberi label", () => {
    expect(formatWaktu("2026-12-02T11:25:00Z", "Asia/Jakarta")).toBe("2 Des 2026, 18.25 WIB");
    expect(formatWaktu("2026-12-02T11:25:00Z", "Asia/Makassar")).toBe("2 Des 2026, 19.25 WITA");
    expect(formatWaktu("2026-12-02T11:25:00Z", "Asia/Jayapura")).toBe("2 Des 2026, 20.25 WIT");
  });
  it("melewati tengah malam ke hari berikutnya", () => {
    expect(formatWaktu("2026-12-31T20:00:00Z", "Asia/Jakarta")).toBe("1 Jan 2027, 03.00 WIB");
  });
  it("default WIB; kosong/tidak valid -> '-'", () => {
    expect(formatWaktu("2026-12-02T00:00:00Z")).toBe("2 Des 2026, 07.00 WIB");
    expect(formatWaktu(null)).toBe("-");
    expect(formatWaktu("bukan tanggal")).toBe("-");
  });
});

describe("tanggalHariIni", () => {
  it("memakai tanggal di zona outlet, bukan UTC", () => {
    const now = new Date("2026-12-02T20:00:00Z");
    expect(tanggalHariIni("Asia/Jakarta", now)).toBe("2026-12-03");
    expect(tanggalHariIni("Asia/Makassar", new Date("2026-12-02T15:00:00Z"))).toBe("2026-12-02");
  });
});

describe("awalHariISO & rentangTanggal", () => {
  it("awal hari WIB = 17:00 UTC hari sebelumnya", () => {
    expect(awalHariISO("2026-12-02", "Asia/Jakarta")).toBe("2026-12-01T17:00:00.000Z");
    expect(awalHariISO("2026-12-02", "Asia/Jayapura")).toBe("2026-12-01T15:00:00.000Z");
  });
  it("menolak format/tanggal tidak valid", () => {
    expect(awalHariISO("02/12/2026")).toBeUndefined();
    expect(awalHariISO("2026-02-31")).toBeUndefined();
  });
  it("tanggal akhir inklusif -> batas eksklusif awal hari berikutnya", () => {
    expect(rentangTanggal("2026-12-01", "2026-12-02", "Asia/Jakarta")).toEqual({
      from: "2026-11-30T17:00:00.000Z",
      to: "2026-12-02T17:00:00.000Z",
    });
  });
  it("kosong -> tanpa batas", () => {
    expect(rentangTanggal("", "")).toEqual({});
    expect(rentangTanggal("", "2026-12-02")).toEqual({ to: "2026-12-02T17:00:00.000Z" });
  });
});
