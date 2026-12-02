"use client";

import { flexRender, getCoreRowModel, useReactTable, type ColumnDef } from "@tanstack/react-table";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export type CursorPaging = {
  page: number; // dimulai dari 0
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  fetching?: boolean;
};

/**
 * Tabel generik (TanStack Table) dengan paginasi cursor server-side.
 * Di layar < md tabel diganti daftar kartu lewat `mobileCard`.
 */
export function DataTable<T>({
  columns,
  data,
  loading,
  getRowId,
  mobileCard,
  paging,
  empty,
  skeletonRows = 5,
}: {
  columns: ColumnDef<T>[];
  data: T[];
  loading?: boolean;
  getRowId?: (row: T) => string;
  mobileCard?: (row: T) => React.ReactNode;
  paging?: CursorPaging;
  empty?: React.ReactNode;
  skeletonRows?: number;
}) {
  "use no memo"; // TanStack Table mengembalikan fungsi yang tidak aman di-memoize React Compiler
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    getRowId,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true, // paginasi dilakukan server
  });

  if (!loading && data.length === 0 && empty) return <>{empty}</>;

  return (
    <div className="space-y-3">
      {/* Kartu untuk layar kecil */}
      {mobileCard && (
        <div className="space-y-2 md:hidden">
          {loading
            ? Array.from({ length: skeletonRows }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)
            : data.map((row, i) => <div key={getRowId?.(row) ?? i}>{mobileCard(row)}</div>)}
        </div>
      )}

      <div className={cn("overflow-x-auto rounded-xl border bg-card", mobileCard && "hidden md:block")}>
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id}>
                {hg.headers.map((h) => (
                  <TableHead key={h.id}>{h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext())}</TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {loading
              ? Array.from({ length: skeletonRows }).map((_, i) => (
                  <TableRow key={i}>
                    {columns.map((_, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-5 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              : table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                    ))}
                  </TableRow>
                ))}
          </TableBody>
        </Table>
      </div>

      {paging && (paging.hasPrev || paging.hasNext) && (
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Halaman {paging.page + 1}</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={!paging.hasPrev || paging.fetching} onClick={paging.onPrev}>
              <ChevronLeftIcon /> Sebelumnya
            </Button>
            <Button variant="outline" size="sm" disabled={!paging.hasNext || paging.fetching} onClick={paging.onNext}>
              Berikutnya <ChevronRightIcon />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
