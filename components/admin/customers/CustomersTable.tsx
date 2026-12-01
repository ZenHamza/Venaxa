"use client";

import * as React from "react";
import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_equalsString,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  useTable,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, Ban, CheckCircle2, ChevronLeft, ChevronRight, Pencil, Search, SearchX, X } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { formatAmount } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EditCustomerDialog, type CustomerChanges } from "@/components/admin/customers/EditCustomerDialog";
import type { Customer, CustomerRole, CustomerStatus } from "@/lib/mock/admin";
import { activateUserByAdmin, adjustFunds, promoteUser, suspendUser } from "@/app/actions/admin";

const PAGE_SIZE = 10;

const features = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns: { includesString: filterFn_includesString, equalsString: filterFn_equalsString },
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic },
});

export const STATUS_BADGE: Record<CustomerStatus, { label: string; variant: "success" | "muted" | "destructive" }> = {
  active: { label: "Active", variant: "success" },
  inactive: { label: "Inactive", variant: "muted" },
  suspended: { label: "Suspended", variant: "destructive" },
};

const ROLE_LABEL: Record<CustomerRole, string | null> = { user: null, agent: "Agent", admin: "Admin" };

const SEARCHABLE = new Set(["id", "name", "email", "phone"]);

const helper = createColumnHelper<typeof features, Customer>();

export function CustomersTable({ initialData, currentUserId }: { initialData: Customer[]; currentUserId: string }) {
  const [data, setData] = React.useState(initialData);
  const [statusBusy, setStatusBusy] = React.useState<string | null>(null);

  // One click from the list. "Inactive" means membership was never activated,
  // "Suspended" means access was blocked; each gets the action that makes sense.
  const changeStatus = async (customer: Customer) => {
    setStatusBusy(customer.id);
    try {
      const result =
        customer.status === "inactive"
          ? await activateUserByAdmin(customer.id)
          : await suspendUser(customer.id, customer.status !== "suspended");

      if (!result.ok) {
        toast.error("Couldn't update the account", { description: result.error });
        return;
      }

      setData((prev) => prev.map((c) => (c.id === customer.id ? { ...c, status: result.status } : c)));
      toast.success(
        customer.status === "inactive"
          ? `${customer.name} activated`
          : customer.status === "suspended"
            ? `${customer.name} reactivated`
            : `${customer.name} suspended`,
      );
    } finally {
      setStatusBusy(null);
    }
  };

  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = React.useState("");
  const [pagination, setPagination] = React.useState({ pageIndex: 0, pageSize: PAGE_SIZE });
  const [status, setStatus] = React.useState<"all" | CustomerStatus>("all");
  const [editing, setEditing] = React.useState<Customer | null>(null);

  const columnFilters = React.useMemo(() => (status === "all" ? [] : [{ id: "status", value: status }]), [status]);

  React.useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  }, [globalFilter, status]);

  const columns = React.useMemo(
    () =>
      helper.columns([
        helper.accessor("id", {
          header: "User ID",
          sortFn: "alphanumeric",
          // FIX: database IDs are 25-character cuids that pushed the table wider than the screen; show the tail, full ID on hover.
          cell: (info) => {
            const id = info.getValue();
            return (
              <span title={id} className="font-mono text-xs text-muted-foreground">
                {id.length > 10 ? `…${id.slice(-8)}` : id}
              </span>
            );
          },
        }),
        helper.accessor("name", {
          header: "Name",
          sortFn: "alphanumeric",
          cell: (info) => {
            const role = ROLE_LABEL[info.row.original.role];
            return (
              <span className="flex items-center gap-2 whitespace-nowrap font-medium text-foreground">
                {info.getValue()}
                {role && (
                  <span className="rounded border border-primary/25 bg-primary/10 px-2 py-px text-xs font-semibold uppercase tracking-wider text-primary">
                    {role}
                  </span>
                )}
              </span>
            );
          },
        }),
        helper.accessor("email", {
          header: "Email",
          enableSorting: false,
          cell: (info) => <span className="text-muted-foreground">{info.getValue()}</span>,
        }),
        helper.accessor("phone", {
          header: "Phone",
          enableSorting: false,
          cell: (info) => <span className="whitespace-nowrap tabular-nums text-muted-foreground">{info.getValue()}</span>,
        }),
        helper.accessor("referrals", {
          header: "Referrals",
          sortFn: "basic",
          cell: (info) => <span className="tabular-nums">{info.getValue()}</span>,
        }),
        helper.accessor("deposit", {
          header: "Deposit",
          sortFn: "basic",
          cell: (info) => <span className="whitespace-nowrap tabular-nums">{formatAmount(info.getValue())}</span>,
        }),
        helper.accessor("balance", {
          header: "Wallet",
          sortFn: "basic",
          cell: (info) => (
            <span className="whitespace-nowrap font-semibold tabular-nums text-foreground">{formatAmount(info.getValue())}</span>
          ),
        }),
        helper.accessor("status", {
          header: "Status",
          enableSorting: false,
          filterFn: "equalsString",
          cell: (info) => {
            const s = STATUS_BADGE[info.getValue()];
            return (
              <Badge variant={s.variant} dot>
                {s.label}
              </Badge>
            );
          },
        }),
        helper.accessor("joined", { header: "Joined", sortFn: "alphanumeric", cell: () => null }),
        helper.display({
          id: "actions",
          header: () => <span className="sr-only">Actions</span>,
          cell: (info) => {
            const customer = info.row.original;
            const isSelf = customer.id === currentUserId;
            const action =
              customer.status === "inactive" ? "Activate" : customer.status === "suspended" ? "Reactivate" : "Suspend";
            return (
              <div className="flex items-center justify-end gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-9"
                  onClick={() => void changeStatus(customer)}
                  disabled={isSelf || statusBusy === customer.id}
                  title={isSelf ? "You can't suspend your own account" : `${action} ${customer.name}`}
                  aria-label={`${action} ${customer.name}`}
                >
                  {customer.status === "active" ? (
                    <Ban className="size-4" />
                  ) : (
                    <CheckCircle2 className="size-4 text-primary" />
                  )}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-9"
                  onClick={() => setEditing(customer)}
                  aria-label={`Edit ${customer.name}`}
                >
                  <Pencil className="size-4" />
                </Button>
              </div>
            );
          },
        }),
      ]),
    [currentUserId, statusBusy],
  );

  const table = useTable({
    features,
    columns,
    data,
    state: { sorting, globalFilter, columnFilters, pagination },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    globalFilterFn: "includesString",
    getColumnCanGlobalFilter: (column) => SEARCHABLE.has(column.id),
    enableSortingRemoval: false,
  });

  const filteredCount = table.getPrePaginatedRowModel().rows.length;
  const rows = table.getRowModel().rows;
  const from = filteredCount === 0 ? 0 : pagination.pageIndex * pagination.pageSize + 1;
  const to = Math.min(filteredCount, (pagination.pageIndex + 1) * pagination.pageSize);

  const applyChanges = async (id: string, changes: CustomerChanges): Promise<string | null> => {
    const current = data.find((c) => c.id === id);
    const delta = changes.next.balance - (current?.balance ?? 0);

    const results: { ok: boolean; error?: string }[] = [];

    if (delta !== 0) {
      results.push(await adjustFunds({ userId: id, amount: delta, reason: changes.summary.join(" · ") || "Admin adjustment" }));
    }
    if (current && changes.next.role !== current.role) {
      results.push(await promoteUser(id, changes.next.role));
    }
    if (current && changes.next.status !== current.status) {
      results.push(await suspendUser(id, changes.next.status === "suspended"));
    }

    const failure = results.find((result) => !result.ok);
    if (failure) {
      toast.error("Couldn't save changes", { description: failure.error ?? "Please try again." });
      return failure.error ?? "We couldn't save these changes. Please try again.";
    }

    setData((prev) => prev.map((c) => (c.id === id ? { ...c, ...changes.next } : c)));
    toast.success(`Saved changes to ${changes.next.name}`, { description: changes.summary.join(" · ") });
    setEditing(null);
    return null;
  };

  // "Joined" drives the default sort but isn't shown as a column.
  const visibleHeader = (id: string) => id !== "joined";

  return (
    <section aria-labelledby="customers-heading" className="overflow-hidden rounded-xl border border-border bg-card/40">
      <h2 id="customers-heading" className="sr-only">
        Customers
      </h2>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
        <div className="relative w-full sm:max-w-xs">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            placeholder="Search name, email, phone or ID"
            aria-label="Search customers"
            className="h-10 pl-9 pr-9 pointer-coarse:h-11 [&::-webkit-search-cancel-button]:hidden"
          />
          {globalFilter && (
            <button
              type="button"
              onClick={() => setGlobalFilter("")}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 grid size-8 -translate-y-1/2 cursor-pointer place-items-center rounded-md pointer-coarse:right-0 pointer-coarse:size-10 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
        <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}>
          <SelectTrigger className="h-10 w-full sm:w-44" aria-label="Filter by status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
            <SelectItem value="suspended">Suspended</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-xs tabular-nums text-muted-foreground sm:ml-auto">
          {filteredCount} of {data.length} customers
        </p>
      </div>

      <Table className="min-w-[960px] [&_td]:px-3 [&_th]:px-3">
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers
                .filter((h) => visibleHeader(h.column.id))
                .map((header) => {
                  const canSort = header.column.getCanSort();
                  const sorted = header.column.getIsSorted();
                  const numeric = ["referrals", "deposit", "balance"].includes(header.column.id);
                  return (
                    <TableHead
                      key={header.id}
                      className={cn("h-10", numeric && "text-right", header.column.id === "actions" && "w-12")}
                      aria-sort={sorted ? (sorted === "asc" ? "ascending" : "descending") : canSort ? "none" : undefined}
                    >
                      {canSort ? (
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
              <td colSpan={columns.length - 1}>
                {/* FIX: distinguish "no members yet" from "no matches", each with its own next step. */}
                {data.length === 0 ? (
                  <EmptyState
                    icon={<SearchX />}
                    title="No members yet"
                    description="Customers appear here as soon as someone signs up."
                    action={
                      <Button asChild size="sm" variant="outline">
                        <Link href="/register" target="_blank">
                          Open the sign-up page
                        </Link>
                      </Button>
                    }
                  />
                ) : (
                  <EmptyState
                    icon={<SearchX />}
                    title="No customers match"
                    description="Try a different name, email, phone or ID, or clear the filters."
                    action={
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setGlobalFilter("");
                          setStatus("all");
                        }}
                      >
                        Clear filters
                      </Button>
                    }
                  />
                )}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <TableRow key={row.id}>
                {row
                  .getAllCells()
                  .filter((cell) => visibleHeader(cell.column.id))
                  .map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        "py-3",
                        ["referrals", "deposit", "balance"].includes(cell.column.id) && "text-right",
                        cell.column.id === "actions" && "py-1",
                      )}
                    >
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 sm:px-5">
        <p className="text-xs tabular-nums text-muted-foreground">
          {filteredCount === 0 ? "0 results" : `${from}–${to} of ${filteredCount}`}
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
            {pagination.pageIndex + 1} / {Math.max(1, table.getPageCount())}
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

      <EditCustomerDialog
        customer={editing}
        currentUserId={currentUserId}
        onOpenChange={(open) => !open && setEditing(null)}
        onSave={applyChanges}
      />
    </section>
  );
}
