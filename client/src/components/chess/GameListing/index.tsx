import React, { useMemo } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { Tooltip } from "react-tooltip";
import { truncate, uniqueId } from "lodash-es";

import GameResult from "shared/constants/game/GameResult";
import TimeControl from "shared/constants/game/TimeControl";
import GameListingMetadata from "./GameListingMetadata";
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

function GameListing<T extends GameListingMetadata>({
    className,
    style,
    game,
    selected,
    compact,
    action = "copy",
    onClick,
    onSelect
}: GameListingProps<T>) {
    const { t, i18n } = useTranslation("common");

    const resultLabel = t("gameListing.gameResults.unopinionated." + game.players.white.result);
    const listingId = useMemo(uniqueId, []);
    const clipboard = useCopy(game.pgn, t("shareGame.copy"));
    const timeControlIcon = game.timeControl && timeControlIcons[game.timeControl];
    const timeControlLabel = t("gameListing.timeControl." + (timeControlIcon ? game.timeControl : "unknown"));
    const showAction = action === "open" ? !!onClick : !!game.pgn;
    const actionTooltipId = `game-listing-action-${listingId}`;
    const date = game.date ? new Date(game.date) : undefined;
    const dateLabel = date
        ? date.toLocaleDateString(i18n.resolvedLanguage, {
            day: "numeric", month: "short", year: compact ? undefined : "numeric"
        })
        : t("gameListing.gameResults.opinionated.unknown");

    return <div
        className={[
            styles.gameListing,
            compact && styles.compact,
            onClick && styles.clickableListing,
            className
        ].join(" ")}
        style={style}
        data-selected={selected}
        onClick={() => onClick?.(game)}
    >
        {onSelect && <input
            className={styles.selector}
            type="checkbox"
            checked={selected}
            onChange={event => onSelect(event.target.checked, game)}
            onClick={event => event.stopPropagation()}
        />}
        
        <div className={styles.timeControl}>
            {timeControlIcon ? <img
                className={styles.timeControlIcon}
                src={timeControlIcon}
                title={timeControlLabel}
                alt={timeControlLabel}
            /> : <span className={styles.unknownTimeControl} title={timeControlLabel} aria-label={timeControlLabel}>?</span>}
        </div>

        <div
            className={styles.players}
            role={compact ? "button" : undefined}
            aria-pressed={compact ? selected : undefined}
            aria-describedby={compact ? "date-" + listingId : undefined}
            tabIndex={compact ? 0 : undefined}
            onKeyDown={event => {
                if (compact && (event.key == "Enter" || event.key == " ")) {
                    event.preventDefault();
                    onClick?.(game);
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
                        title={resultLabel}
                        aria-label={resultLabel}
                    >
                        {score[player.result]}
                    </span>
                </div>)
            }
        </div>

        <div className={styles.date} id={"date-" + listingId}>
            <span title={date?.toLocaleDateString(i18n.resolvedLanguage, { day: "numeric", month: "long", year: "numeric" })}>
                {dateLabel}
            </span>
        </div>

        {showAction && <Button
            className={styles.actionButton}
            icon={action === "open" ? iconOpen : clipboard.icon}
            tooltipContent={action === "open" ? t("archive.open") : clipboard.label}
            tooltipId={actionTooltipId}
            onClick={event => {
                event.stopPropagation();
                if (action === "open") onClick?.(game);
                else void clipboard.copy();
            }}
        />}

        {showAction && createPortal(<Tooltip
            id={actionTooltipId}
            positionStrategy="fixed"
            place="left"
            delayShow={100}
            style={{ zIndex: 1100 }}
        />, document.body)}
    </div>;
}

export default GameListing;