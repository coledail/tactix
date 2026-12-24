import Game from "shared/types/game/Game";
import { GameSourceData } from "@/components/chess/GameSelector/GameSource";

interface GameSearchMenuProps {
    username: string;
    gameSource: GameSourceData;
    selectedGame: Game | null;
    onGameSelect?: (game: Game) => void;
}

export default GameSearchMenuProps;