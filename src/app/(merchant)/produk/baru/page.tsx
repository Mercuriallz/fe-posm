"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { ProductForm } from "@/features/catalog/product-form";
import { selectIsOwner, selectUser, useSessionStore } from "@/stores/session-store";

export default function HalamanProdukBaru() {
  const router = useRouter();
  const isOwner = useSessionStore(selectIsOwner);
  const user = useSessionStore(selectUser);
  // Manajer hanya baca katalog (kosmetik; backend juga menolak dengan 403).
  useEffect(() => {
    if (user && !isOwner) router.replace("/produk");
  }, [user, isOwner, router]);

  return (
    <>
      <PageHeader title="Tambah produk" description="Isi info dasar dulu. Foto dan harga per outlet bisa diatur setelah produk tersimpan." />
      <ProductForm canWrite={isOwner} />
    </>
  );
}
