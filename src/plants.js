// Чистые правила: без React и хранилища, поэтому проверяются в Node.
export function today(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// Через сколько дней поливать: 0 — сегодня, меньше 0 — просрочено.
export function daysLeft(plant, now) {
  if (!plant.watered) return 0;
  const passed = (Date.parse(now) - Date.parse(plant.watered)) / 86400000;
  return plant.every - passed;
}

export function addPlant(plants, name, every) {
  const clean = name.trim();
  const days = Number(every);
  if (!clean) return { error: 'Введите название растения.' };
  if (plants.some((p) => p.name.toLowerCase() === clean.toLowerCase()))
    return { error: 'Растение с таким названием уже есть.' };
  if (!Number.isInteger(days) || days < 1 || days > 365)
    return { error: 'Интервал — целое число от 1 до 365 дней.' };
  const id = `${Date.now()}-${plants.length}`;
  return { plants: [...plants, { id, name: clean, every: days, watered: null }] };
}

export const water = (plants, id, now) =>
  plants.map((p) => (p.id === id ? { ...p, watered: now } : p));
