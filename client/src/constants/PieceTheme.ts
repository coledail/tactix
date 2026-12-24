export const pieceThemes = ["standard", "merida"] as const;
export type PieceTheme = typeof pieceThemes[number];
export const defaultPieceTheme: PieceTheme = "standard";

export function normalizePieceTheme(value: unknown): PieceTheme {
    // Older versions persisted an empty string rather than a selected theme.
    if (value == null || value === "") return defaultPieceTheme;
    return value === "merida" ? "merida" : "standard";
}
