import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useShallow } from "zustand/react/shallow";
import { Tooltip } from "react-tooltip";

import { findNodeRecursively } from "shared/types/game/position/StateTreeNode";
import { addAnalysisMove } from "@analysis/lib/addAnalysisMove";
import { Classification } from "shared/constants/Classification";
import {
    classificationColours,
    classificationImages,
    inalterableClassifications
} from "@analysis/constants/classifications";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import useAnalysisProgressStore from "@analysis/stores/AnalysisProgressStore";
import LogMessage from "@/components/common/LogMessage";
import playBoardSound from "@/lib/boardSounds";

import { getTopAlternativeMove } from "./getTopAlternativeMove";
import * as styles from "./ClassifiedMoveCard.module.css";

function ClassifiedMoveCard() {
    const { t } = useTranslation(["common", "analysis"]);

    const {
        currentStateTreeNode: node,
        setCurrentStateTreeNode
    } = useAnalysisBoardStore();

    const {
        realtimeClassifyError,
        setRealtimeClassifyError
    } = useAnalysisProgressStore(
        useShallow(state => ({
            realtimeClassifyError: state.realtimeClassifyError,
            setRealtimeClassifyError: state.setRealtimeClassifyError
        }))
    );

    useEffect(() => setRealtimeClassifyError(), [node]);

    const nearestOpeningName = findNodeRecursively(
        node,
        searchNode => !!searchNode.state.opening,
        true
    )?.state.opening;

    const { classification, move } = node.state;
    const brilliant = classification == Classification.BRILLIANT;
    const topAlternativeMove = classification
        && (brilliant || !inalterableClassifications.includes(classification))
        && getTopAlternativeMove(node);

    function playTopAlternative() {
        if (!node.parent) return;
        if (!topAlternativeMove) return;

        const createdNode = addAnalysisMove(node.parent, topAlternativeMove.san);

        setCurrentStateTreeNode(createdNode);
        playBoardSound(createdNode);
    }

    return <div className={styles.wrapper}>
        <div
            className={styles.classificationSection}
            style={{
                borderRadius: nearestOpeningName ? "10px 10px 0 0" : undefined,
                borderInlineStartColor: classification ? classificationColours[classification] : undefined
            }}
        >
            <div className={styles.classification}>
                {classification && <img src={classificationImages[classification]} />}

                <span className={styles.classificationName}>
                    {move?.san} {classification
                        ? t("classifiedMoveCard.classifications." + classification, { ns: "analysis" })
                        : "—"}
                </span>

                {topAlternativeMove
                    && <div
                        className={styles.bestAlternativeComment}
                        style={{ color: brilliant ? "white" : undefined }}
                    >
                        <span data-tooltip-id={brilliant ? "low-depth" : undefined}>
                            {t(brilliant ? "classifiedMoveCard.lowDepth" : "classifiedMoveCard.alternative", { ns: "analysis" })}
                        </span>

                        <span
                            className={styles.bestAlternativeMove}
                            onClick={playTopAlternative}
                        >
                            {topAlternativeMove.san}
                        </span>
                    </div>
                }
            </div>

            {brilliant && topAlternativeMove && <Tooltip
                id="low-depth"
                content={t("classifiedMoveCard.lowDepthTooltip", { ns: "analysis" })}
                positionStrategy="fixed"
                className={styles.infoTooltip}
            />}

            {classification == Classification.TRICKY
                && node.state.trickyDetails?.motif
                && <span style={{ color: "var(--color-text)", fontSize: "0.9rem" }}>
                    {t("classifiedMoveCard." + node.state.trickyDetails.motif, {
                        ns: "analysis",
                        followUp: node.state.trickyDetails.followUp,
                        defense: node.state.trickyDetails.bestDefense
                    })}
                </span>
            }

            {!classification && realtimeClassifyError
                && <LogMessage style={{ marginTop: "5px" }}>
                    {t(realtimeClassifyError, { ns: "analysis" })}
                </LogMessage>
            }
        </div>

        {nearestOpeningName
            && <div className={styles.opening}>
                {nearestOpeningName}
            </div>
        }
    </div>;
}

export default ClassifiedMoveCard;
