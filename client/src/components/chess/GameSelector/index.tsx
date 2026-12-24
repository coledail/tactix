import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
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

import iconRefresh from "@assets/img/interface/refresh.svg";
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

    const queryClient = useQueryClient();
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
        setSearchMenuOpen(false);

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
        if (!trim(currentFieldInput)) return;

        if (searchMenuOpen) {
            void queryClient.refetchQueries({
                queryKey: ["games", gameSource.key, trim(currentFieldInput)],
                type: "active"
            });
            return;
        }

        setSearchMenuOpen(true);
    }

    const selectedServiceGame = (
        gameSource.selectorButton == GameSelectorButton.SEARCH_GAMES
            ? serviceGames[gameSource.key]
            : null
    );

    const placeholder = t(
        "gameSelector.sourcePlaceholders." + sourcePlaceholderKeys[gameSource.key]
    );

    return <div className={styles.wrapper} style={style}>
        <label className={styles.gameSourceSection}>
            <span className={styles.gameSourceLabel}>
                {t("gameSelector.sourceLabel")}
            </span>

            <select
                className={styles.gameSourceSelector}
                onChange={event => {
                    const newGameSource = Object.values(GameSource).find(
                        source => source.key == event.target.value
                    ) || GameSource.PGN;

                    setSearchMenuOpen(false);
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
        </label>

        {gameSource.selectorButton == GameSelectorButton.SEARCH_GAMES
            ? <div className={styles.searchAction}>
                <input
                    className={styles.selectorField}
                    aria-label={placeholder}
                    placeholder={placeholder}
                    autoCapitalize="none"
                    spellCheck={false}
                    value={currentFieldInput}
                    onChange={event => updateFieldInput(event.target.value)}
                    onKeyDown={event => {
                        if (event.key == "Enter") openGameSearchMenu();
                    }}
                />
                <Button
                    className={styles.searchButton}
                    icon={searchMenuOpen ? iconRefresh : iconInterfaceSearch}
                    iconSize="18px"
                    disabled={!trim(currentFieldInput)}
                    onClick={openGameSearchMenu}
                >
                    {t(searchMenuOpen ? "gameSelector.refreshGames" : "gameSelector.chooseGameButton")}
                </Button>
            </div>
            : <textarea
                className={styles.selectorField}
                rows={gameSource.expandField ? 8 : 3}
                aria-label={placeholder}
                placeholder={placeholder}
                spellCheck={false}
                value={currentFieldInput}
                onChange={event => updateFieldInput(event.target.value)}
            />
        }

        {gameSource.selectorButton == GameSelectorButton.UPLOAD_FILE
            && <div className={styles.uploadToolbar}>
                <FileUploader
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
            selectedGame={selectedServiceGame}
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