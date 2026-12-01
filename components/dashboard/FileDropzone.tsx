"use client";

import * as React from "react";
import { FileText, ImageUp, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { formatBytes } from "@/lib/format";

/**
 * Mock upload dropzone (UI only). It validates and previews the file locally.
 *
 * To go live, replace it with UploadThing once a file router exists, e.g.
 *   <UploadDropzone endpoint="depositReceipt" onClientUploadComplete={(res) => setUrl(res[0].ufsUrl)} />
 * from `@uploadthing/react`, with the route defined in `app/api/uploadthing/core.ts`.
 */
export function FileDropzone({
  id,
  value,
  onChange,
  accept = "image/png,image/jpeg,image/webp,application/pdf",
  maxSizeMB = 25,
  label = "Upload receipt",
  hint = "PNG, JPG or PDF · large images are compressed automatically",
  invalid = false,
  describedBy,
}: {
  id: string;
  value: File | null;
  onChange: (file: File | null) => void;
  accept?: string;
  maxSizeMB?: number;
  label?: string;
  hint?: string;
  invalid?: boolean;
  describedBy?: string;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const [localError, setLocalError] = React.useState<string | null>(null);
  const [preview, setPreview] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!value || !value.type.startsWith("image/")) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(value);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [value]);

  const accepted = accept.split(",").map((t) => t.trim());

  const take = (file: File | undefined) => {
    if (!file) return;
    if (!accepted.includes(file.type)) {
      setLocalError("That file type isn't supported. Use PNG, JPG, WEBP or PDF.");
      return;
    }
    // Images are compressed in the browser before upload, so they get a generous cap.
    // PDFs cannot be compressed client-side and must fit the server limit.
    const isImage = file.type.startsWith("image/");
    const limitMB = isImage ? maxSizeMB : 12;
    if (file.size > limitMB * 1024 * 1024) {
      setLocalError(`That file is ${formatBytes(file.size)}. The limit is ${limitMB} MB.`);
      return;
    }
    setLocalError(null);
    onChange(file);
  };

  const errorId = `${id}-local-error`;
  const describedByIds = [describedBy, localError ? errorId : null].filter(Boolean).join(" ") || undefined;

  if (value) {
    return (
      <div
        className={cn(
          "flex items-center gap-3 rounded-lg border bg-background p-3",
          invalid ? "border-destructive" : "border-primary/30",
        )}
      >
        <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-md border border-border bg-card">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="" className="size-full object-cover" />
          ) : (
            <FileText aria-hidden className="size-5 text-muted-foreground" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">{value.name}</p>
          <p className="text-xs text-muted-foreground">{formatBytes(value.size)} · ready to submit</p>
        </div>
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-label={`Remove ${value.name}`}
          className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-md text-muted-foreground pointer-coarse:size-11 transition-colors hover:bg-accent hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      </div>
    );
  }

  return (
    <div>
      <button
        type="button"
        id={id}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          take(e.dataTransfer.files?.[0]);
        }}
        aria-invalid={invalid || Boolean(localError) || undefined}
        aria-describedby={describedByIds}
        className={cn(
          "group flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-7 text-center transition-colors duration-150",
          "",
          dragging
            ? "border-primary bg-primary/[0.06]"
            : invalid || localError
              ? "border-destructive/70 bg-destructive/[0.04]"
              : "border-border bg-background hover:border-primary/50 hover:bg-primary/[0.03]",
        )}
      >
        <span
          className={cn(
            "grid size-10 place-items-center rounded-full border transition-colors",
            dragging ? "border-primary/50 bg-primary/15 text-primary" : "border-border bg-card text-muted-foreground group-hover:text-primary",
          )}
        >
          <ImageUp aria-hidden className="size-5" />
        </span>
        <span className="text-sm font-medium text-foreground">
          {dragging ? "Drop to attach" : label}
          <span className="font-normal text-muted-foreground"> · drag & drop or click</span>
        </span>
        <span className="text-xs text-muted-foreground">{hint}</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          take(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {localError && (
        <p id={errorId} role="alert" className="mt-2 text-xs text-danger">
          {localError}
        </p>
      )}
    </div>
  );
}
