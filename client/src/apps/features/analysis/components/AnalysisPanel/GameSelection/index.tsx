import React, { useEffect, useState } from "react";

import useGameSelector from "@/hooks/useGameSelector";
import useAnalysisProgressStore from "@analysis/stores/AnalysisProgressStore";
import GameSelector from "@/components/chess/GameSelector";
import LogMessage from "@/components/common/LogMessage";

import useImportGame from "@analysis/hooks/useImportGame";
import useEvaluateGame from "@analysis/hooks/useEvaluateGame";
import AnalyzeButton from "../../AnalyzeButton";
import * as styles from "./GameSelection.module.css";

function GameSelection() {
    const { setSelectedGame, selectedGame } = useGameSelector();

    const setEvaluationController = useAnalysisProgressStore(
        state => state.setEvaluationController
    );

    const [ importError, setImportError ] = useState<string>();

    const importSelectedGame = useImportGame();
    const evaluateGame = useEvaluateGame();

    useEffect(() => setImportError(undefined), [selectedGame]);

    async function onAnalyzeClick() {
        if (!selectedGame) return;

        setImportError(undefined);
        try {
            var importedGame = await importSelectedGame();
        } catch (err) {
            return setImportError((err as Error).message);
        }

        const controller = await evaluateGame(importedGame);

        setEvaluationController(controller);
    }
    
    return <div className={styles.wrapper}>
        <GameSelector
            style={{ flex: "auto" }}
            saveLocalStorage
            onGameSelect={setSelectedGame}
            onSubmit={onAnalyzeClick}
        />

        <div className={styles.actionFooter}>
            {importError && <LogMessage>
                {importError}
            </LogMessage>}

            <AnalyzeButton
                labelKey="analyzeGameButton"
                disabled={!selectedGame}
                onClick={onAnalyzeClick}
            />
        </div>
    </div>;
}

export default GameSelection;
