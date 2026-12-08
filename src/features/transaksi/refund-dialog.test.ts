import { describe, expect, it } from "vitest";
import type { Staff } from "@/lib/api";
import { daftarPenyetuju } from "./refund-dialog";

const s = (id: string, isActive: boolean, roles: Staff["outletRoles"]) => ({ id, name: id, isActive, outletRoles: roles }) as Staff;

describe("daftarPenyetuju", () => {
  it("hanya manajer aktif di outlet itu", () => {
    const list = [
      s("m1", true, [{ outletId: "o1", role: "MANAGER" }]),
      s("m2", false, [{ outletId: "o1", role: "MANAGER" }]),
      s("m3", true, [{ outletId: "o2", role: "MANAGER" }]),
      s("k1", true, [{ outletId: "o1", role: "CASHIER" }]),
      s("own", true, [{ outletId: "o1", role: "OWNER" }]),
    ];
    expect(daftarPenyetuju(list, "o1").map((x) => x.id)).toEqual(["m1"]);
  });
});
