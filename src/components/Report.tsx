"use client";

import { Check, CheckCheck, Circle } from "lucide-react";
import { useMemo, useState } from "react";
import { formatDate, localDate } from "@/lib/dates";
import type { Dashboard } from "@/lib/indexed-db";

type Props = {
  dashboard: Dashboard;
  today: string;
};

type ReportDay = {
  key: string;
  label: string;
  date: number;
  count: number;
  total: number;
  ratio: number;
  isToday: boolean;
};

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

export default function Report({ dashboard, today }: Props) {
  const [period, setPeriod] = useState<"week" | "month">("week");
  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedMonth, setSelectedMonth] = useState(today.slice(0, 7));

  const week = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const date = new Date(`${today}T12:00:00`);
        date.setDate(date.getDate() - 6 + index);
        const key = localDate(date);
        const count = dashboard.checkins.filter(
          (item) => item.date === key && item.completed,
        ).length;
        const total = dashboard.routines.length;
        return {
          key,
          label: dayLabels[date.getDay()],
          date: date.getDate(),
          count,
          total,
          ratio: total ? count / total : 0,
          isToday: key === today,
        };
      }),
    [dashboard, today],
  );

  const month = useMemo(() => {
    if (!selectedMonth) return [];
    const [year, monthNumber] = selectedMonth.split("-").map(Number);
    if (!year || !monthNumber) return [];
    const currentDate = new Date(`${today}T12:00:00`);
    const daysInMonth =
      selectedMonth === today.slice(0, 7)
        ? currentDate.getDate()
        : new Date(year, monthNumber, 0).getDate();
    return Array.from({ length: daysInMonth }, (_, index) => {
      const date = new Date(year, monthNumber - 1, index + 1, 12);
      const key = localDate(date);
      const count = dashboard.checkins.filter(
        (item) => item.date === key && item.completed,
      ).length;
      const total = dashboard.routines.length;
      return {
        key,
        label: dayLabels[date.getDay()],
        date: date.getDate(),
        count,
        total,
        ratio: total ? count / total : 0,
        isToday: key === today,
      };
    });
  }, [dashboard, selectedMonth, today]);

  const reportYears = useMemo(() => {
    const currentYear = Number(today.slice(0, 4));
    const recordedYears = dashboard.checkins
      .map((checkin) => Number(checkin.date.slice(0, 4)))
      .filter((year) => Number.isInteger(year) && year <= currentYear);
    const earliestYear = Math.min(currentYear - 4, ...recordedYears);
    return Array.from(
      { length: currentYear - earliestYear + 1 },
      (_, index) => String(currentYear - index),
    );
  }, [dashboard, today]);

  const reportDays: ReportDay[] = period === "week" ? week : month;
  const reportTotal = reportDays.reduce((sum, day) => sum + day.count, 0);
  const possibleCheckins = dashboard.routines.length * reportDays.length;
  const reportPercent = possibleCheckins
    ? Math.round((reportTotal / possibleCheckins) * 100)
    : 0;
  const selectedDay =
    reportDays.find((day) => day.key === selectedDate) ??
    reportDays[reportDays.length - 1];

  return (
    <section className="report-page">
      <p className="eyebrow">ӨӨРИЙН АХИЦАА ХАР</p>
      <h1>Чиний тайван ахиц.</h1>
      <p className="welcome-subtitle">
        {period === "week"
          ? "Сүүлийн 7 хоногийн ахиц."
          : `${selectedMonth.slice(0, 4)} оны ${Number(selectedMonth.slice(5, 7))}-р сарын ахиц.`}
      </p>
      <div className="report-card">
        <div className="report-heading">
          <div>
            <p className="summary-label">
              {period === "week" ? "7 хоногийн биелэлт" : "Сарын биелэлт"}
            </p>
            <p className="report-score">{reportPercent}<span>%</span></p>
          </div>
          <div className="report-heading-actions">
            <div className="report-period-toggle" aria-label="Тайлангийн хугацаа">
              <button
                className={period === "week" ? "selected" : ""}
                aria-pressed={period === "week"}
                onClick={() => setPeriod("week")}
              >
                7 хоног
              </button>
              <button
                className={period === "month" ? "selected" : ""}
                aria-pressed={period === "month"}
                onClick={() => setPeriod("month")}
              >
                Сар
              </button>
            </div>
            <div className="report-completed">
              <CheckCheck size={18} /> {reportTotal} зүйл биелүүлсэн
            </div>
          </div>
        </div>
        {period === "month" && (
          <div className="report-date-picker">
            <label>
              <span>Он</span>
              <select
                aria-label="Тайлангийн он"
                value={selectedMonth.slice(0, 4)}
                onChange={(event) => {
                  const year = event.target.value;
                  const month = selectedMonth.slice(5, 7);
                  const currentMonth = today.slice(5, 7);
                  const nextMonth =
                    year === today.slice(0, 4) &&
                    Number(month) > Number(currentMonth)
                      ? currentMonth
                      : month;
                  setSelectedMonth(`${year}-${nextMonth}`);
                }}
              >
                {reportYears.map((year) => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Сар</span>
              <select
                aria-label="Тайлангийн сар"
                value={selectedMonth.slice(5, 7)}
                onChange={(event) =>
                  setSelectedMonth(
                    `${selectedMonth.slice(0, 4)}-${event.target.value}`,
                  )
                }
              >
                {monthLabels.map((label, index) => {
                  const value = String(index + 1).padStart(2, "0");
                  const isFutureMonth =
                    selectedMonth.slice(0, 4) === today.slice(0, 4) &&
                    Number(value) > Number(today.slice(5, 7));
                  return (
                    <option key={value} value={value} disabled={isFutureMonth}>
                      {label}
                    </option>
                  );
                })}
              </select>
            </label>
          </div>
        )}
        <div
          className={period === "month" ? "week-chart month-chart" : "week-chart"}
          aria-label={
            period === "week"
              ? "Өдөр тус бүрийн биелэлт"
              : `${selectedMonth.slice(0, 4)} оны ${Number(selectedMonth.slice(5, 7))}-р сарын өдөр тус бүрийн биелэлт`
          }
        >
          {reportDays.map((day) => (
            <button
              className={`chart-column${selectedDay?.key === day.key ? " selected" : ""}`}
              key={day.key}
              aria-label={`${formatDate(new Date(`${day.key}T12:00:00`))}: ${day.count} / ${day.total} зүйл`}
              aria-pressed={selectedDay?.key === day.key}
              onClick={() => setSelectedDate(day.key)}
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
        <div className="report-stat">
          <span className="stat-dot accent-dot" />
          <span>Нийт биелүүлсэн</span>
          <strong>{reportTotal}</strong>
        </div>
        <div className="report-stat">
          <span className="stat-dot peach-dot" />
          <span>Өдөрт дунджаар</span>
          <strong>{(reportTotal / (reportDays.length || 1)).toFixed(1)}</strong>
        </div>
      </div>
    </section>
  );
}
