// Чистые правила домена: без React и хранилища.
// Растение: { id, name, every, history: string[] }

export function today(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function lastWatered(plant) {
  if (!plant.history || plant.history.length === 0) return null;
  return plant.history[0];
}

export function daysLeft(plant, now = today()) {
  const last = lastWatered(plant);
  if (!last) return 0;
  const passed = (Date.parse(now) - Date.parse(last)) / 86400000;
  return plant.every - passed;
}

export function statusText(left) {
  if (left < 0) return `Просрочено на ${-left} дн.`;
  if (left === 0) return 'Пора полить';
  return `Полить через ${left} дн.`;
}

export function addPlant(plants, name, every) {
  const clean = (name || '').trim();
  const days = Number(every);
  if (!clean) return { error: 'Введите название растения.' };
  if (plants.some((p) => p.name.toLowerCase() === clean.toLowerCase())) {
    return { error: 'Растение с таким названием уже есть.' };
  }
  if (!Number.isInteger(days) || days < 1 || days > 365) {
    return { error: 'Интервал — целое число от 1 до 365 дней.' };
  }
  const id = `${Date.now()}-${plants.length}`;
  return {
    plants: [...plants, { id, name: clean, every: days, history: [] }],
  };
}

export function updatePlant(plants, id, name, every) {
  const clean = (name || '').trim();
  const days = Number(every);
  if (!clean) return { error: 'Введите название растения.' };
  if (
    plants.some(
      (p) => p.id !== id && p.name.toLowerCase() === clean.toLowerCase()
    )
  ) {
    return { error: 'Растение с таким названием уже есть.' };
  }
  if (!Number.isInteger(days) || days < 1 || days > 365) {
    return { error: 'Интервал — целое число от 1 до 365 дней.' };
  }
  const next = plants.map((p) =>
    p.id === id ? { ...p, name: clean, every: days } : p
  );
  return { plants: next };
}

export function removePlant(plants, id) {
  return plants.filter((p) => p.id !== id);
}

export function water(plants, id, now = today()) {
  return plants.map((p) => {
    if (p.id !== id) return p;
    const history = p.history || [];
    if (history[0] === now) return p;
    return { ...p, history: [now, ...history] };
  });
}

export function migratePlant(raw) {
  if (raw.history && Array.isArray(raw.history)) {
    return {
      id: String(raw.id),
      name: String(raw.name),
      every: Number(raw.every) || 1,
      history: raw.history.filter(Boolean).map(String),
    };
  }
  const history = raw.watered ? [String(raw.watered)] : [];
  return {
    id: String(raw.id),
    name: String(raw.name),
    every: Number(raw.every) || 1,
    history,
  };
}

export function migratePlants(list) {
  if (!Array.isArray(list)) return [];
  return list.map(migratePlant);
}

export function filterAndSort(plants, filter = 'all', sort = 'urgency', now = today()) {
  let list = [...plants];
  if (filter === 'due') {
    list = list.filter((p) => daysLeft(p, now) <= 0);
  }
  if (sort === 'name') {
    list.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  } else {
    list.sort((a, b) => daysLeft(a, now) - daysLeft(b, now));
  }
  return list;
}