import React, { useId } from "react";
import { useTranslation } from "react-i18next";
import { truncate } from "lodash-es";

import GameResult from "shared/constants/game/GameResult";
import TimeControl from "shared/constants/game/TimeControl";
import Button from "@/components/common/Button";
import useCopy from "@/hooks/useCopy";

import GameListingProps from "./GameListingProps";
import * as styles from "./GameListing.module.css";

import iconOpen from "@assets/img/interface/arrow_up_right.svg";
import iconTimeControlsBullet from "@assets/img/timeControls/bullet.svg";
import iconTimeControlsBlitz from "@assets/img/timeControls/blitz.svg";
import iconTimeControlsRapid from "@assets/img/timeControls/rapid.svg";
import iconTimeControlsClassical from "@assets/img/timeControls/classical.svg";
import iconTimeControlsCorrespondence from "@assets/img/timeControls/correspondence.svg";

const timeControlIcons = {
    [TimeControl.BULLET]: iconTimeControlsBullet,
    [TimeControl.BLITZ]: iconTimeControlsBlitz,
    [TimeControl.RAPID]: iconTimeControlsRapid,
    [TimeControl.CLASSICAL]: iconTimeControlsClassical,
    [TimeControl.CORRESPONDENCE]: iconTimeControlsCorrespondence
};

const score = {
    [GameResult.WIN]: "1",
    [GameResult.DRAW]: "½",
    [GameResult.LOSE]: "0",
    [GameResult.UNKNOWN]: "–"
};

const maxProfileLength = 20;

function GameListing({
    className,
    game,
    selected,
    action = "copy",
    onClick
}: GameListingProps) {
    const { t, i18n } = useTranslation("common");

    const resultLabel = t("gameListing.gameResults.unopinionated." + game.players.white.result);
    const dateId = useId();
    const clipboard = useCopy(game.pgn, t("shareGame.copy"));
    const timeControlIcon = game.timeControl && timeControlIcons[game.timeControl];
    const timeControlLabel = t("gameListing.timeControl." + (timeControlIcon ? game.timeControl : "unknown"));
    const showAction = action === "open" || !!game.pgn;
    const tooltipId = action === "open" ? "archive-actions" : "analysis-controls";
    const date = game.date ? new Date(game.date) : undefined;
    const dateLabel = date
        ? date.toLocaleDateString(i18n.resolvedLanguage, {
            day: "numeric", month: "short"
        })
        : t("gameListing.gameResults.opinionated.unknown");

    return <div
        className={`${styles.gameListing} ${className || ""}`}
        data-selected={selected}
        onClick={() => onClick(game)}
    >
        <div className={styles.timeControl} data-tooltip-id={tooltipId} data-tooltip-content={timeControlLabel}>
            {timeControlIcon ? <img
                className={styles.timeControlIcon}
                src={timeControlIcon}
                alt={timeControlLabel}
            /> : <span className={styles.unknownTimeControl} aria-label={timeControlLabel}>?</span>}
        </div>

        <div
            className={styles.players}
            role="button"
            aria-pressed={selected}
            aria-describedby={dateId}
            tabIndex={0}
            onKeyDown={event => {
                if (event.key == "Enter" || event.key == " ") {
                    event.preventDefault();
                    onClick(game);
                }
            }}
        >
            {Object.entries(game.players)
                .map(([ colour, player ]) => <div
                    className={styles.playerProfile}
                    key={colour}
                >
                    {player.title && <span className={styles.playerTitle}>
                        {player.title}
                    </span>}
                    
                    <div className={styles.usersColour} style={{
                        backgroundColor: player === game.players.white
                            ? "var(--color-evaluation-light)" : "var(--color-evaluation-dark)"
                    }}/>

                    <span>
                        {truncate(player.username, {
                            length: maxProfileLength
                                - (player.title?.length || 0)
                        })}
                    </span>
    
                    <span className={styles.rating}>
                        ({player.rating || "?"})
                    </span>
                    <span
                        className={styles.score}
                        data-result={player.result}
                        data-tooltip-id={tooltipId}
                        data-tooltip-content={resultLabel}
                        aria-label={resultLabel}
                    >
                        {score[player.result]}
                    </span>
                </div>)
            }
        </div>

        <div className={styles.date} id={dateId}>
            <span
                data-tooltip-id={date ? tooltipId : undefined}
                data-tooltip-content={date?.toLocaleDateString(i18n.resolvedLanguage, { day: "numeric", month: "long", year: "numeric" })}
            >
                {dateLabel}
            </span>
        </div>

        {showAction && <Button
            className={styles.actionButton}
            icon={action === "open" ? iconOpen : clipboard.icon}
            tooltipContent={action === "open" ? t("archive.open") : clipboard.label}
            tooltipId={tooltipId}
            onClick={event => {
                event.stopPropagation();
                if (action === "open") onClick(game);
                else void clipboard.copy();
            }}
        />}
    </div>;
}

export default GameListing;
