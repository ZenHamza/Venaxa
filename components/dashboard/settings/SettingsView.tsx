"use client";

import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  BadgeCheck,
  Check,
  ClipboardCopy,
  Clock,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  ShieldOff,
  Smartphone,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FileDropzone } from "@/components/dashboard/FileDropzone";
import { uploadReceipt } from "@/lib/upload";
import {
  changePassword,
  confirmTwoFactor,
  disableTwoFactor,
  regenerateBackupCodes,
  startTwoFactor,
  submitKyc,
  updateProfile,
} from "@/app/actions/profile";

type Profile = {
  fullName: string;
  email: string;
  phoneNumber: string;
  referralCode: string;
  memberSince: string;
  provider: string;
};

type Security = { hasPassword: boolean; twoFactorEnabled: boolean };

type Kyc = {
  status: "NOT_SUBMITTED" | "PENDING" | "APPROVED" | "REJECTED";
  latest: { status: string; note: string | null; submittedAt: string; documentType: string } | null;
};

export function SettingsView({ profile, security, kyc }: { profile: Profile; security: Security; kyc: Kyc }) {
  return (
    <Tabs defaultValue="profile" className="gap-5">
      <TabsList aria-label="Settings sections">
        <TabsTrigger value="profile">
          <UserRound aria-hidden className="size-3.5" />
          Profile
        </TabsTrigger>
        <TabsTrigger value="security">
          <ShieldCheck aria-hidden className="size-3.5" />
          Security
        </TabsTrigger>
        <TabsTrigger value="verification">
          <BadgeCheck aria-hidden className="size-3.5" />
          Verification
        </TabsTrigger>
      </TabsList>

      <TabsContent value="profile">
        <ProfileCard profile={profile} />
      </TabsContent>
      <TabsContent value="security">
        <SecurityCard security={security} />
      </TabsContent>
      <TabsContent value="verification">
        <KycCard kyc={kyc} defaultName={profile.fullName} />
      </TabsContent>
    </Tabs>
  );
}

function Panel({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border bg-card/40 p-5 sm:p-6">
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}

/* --------------------------------- Profile -------------------------------- */

function ProfileCard({ profile }: { profile: Profile }) {
  const [fullName, setFullName] = React.useState(profile.fullName);
  const [phoneNumber, setPhoneNumber] = React.useState(profile.phoneNumber);
  const [saving, setSaving] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const reduce = useReducedMotion();

  const referralLink = `https://venaxa.xyz/register?ref=${profile.referralCode}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Couldn't copy", { description: referralLink });
    }
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const result = await updateProfile({ fullName, phoneNumber });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success("Profile updated");
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]"
    >
      <Panel title="Your details" description="This is the name your sponsor and team see.">
        <form onSubmit={save} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="profile-name" className="text-sm font-medium text-foreground">
              Full name
            </label>
            <Input id="profile-name" value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="profile-phone" className="text-sm font-medium text-foreground">
              Phone number
            </label>
            <Input
              id="profile-phone"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="03XX-XXXXXXX"
              autoComplete="tel"
              inputMode="tel"
            />
            <p className="text-xs text-muted-foreground">Used for payout questions and account recovery.</p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="profile-email" className="text-sm font-medium text-foreground">
              Email
            </label>
            <Input id="profile-email" value={profile.email} readOnly disabled />
            <p className="text-xs text-muted-foreground">
              {profile.provider === "google"
                ? "Signed in with Google. You can set a password under Security to sign in both ways."
                : "Contact support if you need to change the email on your account."}
            </p>
          </div>

          {error ? (
            <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
              {error}
            </p>
          ) : null}

          <div>
            <Button type="submit" disabled={saving} className="min-w-32">
              {saving ? (
                <>
                  <Loader2 className="animate-spin" />
                  Saving…
                </>
              ) : (
                "Save changes"
              )}
            </Button>
          </div>
        </form>
      </Panel>

      <div className="flex flex-col gap-5">
        <Panel title="Referral link" description="Share this to grow your network.">
          <div className="flex flex-col gap-3">
            <code className="block truncate rounded-lg border border-border bg-background px-3 py-2.5 font-mono text-xs text-muted-foreground">
              {referralLink}
            </code>
            <Button type="button" variant="outline" onClick={copy} className="self-start">
              {copied ? <Check className="text-primary" /> : <ClipboardCopy />}
              {copied ? "Copied" : "Copy link"}
            </Button>
            <p className="text-xs text-muted-foreground">
              Code <span className="font-mono text-foreground">{profile.referralCode}</span>
            </p>
          </div>
        </Panel>

        <Panel title="Account">
          <dl className="flex flex-col gap-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Member since</dt>
              <dd className="font-medium text-foreground">
                {new Date(profile.memberSince).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Sign-in method</dt>
              <dd className="font-medium capitalize text-foreground">{profile.provider}</dd>
            </div>
          </dl>
        </Panel>
      </div>
    </motion.div>
  );
}

/* -------------------------------- Security -------------------------------- */

function SecurityCard({ security }: { security: Security }) {
  return (
    <div className="flex flex-col gap-5">
      <PasswordCard hasPassword={security.hasPassword} />
      <TwoFactorCard enabled={security.twoFactorEnabled} />
    </div>
  );
}

function PasswordCard({ hasPassword }: { hasPassword: boolean }) {
  const [currentPassword, setCurrent] = React.useState("");
  const [newPassword, setNew] = React.useState("");
  const [confirmPassword, setConfirm] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const result = await changePassword({ currentPassword, newPassword, confirmPassword });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setCurrent("");
      setNew("");
      setConfirm("");
      toast.success(hasPassword ? "Password changed" : "Password set", {
        description: "You can now sign in with your email and password.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Panel
      title={hasPassword ? "Password" : "Set a password"}
      description={
        hasPassword
          ? "Use at least 8 characters with a letter and a number."
          : "You signed up with Google. Setting a password lets the same account sign in with email too."
      }
    >
      <form onSubmit={save} className="flex max-w-md flex-col gap-4" noValidate>
        {hasPassword ? (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="current-password" className="text-sm font-medium text-foreground">
              Current password
            </label>
            <Input
              id="current-password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrent(e.target.value)}
              autoComplete="current-password"
            />
          </div>
        ) : null}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="new-password" className="text-sm font-medium text-foreground">
            New password
          </label>
          <Input
            id="new-password"
            type="password"
            value={newPassword}
            onChange={(e) => setNew(e.target.value)}
            autoComplete="new-password"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="confirm-password" className="text-sm font-medium text-foreground">
            Confirm new password
          </label>
          <Input
            id="confirm-password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
          />
        </div>
        {error ? (
          <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={saving} className="self-start">
          {saving ? (
            <>
              <Loader2 className="animate-spin" />
              Saving…
            </>
          ) : hasPassword ? (
            "Change password"
          ) : (
            "Set password"
          )}
        </Button>
      </form>
    </Panel>
  );
}

function TwoFactorCard({ enabled }: { enabled: boolean }) {
  const [state, setState] = React.useState<"idle" | "setup" | "codes">(enabled ? "idle" : "idle");
  const [qr, setQr] = React.useState<string | null>(null);
  const [secret, setSecret] = React.useState<string | null>(null);
  const [code, setCode] = React.useState("");
  const [backupCodes, setBackupCodes] = React.useState<string[] | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await startTwoFactor();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setQr(result.qr);
      setSecret(result.secret);
      setState("setup");
    } finally {
      setBusy(false);
    }
  };

  const confirm = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await confirmTwoFactor({ code });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setBackupCodes(result.backupCodes ?? []);
      setState("codes");
      toast.success("Two-factor authentication is on");
    } finally {
      setBusy(false);
    }
  };

  const turnOff = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await disableTwoFactor({ code });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success("Two-factor authentication is off");
      window.location.reload();
    } finally {
      setBusy(false);
    }
  };

  const regenerate = async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await regenerateBackupCodes({ code });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setBackupCodes(result.backupCodes ?? []);
      setState("codes");
      toast.success("New recovery codes created");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Panel
      title="Two-factor authentication"
      description="A 6-digit code from your authenticator app is required at every sign-in."
    >
      {state === "codes" && backupCodes ? (
        <div className="flex max-w-lg flex-col gap-4">
          <div className="rounded-lg border border-amber-400/25 bg-amber-400/10 p-4 text-sm text-amber-200">
            Save these recovery codes somewhere safe. Each one works once and they won&apos;t be shown again.
          </div>
          <ul className="grid grid-cols-2 gap-2">
            {backupCodes.map((backup) => (
              <li key={backup} className="rounded-md border border-border bg-background px-3 py-2 font-mono text-sm text-foreground">
                {backup}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={async () => {
                await navigator.clipboard.writeText(backupCodes.join("\n"));
                toast.success("Recovery codes copied");
              }}
            >
              <ClipboardCopy />
              Copy codes
            </Button>
            <Button type="button" onClick={() => window.location.reload()}>
              I&apos;ve saved them
            </Button>
          </div>
        </div>
      ) : state === "setup" && qr ? (
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
          <div className="rounded-xl border border-border bg-white p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="QR code for your authenticator app" width={200} height={200} />
          </div>
          <form onSubmit={confirm} className="flex max-w-sm flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              Scan the code with Google Authenticator, Authy or 1Password. Can&apos;t scan? Enter this key manually:
            </p>
            <code className="rounded-md border border-border bg-background px-3 py-2 font-mono text-xs break-all text-foreground">
              {secret}
            </code>
            <label htmlFor="twofa-code" className="text-sm font-medium text-foreground">
              Code from the app
            </label>
            <Input
              id="twofa-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123 456"
              className="font-mono tracking-[0.3em]"
            />
            {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
            <div className="flex gap-2">
              <Button type="submit" disabled={busy}>
                {busy ? <Loader2 className="animate-spin" /> : <ShieldCheck />}
                Turn on 2FA
              </Button>
              <Button type="button" variant="ghost" onClick={() => setState("idle")} disabled={busy}>
                Cancel
              </Button>
            </div>
          </form>
        </div>
      ) : enabled ? (
        <div className="flex flex-col gap-4">
          <p className="flex items-center gap-2 rounded-lg border border-primary/25 bg-primary/[0.06] px-4 py-3 text-sm text-foreground">
            <ShieldCheck aria-hidden className="size-4 text-primary" />
            Two-factor authentication is on for this account.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={regenerate} disabled={busy}>
              {busy ? <Loader2 className="animate-spin" /> : <KeyRound />}
              New recovery codes
            </Button>
          </div>
          <form onSubmit={turnOff} className="flex max-w-sm flex-col gap-3 border-t border-border pt-4">
            <p className="text-sm text-muted-foreground">
              Turning 2FA off makes your password the only protection. Enter a current code to confirm.
            </p>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123 456"
              className="font-mono tracking-[0.3em]"
            />
            {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
            <Button type="submit" variant="destructive" disabled={busy} className="self-start">
              <ShieldOff />
              Turn off 2FA
            </Button>
          </form>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Smartphone aria-hidden className="size-4" />
            Works with any TOTP app. You&apos;ll get recovery codes when you turn it on.
          </p>
          {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
          <Button type="button" onClick={start} disabled={busy} className="self-start">
            {busy ? <Loader2 className="animate-spin" /> : <Lock />}
            Set up 2FA
          </Button>
        </div>
      )}
    </Panel>
  );
}

/* ---------------------------------- KYC ---------------------------------- */

const DOC_TYPES = ["CNIC", "Passport", "National ID", "Driving licence"] as const;

function KycCard({ kyc, defaultName }: { kyc: Kyc; defaultName: string }) {
  const [fullName, setFullName] = React.useState(defaultName);
  const [dateOfBirth, setDob] = React.useState("");
  const [documentType, setDocumentType] = React.useState<string>("CNIC");
  const [documentNumber, setDocumentNumber] = React.useState("");
  const [front, setFront] = React.useState<File | null>(null);
  const [back, setBack] = React.useState<File | null>(null);
  const [selfie, setSelfie] = React.useState<File | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!front || !selfie) {
      setError("Upload the front of your document and a photo of yourself.");
      return;
    }

    setBusy(true);
    try {
      const [frontUpload, backUpload, selfieUpload] = await Promise.all([
        uploadReceipt(front),
        back ? uploadReceipt(back) : Promise.resolve({ ok: true as const, url: "" }),
        uploadReceipt(selfie),
      ]);

      if (!frontUpload.ok) return void setError(`Front document: ${frontUpload.error}`);
      if (!backUpload.ok) return void setError(`Back document: ${backUpload.error}`);
      if (!selfieUpload.ok) return void setError(`Selfie: ${selfieUpload.error}`);

      const result = await submitKyc({
        fullName,
        dateOfBirth,
        documentType: documentType as (typeof DOC_TYPES)[number],
        documentNumber,
        frontUrl: frontUpload.url,
        backUrl: backUpload.url,
        selfieUrl: selfieUpload.url,
      });

      if (!result.ok) {
        setError(result.error);
        return;
      }

      toast.success("Documents submitted", { description: "We'll review them and update your status here." });
      window.location.reload();
    } finally {
      setBusy(false);
    }
  };

  if (kyc.status === "APPROVED") {
    return (
      <Panel title="Identity verification" description="Your identity is verified.">
        <p className="flex items-center gap-2 rounded-lg border border-primary/25 bg-primary/[0.06] px-4 py-3 text-sm text-foreground">
          <BadgeCheck aria-hidden className="size-4 text-primary" />
          Verified. You can withdraw without further checks.
        </p>
      </Panel>
    );
  }

  if (kyc.status === "PENDING") {
    return (
      <Panel title="Identity verification" description="Your documents are with our team.">
        <p className="flex items-center gap-2 rounded-lg border border-amber-400/25 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
          <Clock aria-hidden className="size-4" />
          Submitted {kyc.latest ? new Date(kyc.latest.submittedAt).toLocaleDateString("en-GB") : ""} · usually reviewed within
          one business day.
        </p>
      </Panel>
    );
  }

  return (
    <Panel
      title="Identity verification"
      description="Required before your first withdrawal. Documents are only used to confirm who you are."
    >
      {kyc.status === "REJECTED" ? (
        <p className="mb-5 rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          Your last submission was rejected{kyc.latest?.note ? `: ${kyc.latest.note}` : "."} Fix the issue and resubmit below.
        </p>
      ) : null}

      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="kyc-name" className="text-sm font-medium text-foreground">
              Full legal name
            </label>
            <Input id="kyc-name" value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="kyc-dob" className="text-sm font-medium text-foreground">
              Date of birth
            </label>
            <Input id="kyc-dob" type="date" value={dateOfBirth} onChange={(e) => setDob(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="kyc-type" className="text-sm font-medium text-foreground">
              Document type
            </label>
            <Select value={documentType} onValueChange={setDocumentType}>
              <SelectTrigger id="kyc-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DOC_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="kyc-number" className="text-sm font-medium text-foreground">
              Document number
            </label>
            <Input
              id="kyc-number"
              value={documentNumber}
              onChange={(e) => setDocumentNumber(e.target.value)}
              autoComplete="off"
              spellCheck={false}
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-foreground">Document front</span>
            <FileDropzone id="kyc-front" value={front} onChange={setFront} label="Upload front" hint="PNG, JPG or PDF" />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-foreground">Document back (optional)</span>
            <FileDropzone id="kyc-back" value={back} onChange={setBack} label="Upload back" hint="If your document has one" />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-foreground">Photo of you</span>
            <FileDropzone id="kyc-selfie" value={selfie} onChange={setSelfie} label="Upload selfie" hint="Clear, well lit" />
          </div>
        </div>

        {error ? (
          <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        ) : null}

        <Button type="submit" disabled={busy} className="self-start">
          {busy ? (
            <>
              <Loader2 className="animate-spin" />
              Submitting…
            </>
          ) : (
            "Submit for verification"
          )}
        </Button>
      </form>
    </Panel>
  );
}
