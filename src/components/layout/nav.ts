import {
  BarChart3Icon,
  BoxesIcon,
  ChecklistIcon,
  ClockIcon,
  HomeIcon,
  LayersIcon,
  PackageIcon,
  ReceiptIcon,
  RefreshCwOffIcon,
  SmartphoneIcon,
  StoreIcon,
  TagsIcon,
  UsersIcon,
  type LucideIcon,
} from "./icons";

export type NavItem = { href: string; label: string; icon: LucideIcon; ownerOnly?: boolean; exact?: boolean };
export type NavGroup = { title?: string; items: NavItem[] };

/** Menu sidebar. `ownerOnly` = disembunyikan untuk manajer (hanya kosmetik; backend tetap memutuskan). */
export const NAV: NavGroup[] = [
  {
    items: [
      { href: "/", label: "Beranda", icon: HomeIcon, exact: true },
      { href: "/setup", label: "Mulai di sini", icon: ChecklistIcon, ownerOnly: true },
    ],
  },
  {
    title: "Penjualan",
    items: [
      { href: "/transaksi", label: "Transaksi", icon: ReceiptIcon },
      { href: "/shift", label: "Shift", icon: ClockIcon },
      { href: "/laporan", label: "Laporan", icon: BarChart3Icon },
    ],
  },
  {
    title: "Katalog",
    items: [
      { href: "/produk", label: "Produk", icon: BoxesIcon, exact: true },
      { href: "/produk/kategori", label: "Kategori", icon: TagsIcon },
      { href: "/produk/modifier", label: "Modifier", icon: LayersIcon },
      { href: "/stok", label: "Stok", icon: PackageIcon },
    ],
  },
  {
    title: "Pengaturan",
    items: [
      { href: "/pengaturan/outlet", label: "Outlet", icon: StoreIcon },
      { href: "/pengaturan/staf", label: "Staf", icon: UsersIcon, ownerOnly: true },
      { href: "/pengaturan/perangkat", label: "Perangkat", icon: SmartphoneIcon },
      { href: "/pengaturan/sinkron-ditolak", label: "Sinkron ditolak", icon: RefreshCwOffIcon },
    ],
  },
];
