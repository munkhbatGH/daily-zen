"use client";

import { X } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import AppHeader from "@/components/AppHeader";
import { localDate } from "@/lib/dates";
import { getDashboard, saveAvatar } from "@/lib/indexed-db";
import type { Avatar, Dashboard } from "@/lib/indexed-db";
import {
  DEFAULT_QUIET_HOURS,
  readQuietHours,
  saveQuietHours,
} from "@/lib/reminders";
import type { QuietHours } from "@/lib/reminders";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function assetUrl(path: string) {
  return `${BASE_PATH}${path}`;
}

export default function SettingsPage() {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [today, setToday] = useState("");
  const [quietHours, setQuietHours] = useState<QuietHours>(DEFAULT_QUIET_HOURS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setToday(localDate(new Date()));
    try {
      setQuietHours(readQuietHours());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Тохиргоог уншиж чадсангүй.");
    }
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

  function updateQuietHours(changes: Partial<QuietHours>) {
    setQuietHours((current) => ({ ...current, ...changes }));
    setSaved(false);
  }

  function submitQuietHours(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      saveQuietHours(quietHours);
      setError("");
      setSaved(true);
    } catch (cause) {
      setSaved(false);
      setError(cause instanceof Error ? cause.message : "Тохиргоо хадгалж чадсангүй.");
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
        active="settings"
        dashboard={dashboard}
        busy={busy}
        onAvatarChange={chooseAvatar}
      />
      {error && (
        <div className="toast-error" role="alert">
          {error}
          <button aria-label="Алдааг хаах" onClick={() => setError("")}>
            <X size={15} />
          </button>
        </div>
      )}
      <section className="settings-page">
        <p className="eyebrow">ӨӨРИЙНХӨӨ ХЭМНЭЛЭЭ ТОХИРУУЛ</p>
        <h1>Тохиргоо</h1>
        <p className="welcome-subtitle">Сануулагчийн тайван цагийг сонгоорой.</p>
        <section className="settings-card" aria-labelledby="avatar-settings-title">
          <div className="settings-card-heading">
            <p className="summary-label">ПРОФАЙЛ</p>
            <h2 id="avatar-settings-title">Аватар</h2>
          </div>
          <div className="avatar-choices settings-avatar-choices">
            <button
              className={dashboard.profile.avatar === "female" ? "selected" : ""}
              aria-pressed={dashboard.profile.avatar === "female"}
              disabled={busy}
              onClick={() => chooseAvatar("female")}
            >
              <span>👩🏻</span>
              <strong>Эмэгтэй</strong>
            </button>
            <button
              className={dashboard.profile.avatar === "male" ? "selected" : ""}
              aria-pressed={dashboard.profile.avatar === "male"}
              disabled={busy}
              onClick={() => chooseAvatar("male")}
            >
              <span>👨🏻</span>
              <strong>Эрэгтэй</strong>
            </button>
          </div>
        </section>
        <section className="settings-card" aria-labelledby="quiet-hours-title">
          <div className="settings-card-heading">
            <div>
              <p className="summary-label">МЭДЭГДЭЛ</p>
              <h2 id="quiet-hours-title">Нам гүм цаг</h2>
            </div>
          </div>
          <form onSubmit={submitQuietHours}>
            <label className="quiet-hours-toggle">
              <input
                type="checkbox"
                checked={quietHours.enabled}
                onChange={(event) =>
                  updateQuietHours({ enabled: event.target.checked })
                }
              />
              <span>
                <strong>Энэ хугацаанд сануулахгүй</strong>
                <small>Нам гүм цагийн тохиргоог асаах</small>
              </span>
            </label>
            <div className="quiet-hours-times">
              <label>
                <span>Эхлэх</span>
                <input
                  type="time"
                  value={quietHours.start}
                  disabled={!quietHours.enabled}
                  onChange={(event) => updateQuietHours({ start: event.target.value })}
                  required
                />
              </label>
              <label>
                <span>Дуусах</span>
                <input
                  type="time"
                  value={quietHours.end}
                  disabled={!quietHours.enabled}
                  onChange={(event) => updateQuietHours({ end: event.target.value })}
                  required
                />
              </label>
            </div>
            <p className="settings-help">
              Төхөөрөмжийн орон нутгийн цагаар тооцно. Шөнө дундыг дамнасан хугацаа ч тохируулж болно.
            </p>
            <button className="submit-button" type="submit">Хадгалах</button>
            {saved && <p className="settings-saved" role="status">Тохиргоо хадгалагдлаа.</p>}
          </form>
        </section>
      </section>
    </main>
  );
}
