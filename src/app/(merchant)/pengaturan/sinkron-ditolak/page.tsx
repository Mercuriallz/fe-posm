"use client";

import { useState } from "react";
import { CheckCircle2Icon, ChevronDownIcon, ChevronRightIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { useCursorPagination } from "@/components/shared/use-cursor-pagination";
import type { RejectedEvent } from "@/lib/api";
import { pesanError } from "@/lib/errors";
import { useRejectedEvents } from "@/lib/queries";
import { namaJenisEvent, namaPerangkat, PENJELASAN_KODE } from "@/lib/transaksi";
import { useOutletAktif } from "@/lib/use-outlet-aktif";
import { formatWaktu } from "@/lib/waktu";

function KartuEvent({ e, tz, perangkat }: { e: RejectedEvent; tz: ReturnType<typeof useOutletAktif>["tz"]; perangkat: string }) {
  const [buka, setBuka] = useState(false);
  const kode = e.reasonCode;
  const pesan = e.reasonMessage ?? "";
  return (
    <li className="rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-medium">{namaJenisEvent(e.type)}</div>
          <div className="text-xs text-muted-foreground">
            Terjadi {formatWaktu(e.occurredAt, tz)} · ditolak {formatWaktu(e.processedAt, tz)} · {perangkat}
          </div>
        </div>
        {kode && <Badge variant="destructive">{kode}</Badge>}
      </div>
      <p className="mt-2 text-sm">{pesan || "Tidak ada keterangan."}</p>
      {kode && PENJELASAN_KODE[kode] && <p className="text-xs text-muted-foreground">{PENJELASAN_KODE[kode]}</p>}
      <button
        type="button"
        className="mt-2 flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        aria-expanded={buka}
        onClick={() => setBuka((b) => !b)}
      >
        {buka ? <ChevronDownIcon className="size-3.5" /> : <ChevronRightIcon className="size-3.5" />}
        {buka ? "Sembunyikan data event" : "Lihat data event (JSON)"}
      </button>
      {buka && (
        <pre className="mt-2 max-h-80 overflow-auto rounded-lg bg-muted p-3 text-xs">{JSON.stringify(e.payload, null, 2)}</pre>
      )}
    </li>
  );
}

export default function HalamanSinkronDitolak() {
  const paging = useCursorPagination();
  const { tz } = useOutletAktif();
  const { data, isLoading, isFetching, isError, error } = useRejectedEvents(paging.cursor);

  return (
    <>
      <PageHeader
        title="Sinkron ditolak"
        description="Event dari aplikasi kasir yang ditolak server."
      />
      <div className="mb-4 rounded-xl border bg-muted/40 p-4 text-sm text-muted-foreground">
        Saat aplikasi kasir mengirim data (transaksi, buka/tutup shift, kas), server memeriksanya. Kalau ada yang tidak
        konsisten, event itu tidak diproses dan disimpan di sini sebagai karantina supaya tidak hilang. Event yang
        ditolak <strong className="text-foreground">tidak masuk ke riwayat transaksi maupun laporan shift</strong>, jadi
        tinjau alasannya dan cek bersama kasir. Mengirim ulang event yang sama tidak akan mengubah hasilnya.
      </div>

      {isError ? (
        <p className="text-sm text-destructive">{pesanError(error)}</p>
      ) : isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      ) : data && data.data.length === 0 ? (
        <EmptyState icon={CheckCircle2Icon} title="Tidak ada event ditolak" description="Semua data dari aplikasi kasir diterima server. Bagus!" />
      ) : (
        <div className="space-y-3">
          <ul className="space-y-2">
            {data?.data.map((e) => (
              <KartuEvent key={e.id} e={e} tz={tz} perangkat={namaPerangkat(e.device)} />
            ))}
          </ul>
          {(paging.hasPrev || data?.nextCursor) && (
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Halaman {paging.page + 1}</span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={!paging.hasPrev || isFetching} onClick={paging.prev}>
                  Sebelumnya
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!data?.nextCursor || isFetching}
                  onClick={() => data?.nextCursor && paging.next(data.nextCursor)}
                >
                  Berikutnya
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
