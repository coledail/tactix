import { useTranslation } from "react-i18next";

import AnalyzedGame from "shared/types/game/AnalyzedGame";
import { GameSource } from "@/components/chess/GameSelector/GameSource";
import useGameSelector, { SelectedGame } from "@/hooks/useGameSelector";
import useAnalysisGameStore from "@analysis/stores/AnalysisGameStore";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import parseStateTree from "shared/lib/stateTree/parse";
import parsePgn from "@/lib/games/pgn";
import parseFenString from "@/lib/games/fen";

const messages = {
    noGameSelected: "gameSelector.errors.noGameSelected",
    invalidGame: "gameSelector.errors.invalidGame"
};

function useImportGame() {
    const { t } = useTranslation("analysis");

    const {
        selectedGame,
        savedGameSource
    } = useGameSelector();

    const {
        setAnalysisGame,
        setGameAnalysisOpen
    } = useAnalysisGameStore();

    const { setCurrentStateTreeNode } = useAnalysisBoardStore();

    function convertSelectedGame(selectedGame: SelectedGame) {
        if (typeof selectedGame == "string") {
            if (selectedGame.length == 0) return null;

            try {
                if (savedGameSource.key == GameSource.PGN.key) {
                    return parsePgn(selectedGame);
                } else if (savedGameSource.key == GameSource.FEN.key) {
                    return parseFenString(selectedGame);
                }
            } catch {
                throw new Error(t(messages.invalidGame));
            }
        } else {
            return selectedGame;
        }

        return null;
    }

    async function importSelectedGame() {
        const importedGame = convertSelectedGame(selectedGame);
        if (!importedGame) throw new Error(t(messages.noGameSelected));

        // Set analysis game to the selected one
        const analysisGame: AnalyzedGame = {
            ...importedGame,
            stateTree: parseStateTree(importedGame)
        };

        useAnalysisGameStore.getState().setArchiveId(undefined);
        useAnalysisGameStore.getState().setAnalysisSettings(undefined);
        setAnalysisGame(analysisGame);
        setCurrentStateTreeNode(analysisGame.stateTree);
        setGameAnalysisOpen(true);

        return analysisGame;
    }

    return importSelectedGame;
}

export default useImportGame;