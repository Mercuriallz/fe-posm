"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api, type Ingredient, type OrderListParams, type StockListParams, type ProductListParams, type SalesReportParams, type ShiftListParams } from "@/lib/api";

/** Kunci query terpusat supaya invalidasi konsisten. Data server tinggal di TanStack Query, bukan Zustand. */
export const qk = {
  me: ["me"] as const,
  outlets: ["outlets"] as const,
  staff: ["staff"] as const,
  categories: ["categories"] as const,
  modifierGroups: ["modifier-groups"] as const,
  products: ["products"] as const,
  productList: (p: ProductListParams) => ["products", "list", p] as const,
  product: (id: string) => ["products", "detail", id] as const,
  orders: ["orders"] as const,
  orderList: (p: OrderListParams) => ["orders", "list", p] as const,
  order: (id: string) => ["orders", "detail", id] as const,
  shifts: ["shifts"] as const,
  shiftList: (p: ShiftListParams) => ["shifts", "list", p] as const,
  shiftSummary: (id: string) => ["shifts", "summary", id] as const,
  reports: ["reports"] as const,
  stocks: ["stocks"] as const,
  ingredients: ["ingredients"] as const,
  devices: ["devices"] as const,
  rejected: (cursor?: string) => ["sync-rejected", cursor ?? null] as const,
};

export const useMe = () => useQuery({ queryKey: qk.me, queryFn: api.me, staleTime: 60_000 });
export const useOutlets = () => useQuery({ queryKey: qk.outlets, queryFn: api.outlets.list, select: (r) => r.data });
export const useStaffList = (enabled = true) =>
  useQuery({ queryKey: qk.staff, queryFn: api.staff.list, select: (r) => r.data, enabled });
export const useCategories = () =>
  useQuery({ queryKey: qk.categories, queryFn: api.categories.list, select: (r) => r.data });
export const useModifierGroups = () =>
  useQuery({ queryKey: qk.modifierGroups, queryFn: api.modifierGroups.list, select: (r) => r.data });
export const useProducts = (params: ProductListParams) =>
  useQuery({ queryKey: qk.productList(params), queryFn: () => api.products.list(params), placeholderData: keepPreviousData });
export const useProduct = (id: string) =>
  useQuery({ queryKey: qk.product(id), queryFn: () => api.products.get(id) });

export const useOrders = (params: OrderListParams, enabled = true) =>
  useQuery({ queryKey: qk.orderList(params), queryFn: () => api.orders.list(params), placeholderData: keepPreviousData, enabled });
export const useOrder = (id: string) => useQuery({ queryKey: qk.order(id), queryFn: () => api.orders.get(id) });
export const useShifts = (params: ShiftListParams, enabled = true) =>
  useQuery({ queryKey: qk.shiftList(params), queryFn: () => api.shifts.list(params), placeholderData: keepPreviousData, enabled });
export const useShiftSummary = (id: string) =>
  useQuery({ queryKey: qk.shiftSummary(id), queryFn: () => api.shifts.summary(id) });
export const useDevices = () => useQuery({ queryKey: qk.devices, queryFn: api.devices.list });
export const useRejectedEvents = (cursor?: string) =>
  useQuery({ queryKey: qk.rejected(cursor), queryFn: () => api.sync.rejected({ limit: 20, cursor }), placeholderData: keepPreviousData });

export const useDashboard = (outletId?: string) =>
  useQuery({ queryKey: [...qk.reports, "dashboard", outletId ?? null], queryFn: () => api.reports.dashboard(outletId), refetchInterval: 60_000 });
export const useSalesReport = (params: SalesReportParams, enabled = true) =>
  useQuery({ queryKey: [...qk.reports, "sales", params], queryFn: () => api.reports.sales(params), placeholderData: keepPreviousData, enabled });
export const useRefundReport = (params: { from: string; to: string; outletId?: string }, enabled = true) =>
  useQuery({ queryKey: [...qk.reports, "refunds", params], queryFn: () => api.reports.refunds(params), placeholderData: keepPreviousData, enabled });

export const useStocks = (params: StockListParams, enabled = true) =>
  useQuery({ queryKey: [...qk.stocks, params], queryFn: () => api.stock.list(params), placeholderData: keepPreviousData, enabled });
/** Semua bahan baku aktif (ikuti cursor sampai habis) untuk pilihan di form stok masuk. */
export const useAllIngredients = (enabled = true) =>
  useQuery({
    queryKey: qk.ingredients,
    enabled,
    queryFn: async () => {
      const out: Ingredient[] = [];
      let cursor: string | undefined;
      do {
        const page = await api.stock.ingredients({ limit: 100, cursor });
        out.push(...page.data);
        cursor = page.nextCursor ?? undefined;
      } while (cursor);
      return out.filter((i) => i.isActive).sort((a, b) => a.name.localeCompare(b.name, "id"));
    },
  });
