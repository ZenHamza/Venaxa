"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";

import { formatDate } from "@/lib/format";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FormAlert } from "@/components/ui/form-alert";
import { revokeAdmin } from "@/app/actions/admin";

export type AdminUser = { id: string; name: string; email: string; addedOn: string };

const initials = (name: string) =>
  name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

// Real admins from the database (was mock data with an "Owner" role the schema doesn't have).
export function AdminsTable({ admins, currentUserId }: { admins: AdminUser[]; currentUserId: string }) {
  const router = useRouter();
  const [pending, setPending] = React.useState<AdminUser | null>(null);
  const [removing, setRemoving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const lastAdmin = admins.length <= 1;

  const confirmRemove = async () => {
    if (!pending) return;
    setError(null);
    setRemoving(true);
    try {
      const result = await revokeAdmin(pending.id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success(`${pending.name} is no longer an admin`, { description: "They lose admin access on their next request." });
      setPending(null);
      router.refresh();
    } finally {
      setRemoving(false);
    }
  };

  return (
    <section aria-labelledby="admins-heading" className="overflow-hidden rounded-xl border border-border bg-card/40">
      <div className="flex items-center justify-between gap-4 px-4 py-4 sm:px-5">
        <h2 id="admins-heading" className="text-base font-semibold text-foreground">
          Admins
        </h2>
        <span className="text-xs tabular-nums text-muted-foreground">{admins.length} with access</span>
      </div>
      <Table className="min-w-[560px]">
        <TableHeader>
          <tr>
            <TableHead className="h-10">Name</TableHead>
            <TableHead className="h-10">Email</TableHead>
            <TableHead className="h-10">Member since</TableHead>
            <TableHead className="h-10 text-right">
              <span className="sr-only">Actions</span>
            </TableHead>
          </tr>
        </TableHeader>
        <TableBody>
          {admins.map((a) => {
            const isSelf = a.id === currentUserId;
            const locked = isSelf || lastAdmin;
            return (
              <TableRow key={a.id}>
                <TableCell className="py-3">
                  <div className="flex items-center gap-3">
                    <Avatar className="size-8">
                      <AvatarFallback className="bg-primary/15 text-primary">{initials(a.name)}</AvatarFallback>
                    </Avatar>
                    <span className="whitespace-nowrap font-medium text-foreground">{a.name}</span>
                    {isSelf && <span className="text-xs text-muted-foreground">(you)</span>}
                  </div>
                </TableCell>
                <TableCell className="py-3 text-muted-foreground">{a.email}</TableCell>
                <TableCell className="whitespace-nowrap py-3 tabular-nums text-muted-foreground">{formatDate(a.addedOn)}</TableCell>
                <TableCell className="py-2 text-right">
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-9 text-danger hover:bg-destructive/10 hover:text-danger disabled:text-muted-foreground"
                    onClick={() => {
                      setError(null);
                      setPending(a);
                    }}
                    disabled={locked}
                    aria-label={locked ? `${a.name} can't be removed` : `Remove ${a.name}`}
                    title={locked ? (isSelf ? "You can't remove your own access" : "At least one admin has to remain") : undefined}
                  >
                    <Trash2 />
                    Remove
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <Dialog open={Boolean(pending)} onOpenChange={(open) => !removing && !open && setPending(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Remove {pending?.name}?</DialogTitle>
            <DialogDescription>
              They&rsquo;ll lose access to the admin panel immediately. Their member account stays as it is.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="pb-4">
            <p className="rounded-lg border border-border bg-background px-4 py-3 text-sm text-muted-foreground">{pending?.email}</p>
          </DialogBody>
          <FormAlert message={error} className="mx-6 mb-4" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setPending(null)} disabled={removing}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmRemove} disabled={removing} className="min-w-32">
              {removing ? <Loader2 className="animate-spin" /> : <Trash2 />}
              Remove admin
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
