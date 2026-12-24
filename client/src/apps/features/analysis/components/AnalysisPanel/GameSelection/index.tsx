import React, { useState } from "react";

import { GameSourceType } from "@/components/chess/GameSelector/GameSource";
import useGameSelector from "@/hooks/useGameSelector";
import useAnalysisProgressStore from "@analysis/stores/AnalysisProgressStore";
import GameSelector from "@/components/chess/GameSelector";
import LogMessage from "@/components/common/LogMessage";

import useImportGame from "@analysis/hooks/useImportGame";
import useEvaluateGame from "@analysis/hooks/useEvaluateGame";
import AnalyzeButton from "../../AnalyzeButton";
import * as styles from "./GameSelection.module.css";

function GameSelection() {
    const { setSelectedGame, selectedGame, savedGameSource } = useGameSelector();

    const setEvaluationController = useAnalysisProgressStore(
        state => state.setEvaluationController
    );

    const [ gameSource, setGameSource ] = useState<GameSourceType>(
        savedGameSource.key
    );
    const [ statusMessage, setStatusMessage ] = useState<string>();
    const [ importError, setImportError ] = useState<string>();

    const importSelectedGame = useImportGame();
    const evaluateGame = useEvaluateGame();

    const analyzeButtonLabel = selectedGame && typeof selectedGame == "object"
        ? "analyzeSelectedGameButton"
        : gameSource == "CHESS_COM" || gameSource == "LICHESS"
            ? "analyzeLatestGameButton"
            : "analyzeGameButton";

    async function onAnalyzeClick() {
        try {
            var importedGame = await importSelectedGame(setStatusMessage);
        } catch (err) {
            return setImportError((err as Error).message);
        }

        const controller = await evaluateGame(importedGame);

        setEvaluationController(controller);
    }
    
    return <div className={styles.wrapper}>
        <GameSelector
            style={{ flex: "1 1 0", minHeight: 0 }}
            saveLocalStorage
            onGameSelect={setSelectedGame}
            onGameSourceChange={setGameSource}
        />

        <div className={styles.actionFooter}>
            {statusMessage && <i className={styles.statusMessage}>
                {statusMessage}
            </i>}

            {importError && <LogMessage>
                {importError}
            </LogMessage>}

            <AnalyzeButton
                labelKey={analyzeButtonLabel}
                onClick={onAnalyzeClick}
            />
        </div>
    </div>;
}

export default GameSelection;