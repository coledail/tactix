import React from "react";
import { useTranslation } from "react-i18next";
import { Tooltip } from "react-tooltip";
import { sumBy } from "lodash-es";

import { Classification } from "shared/constants/Classification";
import { classicalDepth } from "shared/lib/reporter/classification/brilliant";
import PieceColour from "shared/constants/PieceColour";
import {
    StateTreeNode,
    getNodeChain
} from "shared/types/game/position/StateTreeNode";
import {
    classificationImages,
    classificationNames,
    classificationColours
} from "@analysis/constants/classifications";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";

import ClassificationCountCardProps from "./ClassificationCountCardProps";
import * as styles from "./ClassificationCountCard.module.css";

const excludedClassifications = [
    Classification.FORCED
];

function ClassificationCountCard({ analysisGame }: ClassificationCountCardProps) {
    const { t } = useTranslation("analysis");

    const { currentStateTreeNode, setCurrentStateTreeNode } = useAnalysisBoardStore();
    const nodeChain = getNodeChain(analysisGame.stateTree);

    function nextTricky() {
        const index = nodeChain.indexOf(currentStateTreeNode);
        const ordered = nodeChain.slice(index + 1).concat(nodeChain.slice(0, index + 1));
        const target = ordered.find(node => node.state.classification == Classification.TRICKY);
        if (target) setCurrentStateTreeNode(target);
    }

    function getClassificationCount(
        chain: StateTreeNode[],
        colour: PieceColour,
        classification: Classification
    ) {
        return sumBy(
            chain,
            node => Number(
                node.state.moveColour == colour
                && node.state.classification == classification
            )
        );
    }

    return <div className={styles.wrapper}>
        <table className={styles.classificationTable}>
            <thead><tr>
                <th/>
                <th className={styles.username}>
                    {analysisGame.players.white.username || "White"}
                </th>
                <th/>
                <th className={styles.username}>
                    {analysisGame.players.black.username || "Black"}
                </th>
            </tr></thead>

            <tbody>{Object.values(Classification)
                .filter(classif => !excludedClassifications.includes(classif))
                .map(classif => (
                    <tr key={classif} style={{ color: classificationColours[classif] }}>
                        <td className={styles.classificationNameCell}>
                            {classif == Classification.TRICKY && nodeChain.some(
                                node => node.state.classification == Classification.TRICKY
                            ) ? <button type="button" className={styles.jump} onClick={nextTricky}>
                                {t(classificationNames[classif])} ↗
                            </button> : t(classificationNames[classif])}
                            {classif == Classification.BRILLIANT && <button
                                type="button"
                                className={styles.info}
                                data-tooltip-id="brilliant-info"
                                aria-label={t("brilliantInfo", { depth: classicalDepth })}
                            >i</button>}
                        </td>
    
                        <td className={styles.classificationCountCell}>
                            {getClassificationCount(
                                nodeChain, PieceColour.WHITE, classif
                            )}
                        </td>
    
                        <td>
                            <img
                                src={classificationImages[classif]}
                                width={25}
                                height={25}
                            />
                        </td>
    
                        <td className={styles.classificationCountCell}>
                            {getClassificationCount(
                                nodeChain, PieceColour.BLACK, classif
                            )}
                        </td>
                    </tr>
                ))
            }</tbody>
        </table>
        <Tooltip
            id="brilliant-info"
            content={t("brilliantInfo", { depth: classicalDepth })}
            className={styles.infoTooltip}
            positionStrategy="fixed"
            openEvents={{ mouseenter: true, focus: true, click: true }}
            closeEvents={{ mouseleave: true, blur: true }}
            globalCloseEvents={{ escape: true, clickOutsideAnchor: true, scroll: true }}
        />
    </div>;
}

export default ClassificationCountCard;
