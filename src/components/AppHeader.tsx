"use client";

import { Bell, Moon, Sun, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { localDate } from "@/lib/dates";
import type { Avatar, Dashboard } from "@/lib/indexed-db";
import { isQuietTime, readQuietHours } from "@/lib/reminders";

type Props = {
  active: "today" | "report" | "settings";
  dashboard: Dashboard;
  busy: boolean;
  onAvatarChange: (avatar: Avatar) => void;
};

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function applyTheme(theme: "light" | "dark") {
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", theme === "dark" ? "#19181e" : "#f6f3ee");
}

export default function AppHeader({
  active,
  dashboard,
  busy,
  onAvatarChange,
}: Props) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [error, setError] = useState("");
  const lastReminderAt = useRef(0);
  const today = localDate(new Date());
  const completedCount = dashboard.checkins.filter(
    (checkin) => checkin.date === today && checkin.completed,
  ).length;
  const remainingCount = Math.max(0, dashboard.routines.length - completedCount);

  useEffect(() => {
    const savedTheme = localStorage.getItem("daily-zen-theme");
    const initialTheme = savedTheme === "dark" ? "dark" : "light";
    applyTheme(initialTheme);
    setTheme(initialTheme);
    setReminderEnabled(localStorage.getItem("daily-zen-reminders") === "on");
    const storedReminderAt = Number(
      localStorage.getItem("daily-zen-last-reminder-at"),
    );
    if (Number.isFinite(storedReminderAt)) {
      lastReminderAt.current = storedReminderAt;
    }
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register(`${basePath}/sw.js`, { scope: `${basePath}/` })
        .catch(() => setError("Аппын офлайн тохиргоог эхлүүлж чадсангүй."));
    }
  }, []);

  useEffect(() => {
    if (!reminderEnabled || remainingCount < 1 || !("Notification" in window)) return;
    const intervalId = window.setInterval(() => {
      if (
        Notification.permission === "granted" &&
        Date.now() - lastReminderAt.current >= 30 * 60 * 1000
      ) {
        let quietHours;
        try {
          quietHours = readQuietHours();
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : "Тохиргоог уншиж чадсангүй.");
          return;
        }
        if (isQuietTime(new Date(), quietHours)) return;
        navigator.serviceWorker.ready
          .then((registration) =>
            registration
              .showNotification("Daily Zen — жижигхэн сануулга", {
                body: `Өнөөдрийн ${remainingCount} зүйл хүлээж байна. Өөртөө хэдхэн минут гаргаарай.`,
                icon: `${BASE_PATH}/icon.svg?v=2`,
              })
              .then(() => {
                const sentAt = Date.now();
                lastReminderAt.current = sentAt;
                localStorage.setItem("daily-zen-last-reminder-at", String(sentAt));
              }),
          )
          .catch(() => setError("Сануулагч илгээж чадсангүй."));
      }
    }, 60 * 1000);
    return () => window.clearInterval(intervalId);
  }, [reminderEnabled, remainingCount]);

  function toggleTheme() {
    const nextTheme = theme === "light" ? "dark" : "light";
    applyTheme(nextTheme);
    localStorage.setItem("daily-zen-theme", nextTheme);
    setTheme(nextTheme);
  }

  async function toggleReminders() {
    if (reminderEnabled) {
      localStorage.removeItem("daily-zen-reminders");
      setReminderEnabled(false);
      return;
    }
    if (!("Notification" in window)) {
      setError("Энэ хөтөч мэдэгдэл дэмжихгүй байна.");
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setError("Сануулагч асаахын тулд мэдэгдэлд зөвшөөрөл өгнө үү.");
        return;
      }
      localStorage.setItem("daily-zen-reminders", "on");
      setReminderEnabled(true);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Алдаа гарлаа.");
    }
  }

  return (
    <>
      <header className="topbar">
        <Link className="brand" href="/" aria-label="Daily Zen нүүр">
          <span className="brand-mark">
            <Image src={`${BASE_PATH}/icon.svg?v=2`} width={36} height={36} alt="" unoptimized />
          </span>
          <span>daily<span className="brand-light">zen</span></span>
        </Link>
        <nav className="main-nav" aria-label="Үндсэн цэс">
          <Link
            className={active === "today" ? "nav-link active" : "nav-link"}
            href="/"
            aria-current={active === "today" ? "page" : undefined}
          >
            Өнөөдөр
          </Link>
          <Link
            className={active === "report" ? "nav-link active" : "nav-link"}
            href="/report"
            aria-current={active === "report" ? "page" : undefined}
          >
            Тайлан
          </Link>
        </nav>
        <div className="top-actions">
          <button
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={theme === "light" ? "Харанхуй горим руу шилжих" : "Гэрэлтэй горим руу шилжих"}
            title={theme === "light" ? "Харанхуй горим" : "Гэрэлтэй горим"}
          >
            {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          {reminderEnabled ? (
            <button className="reminder-status" onClick={toggleReminders}>
              <Bell size={15} /> Сануулагч асаалттай
            </button>
          ) : (
            <button className="reminder-button" onClick={toggleReminders}>
              <Bell size={15} /> Сануулагч
            </button>
          )}
          <Link
            className="avatar-button"
            href="/settings"
            title="Тохиргоо нээх"
            aria-label="Тохиргоо нээх"
            aria-current={active === "settings" ? "page" : undefined}
          >
            {dashboard.profile.avatar === "female" ? "👩🏻" : "👨🏻"}
          </Link>
        </div>
      </header>
      {!dashboard.profile.avatar && (
        <div className="modal-backdrop onboarding-backdrop">
          <section className="onboarding-card" aria-labelledby="welcome-title">
            <div className="onboarding-icon">
              <Image
                src={`${BASE_PATH}/icon.svg?v=2`}
                width={50}
                height={50}
                alt=""
                unoptimized
              />
            </div>
            <p className="eyebrow">ТАВТАЙ МОРИЛ</p>
            <h2 id="welcome-title">Эхлээд өөрийгөө сонгоё.</h2>
            <p>Чамд тохирсон Daily Zen-ийг бэлдье.</p>
            <div className="avatar-choices">
              <button disabled={busy} onClick={() => onAvatarChange("female")}>
                <span>👩🏻</span>
                <strong>Эмэгтэй</strong>
              </button>
              <button disabled={busy} onClick={() => onAvatarChange("male")}>
                <span>👨🏻</span>
                <strong>Эрэгтэй</strong>
              </button>
            </div>
            <span className="privacy-note">Сонголтоо дараа нь сольж болно.</span>
          </section>
        </div>
      )}
      {error && (
        <div className="toast-error" role="alert">
          {error}
          <button aria-label="Алдааг хаах" onClick={() => setError("")}><X size={15} /></button>
        </div>
      )}
    </>
  );
}
