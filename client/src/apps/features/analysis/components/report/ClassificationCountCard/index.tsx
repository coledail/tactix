import React from "react";
import { useTranslation } from "react-i18next";
import Tooltip from "@/components/common/Tooltip";

import { Classification } from "shared/constants/Classification";
import PieceColour from "shared/constants/PieceColour";
import { getNodeChain } from "shared/types/game/position/StateTreeNode";
import {
    classificationImages,
    classificationNames,
    classificationColours
} from "@analysis/constants/classifications";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";

import ClassificationCountCardProps from "./ClassificationCountCardProps";
import { reportPlayerName } from "../reportPlayerName";
import * as grid from "../ReportGrid.module.css";
import * as styles from "./ClassificationCountCard.module.css";

const reportClassifications = [
    Classification.BRILLIANT,
    Classification.CRITICAL,
    Classification.TRICKY,
    Classification.THEORY,
    Classification.BEST,
    Classification.EXCELLENT,
    Classification.OKAY,
    Classification.INACCURACY,
    Classification.MISTAKE,
    Classification.BLUNDER
];

function ClassificationCountCard({ analysisGame }: ClassificationCountCardProps) {
    const { t } = useTranslation("analysis");

    const current = useAnalysisBoardStore(state => state.currentStateTreeNode);
    const setCurrentStateTreeNode = useAnalysisBoardStore(state => state.setCurrentStateTreeNode);
    const nodeChain = getNodeChain(analysisGame.stateTree);

    function renderCount(colour: PieceColour, classification: Classification) {
        const moves = nodeChain.filter(node =>
            node.state.moveColour == colour && node.state.classification == classification
        );
        if (!moves.length) return <span className={styles.zero}>0</span>;
        const index = moves.indexOf(current);
        const next = moves[(index + 1) % moves.length];
        const player = reportPlayerName(analysisGame.players, colour) || t("accuraciesCard." + colour);
        const label = player + ", " + t(classificationNames[classification]) + ", " + moves.length;

        return <button
            type="button"
            className={styles.jump}
            aria-current={index >= 0 ? "step" : undefined}
            aria-label={label + ", " + t("stateTreeTraverser.next") + " " + next.state.move?.san}
            title={t("stateTreeTraverser.next") + " | " + next.state.move?.san}
            onClick={() => setCurrentStateTreeNode(next)}
        >{moves.length}</button>;
    }

    return <div className={grid.wrapper}>
        <table className={`${grid.table} ${styles.classificationTable}`}>
            <thead><tr>
                <td />
                {(["white", "black"] as const).map(side => <th
                    key={side}
                    scope="col"
                    aria-label={reportPlayerName(analysisGame.players, side) || t("accuraciesCard." + side)}
                />)}
            </tr></thead>

            <tbody>{reportClassifications
                .map(classif => (
                    <tr key={classif} style={{ color: classificationColours[classif] }}>
                        <th scope="row">
                            <div className={styles.classificationName}>
                                <img
                                    className={styles.classificationIcon}
                                    src={classificationImages[classif]}
                                    width={20}
                                    height={20}
                                    alt=""
                                />
                                <span
                                    className={styles.classificationLabel}
                                    tabIndex={0}
                                    data-tooltip-id="classification-info"
                                    data-tooltip-content={t(`classificationDescriptions.${classif}`)}
                                >{t(classificationNames[classif])}</span>
                            </div>
                        </th>
                        <td>{renderCount(PieceColour.WHITE, classif)}</td>
                        <td>{renderCount(PieceColour.BLACK, classif)}</td>
                    </tr>
                ))
            }</tbody>
        </table>
        <Tooltip
            id="classification-info"
            className={styles.infoTooltip}
            positionStrategy="fixed"
            openEvents={{ mouseenter: true, focus: true, click: true }}
            closeEvents={{ mouseleave: true, blur: true }}
            globalCloseEvents={{ escape: true, clickOutsideAnchor: true, scroll: true }}
        />
    </div>;
}

export default ClassificationCountCard;
