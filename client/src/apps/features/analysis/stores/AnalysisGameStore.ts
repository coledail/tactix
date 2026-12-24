import { create } from "zustand";
import { cloneDeep } from "lodash-es";

import AnalyzedGame from "shared/types/game/AnalyzedGame";
import { defaultAnalyzedGame } from "shared/constants/utils";

interface AnalysisGameStore {
    analysisGame: AnalyzedGame;
    gameAnalysisOpen: boolean;

    setAnalysisGame: (game: AnalyzedGame) => void;
    setGameAnalysisOpen: (open: boolean) => void;
}

export const useAnalysisGameStore = create<AnalysisGameStore>(set => ({
    analysisGame: cloneDeep(defaultAnalyzedGame),

    gameAnalysisOpen: false,

    setAnalysisGame(game) {
        set({ analysisGame: game });
    },

    setGameAnalysisOpen(open) {
        set({ gameAnalysisOpen: open });
    }
}));

export default useAnalysisGameStore;