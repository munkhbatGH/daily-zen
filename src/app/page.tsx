"use client";

import {
  Check,
  ChevronDown,
  Circle,
  ClipboardList,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import Image from "next/image";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import AppHeader from "@/components/AppHeader";
import { formatDate, localDate } from "@/lib/dates";
import {
  addRoutine as addRoutineToStore,
  deleteRoutine as deleteRoutineFromStore,
  getDashboard,
  saveAvatar,
  saveCheckin,
} from "@/lib/indexed-db";
import type { Avatar, Dashboard, Kind, Routine } from "@/lib/indexed-db";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

function assetUrl(path: string) {
  return `${BASE_PATH}${path}`;
}

export default function Home() {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [today, setToday] = useState("");

  const loadDashboard = useCallback(async () => {
    setDashboard(await getDashboard());
  }, []);

  useEffect(() => {
    if (!today) {
      const currentDate = new Date();
      setToday(localDate(currentDate));
      return;
    }

    loadDashboard().catch((cause: unknown) =>
      setError(cause instanceof Error ? cause.message : "Алдаа гарлаа."),
    );
  }, [loadDashboard, today]);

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
      <AppHeader
        active="today"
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

    </main>
  );
}
