import type { Move, Square } from "chess.js";
import { Dispatch, SetStateAction } from "react";
import { create } from "zustand";

import { StateTreeNode } from "shared/types/game/position/StateTreeNode";
import type { Arrow } from "@analysis/components/Board/BoardProps";
import useAnalysisGameStore from "./AnalysisGameStore";

interface AnalysisBoardStore {
    practiceNode?: StateTreeNode;
    inspection?: {
        colors: Partial<Record<Square, string>>;
        target: Square;
        select: (square: Square) => void;
    };
    practiceMove?: (move: Move) => boolean | void;
    currentStateTreeNode: StateTreeNode;
    currentStateTreeNodeUpdate: number;
    boardFlipped: boolean;
    labArrows?: Arrow[];

    setCurrentStateTreeNode: Dispatch<SetStateAction<StateTreeNode>>;
    dispatchCurrentNodeUpdate: () => void;
    setBoardFlipped: (flipped: boolean) => void;
}

const useAnalysisBoardStore = create<AnalysisBoardStore>(set => ({
    currentStateTreeNode: (
        useAnalysisGameStore.getInitialState().analysisGame.stateTree
    ),
    currentStateTreeNodeUpdate: 0,
    boardFlipped: false,

    setCurrentStateTreeNode(node) {
        if (typeof node == "function") {
            return set(state => ({
                currentStateTreeNode: node(state.currentStateTreeNode)
            }));
        }
        
        set({ currentStateTreeNode: node });
    },

    dispatchCurrentNodeUpdate() {
        set(state => ({
            currentStateTreeNodeUpdate: state.currentStateTreeNodeUpdate + 1
        }));
    },

    setBoardFlipped(flipped) {
        set({ boardFlipped: flipped });
    }
}));

export default useAnalysisBoardStore;