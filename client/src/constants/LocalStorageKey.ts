enum LocalStorageKey {
    LAST_GAME_SELECTOR_SOURCE = "tactix_last_used_game_source",
    LAST_GAME_SELECTOR_INPUTS = "tactix_last_game_selector_inputs",
    SETTINGS = "tactix_settings",
    PREFERRED_LANGUAGE = "tactix_preferred_language"
}

// Preserve existing Tactix preferences from earlier versions.
for (const key of Object.values(LocalStorageKey)) {
    try {
        const previous = localStorage.getItem(key.replace("tactix_", "wintrchess_"));
        if (previous !== null && localStorage.getItem(key) === null)
            localStorage.setItem(key, previous);
    } catch {
        // Storage may be unavailable in private/restricted browsing.
    }
}
export default LocalStorageKey;