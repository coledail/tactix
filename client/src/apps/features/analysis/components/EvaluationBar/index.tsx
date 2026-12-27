import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { getExpectedPoints } from "shared/lib/reporter/expectedPoints";
import { clamp } from "lodash-es";

import PieceColour from "shared/constants/PieceColour";
import { stringifyEvaluation } from "shared/lib/utils/chess";

import EvaluationBarProps from "./EvaluationBarProps";
import * as styles from "./EvaluationBar.module.css";

function EvaluationBar({
    className,
    style,
    evaluation,
    moveColour,
    flipped = false
}: EvaluationBarProps) {
    const { t } = useTranslation("analysis");
    const [expected, setExpected] = React.useState(false);
    const score = getExpectedPoints(evaluation, moveColour ? { moveColour } : undefined);
    const label = t("reviewTools.expected") + " " + Math.round(score * 100) + "%";
    const evaluationText = useMemo(() => (
        stringifyEvaluation({
            ...evaluation,
            value: Math.abs(evaluation.value)
        }, false, 1)
    ), [evaluation]);

    const overBarHeight = useMemo(() => {
        if (expected) return 100 * (1 - score);
        if (evaluation.type == "centipawn") {
            return clamp(
                50 - (evaluation.value / 20),
                5, 95
            );
        } else {
            return evaluation.value == 0
                ? (moveColour == PieceColour.WHITE ? 0 : 100)
                : (evaluation.value > 0 ? 0 : 100);
        }
    }, [evaluation, expected, score, moveColour]);

    const textBottom = overBarHeight > 50 == flipped;

    return <button type="button" aria-label={label} title={label} aria-pressed={expected}
        onClick={() => setExpected(!expected)}
        className={`${styles.evaluationBar} ${className}`}
        style={{
            backgroundColor: flipped ? "var(--color-evaluation-dark)" : "var(--color-evaluation-light)",
            ...style
        }}
    >
        <div
            className={styles.overBar}
            style={{
                backgroundColor: flipped ? "var(--color-evaluation-light)" : "var(--color-evaluation-dark)",
                height: flipped
                    ? `calc(100% - ${overBarHeight}%)`
                    : `${overBarHeight}%`
            }}
        />

        <span
            className={styles.evaluationText}
            style={{
                [textBottom ? "bottom" : "top"]: "3px",
                color: overBarHeight > 50 ? "var(--color-evaluation-light)" : "var(--color-evaluation-dark)"
            }}
        >
            {expected ? Math.round(score * 100) + "%" : evaluationText}
        </span>
    </button>;
}

export default EvaluationBar;
