const storageKey = "tactix_lab_favorites";

export function readFavorites() {
    try {
        const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
        if (Array.isArray(saved)) return saved.filter((name): name is string => typeof name === "string");
    } catch {
        // Favorites still work for the current session without storage.
    }
    return [];
}

export function toggleFavorite(names: string[], name: string) {
    const next = names.includes(name) ? names.filter(item => item !== name) : [name, ...names];
    try {
        localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
        // Keep the selection in memory when the browser blocks writes.
    }
    return next;
}
