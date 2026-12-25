import React, { memo, useLayoutEffect, useRef } from "react";
import { defaultRootNode } from "shared/constants/utils";
import { defaultPieceTheme } from "@/constants/PieceTheme";
import { isTactixBoard } from "@/constants/TactixBoard";
import { usePieceTheme } from "@/lib/pieceThemes";
import PlayerProfile from "@/components/chess/PlayerProfile";
import { classificationColours, classificationImages } from "@analysis/constants/classifications";
import EvaluationBar from "../EvaluationBar";
import BoardProps from "./BoardProps";
import { BoardView, ViewProps } from "./canvas/BoardView";
import * as styles from "./Board.module.css";

// Keep the evaluation bar outside this boundary. The surface only receives
// position, appearance and input changes, never scores or engine lines.
const Surface = memo(function Surface(props: ViewProps) {
    const base = useRef<HTMLCanvasElement>(null);
    const overlay = useRef<HTMLCanvasElement>(null);
    const view = useRef<BoardView>();

    useLayoutEffect(() => {
        const board = new BoardView(base.current!, overlay.current!);
        view.current = board;
        return () => board.destroy();
    }, []);

    useLayoutEffect(() => view.current!.update(props), [props]);

    return <div className={styles.surface}>
        <canvas ref={base} aria-hidden="true" />
        <canvas ref={overlay} aria-label={props.fen} />
    </div>;
});

export default function CanvasBoard({
    className, style, profileClassName, profileStyle, whiteProfile, blackProfile,
    theme, piecesDraggable = true, node = defaultRootNode, flipped = false,
    evaluation, arrows, enableClassifications = true, onAddMove
}: BoardProps) {
    const { resolvedTheme } = usePieceTheme(theme?.pieceSet ?? defaultPieceTheme);
    const { fen, move, classification, moveColour } = node.state;
    const top = flipped ? whiteProfile : blackProfile;
    const bottom = flipped ? blackProfile : whiteProfile;

    return <div className={`${styles.wrapper} ${className}`} style={style}>
        {top && <div className={`${styles.profile} ${profileClassName}`}
            style={{ borderRadius: "7px 7px 0 0", ...profileStyle }}>
            <PlayerProfile profile={top} />
        </div>}
        <div className={styles.boardContainer}>
            {evaluation && <EvaluationBar evaluation={evaluation}
                moveColour={moveColour} flipped={flipped} />}
            <Surface
                fen={fen}
                parentFen={node.parent?.state.fen}
                uci={move?.uci}
                highlight={classification && classificationColours[classification]}
                icon={classification && enableClassifications ? classificationImages[classification] : undefined}
                light={theme?.lightSquareColour ?? "#f0d9b5"}
                dark={theme?.darkSquareColour ?? "#b58863"}
                muted={isTactixBoard(theme)}
                pieces={resolvedTheme}
                draggable={piecesDraggable}
                flipped={flipped}
                arrows={arrows}
                onMove={onAddMove}
            />
        </div>
        {bottom && <div className={`${styles.profile} ${profileClassName}`}
            style={{ borderRadius: "0 0 7px 7px", ...profileStyle }}>
            <PlayerProfile profile={bottom} />
        </div>}
    </div>;
}
