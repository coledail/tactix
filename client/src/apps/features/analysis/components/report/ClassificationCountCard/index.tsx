import React from "react";
import { useTranslation } from "react-i18next";
import { Tooltip } from "react-tooltip";
import { sumBy } from "lodash-es";

import { Classification } from "shared/constants/Classification";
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

const jumpClassifications = [
    Classification.BRILLIANT,
    Classification.CRITICAL,
    Classification.TRICKY
];

function ClassificationCountCard({ analysisGame }: ClassificationCountCardProps) {
    const { t } = useTranslation("analysis");

    const setCurrentStateTreeNode = useAnalysisBoardStore(state => state.setCurrentStateTreeNode);
    const nodeChain = getNodeChain(analysisGame.stateTree);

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
                <th scope="col" className={styles.username}>
                    {analysisGame.players.white.username || "White"}
                </th>
                <th scope="col" className={styles.username}>
                    {analysisGame.players.black.username || "Black"}
                </th>
            </tr></thead>

            <tbody>{reportClassifications
                .map(classif => {
                    const target = jumpClassifications.includes(classif)
                        ? nodeChain.find(node => node.state.classification == classif)
                        : undefined;

                    return (
                        <tr key={classif} style={{ color: classificationColours[classif] }}>
                            <th scope="row" className={styles.classificationNameCell}>
                                <div className={styles.classificationName}>
                                    <img
                                        className={styles.classificationIcon}
                                        src={classificationImages[classif]}
                                        width={20}
                                        height={20}
                                        alt=""
                                    />

                                    {target ? <button
                                        type="button"
                                        className={styles.jump}
                                        onClick={() => setCurrentStateTreeNode(target)}
                                        data-tooltip-id="classification-info"
                                        data-tooltip-content={t(`classificationDescriptions.${classif}`)}
                                    >
                                        {t(classificationNames[classif])}
                                    </button> : <span
                                        className={styles.classificationLabel}
                                        tabIndex={0}
                                        data-tooltip-id="classification-info"
                                        data-tooltip-content={t(`classificationDescriptions.${classif}`)}
                                    >{t(classificationNames[classif])}</span>}
                                </div>
                            </th>

                            <td className={styles.classificationCountCell}>
                                {getClassificationCount(
                                    nodeChain, PieceColour.WHITE, classif
                                )}
                            </td>

                            <td className={styles.classificationCountCell}>
                                {getClassificationCount(
                                    nodeChain, PieceColour.BLACK, classif
                                )}
                            </td>
                        </tr>
                    );
                })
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
