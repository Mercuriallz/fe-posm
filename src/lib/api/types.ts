/**
 * Tipe respons backend. Untuk order/shift/perangkat/sinkron dari openapi.json (lihat bagian bawah);
 * endpoint Tahap 1-2 belum punya skema respons, jadi bentuknya ditulis manual berdasarkan perilaku API nyata.
 * Tipe request tetap datang dari schema.d.ts hasil generate.
 */

export type Role = "OWNER" | "MANAGER" | "CASHIER";
export type SubscriptionStatus = "TRIAL" | "ACTIVE" | "GRACE" | "LOCKED";
export type BusinessType = "FNB" | "RETAIL" | "SERVICE";
export type Timezone = "Asia/Jakarta" | "Asia/Makassar" | "Asia/Jayapura";

export type Page<T> = { data: T[]; nextCursor: string | null };

export type OutletRole = { outletId: string; role: Role };

export type Me = {
  user: { id: string; name: string; email: string | null; phone: string | null; outletRoles: OutletRole[] };
  tenant: {
    id: string;
    name: string;
    businessType: BusinessType;
    subscriptionStatus: SubscriptionStatus;
    trialEndsAt: string | null;
  };
};

export type OutletSettings = {
  taxPercent?: number;
  taxInclusive?: boolean;
  servicePercent?: number;
  receiptHeader?: string;
  receiptFooter?: string;
  logoUrl?: string;
  wifiInfo?: string;
  socialMedia?: string;
};

export type Outlet = {
  id: string;
  code: string;
  name: string;
  address: string | null;
  phone: string | null;
  timezone: Timezone;
  settings: OutletSettings;
};

export type Staff = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  outletRoles: OutletRole[];
};

export type Category = { id: string; name: string; sortOrder: number };

export type ModifierOption = { id: string; groupId: string; name: string; priceDelta: number; isActive: boolean; sortOrder: number };
export type ModifierGroup = {
  id: string;
  name: string;
  required: boolean;
  minSelect: number;
  maxSelect: number;
  sortOrder: number;
  options: ModifierOption[];
};

export type Variant = {
  id: string;
  productId: string;
  name: string;
  sku: string | null;
  barcode: string | null;
  price: number;
  cost: number | null;
  isActive: boolean;
  sortOrder: number;
};

/** variantId null = harga/ketersediaan level produk (varian dasar). */
export type OutletPrice = {
  id: string;
  outletId: string;
  productId: string;
  variantId: string | null;
  price: number | null;
  isAvailable: boolean;
};

export type Product = {
  id: string;
  categoryId: string | null;
  name: string;
  description: string | null;
  sku: string | null;
  barcode: string | null;
  price: number;
  cost: number;
  imageUrl: string | null;
  isActive: boolean;
  updatedAt: string;
  variants: Variant[];
  /** Hanya ada di GET /products/:id (tidak di daftar). */
  modifierGroups?: { groupId: string }[];
  outletPrices?: OutletPrice[];
};

export type ProductListParams = { limit: number; cursor?: string; categoryId?: string; isActive?: boolean; q?: string };

import type { components } from "./schema";

type Schemas = components["schemas"];

// Tipe respons order/shift/perangkat/sinkron datang dari openapi.json (hasil `npm run api:gen`).
export type OrderStatus = Schemas["OrderListItemDto"]["status"];
export type PaymentMethod = Schemas["OrderPaymentDto"]["method"];
export type OrderListItem = Schemas["OrderListItemDto"];
export type OrderDetail = Schemas["OrderDetailDto"];
export type OrderItem = Schemas["OrderItemDto"];
export type OrderItemModifier = Schemas["OrderItemModifierDto"];
export type OrderPayment = Schemas["OrderPaymentDto"];
export type Shift = Schemas["ShiftDto"];
export type ShiftSummary = Schemas["ShiftSummaryDto"];
export type CashMovement = Schemas["CashMovementDto"];
/** GET /devices mengembalikan array polos (bukan Page). */
export type Device = Schemas["DeviceDto"];
export type RejectedEvent = Schemas["RejectedEventDto"];
export type SalesReport = Schemas["SalesReportDto"];
export type SalesRow = Schemas["SalesRowDto"];
export type Dashboard = Schemas["DashboardDto"];
export type RefundReport = Schemas["RefundReportDto"];
export type SalesGroupBy = SalesReport["groupBy"];
export type SalesReportParams = { from: string; to: string; groupBy: SalesGroupBy; outletId?: string };

export type OrderListParams = {
  limit: number;
  cursor?: string;
  outletId?: string;
  status?: OrderStatus;
  from?: string;
  to?: string;
  q?: string;
};

export type ShiftListParams = { limit: number; cursor?: string; outletId?: string; state?: "open" | "closed"; from?: string; to?: string };

export type StockRow = {
  ingredientId: string;
  name: string;
  unit: string;
  sku: string | null;
  outletId: string;
  qty: number;
  minStock: number;
  isLow: boolean;
  isNegative: boolean;
  updatedAt: string | null;
};
export type StockListParams = { outletId: string; q?: string; lowStock?: boolean; negative?: boolean; cursor?: string; limit: number };
export type Ingredient = { id: string; name: string; unit: string; sku: string | null; isActive: boolean };
