import React, { useEffect, useRef } from "react";

import type { StateTreeNode } from "shared/types/game/position/StateTreeNode";
import { classificationImages } from "@analysis/constants/classifications";
import useSettingsStore from "@/stores/SettingsStore";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import * as styles from "./Move.module.css";

export interface MoveActions {
    onMoveClick: (node: StateTreeNode) => void;
    onMenu: (node: StateTreeNode, x: number, y: number) => void;
}

function Move({ node, onMoveClick, onMenu }: MoveActions & { node: StateTreeNode }) {
    const hidden = useSettingsStore(state => state.settings.analysis.classifications.hide);
    const current = useAnalysisBoardStore(state => state.currentStateTreeNode === node);

    const hold = useRef<{ x: number; y: number; timer: number }>();
    const held = useRef(false);

    function cancelHold() {
        window.clearTimeout(hold.current?.timer);
        hold.current = undefined;
    }

    useEffect(() => cancelHold, [node]);

    function startHold(event: React.PointerEvent) {
        cancelHold();
        held.current = false;
        if (event.pointerType !== "touch" || !event.isPrimary) return;
        const { clientX: x, clientY: y } = event;
        const timer = window.setTimeout(() => {
            held.current = true;
            onMenu(node, x, y);
        }, 500);
        hold.current = { x, y, timer };
    }

    return <div className={styles.slot}>
        {!hidden && <span className={styles.classification}>
            {node.state.classification && <img
                src={classificationImages[node.state.classification]}
                width={20}
                height={20}
            />}
        </span>}

        <span
            className={current ? `${styles.wrapper} ${styles.current}` : styles.wrapper}
            title={node.state.note}
            data-current-move={current}
            onPointerDown={startHold}
            onPointerMove={({ clientX, clientY }) => {
                const start = hold.current;
                if (start && Math.hypot(clientX - start.x, clientY - start.y) > 10) cancelHold();
            }}
            onPointerUp={cancelHold}
            onPointerCancel={cancelHold}
            onTouchEnd={event => {
                // Mobile browsers can retarget the release click to a menu action.
                if (held.current) event.preventDefault();
            }}
            onClick={event => {
                // The click after a hold must neither navigate nor close the menu.
                if (held.current) event.stopPropagation();
                else onMoveClick(node);
            }}
            onContextMenu={event => {
                event.preventDefault();
                if (held.current) return;
                held.current = !!hold.current;
                cancelHold();
                onMenu(node, event.clientX, event.clientY);
            }}
        >
            {node.state.move?.san || "?"}{node.state.note && " ✎"}
        </span>
    </div>;
}

export default Move;
