import React, { useMemo } from "react";
import Tooltip from "@/components/common/Tooltip";
import { uniqueId } from "lodash-es";

import BoardColourPresetProps from "./BoardColourPresetProps";
import * as styles from "./BoardColourPreset.module.css";

import { kingPreview, usePieceTheme } from "@/lib/pieceThemes";

function BoardColourPreset({
    lightSquareColour,
    darkSquareColour,
    pieceTheme,
    title,
    selected,
    onClick
}: BoardColourPresetProps) {
    const tooltipId = useMemo(uniqueId, []);
    const { resolvedTheme } = usePieceTheme(pieceTheme);

    return <>
        <div
            className={styles.wrapper}
            style={{ border: selected
                ? "2px solid var(--color-accent)"
                : undefined
            }}
            data-tooltip-id={tooltipId}
            onClick={onClick}
        >
            <div style={{ backgroundColor: lightSquareColour }}>
                <img
                    src={kingPreview(resolvedTheme, "b")}
                    alt=""
                    style={{ width: "100%" }}
                />
            </div>

            <div style={{ backgroundColor: darkSquareColour }} />

            <div style={{ backgroundColor: darkSquareColour }} />

            <div style={{ backgroundColor: lightSquareColour }}>
                <img
                    src={kingPreview(resolvedTheme, "w")}
                    alt=""
                    style={{ width: "100%" }}
                />
            </div>
        </div>

        <Tooltip id={tooltipId} content={title} />
    </>;
}

export default BoardColourPreset;
