"use client";

import Image from "next/image";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import AppHeader from "@/components/AppHeader";
import Report from "@/components/Report";
import { localDate } from "@/lib/dates";
import { getDashboard, saveAvatar } from "@/lib/indexed-db";
import type { Avatar, Dashboard } from "@/lib/indexed-db";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function assetUrl(path: string) {
  return `${BASE_PATH}${path}`;
}

export default function ReportPage() {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [today, setToday] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setToday(localDate(new Date()));
    getDashboard()
      .then(setDashboard)
      .catch((cause: unknown) =>
        setError(cause instanceof Error ? cause.message : "Алдаа гарлаа."),
      );
  }, []);

  async function chooseAvatar(avatar: Avatar) {
    setBusy(true);
    setError("");
    try {
      await saveAvatar(avatar);
      setDashboard(await getDashboard());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Алдаа гарлаа.");
    } finally {
      setBusy(false);
    }
  }

  if (!dashboard || !today) {
    return (
      <main className="loading-screen">
        <div className="brand-mark">
          <Image
            src={assetUrl("/icon.svg?v=2")}
            width={36}
            height={36}
            alt=""
            unoptimized
          />
        </div>
        <p>Өдрөө бэлдэж байна...</p>
        {error && <p className="error-message">{error}</p>}
      </main>
    );
  }

  return (
    <main className="app-shell">
      <AppHeader
        active="report"
        dashboard={dashboard}
        busy={busy}
        onAvatarChange={chooseAvatar}
      />
      {error && (
        <div className="toast-error" role="alert">
          {error}
          <button aria-label="Алдааг хаах" onClick={() => setError("")}><X size={15} /></button>
        </div>
      )}
      <Report dashboard={dashboard} today={today} />
    </main>
  );
}
