"use client";

import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { LogOutIcon, UserCircleIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { authApi } from "@/lib/api";
import { selectIsOwner, selectUser, useSessionStore } from "@/stores/session-store";

export function UserMenu() {
  const user = useSessionStore(selectUser);
  const isOwner = useSessionStore(selectIsOwner);
  const router = useRouter();
  const qc = useQueryClient();

  async function keluar() {
    try {
      await authApi.logout();
    } catch {
      toast.error("Gagal keluar, coba lagi ya.");
      return;
    }
    qc.clear();
    useSessionStore.getState().clear();
    router.replace("/masuk");
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" className="max-w-48 gap-2" aria-label="Menu akun" />}>
        <UserCircleIcon className="size-5 shrink-0" />
        <span className="hidden truncate sm:inline">{user?.name ?? "Akun"}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <div className="px-2 py-1.5 text-sm">
          <div className="font-medium">{user?.name}</div>
          <div className="text-xs text-muted-foreground">{isOwner ? "Pemilik" : "Manajer"}</div>
        </div>
        <DropdownMenuItem onClick={() => void keluar()}>
          <LogOutIcon /> Keluar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
