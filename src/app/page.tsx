"use client";

import {
  Bell,
  Check,
  CheckCheck,
  ChevronDown,
  Circle,
  ClipboardList,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  addRoutine as addRoutineToStore,
  deleteRoutine as deleteRoutineFromStore,
  getDashboard,
  saveAvatar,
  saveCheckin,
} from "@/lib/indexed-db";
import type { Avatar, Dashboard, Kind, Routine } from "@/lib/indexed-db";

const dayLabels = ["Ня", "Да", "Мя", "Лх", "Пү", "Ба", "Бя"];
const monthLabels = [
  "Нэгдүгээр сар",
  "Хоёрдугаар сар",
  "Гуравдугаар сар",
  "Дөрөвдүгээр сар",
  "Тавдугаар сар",
  "Зургаадугаар сар",
  "Долдугаар сар",
  "Наймдугаар сар",
  "Есдүгээр сар",
  "Аравдугаар сар",
  "Арван нэгдүгээр сар",
  "Арван хоёрдугаар сар",
];
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
type ReportDay = {
  key: string;
  label: string;
  date: number;
  count: number;
  total: number;
  ratio: number;
  isToday: boolean;
};

function localDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(date: Date) {
  const weekdays = ["Ням гараг", "Даваа гараг", "Мягмар гараг", "Лхагва гараг", "Пүрэв гараг", "Баасан гараг", "Бямба гараг"];
  return `${weekdays[date.getDay()]}, ${date.getFullYear()} оны ${date.getMonth() + 1}-р сарын ${date.getDate()}`;
}

function assetUrl(path: string) {
  return `${BASE_PATH}${path}`;
}

function applyTheme(theme: "light" | "dark") {
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", theme === "dark" ? "#19181e" : "#f6f3ee");
}

export default function Home() {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [activeTab, setActiveTab] = useState<"today" | "report">("today");
  const [reportPeriod, setReportPeriod] = useState<"week" | "month">("week");
  const [selectedReportDate, setSelectedReportDate] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [today, setToday] = useState("");
  const [selectedReportMonth, setSelectedReportMonth] = useState("");
  const lastReminderAt = useRef(0);

  const loadDashboard = useCallback(async () => {
    setDashboard(await getDashboard());
  }, []);

  useEffect(() => {
    const savedTheme = localStorage.getItem("daily-zen-theme");
    const initialTheme = savedTheme === "dark" ? "dark" : "light";
    applyTheme(initialTheme);
    setTheme(initialTheme);
    setReminderEnabled(localStorage.getItem("daily-zen-reminders") === "on");
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register(`${basePath}/sw.js`, { scope: `${basePath}/` })
        .catch(() => setError("Аппын офлайн тохиргоог эхлүүлж чадсангүй."));
    }
  }, []);

  useEffect(() => {
    if (!today) {
      const currentDate = new Date();
      setToday(localDate(currentDate));
      setSelectedReportDate(localDate(currentDate));
      setSelectedReportMonth(localDate(currentDate).slice(0, 7));
      return;
    }

    loadDashboard().catch((cause: unknown) =>
      setError(cause instanceof Error ? cause.message : "Алдаа гарлаа."),
    );
  }, [loadDashboard, today]);

  function toggleTheme() {
    const nextTheme = theme === "light" ? "dark" : "light";
    applyTheme(nextTheme);
    localStorage.setItem("daily-zen-theme", nextTheme);
    setTheme(nextTheme);
  }

  const completedIds = useMemo(() => {
    const set = new Set<number>();
    dashboard?.checkins.forEach((item) => {
      if (item.date === today && item.completed) set.add(item.routineId);
    });
    return set;
  }, [dashboard, today]);

  const completedCount = completedIds.size;
  const routineCount = dashboard?.routines.length ?? 0;
  const progress = routineCount ? Math.round((completedCount / routineCount) * 100) : 0;
  const remainingCount = routineCount - completedCount;

  useEffect(() => {
    if (!reminderEnabled || remainingCount < 1 || !("Notification" in window)) return;
    const remind = () => {
      if (
        Notification.permission === "granted" &&
        Date.now() - lastReminderAt.current >= 30 * 60 * 1000
      ) {
        navigator.serviceWorker.ready
          .then((registration) =>
            registration.showNotification("Daily Zen — жижигхэн сануулга", {
              body: `Өнөөдрийн ${remainingCount} зүйл хүлээж байна. Өөртөө хэдхэн минут гаргаарай.`,
              icon: assetUrl("/icon.svg?v=2"),
            }),
          )
          .catch(() => setError("Сануулагч илгээж чадсангүй."));
        lastReminderAt.current = Date.now();
      }
    };
    const intervalId = window.setInterval(remind, 60 * 1000);
    return () => window.clearInterval(intervalId);
  }, [reminderEnabled, remainingCount]);

  async function chooseAvatar(avatar: Avatar) {
    setBusy(true);
    setError("");
    try {
      await saveAvatar(avatar);
      await loadDashboard();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Алдаа гарлаа.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleRoutine(routine: Routine) {
    const completed = !completedIds.has(routine.id);
    const previousDashboard = dashboard;
    setError("");
    setDashboard((current) =>
      current
        ? {
            ...current,
            checkins: [
              ...current.checkins.filter(
                (item) => !(item.routineId === routine.id && item.date === today),
              ),
              { routineId: routine.id, date: today, completed },
            ],
          }
        : current,
    );
    try {
      await saveCheckin({ routineId: routine.id, date: today, completed });
    } catch (cause) {
      setDashboard(previousDashboard);
      setError(cause instanceof Error ? cause.message : "Алдаа гарлаа.");
    }
  }

  async function addRoutine(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const title = String(formData.get("title") ?? "").trim();
    const kind: Kind = formData.get("kind") === "task" ? "task" : "habit";
    setBusy(true);
    setError("");
    try {
      await addRoutineToStore(title, kind);
      await loadDashboard();
      setModalOpen(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Алдаа гарлаа.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteRoutine(routine: Routine) {
    if (!window.confirm(`“${routine.title}”-ийг жагсаалтаас устгах уу?`)) return;
    setError("");
    try {
      await deleteRoutineFromStore(routine.id);
      await loadDashboard();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Алдаа гарлаа.");
    }
  }

  async function enableReminders() {
    if (!("Notification" in window)) {
      setError("Энэ хөтөч мэдэгдэл дэмжихгүй байна.");
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      setError("Сануулагч асаахын тулд мэдэгдэлд зөвшөөрөл өгнө үү.");
      return;
    }
    localStorage.setItem("daily-zen-reminders", "on");
    setReminderEnabled(true);
  }

  function toggleReminders() {
    if (reminderEnabled) {
      localStorage.removeItem("daily-zen-reminders");
      setReminderEnabled(false);
      return;
    }
    void enableReminders();
  }

  const week = useMemo(() => {
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(`${today}T12:00:00`);
      date.setDate(date.getDate() - 6 + index);
      const dateKey = localDate(date);
      const count = dashboard?.checkins.filter(
        (item) => item.date === dateKey && item.completed,
      ).length ?? 0;
      const total = dashboard?.routines.length ?? 0;
      return {
        key: dateKey,
        label: dayLabels[date.getDay()],
        date: date.getDate(),
        count,
        total,
        ratio: total ? count / total : 0,
        isToday: dateKey === today,
      };
    });
  }, [dashboard, today]);

  const month = useMemo(() => {
    if (!today || !selectedReportMonth) return [];
    const [year, monthNumber] = selectedReportMonth.split("-").map(Number);
    if (!year || !monthNumber) return [];
    const currentYearMonth = today.slice(0, 7);
    const currentDate = new Date(`${today}T12:00:00`);
    const total = dashboard?.routines.length ?? 0;
    const daysInMonth =
      selectedReportMonth === currentYearMonth
        ? currentDate.getDate()
        : new Date(year, monthNumber, 0).getDate();
    return Array.from({ length: daysInMonth }, (_, index) => {
      const date = new Date(
        year,
        monthNumber - 1,
        index + 1,
        12,
      );
      const dateKey = localDate(date);
      const count = dashboard?.checkins.filter(
        (item) => item.date === dateKey && item.completed,
      ).length ?? 0;
      return {
        key: dateKey,
        label: dayLabels[date.getDay()],
        date: date.getDate(),
        count,
        total,
        ratio: total ? count / total : 0,
        isToday: dateKey === today,
      };
    });
  }, [dashboard, selectedReportMonth, today]);

  const reportYears = useMemo(() => {
    if (!today) return [];
    const currentYear = Number(today.slice(0, 4));
    const recordedYears = (dashboard?.checkins ?? [])
      .map((checkin) => Number(checkin.date.slice(0, 4)))
      .filter((year) => Number.isInteger(year) && year <= currentYear);
    const earliestYear = Math.min(currentYear - 4, ...recordedYears);
    return Array.from(
      { length: currentYear - earliestYear + 1 },
      (_, index) => String(currentYear - index),
    );
  }, [dashboard, today]);

  const reportDays: ReportDay[] = reportPeriod === "week" ? week : month;
  const reportTotal = reportDays.reduce((sum, day) => sum + day.count, 0);
  const possibleCheckins = routineCount * reportDays.length;
  const reportPercent = possibleCheckins
    ? Math.round((reportTotal / possibleCheckins) * 100)
    : 0;
  const selectedDay =
    reportDays.find((day) => day.key === selectedReportDate) ??
    reportDays[reportDays.length - 1];

  if (!dashboard) {
    return (
      <main className="loading-screen">
        <div className="brand-mark"><Image src={assetUrl("/icon.svg?v=2")} width={36} height={36} alt="" unoptimized /></div>
        <p>Өдрөө бэлдэж байна...</p>
        {error && <p className="error-message">{error}</p>}
      </main>
    );
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="Daily Zen нүүр">
          <span className="brand-mark"><Image src={assetUrl("/icon.svg?v=2")} width={36} height={36} alt="" unoptimized /></span>
          <span>daily<span className="brand-light">zen</span></span>
        </Link>
        <nav className="main-nav" aria-label="Үндсэн цэс">
          <button
            className={activeTab === "today" ? "nav-link active" : "nav-link"}
            onClick={() => setActiveTab("today")}
          >
            Өнөөдөр
          </button>
          <button
            className={activeTab === "report" ? "nav-link active" : "nav-link"}
            onClick={() => setActiveTab("report")}
          >
            Тайлан
          </button>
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
          <button
            className="avatar-button"
            title="Аватар солих"
            onClick={() => chooseAvatar(dashboard.profile.avatar === "male" ? "female" : "male")}
            disabled={busy}
          >
            {dashboard.profile.avatar === "female" ? "👩🏻" : "👨🏻"}
          </button>
        </div>
      </header>

      {error && (
        <div className="toast-error" role="alert">
          {error}
          <button aria-label="Алдааг хаах" onClick={() => setError("")}><X size={15} /></button>
        </div>
      )}

      {activeTab === "today" ? (
        <>
          <section className="welcome-section">
            <div className="welcome-copy">
              <p className="eyebrow">{formatDate(new Date(`${today}T12:00:00`))}</p>
              <h1>Өнөөдрийг өөртөө зориул.</h1>
              <p className="welcome-subtitle">Жижиг алхам бүр чинь чухал шүү.</p>
            </div>
            <div className="welcome-art" aria-hidden="true">
              <div className="sun-shape" />
              <span className="art-sparkle sparkle-one">✳</span>
              <span className="art-sparkle sparkle-two">✦</span>
              <svg className="art-enso" viewBox="0 0 128 128">
                <path d="M92 34a43 43 0 1 0 4 34" fill="none" stroke="#88799d" strokeLinecap="round" strokeWidth="8" />
                <circle cx="63" cy="64" r="4" fill="#b99b74" />
              </svg>
            </div>
          </section>

          <section className="summary-grid" aria-label="Өдрийн явц">
            <article className="summary-card progress-card">
              <div className="summary-icon plum"><Sparkles size={19} /></div>
              <div>
                <p className="summary-label">Өдрийн явц</p>
                <p className="summary-value">{completedCount}<span> / {routineCount}</span></p>
              </div>
              <div className="progress-ring" style={{ "--progress": `${progress}%` } as React.CSSProperties}>
                <span>{progress}%</span>
              </div>
            </article>
            <article className="summary-card">
              <div className="summary-icon peach"><ClipboardList size={19} /></div>
              <div>
                <p className="summary-label">Үлдсэн зүйл</p>
                <p className="summary-value">{remainingCount}<span> зүйл</span></p>
              </div>
              <p className="summary-note">{remainingCount ? "Аажуухан л хий" : "Бүгдийг амжууллаа!"}</p>
            </article>
          </section>

          {remainingCount > 0 && (
            <div className="gentle-reminder" role="status">
              <span className="reminder-flower">✿</span>
              <p><strong>Зөөлөн сануулга</strong><br />Өнөөдрийн зүйлс чинь энд хүлээж байна. Өөртөө цаг гаргаарай.</p>
              <ChevronDown size={18} />
            </div>
          )}

          <section className="routine-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">ӨДӨР ТУТМЫН</p>
                <h2>Миний жагсаалт</h2>
              </div>
              <button className="add-button" onClick={() => setModalOpen(true)}>
                <Plus size={17} /> Шинээр нэмэх
              </button>
            </div>
            <div className="routine-list">
              {dashboard.routines.map((routine) => {
                const isDone = completedIds.has(routine.id);
                return (
                  <article className={isDone ? "routine-item is-done" : "routine-item"} key={routine.id}>
                    <button
                      className="check-button"
                      aria-label={isDone ? `${routine.title} тэмдэглэгээг цуцлах` : `${routine.title} хийсэн гэж тэмдэглэх`}
                      onClick={() => toggleRoutine(routine)}
                    >
                      {isDone ? <Check size={17} strokeWidth={2.5} /> : <Circle size={21} strokeWidth={1.5} />}
                    </button>
                    <div className="routine-copy">
                      <p className="routine-title">{routine.title}</p>
                      <span className={routine.kind === "habit" ? "type-tag habit-tag" : "type-tag task-tag"}>
                        {routine.kind === "habit" ? "ЗУРШИЛ" : "АЖИЛ"}
                      </span>
                    </div>
                    <button
                      className="delete-button"
                      aria-label={`${routine.title} устгах`}
                      onClick={() => deleteRoutine(routine)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </article>
                );
              })}
              {dashboard.routines.length === 0 && (
                <div className="empty-list">
                  <p>Жагсаалт одоогоор хоосон байна.</p>
                  <button className="text-button" onClick={() => setModalOpen(true)}>Эхний зүйлээ нэмэх</button>
                </div>
              )}
            </div>
          </section>
          <footer className="soft-footer"><span>✦</span> Төгс байх албагүй. Өдөр бүр эргэж ирэхэд л болно.</footer>
        </>
      ) : (
        <section className="report-page">
          <p className="eyebrow">ӨӨРИЙН АХИЦАА ХАР</p>
          <h1>Чиний тайван ахиц.</h1>
          <p className="welcome-subtitle">
            {reportPeriod === "week"
              ? "Сүүлийн 7 хоногийн ахиц."
              : `${selectedReportMonth.slice(0, 4)} оны ${Number(selectedReportMonth.slice(5, 7))}-р сарын ахиц.`}
          </p>
          <div className="report-card">
            <div className="report-heading">
              <div>
                <p className="summary-label">
                  {reportPeriod === "week" ? "7 хоногийн биелэлт" : "Сарын биелэлт"}
                </p>
                <p className="report-score">{reportPercent}<span>%</span></p>
              </div>
              <div className="report-heading-actions">
                <div className="report-period-toggle" aria-label="Тайлангийн хугацаа">
                  <button
                    className={reportPeriod === "week" ? "selected" : ""}
                    aria-pressed={reportPeriod === "week"}
                    onClick={() => setReportPeriod("week")}
                  >
                    7 хоног
                  </button>
                  <button
                    className={reportPeriod === "month" ? "selected" : ""}
                    aria-pressed={reportPeriod === "month"}
                    onClick={() => setReportPeriod("month")}
                  >
                    Сар
                  </button>
                </div>
                <div className="report-completed"><CheckCheck size={18} /> {reportTotal} зүйл биелүүлсэн</div>
              </div>
            </div>
            {reportPeriod === "month" && (
              <div className="report-date-picker">
                <label>
                  <span>Он</span>
                  <select
                    aria-label="Тайлангийн он"
                    value={selectedReportMonth.slice(0, 4)}
                    onChange={(event) => {
                      const year = event.target.value;
                      const month = selectedReportMonth.slice(5, 7);
                      const currentMonth = today.slice(5, 7);
                      const nextMonth =
                        year === today.slice(0, 4) && Number(month) > Number(currentMonth)
                          ? currentMonth
                          : month;
                      setSelectedReportMonth(`${year}-${nextMonth}`);
                    }}
                  >
                    {reportYears.map((year) => <option key={year} value={year}>{year}</option>)}
                  </select>
                </label>
                <label>
                  <span>Сар</span>
                  <select
                    aria-label="Тайлангийн сар"
                    value={selectedReportMonth.slice(5, 7)}
                    onChange={(event) =>
                      setSelectedReportMonth(
                        `${selectedReportMonth.slice(0, 4)}-${event.target.value}`,
                      )
                    }
                  >
                    {monthLabels.map((label, index) => {
                      const month = String(index + 1).padStart(2, "0");
                      const isFutureMonth =
                        selectedReportMonth.slice(0, 4) === today.slice(0, 4) &&
                        Number(month) > Number(today.slice(5, 7));
                      return <option key={month} value={month} disabled={isFutureMonth}>{label}</option>;
                    })}
                  </select>
                </label>
              </div>
            )}
            <div
              className={reportPeriod === "month" ? "week-chart month-chart" : "week-chart"}
              aria-label={
                reportPeriod === "week"
                  ? "Өдөр тус бүрийн биелэлт"
                  : `${selectedReportMonth.slice(0, 4)} оны ${Number(selectedReportMonth.slice(5, 7))}-р сарын өдөр тус бүрийн биелэлт`
              }
            >
              {reportDays.map((day) => (
                <button
                  className={`chart-column${selectedDay?.key === day.key ? " selected" : ""}`}
                  key={day.key}
                  aria-label={`${formatDate(new Date(`${day.key}T12:00:00`))}: ${day.count} / ${day.total} зүйл`}
                  aria-pressed={selectedDay?.key === day.key}
                  onClick={() => setSelectedReportDate(day.key)}
                >
                  <span className="chart-count">{day.count || ""}</span>
                  <div className="chart-track">
                    <div
                      className={day.isToday ? "chart-bar today-bar" : "chart-bar"}
                      style={{ height: `${Math.max(day.ratio * 100, day.count ? 12 : 4)}%` }}
                    />
                  </div>
                  <span className={day.isToday ? "chart-label current-day" : "chart-label"}>
                    {day.label}<small>{day.date}</small>
                  </span>
                </button>
              ))}
            </div>
            {selectedDay && (
              <section className="selected-day-detail" aria-live="polite">
                <div className="selected-day-heading">
                  <div>
                    <p className="summary-label">СОНГОСОН ӨДӨР</p>
                    <h2>{formatDate(new Date(`${selectedDay.key}T12:00:00`))}</h2>
                  </div>
                  <span>{selectedDay.count} / {dashboard.routines.length} хийсэн</span>
                </div>
                {dashboard.routines.length ? (
                  <ul className="selected-day-list">
                    {dashboard.routines.map((routine) => {
                      const completed = dashboard.checkins.some(
                        (checkin) =>
                          checkin.routineId === routine.id &&
                          checkin.date === selectedDay.key &&
                          checkin.completed,
                      );
                      return (
                        <li key={routine.id} className={completed ? "completed" : ""}>
                          {completed ? <Check size={16} /> : <Circle size={16} />}
                          <span>{routine.title}</span>
                          <strong>{completed ? "Хийсэн" : "Хийгээгүй"}</strong>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="selected-day-empty">Энэ өдөр бүртгэсэн зүйл алга.</p>
                )}
              </section>
            )}
          </div>
          <div className="report-summary">
            <div className="report-stat"><span className="stat-dot accent-dot" /><span>Нийт биелүүлсэн</span><strong>{reportTotal}</strong></div>
            <div className="report-stat"><span className="stat-dot peach-dot" /><span>Өдөрт дунджаар</span><strong>{(reportTotal / (reportDays.length || 1)).toFixed(1)}</strong></div>
          </div>
        </section>
      )}

      {modalOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setModalOpen(false);
        }}>
          <form className="add-modal" onSubmit={addRoutine}>
            <div className="modal-heading">
              <div><p className="eyebrow">ӨӨРИЙНХӨӨ ХЭМНЭЛЭЭР</p><h2>Жагсаалтдаа нэмэх</h2></div>
              <button type="button" className="close-button" aria-label="Хаах" onClick={() => setModalOpen(false)}><X size={19} /></button>
            </div>
            <label className="field-label" htmlFor="routine-title">Нэр</label>
            <input id="routine-title" name="title" placeholder="Жишээ нь: 15 минут алхах" maxLength={80} autoFocus required />
            <label className="field-label" htmlFor="routine-kind">Төрөл</label>
            <select id="routine-kind" name="kind" defaultValue="habit">
              <option value="habit">Өдөр тутмын зуршил</option>
              <option value="task">Өдрийн ажил</option>
            </select>
            <button className="submit-button" type="submit" disabled={busy}><Plus size={17} /> Нэмэх</button>
          </form>
        </div>
      )}

      {!dashboard.profile.avatar && (
        <div className="modal-backdrop onboarding-backdrop">
          <section className="onboarding-card" aria-labelledby="welcome-title">
            <div className="onboarding-icon"><Image src={assetUrl("/icon.svg?v=2")} width={50} height={50} alt="" unoptimized /></div>
            <p className="eyebrow">ТАВТАЙ МОРИЛ</p>
            <h2 id="welcome-title">Эхлээд өөрийгөө сонгоё.</h2>
            <p>Чамд тохирсон Daily Zen-ийг бэлдье.</p>
            <div className="avatar-choices">
              <button disabled={busy} onClick={() => chooseAvatar("female")}><span>👩🏻</span><strong>Эмэгтэй</strong></button>
              <button disabled={busy} onClick={() => chooseAvatar("male")}><span>👨🏻</span><strong>Эрэгтэй</strong></button>
            </div>
            <span className="privacy-note">Сонголтоо дараа нь сольж болно.</span>
          </section>
        </div>
      )}
    </main>
  );
}
