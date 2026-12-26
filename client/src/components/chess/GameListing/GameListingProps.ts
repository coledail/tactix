import type Game from "shared/types/game/Game";

interface GameListingProps {
    className?: string;
    game: Game;
    action?: "copy" | "open";
    selected?: boolean;
    onClick: (game: Game) => void;
}

export default GameListingProps;
