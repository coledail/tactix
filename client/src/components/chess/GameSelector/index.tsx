import React, { lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";

import { Game, getColourPlayed } from "shared/types/game/Game";
import PieceColour from "shared/constants/PieceColour";
import {
    GameSource,
    GameSourceType,
    GameSelectorButton,
    getGameSource
} from "@/components/chess/GameSelector/GameSource";
import useAnalysisBoardStore from "@/apps/features/analysis/stores/AnalysisBoardStore";
import Button from "@/components/common/Button";
import FileUploader from "@/components/common/FileUploader";
import GameSearchMenu from "../GameSearchMenu";

import { opera, saavedra } from "./examples";
import GameSelectorProps from "./GameSelectorProps";
import * as styles from "./GameSelector.module.css";

import iconRefresh from "@assets/img/interface/refresh.svg";
import iconInterfaceSearch from "@assets/img/interface/search.svg";
import iconInterfaceUpload from "@assets/img/interface/upload.svg";

const FenEditor = lazy(() => import("./FenEditor"));

const sourcePlaceholderKeys: Record<GameSourceType, string> = {
    PGN: "pgn",
    FEN: "fen",
    CHESS_COM: "chessCom",
    LICHESS: "lichess"
};

function GameSelector({
    gameSource,
    currentFieldInput,
    selectedServiceGame,
    onSourceChange,
    onInputChange,
    onGameSelect,
    onSubmit
}: GameSelectorProps) {
    const { t } = useTranslation("analysis");
    const setBoardFlipped = useAnalysisBoardStore(state => state.setBoardFlipped);
    const queryClient = useQueryClient();
    const [searchMenuOpen, setSearchMenuOpen] = useState(false);
    const [editing, setEditing] = useState(false);
    const username = currentFieldInput.trim();

    function updateFieldInput(value: string) {
        setSearchMenuOpen(false);
        onInputChange(value);
    }

    function openGameSearchMenu() {
        if (!username) return;

        if (searchMenuOpen) {
            void queryClient.refetchQueries({
                queryKey: ["games", gameSource.key, username],
                type: "active"
            });
            return;
        }

        setSearchMenuOpen(true);
    }

    function selectServiceGame(game: Game | null) {
        onGameSelect(game);
        if (!game) return;

        const usersColour = getColourPlayed(game, username);
        setBoardFlipped(usersColour == PieceColour.BLACK);
    }

    const placeholder = t(
        "gameSelector.sourcePlaceholders." + sourcePlaceholderKeys[gameSource.key]
    );

    return <div className={styles.wrapper}>
        <label className={styles.gameSourceSection}>
            <span className={styles.gameSourceLabel}>
                {t("gameSelector.sourceLabel")}
            </span>

            <select
                className={styles.gameSourceSelector}
                onChange={event => {
                    setSearchMenuOpen(false);
                    onSourceChange(getGameSource(event.target.value));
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
                    disabled={!username}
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
                onKeyDown={event => {
                    if (event.key != "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;

                    event.preventDefault();
                    if (!event.repeat) onSubmit();
                }}
            />
        }

        {gameSource.key === "FEN" && <Button onClick={() => setEditing(true)}>
            {t("editor.title")}
        </Button>}
        {editing && <Suspense fallback={null}>
            <FenEditor initial={currentFieldInput} close={fen => {
                if (fen) updateFieldInput(fen);
                setEditing(false);
            }}/>
        </Suspense>}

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

        {gameSource.key === "PGN" && !currentFieldInput.trim() && <div className={styles.examples}>
            <Button onClick={() => updateFieldInput(opera)}>{t("gameSelector.opera")}</Button>
            <Button onClick={() => updateFieldInput(saavedra)}>{t("gameSelector.saavedra")}</Button>
        </div>}

        {searchMenuOpen && <GameSearchMenu
            username={username}
            gameSource={gameSource}
            selectedGame={selectedServiceGame}
            onGameSelect={selectServiceGame}
        />}
    </div>;
}

export default GameSelector;
