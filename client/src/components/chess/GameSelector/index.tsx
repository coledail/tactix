import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { trim } from "lodash-es";

import { Game, getColourPlayed } from "shared/types/game/Game";
import { formatDate } from "shared/lib/utils/date";
import PieceColour from "shared/constants/PieceColour";
import {
    GameSource,
    GameSourceType,
    GameSelectorButton
} from "@/components/chess/GameSelector/GameSource";
import useGameSelector from "@/hooks/useGameSelector";
import useAnalysisBoardStore from "@/apps/features/analysis/stores/AnalysisBoardStore";
import Button from "@/components/common/Button";
import FileUploader from "@/components/common/FileUploader";
import GameSearchMenu from "../GameSearchMenu";

import GameSelectorProps from "./GameSelectorProps";
import * as styles from "./GameSelector.module.css";

import iconInterfaceSearch from "@assets/img/interface/search.svg";
import iconInterfaceUpload from "@assets/img/interface/upload.svg";

const sourcePlaceholderKeys: Record<GameSourceType, string> = {
    PGN: "pgn",
    FEN: "fen",
    CHESS_COM: "chessCom",
    LICHESS: "lichess"
};

function GameSelector({
    style,
    saveLocalStorage,
    onGameSelect,
    onGameSourceChange
}: GameSelectorProps) {
    const { t } = useTranslation("analysis");

    const {
        savedGameSource,
        setSavedGameSource,
        savedFieldInputs,
        setSavedFieldInput
    } = useGameSelector();

    const setBoardFlipped = useAnalysisBoardStore(
        state => state.setBoardFlipped
    );

    const [ gameSource, setGameSource ] = useState(
        saveLocalStorage ? savedGameSource : GameSource.PGN
    );

    const [
        fieldInputs,
        setFieldInputs
    ] = useState(saveLocalStorage ? savedFieldInputs : {});

    const currentFieldInput = useMemo(() => (
        fieldInputs[gameSource.key] || ""
    ), [gameSource.key, fieldInputs]);

    const [
        serviceGames,
        setServiceGames
    ] = useState<Record<string, Game | null>>({
        [GameSource.CHESS_COM.key]: null,
        [GameSource.LICHESS.key]: null
    });

    const [ searchMenuOpen, setSearchMenuOpen ] = useState(false);

    // Emit selected game when it updates
    useEffect(() => {
        if (gameSource.selectorButton == GameSelectorButton.SEARCH_GAMES) {
            return onGameSelect?.(
                serviceGames[gameSource.key],
                gameSource.key
            );
        }

        onGameSelect?.(currentFieldInput || null, gameSource.key);
    }, [currentFieldInput, gameSource, serviceGames]);

    function updateFieldInput(value: string) {
        const updatedFieldInputs = {
            ...fieldInputs,
            [gameSource.key]: value
        };

        setFieldInputs(updatedFieldInputs);

        if (gameSource.selectorButton == GameSelectorButton.SEARCH_GAMES) {
            setServiceGames(current => ({
                ...current,
                [gameSource.key]: null
            }));
        }

        if (!saveLocalStorage) return;
        setSavedFieldInput(gameSource.key, value);
    }

    function openGameSearchMenu() {
        if (currentFieldInput.length == 0) return;

        setSearchMenuOpen(true);
    }

    const selectedServiceGame = (
        gameSource.selectorButton == GameSelectorButton.SEARCH_GAMES
            ? serviceGames[gameSource.key]
            : null
    );

    return <div className={styles.wrapper} style={style}>
        <div className={styles.gameSourceSection}>
            <div className={styles.gameSourceLabel}>
                {t("gameSelector.sourceLabel")}
            </div>

            <select
                className={styles.gameSourceSelector}
                onChange={event => {
                    const newGameSource = Object.values(GameSource).find(
                        source => source.key == event.target.value
                    ) || GameSource.PGN;

                    setGameSource(newGameSource);
                    onGameSourceChange?.(newGameSource.key);

                    if (!saveLocalStorage) return;
                    setSavedGameSource(newGameSource.key);
                }}
                value={gameSource.key}
            >
                {Object.values(GameSource)
                    .map(source => <option key={source.key} value={source.key}>
                        {source.title}
                    </option>)
                }
            </select>
        </div>

        {gameSource.selectorButton == GameSelectorButton.UPLOAD_FILE
            && <div className={styles.uploadToolbar}>
                <FileUploader
                    className={styles.uploadFileTrigger}
                    extensions={[".pgn"]}
                    onFilesUpload={async files => {
                        const pgn = await files.item(0)?.text();
                        if (!pgn) return;

                        updateFieldInput(pgn);
                    }}
                >
                    <Button
                        className={styles.uploadButton}
                        icon={iconInterfaceUpload}
                        iconSize="20px"
                    >
                        {t("gameSelector.uploadPGNButton")}
                    </Button>
                </FileUploader>
            </div>
        }

        <textarea
            className={[
                styles.selectorField,
                gameSource.expandField && styles.expandedSelectorField
            ].filter(Boolean).join(" ")}
            placeholder={t(
                "gameSelector.sourcePlaceholders."
                + sourcePlaceholderKeys[gameSource.key]
            )}
            style={{
                height: gameSource.expandField ? undefined : "70px"
            }}
            value={currentFieldInput}
            onChange={event => updateFieldInput(event.target.value)}
            onKeyDown={event => {
                if (event.key != "Enter") return;
                if (
                    gameSource.selectorButton
                    != GameSelectorButton.SEARCH_GAMES
                ) return;

                event.preventDefault();
                openGameSearchMenu();
            }}
        />

        {gameSource.selectorButton == GameSelectorButton.SEARCH_GAMES
            && <div className={styles.searchAction}>
                <Button
                    className={styles.searchButton}
                    icon={iconInterfaceSearch}
                    iconSize="20px"
                    onClick={openGameSearchMenu}
                >
                    {t("gameSelector.chooseGameButton")}
                </Button>
            </div>
        }

        {selectedServiceGame && <div
            className={styles.selectedGamePreview}
            aria-live="polite"
        >
            <span>
                {t("gameSelector.selectedGame", {
                    white: selectedServiceGame.players.white.username
                        || t("gameSelector.unknownPlayer"),
                    black: selectedServiceGame.players.black.username
                        || t("gameSelector.unknownPlayer")
                })}
            </span>
            <span className={styles.selectedGameDetails}>
                {selectedServiceGame.date && <span>
                    {formatDate(new Date(selectedServiceGame.date))}
                </span>}
                <span>
                    {t(
                        "gameListing.gameResults.unopinionated."
                        + selectedServiceGame.players.white.result,
                        { ns: "common" }
                    )}
                </span>
            </span>
        </div>}
        
        {searchMenuOpen && <GameSearchMenu
            username={trim(currentFieldInput)}
            gameSource={gameSource}
            onClose={() => setSearchMenuOpen(false)}
            onGameSelect={game => {
                setServiceGames({
                    ...serviceGames,
                    [gameSource.key]: game
                });

                const usersColour = getColourPlayed(
                    game, trim(currentFieldInput)
                );

                setBoardFlipped(usersColour == PieceColour.BLACK);
            }}
        />}
    </div>;
}

export default GameSelector;