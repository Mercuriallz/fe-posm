import type { components } from "./schema";
import { ApiError } from "@/lib/errors";
import { client, unwrap } from "./client";
import type {
  Category,
  Device,
  Me,
  ModifierGroup,
  ModifierOption,
  Outlet,
  OrderDetail,
  OrderListItem,
  OrderListParams,
  Page,
  Dashboard,
  RefundReport,
  SalesReport,
  SalesReportParams,
  Product,
  ProductListParams,
  RejectedEvent,
  Shift,
  ShiftListParams,
  ShiftSummary,
  Staff,
  Ingredient,
  StockListParams,
  StockRow,
  Variant,
} from "./types";

export { setSessionExpiredHandler } from "./client";
export * from "./types";

type S = components["schemas"];
const P = "/api/v1";

/** Semua pemanggilan API backend dari UI lewat objek ini. Request body diperiksa tipe dari openapi.json. */
export const api = {
  me: () => unwrap<Me>(client.GET(`${P}/auth/me`)),

  outlets: {
    list: () => unwrap<Page<Outlet>>(client.GET(`${P}/outlets`)),
    create: (body: S["CreateOutletDto"]) => unwrap<Outlet>(client.POST(`${P}/outlets`, { body })),
    update: (id: string, body: S["UpdateOutletDto"]) =>
      unwrap<Outlet>(client.PATCH(`${P}/outlets/{id}`, { params: { path: { id } }, body })),
    updateSettings: (id: string, body: S["OutletSettingsDto"]) =>
      unwrap<Outlet>(client.PATCH(`${P}/outlets/{id}/settings`, { params: { path: { id } }, body })),
    remove: (id: string) => unwrap<unknown>(client.DELETE(`${P}/outlets/{id}`, { params: { path: { id } } })),
    uploadLogo: (id: string, file: File) => {
      const fd = new FormData();
      fd.append("image", file);
      return unwrap<Outlet>(
        client.POST(`${P}/outlets/{id}/logo`, { params: { path: { id } }, body: fd as never, bodySerializer: (b: unknown) => b as BodyInit }),
      );
    },
    removeLogo: (id: string) => unwrap<Outlet>(client.DELETE(`${P}/outlets/{id}/logo`, { params: { path: { id } } })),
  },

  staff: {
    list: () => unwrap<Page<Staff>>(client.GET(`${P}/staff`)),
    create: (body: S["CreateStaffDto"]) => unwrap<Staff>(client.POST(`${P}/staff`, { body })),
    update: (id: string, body: S["UpdateStaffDto"]) =>
      unwrap<Staff>(client.PATCH(`${P}/staff/{id}`, { params: { path: { id } }, body })),
    setRoles: (id: string, body: S["SetRolesDto"]) =>
      unwrap<Staff>(client.PUT(`${P}/staff/{id}/roles`, { params: { path: { id } }, body })),
    resetPin: (id: string, body: S["ResetPinDto"]) =>
      unwrap<unknown>(client.POST(`${P}/staff/{id}/reset-pin`, { params: { path: { id } }, body })),
    remove: (id: string) => unwrap<unknown>(client.DELETE(`${P}/staff/{id}`, { params: { path: { id } } })),
  },

  categories: {
    list: () => unwrap<Page<Category>>(client.GET(`${P}/categories`)),
    create: (body: S["CreateCategoryDto"]) => unwrap<Category>(client.POST(`${P}/categories`, { body })),
    update: (id: string, body: S["UpdateCategoryDto"]) =>
      unwrap<Category>(client.PATCH(`${P}/categories/{id}`, { params: { path: { id } }, body })),
    remove: (id: string) => unwrap<unknown>(client.DELETE(`${P}/categories/{id}`, { params: { path: { id } } })),
  },

  products: {
    list: (query: ProductListParams) => unwrap<Page<Product>>(client.GET(`${P}/products`, { params: { query } })),
    get: (id: string) => unwrap<Product>(client.GET(`${P}/products/{id}`, { params: { path: { id } } })),
    create: (body: S["CreateProductDto"]) => unwrap<Product>(client.POST(`${P}/products`, { body })),
    update: (id: string, body: S["UpdateProductDto"]) =>
      unwrap<Product>(client.PATCH(`${P}/products/{id}`, { params: { path: { id } }, body })),
    remove: (id: string) => unwrap<unknown>(client.DELETE(`${P}/products/{id}`, { params: { path: { id } } })),
    /** Unggah/ganti foto (multipart field `image`; JPEG/PNG/WebP maks 5 MiB). */
    uploadImage: (id: string, file: File) => {
      const fd = new FormData();
      fd.append("image", file);
      return unwrap<Product>(
        client.POST(`${P}/products/{id}/image`, {
          params: { path: { id } },
          body: fd as never,
          bodySerializer: (b: unknown) => b as BodyInit,
        }),
      );
    },
    removeImage: (id: string) => unwrap<Product>(client.DELETE(`${P}/products/{id}/image`, { params: { path: { id } } })),
    addVariant: (id: string, body: S["CreateVariantDto"]) =>
      unwrap<Variant>(client.POST(`${P}/products/{id}/variants`, { params: { path: { id } }, body })),
    updateVariant: (id: string, variantId: string, body: S["UpdateVariantDto"]) =>
      unwrap<Variant>(
        client.PATCH(`${P}/products/{id}/variants/{variantId}`, { params: { path: { id, variantId } }, body }),
      ),
    removeVariant: (id: string, variantId: string) =>
      unwrap<unknown>(client.DELETE(`${P}/products/{id}/variants/{variantId}`, { params: { path: { id, variantId } } })),
    setModifierGroups: (id: string, body: S["SetProductModifierGroupsDto"]) =>
      unwrap<Product>(client.PUT(`${P}/products/{id}/modifier-groups`, { params: { path: { id } }, body })),
    /** Mengganti SELURUH daftar harga/ketersediaan per outlet produk ini. */
    setOutletPrices: (id: string, body: S["SetOutletPricesDto"]) =>
      unwrap<Product>(client.PUT(`${P}/products/{id}/outlet-prices`, { params: { path: { id } }, body })),
  },

  modifierGroups: {
    list: () => unwrap<Page<ModifierGroup>>(client.GET(`${P}/modifier-groups`)),
    create: (body: S["CreateModifierGroupDto"]) => unwrap<ModifierGroup>(client.POST(`${P}/modifier-groups`, { body })),
    update: (id: string, body: S["UpdateModifierGroupDto"]) =>
      unwrap<ModifierGroup>(client.PATCH(`${P}/modifier-groups/{id}`, { params: { path: { id } }, body })),
    remove: (id: string) => unwrap<unknown>(client.DELETE(`${P}/modifier-groups/{id}`, { params: { path: { id } } })),
    addOption: (id: string, body: S["ModifierOptionInput"]) =>
      unwrap<ModifierOption>(client.POST(`${P}/modifier-groups/{id}/options`, { params: { path: { id } }, body })),
    updateOption: (id: string, optionId: string, body: S["UpdateModifierOptionDto"]) =>
      unwrap<ModifierOption>(
        client.PATCH(`${P}/modifier-groups/{id}/options/{optionId}`, { params: { path: { id, optionId } }, body }),
      ),
    removeOption: (id: string, optionId: string) =>
      unwrap<unknown>(
        client.DELETE(`${P}/modifier-groups/{id}/options/{optionId}`, { params: { path: { id, optionId } } }),
      ),
  },

  orders: {
    list: (query: OrderListParams) => unwrap<Page<OrderListItem>>(client.GET(`${P}/orders`, { params: { query } })),
    get: (id: string) => unwrap<OrderDetail>(client.GET(`${P}/orders/{id}`, { params: { path: { id } } })),
    /** Refund penuh. `kunci` = Idempotency-Key (wajib); PIN penyetuju diperiksa server. */
    refund: (id: string, body: S["RefundDto"], kunci: string) =>
      unwrap<S["RefundResponseDto"]>(
        client.POST(`${P}/orders/{id}/refund`, { params: { path: { id }, header: { "Idempotency-Key": kunci } }, body }),
      ),
  },

  receipts: {
    /** Kirim struk digital ke email/WhatsApp. `kunci` = Idempotency-Key (wajib). */
    send: (orderId: string, body: S["SendReceiptDto"], kunci: string) =>
      unwrap<S["SendReceiptResponseDto"]>(
        client.POST(`${P}/receipts/{orderId}/send`, { params: { path: { orderId }, header: { "Idempotency-Key": kunci } }, body }),
      ),
  },

  stock: {
    list: (query: StockListParams) => unwrap<Page<StockRow>>(client.GET(`${P}/stocks`, { params: { query } })),
    ingredients: (query: { limit: number; cursor?: string }) =>
      unwrap<Page<Ingredient>>(client.GET(`${P}/ingredients`, { params: { query } })),
    /** `kunci` = Idempotency-Key (wajib): stok masuk tidak boleh tercatat dua kali. */
    stockIn: (body: S["CreateStockInDto"], kunci: string) =>
      unwrap<unknown>(client.POST(`${P}/stock-ins`, { params: { header: { "Idempotency-Key": kunci } }, body })),
  },

  reports: {
    dashboard: (outletId?: string) =>
      unwrap<Dashboard>(client.GET(`${P}/reports/dashboard`, { params: { query: { outletId } } })),
    sales: (query: SalesReportParams) => unwrap<SalesReport>(client.GET(`${P}/reports/sales`, { params: { query } })),
    refunds: (query: { from: string; to: string; outletId?: string }) =>
      unwrap<RefundReport>(client.GET(`${P}/reports/refunds`, { params: { query } })),
    /** CSV laporan penjualan sebagai Blob (untuk diunduh). */
    exportSales: async (query: SalesReportParams): Promise<Blob> => {
      const qs = new URLSearchParams({ from: query.from, to: query.to, groupBy: query.groupBy });
      if (query.outletId) qs.set("outletId", query.outletId);
      const res = await fetch(`/api/proxy${P}/reports/sales/export?${qs}`);
      if (!res.ok) {
        const e = (await res.json().catch(() => ({}))) as { code?: string; message?: string };
        throw new ApiError(res.status, e.code ?? "INTERNAL", e.message ?? res.statusText);
      }
      return res.blob();
    },
  },

  shifts: {
    list: (query: ShiftListParams) => unwrap<Page<Shift>>(client.GET(`${P}/shifts`, { params: { query } })),
    summary: (id: string) => unwrap<ShiftSummary>(client.GET(`${P}/shifts/{id}/summary`, { params: { path: { id } } })),
  },

  devices: {
    list: () => unwrap<Device[]>(client.GET(`${P}/devices`)),
    register: (body: S["RegisterDeviceDto"]) => unwrap<Device>(client.POST(`${P}/devices/register`, { body })),
    remove: (id: string) => unwrap<unknown>(client.DELETE(`${P}/devices/{id}`, { params: { path: { id } } })),
  },

  sync: {
    rejected: (query: { limit: number; cursor?: string }) =>
      unwrap<Page<RejectedEvent>>(client.GET(`${P}/sync/rejected`, { params: { query } })),
  },
};

/** Endpoint auth dipanggil lewat Route Handler Next (/api/auth/*), bukan klien bertipe, karena token jadi cookie. */
async function postAuth<T>(aksi: string, body: unknown): Promise<T> {
  const res = await fetch(`/api/auth/${aksi}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.code ?? "INTERNAL", data.message ?? "", data.details);
  return data as T;
}

export const authApi = {
  sendOtp: (body: S["SendOtpDto"]) => postAuth<{ target: string; expiresInSeconds: number }>("otp/send", body),
  verifyOtp: (body: S["VerifyOtpDto"]) => postAuth<{ verificationToken: string }>("otp/verify", body),
  register: (body: S["RegisterDto"]) => postAuth<{ ok: true }>("register", body),
  login: (body: S["LoginDto"]) => postAuth<{ ok: true }>("login", body),
  logout: () => postAuth<{ ok: true }>("logout", {}),
};
