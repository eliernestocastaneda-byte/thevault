"use client";

import { useState, useEffect } from "react";
import {
  CheckCircle2, XCircle, RefreshCw, HardDrive,
  Plus, Trash2, ExternalLink, CloudOff, Database
} from "lucide-react";
import { cn } from "@/lib/utils";
import { signOut } from "next-auth/react";

interface Provider {
  id: string;
  type: string;
  displayName: string;
  accountEmail?: string;
  accountName?: string;
  isActive: boolean;
  lastSyncedAt?: string;
}

type StatusState = "idle" | "loading" | "success" | "error";

const PROVIDER_LABELS: Record<string, string> = {
  gdrive: "Google Drive",
  dropbox: "Dropbox",
  onedrive: "OneDrive",
  local: "Local Folder",
};

export function SettingsClient() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loadingProviders, setLoadingProviders] = useState(true);

  // Add provider form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newType, setNewType] = useState<"gdrive">("gdrive");
  const [newLabel, setNewLabel] = useState("");
  const [newToken, setNewToken] = useState("");
  const [addStatus, setAddStatus] = useState<StatusState>("idle");
  const [addError, setAddError] = useState("");

  // Scan state per provider
  const [scanStatus, setScanStatus] = useState<Record<string, StatusState>>({});
  const [scanProgress, setScanProgress] = useState<Record<string, string>>({});

  useEffect(() => {
    loadProviders();
  }, []);

  async function loadProviders() {
    setLoadingProviders(true);
    try {
      const res = await fetch("/api/providers");
      const data = await res.json();
      setProviders(data.providers ?? []);
    } catch {
      // silent
    } finally {
      setLoadingProviders(false);
    }
  }

  async function addProvider() {
    if (!newLabel.trim() || !newToken.trim()) {
      setAddError("Name and access token are required.");
      return;
    }
    setAddStatus("loading");
    setAddError("");
    try {
      const res = await fetch("/api/providers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: newType,
          displayName: newLabel.trim(),
          accessToken: newToken.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAddError(data.error ?? "Failed to connect.");
        setAddStatus("error");
        return;
      }
      setAddStatus("success");
      setNewLabel("");
      setNewToken("");
      setShowAddForm(false);
      await loadProviders();
    } catch {
      setAddError("Network error. Try again.");
      setAddStatus("error");
    }
    setTimeout(() => setAddStatus("idle"), 4000);
  }

  async function removeProvider(id: string) {
    if (!confirm("Remove this drive? Files already scanned will remain in your library.")) return;
    await fetch(`/api/providers?id=${id}`, { method: "DELETE" });
    await loadProviders();
  }

  async function scanProvider(providerId: string) {
    setScanStatus((s) => ({ ...s, [providerId]: "loading" }));
    setScanProgress((s) => ({ ...s, [providerId]: "Starting..." }));
    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ providerId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setScanStatus((s) => ({ ...s, [providerId]: "error" }));
        setScanProgress((s) => ({ ...s, [providerId]: data.error ?? "Scan failed" }));
        return;
      }
      setScanStatus((s) => ({ ...s, [providerId]: "success" }));
      setScanProgress((s) => ({ ...s, [providerId]: `Job started: ${data.jobId}` }));
    } catch {
      setScanStatus((s) => ({ ...s, [providerId]: "error" }));
      setScanProgress((s) => ({ ...s, [providerId]: "Network error" }));
    }
  }

  return (
    <div className="space-y-8">
      {/* Connected Drives */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-semibold text-white flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-accent" />
              Connected Drives
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Each drive is scanned separately and appears as its own source.
            </p>
          </div>
          <button
            onClick={() => setShowAddForm((v) => !v)}
            className="flex items-center gap-1.5 text-sm bg-accent hover:bg-accent-hover text-black font-medium rounded-lg px-3 py-2 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Drive
          </button>
        </div>

        {/* Add form */}
        {showAddForm && (
          <div className="bg-card border border-white/10 rounded-xl p-5 mb-4 space-y-4">
            <h3 className="text-sm font-medium text-white">Connect a Drive</h3>

            <div>
              <label className="block text-xs text-muted mb-1">Type</label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as "gdrive")}
                className="w-full bg-surface border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-accent/50"
              >
                <option value="gdrive">Google Drive</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-muted mb-1">Label</label>
              <input
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="e.g. Personal Drive, Church Drive"
                className="w-full bg-surface border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-muted focus:outline-none focus:border-accent/50"
              />
            </div>

            <div>
              <label className="block text-xs text-muted mb-1">
                Google OAuth Access Token
              </label>
              <input
                type="password"
                value={newToken}
                onChange={(e) => setNewToken(e.target.value)}
                placeholder="ya29.a0..."
                className="w-full bg-surface border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-muted focus:outline-none focus:border-accent/50"
              />
              <p className="text-xs text-muted mt-1.5">
                Get a token via{" "}
                <a
                  href="https://developers.google.com/oauthplayground"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent hover:underline inline-flex items-center gap-0.5"
                >
                  OAuth Playground <ExternalLink className="w-3 h-3" />
                </a>{" "}
                with the <code className="text-accent">drive.readonly</code> scope.
              </p>
            </div>

            {addError && (
              <p className="text-xs text-error">{addError}</p>
            )}

            <div className="flex items-center gap-3">
              <button
                onClick={addProvider}
                disabled={addStatus === "loading"}
                className={cn(
                  "flex items-center gap-2 text-sm font-medium rounded-lg px-4 py-2 transition-colors",
                  addStatus === "success"
                    ? "bg-success/10 text-success border border-success/20"
                    : addStatus === "error"
                    ? "bg-error/10 text-error border border-error/20"
                    : "bg-accent hover:bg-accent-hover text-black disabled:opacity-50"
                )}
              >
                {addStatus === "loading" ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : addStatus === "success" ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : addStatus === "error" ? (
                  <XCircle className="w-3.5 h-3.5" />
                ) : null}
                {addStatus === "loading" ? "Connecting..." : addStatus === "success" ? "Connected!" : "Connect Drive"}
              </button>
              <button
                onClick={() => { setShowAddForm(false); setAddError(""); }}
                className="text-sm text-muted hover:text-white transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Provider list */}
        {loadingProviders ? (
          <div className="text-sm text-muted py-4">Loading...</div>
        ) : providers.length === 0 ? (
          <div className="bg-card border border-white/5 rounded-xl p-8 text-center">
            <CloudOff className="w-8 h-8 text-muted mx-auto mb-3" />
            <p className="text-sm text-muted">No drives connected yet.</p>
            <p className="text-xs text-muted mt-1">Add a drive above to start building your library.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {providers.map((p) => (
              <div key={p.id} className="bg-surface border border-white/5 rounded-xl overflow-hidden">
                <div className="px-5 py-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-accent/10 flex items-center justify-center">
                      <HardDrive className="w-4 h-4 text-accent" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">{p.displayName}</p>
                      <p className="text-xs text-muted">
                        {PROVIDER_LABELS[p.type] ?? p.type}
                        {p.accountEmail ? ` · ${p.accountEmail}` : ""}
                      </p>
                      {p.lastSyncedAt && (
                        <p className="text-xs text-muted mt-0.5">
                          Last scanned {new Date(p.lastSyncedAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => scanProvider(p.id)}
                      disabled={scanStatus[p.id] === "loading"}
                      className={cn(
                        "flex items-center gap-1.5 text-xs font-medium rounded-lg px-3 py-1.5 transition-colors",
                        scanStatus[p.id] === "success"
                          ? "bg-success/10 text-success border border-success/20"
                          : scanStatus[p.id] === "error"
                          ? "bg-error/10 text-error border border-error/20"
                          : "bg-white/5 hover:bg-white/10 border border-white/10 disabled:opacity-40"
                      )}
                    >
                      <Database className={cn("w-3 h-3", scanStatus[p.id] === "loading" && "animate-spin")} />
                      {scanStatus[p.id] === "loading"
                        ? scanProgress[p.id] ?? "Scanning..."
                        : scanStatus[p.id] === "success"
                        ? "Scan started"
                        : scanStatus[p.id] === "error"
                        ? "Failed"
                        : "Scan"}
                    </button>

                    <button
                      onClick={() => removeProvider(p.id)}
                      className="p-1.5 text-muted hover:text-error transition-colors rounded-lg hover:bg-error/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Sign out */}
      <div className="pt-4 border-t border-white/5">
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="text-sm text-muted hover:text-error transition-colors"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
