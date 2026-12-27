import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { StatusCodes } from "http-status-codes";

import { Game } from "shared/types/game/Game";
import APIResponse from "@/types/APIResponse";
import { GameSourceType } from "@/components/chess/GameSelector/GameSource";
import getChessComGames from "@/lib/games/chessCom";
import getLichessGames, { type LichessGameCursor } from "@/lib/games/lichess";
import Button from "@/components/common/Button";
import Loader from "@/components/common/Loader";
import LogMessage from "@/components/common/LogMessage";
import MonthSelector from "@/components/settings/MonthSelector";
import GameListing from "@/components/chess/GameListing";

import GameSearchMenuProps from "./GameSearchMenuProps";
import { getVisibleGameSelection } from "./gameSelection";
import * as styles from "./GameSearchMenu.module.css";

class UserNotFoundError extends Error {}

const pageSize = 50;

async function fetchGames(
    gameSourceKey: GameSourceType,
    username: string,
    month: number,
    year: number,
    cursor: LichessGameCursor | null,
    signal: AbortSignal
): APIResponse<{ games: Game[]; nextCursor: LichessGameCursor }> {
    switch (gameSourceKey) {
        case "CHESS_COM":
            return await getChessComGames(username, month, year, signal);
        case "LICHESS":
            return await getLichessGames(username, month, year, pageSize, cursor ?? undefined, signal);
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

    const [ date, setDate ] = useState(() => new Date());
    const month = date.getMonth() + 1;
    const year = date.getFullYear();
    const isChessCom = gameSource.key === "CHESS_COM";
    const [ visibleCount, setVisibleCount ] = useState(pageSize);

    const [ isLongFetch, setIsLongFetch ] = useState(false);

    const {
        data, status, fetchStatus, error, fetchNextPage, hasNextPage,
        isRefetching, isFetchingNextPage, isFetchNextPageError
    } = useInfiniteQuery({
        queryKey: ["games", gameSource.key, username, month, year],
        initialPageParam: null as LichessGameCursor | null,
        queryFn: async ({ pageParam, signal }) => {
            const response = await fetchGames(
                gameSource.key, username, month, year, pageParam, signal
            );

            switch (response.status) {
                case StatusCodes.NOT_FOUND:
                    throw new UserNotFoundError(
                        t("gameSearchMenu.userNotFound")
                    );
                case StatusCodes.OK:
                    return { games: response.games || [], nextCursor: response.nextCursor };
                default:
                    throw new Error(
                        t("gameSearchMenu.unknownError")
                    );
            }
        },
        getNextPageParam: lastPage => lastPage.nextCursor,
        retry: (failureCount, error) => {
            return failureCount < 2 && !(error instanceof UserNotFoundError);
        },
        retryDelay: 2000,
        staleTime: Infinity
    });

    // Chess.com's monthly archive has no pagination parameters.
    const games = useMemo(() => isChessCom
        ? data?.pages[0].games.slice(0, visibleCount)
        : data?.pages.flatMap(page => page.games), [data, isChessCom, visibleCount]);
    const canLoadMore = isChessCom
        ? (data?.pages[0].games.length ?? 0) > visibleCount
        : hasNextPage;
    const isFetching = fetchStatus === "fetching";

    function loadMore() {
        if (!canLoadMore || fetchStatus !== "idle") return;
        if (isChessCom) setVisibleCount(visibleCount + pageSize);
        else void fetchNextPage({ cancelRefetch: false });
    }

    useEffect(() => {
        setIsLongFetch(false);
        if (fetchStatus != "fetching") return;

        const timer = setTimeout(() => setIsLongFetch(true), 2500);
        return () => clearTimeout(timer);
    }, [fetchStatus, month, year]);

    // Keep the analyzed game in sync with the visible results, defaulting to the first row.
    useEffect(() => {
        const nextSelection = getVisibleGameSelection(games, selectedGame);
        if (nextSelection !== selectedGame) onGameSelect(nextSelection);
    }, [games, selectedGame, onGameSelect]);

    return <section className={styles.results} aria-label={t("gameSearchMenu.title")}>
        <MonthSelector
            date={date}
            onMonthChange={next => {
                // Cancel other queries for games
                queryClient.cancelQueries({ queryKey: ["games"] });

                onGameSelect(null);
                setVisibleCount(pageSize);
                setDate(next);
            }}
            locked={status === "error" && !data}
        />

        {isRefetching && <div className={styles.refreshStatus} role="status">
            <Loader size="18px" style={{ borderWidth: "3px" }}/>
            {t("gameSearchMenu.loading")}
        </div>}

        <div
            key={`${year}-${month}`}
            className={styles.list}
            aria-busy={isFetching}
            onScroll={({ currentTarget }) => {
                const remaining = currentTarget.scrollHeight - currentTarget.clientHeight - currentTarget.scrollTop;
                if (remaining <= 1 && !isFetchNextPageError) loadMore();
            }}
        >
            {error && !isFetching && !isFetchNextPageError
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
                        selected={game.pgn === selectedGame?.pgn}
                        game={game}
                        onClick={onGameSelect}
                    />)
                    : t("gameSearchMenu.noGamesFound")
                )
            }

            {canLoadMore && <div className={styles.moreGames}>
                {isFetchNextPageError && !isFetching && <LogMessage>{error?.message}</LogMessage>}
                <Button onClick={loadMore} disabled={fetchStatus !== "idle"}>
                    {t(isFetchingNextPage ? "gameSearchMenu.loading" : "gameSearchMenu.loadMore")}
                </Button>
            </div>}
        </div>
    </section>;
}

export default GameSearchMenu;
