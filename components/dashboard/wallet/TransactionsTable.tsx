"use client";

import * as React from "react";
import {
  createColumnHelper,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  useTable,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Inbox } from "lucide-react";

import { cn } from "@/lib/utils";
import { formatAmount, formatDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Transaction, TxCategory, TxStatus } from "@/lib/mock/wallet";

const PAGE_SIZE = 8;

const features = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic },
});

const CATEGORY_BADGE: Record<TxCategory, { label: string; className: string }> = {
  deposit: { label: "Deposit", className: "border-sky-400/25 bg-sky-400/10 text-sky-300" },
  withdrawal: { label: "Withdrawal", className: "border-border bg-muted text-foreground/80" },
  bonus: { label: "Bonus", className: "border-primary/25 bg-primary/10 text-primary" },
  membership: { label: "Membership", className: "border-border bg-muted text-foreground/80" },
};

const STATUS_BADGE: Record<TxStatus, { label: string; variant: "success" | "warning" | "destructive" }> = {
  completed: { label: "Completed", variant: "success" },
  pending: { label: "Pending", variant: "warning" },
  rejected: { label: "Rejected", variant: "destructive" },
};

const helper = createColumnHelper<typeof features, Transaction>();

const columns = helper.columns([
  helper.accessor("date", {
    header: "Date",
    sortFn: "alphanumeric",
    cell: (info) => <span className="whitespace-nowrap tabular-nums text-muted-foreground">{formatDate(info.getValue())}</span>,
  }),
  helper.accessor("category", {
    header: "Type",
    enableSorting: false,
    cell: (info) => {
      const tx = info.row.original;
      const badge = CATEGORY_BADGE[tx.category];
      return (
        <div className="flex min-w-0 flex-col gap-1">
          <Badge variant="muted" className={badge.className}>
            {badge.label}
          </Badge>
          <span className="truncate text-xs text-muted-foreground">{tx.label}</span>
        </div>
      );
    },
  }),
  helper.accessor("amount", {
    header: "Amount",
    sortFn: "basic",
    cell: (info) => {
      const value = info.getValue();
      const credit = value >= 0;
      return (
        <span className={cn("whitespace-nowrap font-semibold tabular-nums", credit ? "text-primary" : "text-danger")}>
          {credit ? "+" : "−"}PKR {formatAmount(Math.abs(value))}
        </span>
      );
    },
  }),
  helper.accessor("status", {
    header: "Status",
    enableSorting: false,
    cell: (info) => {
      const s = STATUS_BADGE[info.getValue()];
      return (
        <Badge variant={s.variant} dot>
          {s.label}
        </Badge>
      );
    },
  }),
  helper.accessor("reference", {
    header: "Reference",
    enableSorting: false,
    cell: (info) => <span className="font-mono text-xs text-muted-foreground">{info.getValue()}</span>,
  }),
]);

export function TransactionsTable({ data, emptyAction }: { data: Transaction[]; emptyAction?: React.ReactNode }) {
  const [sorting, setSorting] = React.useState<SortingState>([{ id: "date", desc: true }]);
  const [pagination, setPagination] = React.useState({ pageIndex: 0, pageSize: PAGE_SIZE });

  // Back to page 1 whenever the tab (and so the data set) changes.
  React.useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  }, [data]);

  const table = useTable({
    features,
    columns,
    data,
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    enableSortingRemoval: false,
  });

  const rows = table.getRowModel().rows;
  const total = data.length;
  const from = total === 0 ? 0 : pagination.pageIndex * pagination.pageSize + 1;
  const to = Math.min(total, (pagination.pageIndex + 1) * pagination.pageSize);

  return (
    <div className="flex flex-col">
      <Table className="min-w-[680px]">
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => {
                const canSort = header.column.getCanSort();
                const sorted = header.column.getIsSorted();
                const alignRight = header.column.id === "amount";
                return (
                  <TableHead
                    key={header.id}
                    className={cn(alignRight && "text-right")}
                    aria-sort={sorted ? (sorted === "asc" ? "ascending" : "descending") : canSort ? "none" : undefined}
                  >
                    {header.isPlaceholder ? null : canSort ? (
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className={cn(
                          "tap-target -mx-2 inline-flex cursor-pointer items-center gap-2 rounded px-2 py-1 uppercase tracking-wider transition-colors hover:text-foreground",
                          sorted && "text-foreground",
                        )}
                      >
                        <table.FlexRender header={header} />
                        {sorted === "asc" ? (
                          <ArrowUp className="size-3.5" />
                        ) : sorted === "desc" ? (
                          <ArrowDown className="size-3.5" />
                        ) : (
                          <ArrowUpDown className="size-3.5 opacity-50" />
                        )}
                      </button>
                    ) : (
                      <table.FlexRender header={header} />
                    )}
                  </TableHead>
                );
              })}
            </tr>
          ))}
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length}>
                {/* FIX: shared empty state with a next step. */}
                <EmptyState
                  icon={<Inbox />}
                  title="No transactions here yet"
                  description="They'll show up as soon as something moves in your wallet."
                  action={emptyAction}
                />
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <TableRow key={row.id}>
                {row.getAllCells().map((cell) => (
                  <TableCell key={cell.id} className={cn(cell.column.id === "amount" && "text-right")}>
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-3 sm:px-6">
        <p className="text-xs tabular-nums text-muted-foreground">
          {total === 0 ? "0 transactions" : `${from}–${to} of ${total}`}
        </p>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="size-9"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            aria-label="Previous page"
          >
            <ChevronLeft />
          </Button>
          <span className="min-w-14 text-center text-xs tabular-nums text-muted-foreground">
            {Math.max(1, table.getPageCount()) === 1 ? "Page 1" : `${pagination.pageIndex + 1} / ${table.getPageCount()}`}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="size-9"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            aria-label="Next page"
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </div>
  );
}
