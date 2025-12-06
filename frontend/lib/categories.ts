export function getCategories(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem("todo_categories");
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveCategories(list: string[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem("todo_categories", JSON.stringify(list));
  } catch {}
}

export function addCategory(cat: string) {
  if (!cat) return;
  const normalized = cat.trim();
  if (!normalized) return;
  const current = getCategories();
  if (!current.includes(normalized)) {
    current.push(normalized);
    saveCategories(current);
  }
}

export function removeCategory(cat: string) {
  if (!cat) return;
  const current = getCategories();
  const next = current.filter((c) => c !== cat);
  saveCategories(next);
}

export function clearCategories() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("todo_categories");
}