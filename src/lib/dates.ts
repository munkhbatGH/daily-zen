export function localDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatDate(date: Date) {
  const weekdays = [
    "Ням гараг",
    "Даваа гараг",
    "Мягмар гараг",
    "Лхагва гараг",
    "Пүрэв гараг",
    "Баасан гараг",
    "Бямба гараг",
  ];
  return `${weekdays[date.getDay()]}, ${date.getFullYear()} оны ${date.getMonth() + 1}-р сарын ${date.getDate()}`;
}
