import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useShallow } from "zustand/react/shallow";
import { Chess } from "chess.js";

import {
    StateTreeNode,
    findNodeRecursively
} from "shared/types/game/position/StateTreeNode";
import { addAnalysisMove } from "@analysis/lib/addAnalysisMove";
import { Classification } from "shared/constants/Classification";
import { getTopEngineLine } from "shared/types/game/position/EngineLine";
import {
    classificationColours,
    classificationImages,
    loadingClassificationIcon,
    errorClassificationIcon,
    inalterableClassifications
} from "@analysis/constants/classifications";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import useAnalysisProgressStore from "@analysis/stores/AnalysisProgressStore";
import LogMessage from "@/components/common/LogMessage";
import playBoardSound from "@/lib/boardSounds";

import * as styles from "./ClassifiedMoveCard.module.css";

function getTopAlternativeMove(currentNode: StateTreeNode) {
    if (!currentNode.parent) return;

    const bestAlternativeUci = getTopEngineLine(
        currentNode.parent.state.engineLines
    )?.moves.at(0)?.uci;

    if (!bestAlternativeUci) return;

    const previousBoard = new Chess(currentNode.parent.state.fen);

    try {
        return previousBoard.move(bestAlternativeUci);
    } catch {
        return;
    }
}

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

    const playedMoveMessage = (
        node.state.move?.san
        + " "
        + t(
            "classifiedMoveCard.classifications."
            + node.state.classification,
            { ns: "analysis" }
        )
    );

    const topAlternativeMove = getTopAlternativeMove(node);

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
            style={nearestOpeningName
                ? { borderRadius: "10px 10px 0 0" }
                : undefined
            }
        >
            <div className={styles.classification}>
                <img src={node.state.classification
                    ? classificationImages[node.state.classification]
                    : (realtimeClassifyError
                        ? errorClassificationIcon
                        : loadingClassificationIcon
                    )
                }/>

                <span
                    className={styles.classificationName}
                    style={{
                        color: node.state.classification
                            ? classificationColours[node.state.classification]
                            : (realtimeClassifyError
                                ? classificationColours[Classification.BLUNDER]
                                : "var(--color-text)"
                            )
                    }}
                >
                    {node.state.classification
                        ? playedMoveMessage
                        : (realtimeClassifyError
                            ? t("error") : t("loading")
                        )
                    }
                </span>

                {topAlternativeMove
                    && node.state.classification
                    && topAlternativeMove.san != node.state.move?.san
                    && !inalterableClassifications.includes(node.state.classification)
                    && <div className={styles.bestAlternativeComment}>
                        <span>
                            {t("classifiedMoveCard.alternative", { ns: "analysis" })}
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

            {node.state.classification == Classification.TRICKY
                && node.state.trickyDetails?.motif
                && <span style={{ color: "var(--color-text)", fontSize: "0.9rem" }}>
                    {t("classifiedMoveCard." + node.state.trickyDetails.motif, {
                        ns: "analysis",
                        followUp: node.state.trickyDetails.followUp,
                        defense: node.state.trickyDetails.bestDefense
                    })}
                </span>
            }

            {realtimeClassifyError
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
