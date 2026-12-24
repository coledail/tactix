import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { StatusCodes } from "http-status-codes";

import { Game } from "shared/types/game/Game";
import APIResponse from "@/types/APIResponse";
import { GameSourceType } from "@/components/chess/GameSelector/GameSource";
import getChessComGames from "@/lib/games/chessCom";
import getLichessGames from "@/lib/games/lichess";
import Loader from "@/components/common/Loader";
import LogMessage from "@/components/common/LogMessage";
import MonthSelector from "@/components/settings/MonthSelector";
import GameListing from "@/components/chess/GameListing";

import GameSearchMenuProps from "./GameSearchMenuProps";
import { getVisibleGameSelection } from "./gameSelection";
import * as styles from "./GameSearchMenu.module.css";

class UserNotFoundError extends Error {}

async function fetchGames(
    gameSourceKey: GameSourceType,
    username: string,
    month: number,
    year: number
): APIResponse<{ games: Game[] }> {
    switch (gameSourceKey) {
        case "CHESS_COM":
            return await getChessComGames(username, month, year);
        case "LICHESS":
            return await getLichessGames(username, month, year);
        default:
            return { status: StatusCodes.OK };
    }
}

function GameSearchMenu({
    username,
    gameSource,
    selectedGame,
    onGameSelect
}: GameSearchMenuProps) {
    const { t } = useTranslation("analysis");

    const queryClient = useQueryClient();

    const [ month, setMonth ] = useState(new Date().getMonth() + 1);
    const [ year, setYear ] = useState(new Date().getFullYear());

    const [ isLongFetch, setIsLongFetch ] = useState(false);

    const { data: games, status, fetchStatus, error } = useQuery({
        queryKey: ["games", gameSource.key, username, month, year], 
        queryFn: async () => {
            const response = await fetchGames(
                gameSource.key, username, month, year
            );

            switch (response.status) {
                case StatusCodes.NOT_FOUND:
                    throw new UserNotFoundError(
                        t("gameSearchMenu.userNotFound")
                    );
                case StatusCodes.OK:
                    return response.games || [];
                default:
                    throw new Error(
                        t("gameSearchMenu.unknownError")
                    );
            }
        },
        retry: (failureCount, error) => {
            return failureCount < 2 && !(error instanceof UserNotFoundError);
        },
        retryDelay: 2000,
        staleTime: Infinity
    });

    useEffect(() => {
        setIsLongFetch(false);
        if (fetchStatus != "fetching") return;

        const timer = setTimeout(() => setIsLongFetch(true), 2500);
        return () => clearTimeout(timer);
    }, [fetchStatus, month, year]);

    // Keep the analyzed game in sync with the visible results, defaulting to the first row.
    useEffect(() => {
        const nextSelection = getVisibleGameSelection(games, selectedGame);
        if (nextSelection !== selectedGame) onGameSelect?.(nextSelection);
    }, [games, selectedGame, onGameSelect]);

    return <section className={styles.results} aria-label={t("gameSearchMenu.title")}>
        <MonthSelector
            onMonthChange={(month, year) => {
                // Cancel other queries for games
                queryClient.cancelQueries({ queryKey: ["games"] });

                onGameSelect?.(null);
                setMonth(month);
                setYear(year);
            }} 
            locked={status == "error"}
        />

        <div className={styles.list} aria-busy={fetchStatus == "fetching"}>
            {status == "error" && fetchStatus == "idle"
                && <LogMessage>{error.message}</LogMessage>
            }

            {!games && fetchStatus == "fetching"
                && <div className={styles.loadingMessage}>
                    <Loader/>
                    
                    <span>
                        {t("gameSearchMenu.loading")}
                    </span>

                    {isLongFetch && <span>
                        {t("gameSearchMenu.loadingLong")}
                    </span>}
                </div>
            }

            {games
                && (games.length > 0 ?
                    games.map(game => <GameListing
                        key={game.pgn}
                        compact
                        selected={game.pgn === selectedGame?.pgn}
                        game={game}
                        onClick={onGameSelect}
                    />)
                    : t("gameSearchMenu.noGamesFound")
                )
            }
        </div>
    </section>;
}

export default GameSearchMenu;
