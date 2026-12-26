import type Game from "shared/types/game/Game";
import type { GameSourceData } from "./GameSource";

interface GameSelectorProps {
    gameSource: GameSourceData;
    currentFieldInput: string;
    selectedServiceGame: Game | null;
    onSourceChange: (source: GameSourceData) => void;
    onInputChange: (value: string) => void;
    onGameSelect: (game: Game | null) => void;
    onSubmit: () => void;
}

export default GameSelectorProps;
