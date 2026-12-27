import { StatusCodes } from "http-status-codes";

import type Game from "shared/types/game/Game";
import { GameResult } from "shared/constants/game/GameResult";
import { PieceColour, flipPieceColour } from "shared/constants/PieceColour";
import TimeControl from "shared/constants/game/TimeControl";
import Variant from "shared/constants/game/Variant";
import { STARTING_FEN } from "shared/constants/utils";
import type APIResponse from "@/types/APIResponse";

// Map from lichess winner colours to ours
const winnerColourCodes: Record<string, PieceColour | undefined> = {
    white: PieceColour.WHITE,
    black: PieceColour.BLACK
};

// Map from lichess time controls to ours
const timeControlCodes: Record<string, TimeControl | undefined> = {
    ultraBullet: TimeControl.BULLET,
    bullet: TimeControl.BULLET,
    blitz: TimeControl.BLITZ,
    rapid: TimeControl.RAPID,
    classical: TimeControl.CLASSICAL,
    correspondence: TimeControl.CORRESPONDENCE
};

// Map from lichess variants to ours
const variantCodes: Record<string, Variant | undefined> = {
    standard: Variant.STANDARD,
    chess960: Variant.CHESS960
};

export interface LichessGameCursor {
    until: number;
    seenIds: string[];
}

async function getLichessGames(
    username: string,
    month: number,
    year: number,
    pageSize: number,
    cursor?: LichessGameCursor,
    signal?: AbortSignal
): APIResponse<{ games: Game[]; nextCursor: LichessGameCursor }> {
    const monthStart = Date.UTC(year, month - 1, 1);
    const monthEnd = Date.UTC(year, month, 1);
    const until = cursor?.until ?? monthEnd;
    const seenIds = new Set(cursor?.seenIds);

    const gamesResponse = await fetch(
        `https://lichess.org/api/games/user/${username}`
        + `?since=${monthStart}`
        + `&until=${until}`
        + `&max=${pageSize + 1 + seenIds.size}`
        + "&pgnInJson=true&clocks=true",
        { headers: { Accept: "application/x-ndjson" }, signal }
    );

    if (!gamesResponse.ok) return { status: gamesResponse.status };

    // Games are received in ND-JSON format
    // Last empty line is filtered out and JSON strings are parsed
    const undelimitedGames = await gamesResponse.text();
    const games = undelimitedGames
        .split("\n")
        .filter(game => game.length > 0)
        .map(game => JSON.parse(game))
        .filter(game => !seenIds.has(game.id));

    const page = games.slice(0, pageSize);
    let nextCursor: LichessGameCursor | undefined;
    if (games.length > pageSize) {
        // Lichess sorts and filters by creation time and treats `until` as exclusive.
        const lastCreatedAt = page[page.length - 1].createdAt;
        nextCursor = { until: lastCreatedAt, seenIds: [] };
        if (games[pageSize].createdAt === lastCreatedAt) {
            // Include this timestamp again when it straddles two pages.
            nextCursor.until++;
            nextCursor.seenIds = [
                ...(cursor?.until === nextCursor.until ? seenIds : []),
                ...page.filter(game => game.createdAt === lastCreatedAt).map(game => game.id)
            ];
        }
    }

    const parsedGames = page.map(game => {
        const results = {
            [PieceColour.WHITE]: GameResult.DRAW,
            [PieceColour.BLACK]: GameResult.DRAW
        };

        // If there's a winner, set result to LOSE for opposite colour
        const winner = winnerColourCodes[game.winner];
        if (winner) {
            results[winner] = GameResult.WIN;
            results[flipPieceColour(winner)] = GameResult.LOSE;
        }

        const whiteUsername = game.players.white.aiLevel
            ? `AI Level ${game.players.white.aiLevel}`
            : game.players.white.user?.name;

        const blackUsername = game.players.black.aiLevel
            ? `AI Level ${game.players.black.aiLevel}`
            : game.players.black.user?.name;

        return {
            pgn: game.pgn,
            initialPosition: game.initialFen || STARTING_FEN,
            timeControl: (
                timeControlCodes[game.speed]
                || TimeControl.CORRESPONDENCE
            ),
            variant: variantCodes[game.variant] || Variant.STANDARD,
            players: {
                white: {
                    username: whiteUsername,
                    rating: game.players.white.rating,
                    title: game.players.white.user?.title,
                    result: results[PieceColour.WHITE]
                },
                black: {
                    username: blackUsername,
                    rating: game.players.black.rating,
                    title: game.players.black.user?.title,
                    result: results[PieceColour.BLACK]
                }
            },
            date: new Date(game.lastMoveAt).toISOString()
        } as Game;
    });

    return {
        status: StatusCodes.OK,
        games: parsedGames,
        nextCursor
    };
}

export default getLichessGames;
