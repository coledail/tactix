import { useTranslation } from "react-i18next";
import type Game from "shared/types/game/Game";
import type AnalyzedGame from "shared/types/game/AnalyzedGame";
import type { GameSourceType } from "@/components/chess/GameSelector/GameSource";
import useAnalysisGameStore from "@analysis/stores/AnalysisGameStore";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import parseStateTree from "shared/lib/stateTree/parse";
import parsePgn from "@/lib/games/pgn";
import parseFenString from "@/lib/games/fen";

function useImportGame() {
    const { t } = useTranslation("analysis");

    return (selection: Game | string, source: GameSourceType) => {
        let game: AnalyzedGame;
        try {
            const imported = typeof selection !== "string" ? selection
                : source === "FEN" ? parseFenString(selection) : parsePgn(selection);
            game = { ...imported, stateTree: parseStateTree(imported) };
        } catch {
            throw new Error(t("gameSelector.errors.invalidGame"));
        }

        useAnalysisGameStore.setState({
            archiveId: undefined,
            analysisSettings: undefined,
            analysisGame: game,
            gameAnalysisOpen: true
        });
        useAnalysisBoardStore.getState().setCurrentStateTreeNode(game.stateTree);
        return game;
    };
}

export default useImportGame;
