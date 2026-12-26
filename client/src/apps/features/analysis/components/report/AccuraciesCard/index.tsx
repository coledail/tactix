import React from "react";
import { useTranslation } from "react-i18next";

import AccuraciesCardProps from "./AccuraciesCardProps";
import { reportPlayerName } from "../reportPlayerName";
import * as grid from "../ReportGrid.module.css";
import * as styles from "./AccuraciesCard.module.css";

const sides = ["white", "black"] as const;

function AccuraciesCard({ players, accuracies, estimatedRatings }: AccuraciesCardProps) {
    const { t } = useTranslation("analysis");

    return <div className={grid.wrapper}>
        <table className={`${grid.table} ${styles.stats}`}>
            <thead>
                <tr>
                    <td />
                    {sides.map(side => <th key={side} scope="col">
                        <span className={styles.sideMarker} data-side={side} aria-hidden="true" />
                        {reportPlayerName(players, side) || t("accuraciesCard." + side)}
                    </th>)}
                </tr>
            </thead>
            <tbody>
                <tr>
                    <th scope="row">{t("accuraciesCard.title")}</th>
                    {sides.map(side => <td key={side}>
                        {Number.isFinite(accuracies[side]) ? accuracies[side].toFixed(1) + "%" : "—"}
                    </td>)}
                </tr>
                <tr>
                    <th scope="row">{t("accuraciesCard.performance")}</th>
                    {sides.map(side => <td key={side}>{estimatedRatings?.[side] ?? "—"}</td>)}
                </tr>
            </tbody>
        </table>
    </div>;
}

export default AccuraciesCard;
