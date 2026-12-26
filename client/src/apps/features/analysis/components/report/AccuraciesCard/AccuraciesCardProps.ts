import type AnalyzedGame from "shared/types/game/AnalyzedGame";
import { GameAnalysis } from "shared/types/game/GameAnalysis";

interface AccuraciesCardProps {
    players: AnalyzedGame["players"];
    accuracies: {
        white: number;
        black: number;
    };
    estimatedRatings?: GameAnalysis["estimatedRatings"];
}

export default AccuraciesCardProps;