"use client";

import { use, useState } from "react";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { OutletPricesCard } from "@/features/catalog/outlet-prices-card";
import { ProductForm } from "@/features/catalog/product-form";
import { ProductImageCard } from "@/features/catalog/product-image-card";
import { ApiError } from "@/lib/errors";
import { useOutlets, useProduct } from "@/lib/queries";
import { useCanWrite } from "@/lib/use-can-write";

export default function HalamanUbahProduk({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const canWrite = useCanWrite();
  const { data: product, isLoading, error } = useProduct(id);
  const { data: outlets = [] } = useOutlets();
  // Naikkan key setelah simpan supaya form memuat ulang data terbaru dari server.
  const [versi, setVersi] = useState(0);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }
  if (!product) {
    const hilang = error instanceof ApiError && (error.status === 404 || error.code === "VALIDATION_FAILED");
    return (
      <EmptyState
        title={hilang ? "Produk tidak ditemukan" : "Gagal memuat produk"}
        description={hilang ? "Mungkin produknya sudah dihapus." : "Coba muat ulang halaman ini."}
        action={<Button render={<Link href="/produk" />}>Kembali ke daftar produk</Button>}
      />
    );
  }

  return (
    <>
      <PageHeader
        title={product.name}
        description={canWrite ? "Ubah info produk, varian, dan modifier." : "Detail produk (hanya lihat)."}
        actions={
          <Button variant="outline" render={<Link href="/produk" />}>
            <ArrowLeftIcon /> Daftar produk
          </Button>
        }
      />
      <div className="space-y-6">
        <ProductImageCard key={`i-${product.id}`} product={product} canWrite={canWrite} />
        <ProductForm key={`f-${versi}-${product.updatedAt}`} product={product} canWrite={canWrite} onSaved={() => setVersi((v) => v + 1)} />
        <OutletPricesCard key={`o-${product.id}`} product={product} outlets={outlets} canWrite={canWrite} />
      </div>
    </>
  );
}
