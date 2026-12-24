import type Game from "shared/types/game/Game";

export function getVisibleGameSelection(games: Game[] | undefined, selectedGame: Game | null) {
    if (!games?.length) return null;

    return games.find(game => game.pgn === selectedGame?.pgn) ?? games[0];
}
