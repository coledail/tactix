import { StatusCodes } from "http-status-codes";

import { AnalyzedGame, SerializedAnalyzedGame } from "shared/types/game/AnalyzedGame";
import { GameArchive } from "shared/types/game/ArchivedGame";
import { deserializeNode, serializeNode } from "shared/types/game/position/StateTreeNode";
import APIResponse from "@/types/APIResponse";

export async function getArchivedGames(): APIResponse<{ games: GameArchive }> {
    const response = await fetch("/api/analysis/archive");

    if (!response.ok) return {
        status: response.status as StatusCodes
    };

    return {
        status: response.status as StatusCodes,
        games: await response.json() as GameArchive
    };
}

export async function getArchivedGame(
    gameId: string
): APIResponse<{ game: AnalyzedGame }> {
    const response = await fetch(`/api/public/archived-game?id=${gameId}`);

    if (!response.ok) return { status: response.status };

    const serializedGame: SerializedAnalyzedGame = await response.json();

    const game: AnalyzedGame = {
        ...serializedGame,
        stateTree: deserializeNode(serializedGame.stateTree)
    };

    return { status: response.status, game };
}

export async function archiveGame(
    game: AnalyzedGame,
    gameId?: string
): APIResponse<{ id: string }> {
    const url = gameId
        ? `/api/analysis/archive/add?id=${gameId}`
        : "/api/analysis/archive/add";

    const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            ...game,
            stateTree: serializeNode(game.stateTree)
        })
    });

    if (!response.ok) {
        return { status: response.status as StatusCodes };
    }

    return {
        status: response.status as StatusCodes,
        id: await response.text()
    };
}

export async function deleteArchivedGames(
    gameIds: string[]
): APIResponse {
    const response = await fetch("/api/analysis/archive/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(gameIds)
    });

    return { status: response.status as StatusCodes };
}