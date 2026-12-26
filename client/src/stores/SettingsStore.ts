import { create } from "zustand";
import { produce } from "immer";
import { cloneDeep, merge, omit } from "lodash-es";
import z from "zod";

import EngineVersion from "shared/constants/EngineVersion";
import EngineArrowType from "@analysis/constants/EngineArrowType";
import LocalStorageKey from "@/constants/LocalStorageKey";
import { defaultPieceTheme, normalizePieceTheme, pieceThemes } from "@/constants/PieceTheme";
import { tactixBoardColours } from "@/constants/TactixBoard";

const engineDefaultsVersion = 2;
const localEngine = z.enum([
    EngineVersion.STOCKFISH_19_LITE,
    EngineVersion.STOCKFISH_19,
    EngineVersion.STOCKFISH_17_LITE
]);

const settingsSchema = z.object({
    analysis: z.object({
        engine: z.object({
            enabled: z.boolean(),
            version: localEngine,
            depth: z.number().min(10).max(99),
            timeLimitEnabled: z.boolean(),
            timeLimit: z.number().min(0.01),
            lines: z.number().min(1).max(5),
            threads: z.number().min(1).max(64),
            workers: z.number().int().min(1).nullable(),
            suggestionArrows: z.enum(EngineArrowType)
        }),
        classifications: z.object({
            hide: z.boolean(),
            included: z.object({
                brilliant: z.boolean(),
                critical: z.boolean(),
                tricky: z.boolean(),
                theory: z.boolean()
            })
        })
    }),
    themes: z.object({
        board: z.object({
            darkSquareColour: z.string().regex(/^#.{6}$/),
            lightSquareColour: z.string().regex(/^#.{6}$/)
        }),
        sound: z.enum(["tactix", "lichess"]),
        piece: z.enum(pieceThemes)
    }),
    bugReportingMode: z.boolean()
});

type Settings = z.infer<typeof settingsSchema>;
type SettingsReducer = (settings: Settings) => Settings;

export const defaultSettings: Settings = {
    analysis: {
        engine: {
            enabled: true,
            version: EngineVersion.STOCKFISH_19_LITE,
            depth: 16,
            lines: 2,
            timeLimitEnabled: false,
            timeLimit: 1,
            threads: 4,
            workers: null,
            suggestionArrows: EngineArrowType.TOP_CONTINUATION
        },
        classifications: {
            hide: false,
            included: {
                brilliant: true,
                critical: true,
                tricky: true,
                theory: true
            }
        }
    },
    themes: {
        board: {
            darkSquareColour: "#b58863",
            lightSquareColour: "#f0d9b5"
        },
        sound: "tactix",
        piece: defaultPieceTheme
    },
    bugReportingMode: false
};

function fetchSettings() {
    const value = localStorage.getItem(LocalStorageKey.SETTINGS);

    const defaultSettingsCopy = cloneDeep(defaultSettings);

    if (value == null) return defaultSettingsCopy;

    try {
        const stored = JSON.parse(value);
        const merged = merge(defaultSettingsCopy, omit(stored, "engineDefaultsVersion"));
        merged.themes.piece = normalizePieceTheme(stored.themes?.piece);
        if (merged.themes.sound !== "lichess") merged.themes.sound = "tactix";

        // Migrate previous Tactix palettes without changing custom saved boards.
        const board = merged.themes.board;
        if (typeof board?.lightSquareColour === "string"
            && typeof board.darkSquareColour === "string"
            && (
                (board.lightSquareColour.toLowerCase() === "#fdc57e"
                    && board.darkSquareColour.toLowerCase() === "#1c4286")
                || (board.lightSquareColour.toLowerCase() === "#3c4246"
                    && board.darkSquareColour.toLowerCase() === "#1b1e20")
            )) {
            merged.themes.board = { ...tactixBoardColours };
        }
        const engine = merged.analysis.engine;
        // Null means automatic. Old thread preferences are not worker overrides.
        const workers = settingsSchema.shape.analysis.shape.engine.shape.workers.safeParse(engine.workers);
        engine.workers = workers.success ? workers.data : null;

        // The store persisted the old default even when only an unrelated option changed.
        const previous = stored.engineDefaultsVersion ?? 0;
        if (previous === 0 && engine.suggestionArrows === EngineArrowType.DISABLED)
            engine.suggestionArrows = EngineArrowType.TOP_CONTINUATION;
        if (previous === 0 || (previous === 1 && engine.version === EngineVersion.STOCKFISH_19)
            || !localEngine.safeParse(engine.version).success) {
            engine.version = defaultSettings.analysis.engine.version;
        }
        return { ...merged, analysis: omit(merged.analysis, "simpleNotation") };
    } catch {
        return defaultSettingsCopy;
    }
}

interface SettingsStore {
    settings: Settings;
    setSettings: (updater: SettingsReducer) => void;
}

const useSettingsStore = create<SettingsStore>((set, get) => ({
    settings: fetchSettings(),

    setSettings(updater) {
        const newSettings = produce(get().settings, updater);

        set({ settings: newSettings });

        localStorage.setItem(
            LocalStorageKey.SETTINGS,
            JSON.stringify({ ...newSettings, engineDefaultsVersion })
        );
    }
}));

export default useSettingsStore;
