"use client";

import { Input } from "@/components/ui/input";
import { formatAngka, parseAngka } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Input rupiah. Tampilan "25.000", nilai yang keluar integer (number) atau undefined jika kosong.
 * `allowNegative` untuk selisih harga modifier.
 */
export function MoneyInput({
  value,
  onChange,
  allowNegative = false,
  placeholder,
  className,
  ...rest
}: {
  value: number | undefined | null;
  onChange: (v: number | undefined) => void;
  allowNegative?: boolean;
  placeholder?: string;
  className?: string;
} & Omit<React.ComponentProps<"input">, "value" | "onChange" | "type">) {
  const text = value === undefined || value === null ? "" : `${value < 0 ? "-" : ""}${formatAngka(Math.abs(value))}`;
  return (
    <div className={cn("relative", className)}>
      <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground">Rp</span>
      <Input
        {...rest}
        inputMode={allowNegative ? "text" : "numeric"}
        autoComplete="off"
        className="h-9 pl-9"
        placeholder={placeholder}
        value={text}
        onChange={(e) => {
          const raw = e.target.value;
          // Ketik "-" saja (belum ada angka) pada mode negatif: biarkan, tunggu angkanya.
          if (allowNegative && raw.trim() === "-") return onChange(undefined);
          onChange(parseAngka(raw, allowNegative));
        }}
      />
    </div>
  );
}
