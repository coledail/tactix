import React from "react";
import { useTranslation } from "react-i18next";

import AccuraciesCardProps from "./AccuraciesCardProps";
import * as styles from "./AccuraciesCard.module.css";

function AccuraciesCard({ accuracies }: AccuraciesCardProps) {
    const { t } = useTranslation("analysis");

    return <div className={styles.wrapper}>
        <div className={styles.accuraciesTitle}>
            {t("accuraciesCard.title")}
        </div>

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
                    {Number.isFinite(accuracies[side])
                        ? accuracies[side].toFixed(1) + "%"
                        : "N/A"
                    }
                </span>
            </div>)}
        </div>
    </div>;
}

export default AccuraciesCard;