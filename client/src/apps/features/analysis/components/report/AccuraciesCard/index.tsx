import React from "react";
import { useTranslation } from "react-i18next";

import AccuraciesCardProps from "./AccuraciesCardProps";
import * as styles from "./AccuraciesCard.module.css";

function AccuraciesCard({ accuracies, estimatedRatings }: AccuraciesCardProps) {
    const { t } = useTranslation("analysis");

    function row(title: string, value: (side: "white" | "black") => string) {
        return <>
            <div className={styles.accuraciesTitle}>{title}</div>
            <div className={styles.accuracies}>
                {(["white", "black"] as const).map(side => <div
                    key={side}
                    className={styles.accuracy}
                >
                    <span className={styles.side} title={t("accuraciesCard." + side)}>
                        <span
                            className={styles.sideMarker}
                            data-side={side}
                            aria-hidden="true"
                        />
                        <span className={styles.sideLabel}>{t("accuraciesCard." + side)}</span>
                    </span>
                    <span className={styles.value}>
                        {value(side)}
                    </span>
                </div>)}
            </div>
        </>;
    }

    return <div className={styles.wrapper}>
        {row(t("accuraciesCard.title"), side => Number.isFinite(accuracies[side])
            ? accuracies[side].toFixed(1) + "%"
            : "N/A"
        )}
        {row(t("accuraciesCard.performance"), side => estimatedRatings?.[side]?.toString() ?? "—")}
    </div>;
}

export default AccuraciesCard;