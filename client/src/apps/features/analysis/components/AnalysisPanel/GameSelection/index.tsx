import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { pgnCollection } from "./collection";
import { linkedPosition } from "@/lib/positionLink";
import type Game from "shared/types/game/Game";
import LocalStorageKey from "@/constants/LocalStorageKey";
import useAnalysisProgressStore from "@analysis/stores/AnalysisProgressStore";
import GameSelector from "@/components/chess/GameSelector";
import { GameSource, GameSelectorButton, getGameSource } from "@/components/chess/GameSelector/GameSource";
import LogMessage from "@/components/common/LogMessage";

import useImportGame from "@analysis/hooks/useImportGame";
import useEvaluateGame from "@analysis/hooks/useEvaluateGame";
import AnalyzeButton from "../../AnalyzeButton";
import * as styles from "./GameSelection.module.css";

function readSource() {
    try {
        return getGameSource(localStorage.getItem(LocalStorageKey.LAST_GAME_SELECTOR_SOURCE));
    } catch {
        return GameSource.PGN;
    }
}

function readInputs(): Record<string, string> {
    try {
        const saved = JSON.parse(localStorage.getItem(LocalStorageKey.LAST_GAME_SELECTOR_INPUTS) || "{}");
        const inputs: Record<string, string> = {};
        for (const key of Object.keys(GameSource)) {
            if (typeof saved?.[key] === "string") inputs[key] = saved[key];
        }
        return inputs;
    } catch {
        return {};
    }
}

function save(key: LocalStorageKey, value: string) {
    try {
        localStorage.setItem(key, value);
    } catch {
        // Selection still works when browser storage is unavailable or full.
    }
}

function GameSelection({ hidden }: { hidden: boolean }) {
    const [incoming, setIncoming] = useState(() => linkedPosition(location.hash));
    const [gameSource, setGameSource] = useState(() => incoming ? GameSource.FEN : readSource());
    const [inputs, setInputs] = useState(readInputs);
    const [serviceGame, setServiceGame] = useState<Game | null>(null);
    const [importError, setImportError] = useState<string>();
    const currentInput = gameSource.key === "FEN" && incoming ? incoming : inputs[gameSource.key] || "";

    useEffect(() => {
        function openLink() {
            const position = linkedPosition(location.hash);
            setIncoming(position);
            if (!position) return;
            setGameSource(GameSource.FEN);
            setImportError(undefined);
        }
        window.addEventListener("hashchange", openLink);
        return () => window.removeEventListener("hashchange", openLink);
    }, []);

    const { t } = useTranslation("analysis");
    const [gameIndex, setGameIndex] = useState(0);
    const games = useMemo(() => gameSource.key === "PGN" ? pgnCollection(currentInput) : [],
        [currentInput, gameSource]);
    const selectedGame = gameSource.selectorButton === GameSelectorButton.SEARCH_GAMES
        ? serviceGame : games[gameIndex]?.pgn ?? (currentInput.trim() ? currentInput : null);

    const setEvaluationController = useAnalysisProgressStore(
        state => state.setEvaluationController
    );
    const importGame = useImportGame();
    const evaluateGame = useEvaluateGame();

    async function onAnalyzeClick() {
        if (!selectedGame) return;

        let importedGame;
        try {
            importedGame = importGame(selectedGame, gameSource.key);
        } catch (err) {
            return setImportError((err as Error).message);
        }
        setEvaluationController(await evaluateGame(importedGame));
    }

    // Preserve the search results, selection and scroll position while analysis is open.
    return <div className={styles.wrapper} hidden={hidden}>
        <h1 className={styles.heading}>{t("gameSelector.title")}</h1>
        <GameSelector
            gameSource={gameSource}
            currentFieldInput={currentInput}
            selectedServiceGame={serviceGame}
            onSourceChange={source => {
                setImportError(undefined);
                setServiceGame(null);
                setGameSource(source);
                save(LocalStorageKey.LAST_GAME_SELECTOR_SOURCE, source.key);
            }}
            onInputChange={value => {
                if (gameSource.key === "FEN") setIncoming(undefined);
                setGameIndex(0);
                setImportError(undefined);
                setServiceGame(null);
                const next = { ...inputs, [gameSource.key]: value };
                setInputs(next);
                save(LocalStorageKey.LAST_GAME_SELECTOR_INPUTS, JSON.stringify(next));
            }}
            onGameSelect={game => {
                setImportError(undefined);
                setServiceGame(game);
            }}
            onSubmit={onAnalyzeClick}
        />

        <div className={styles.actionFooter}>
            {games.length > 1 && <select className={styles.collection}
                aria-label={t("gameSelector.chooseGameButton")} value={gameIndex}
                onChange={event => {
                    setImportError(undefined);
                    setGameIndex(Number(event.target.value));
                }}>
                {games.map((game, index) => <option value={index} key={index}>
                    {index + 1}/{games.length} | {game.label}
                </option>)}
            </select>}
            {importError && <LogMessage>{importError}</LogMessage>}
            <AnalyzeButton disabled={!selectedGame} onClick={onAnalyzeClick}/>
        </div>
    </div>;
}

export default GameSelection;
