import { CSSProperties } from "react";

import Game from "shared/types/game/Game";
import { GameSourceType } from "./GameSource";

interface GameSelectorProps {
    style?: CSSProperties;
    saveLocalStorage?: boolean;
    onGameSelect?: (game: Game | string | null, source: GameSourceType) => void;
    onGameSourceChange?: (source: GameSourceType) => void;
    onSubmit?: () => void;
}

export default GameSelectorProps;
