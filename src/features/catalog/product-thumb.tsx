import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Foto produk berukuran tetap; tanpa foto tampil ikon netral. */
export function ProductThumb({ url, name, className }: { url: string | null | undefined; name: string; className?: string }) {
  return (
    <div className={cn("flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-muted-foreground", className)}>
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={name} loading="lazy" className="size-full object-cover" />
      ) : (
        <ImageIcon className="size-1/2" aria-hidden />
      )}
    </div>
  );
}
