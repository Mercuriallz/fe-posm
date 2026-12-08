import { describe, expect, it } from "vitest";
import { galatFoto, MAKS_FOTO } from "./foto";

describe("galatFoto", () => {
  it("menerima JPEG/PNG/WebP sampai 5 MB", () => {
    expect(galatFoto({ type: "image/png", size: 1000 })).toBeNull();
    expect(galatFoto({ type: "image/webp", size: MAKS_FOTO })).toBeNull();
  });
  it("menolak format lain dan berkas terlalu besar", () => {
    expect(galatFoto({ type: "image/gif", size: 10 })).toMatch(/Format/);
    expect(galatFoto({ type: "application/pdf", size: 10 })).toMatch(/Format/);
    expect(galatFoto({ type: "image/png", size: MAKS_FOTO + 1 })).toMatch(/5 MB/);
  });
});
