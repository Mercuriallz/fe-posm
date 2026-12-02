import { describe, expect, it } from "vitest";
import { ApiError, fieldErrors, isErrorCode, pesanError } from "./errors";

describe("pesanError", () => {
  it("memetakan code ke teks Indonesia", () => {
    expect(pesanError(new ApiError(403, "ROLE_NOT_ALLOWED", "x"))).toBe("Akun kasir masuk lewat aplikasi kasir.");
    expect(pesanError(new ApiError(400, "CANNOT_MODIFY_OWNER", "x"))).toContain("pemilik");
  });
  it("code tak dikenal -> pesan umum, 5xx -> pesan server", () => {
    expect(pesanError(new ApiError(418, "ANEH", "x"))).toBe("Ada yang salah. Coba lagi ya.");
    expect(pesanError(new ApiError(500, "ANEH", "x"))).toContain("Server");
  });
  it("TypeError (fetch gagal) -> pesan jaringan", () => {
    expect(pesanError(new TypeError("Failed to fetch"))).toContain("koneksi");
  });
});

describe("fieldErrors", () => {
  it("memetakan details validasi ke field", () => {
    const e = new ApiError(400, "VALIDATION_FAILED", "x", ["name should not be empty", "variants.0.price must be an integer number"]);
    expect(fieldErrors(e)).toEqual({ name: "Wajib diisi", "variants.0.price": "Harus berupa angka bulat" });
  });
  it("bukan ApiError -> kosong", () => {
    expect(fieldErrors(new Error("x"))).toEqual({});
  });
});

describe("isErrorCode", () => {
  it("cocok dengan salah satu code", () => {
    expect(isErrorCode(new ApiError(409, "SKU_TAKEN", "x"), "BARCODE_TAKEN", "SKU_TAKEN")).toBe(true);
    expect(isErrorCode(new Error("x"), "SKU_TAKEN")).toBe(false);
  });
});
