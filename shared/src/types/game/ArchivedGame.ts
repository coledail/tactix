import AnalyzedGame from "./AnalyzedGame";

export type ArchivedGameMetadata = (
    Omit<AnalyzedGame, "stateTree" | "pgn">
);

export type ArchivedGame = (
    ArchivedGameMetadata & {
        userId: string;
        gzippedStateTree: Buffer;
    }
);

export type GameArchive = Record<string, ArchivedGameMetadata>;