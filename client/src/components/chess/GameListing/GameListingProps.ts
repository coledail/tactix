import { CSSProperties } from "react";

import GameListingMetadata from "./GameListingMetadata";

interface GameListingProps<T extends GameListingMetadata> {
    className?: string;
    style?: CSSProperties;
    game: T;
    compact?: boolean;
    action?: "copy" | "open";
    selected?: boolean;
    onClick?: (game: T) => void;
    onSelect?: (selected: boolean, game: T) => void;
}

export default GameListingProps;