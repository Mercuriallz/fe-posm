import { describe, expect, it } from "vitest";
import { ApiError } from "./errors";
import { buatPemegangKunci, gagalPasti } from "./idempotency";

describe("gagalPasti", () => {
  it("4xx biasa pasti; 5xx, jaringan, dan 'sedang diproses' tidak", () => {
    expect(gagalPasti(new ApiError(403, "APPROVAL_INVALID", "x"))).toBe(true);
    expect(gagalPasti(new ApiError(409, "ORDER_NOT_REFUNDABLE", "x"))).toBe(true);
    expect(gagalPasti(new ApiError(422, "IDEMPOTENCY_KEY_REUSED", "x"))).toBe(true);
    expect(gagalPasti(new ApiError(409, "IDEMPOTENCY_KEY_IN_USE", "x"))).toBe(false);
    expect(gagalPasti(new ApiError(500, "INTERNAL", "x"))).toBe(false);
    expect(gagalPasti(new TypeError("fetch failed"))).toBe(false);
  });
});

describe("buatPemegangKunci", () => {
  it("kunci sama sampai sukses atau gagal pasti", () => {
    let n = 0;
    const k = buatPemegangKunci(() => `k${++n}`);
    expect(k.ambil()).toBe("k1");
    k.setelah(new TypeError("offline"));
    expect(k.ambil()).toBe("k1");
    k.setelah(new ApiError(502, "INTERNAL", "x"));
    expect(k.ambil()).toBe("k1");
    k.setelah(new ApiError(403, "APPROVAL_INVALID", "x"));
    expect(k.ambil()).toBe("k2");
    k.setelah();
    expect(k.ambil()).toBe("k3");
    k.reset();
    expect(k.ambil()).toBe("k4");
  });
});
