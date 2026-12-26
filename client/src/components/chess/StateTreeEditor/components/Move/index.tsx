import React from "react";

import type { StateTreeNode } from "shared/types/game/position/StateTreeNode";
import { classificationImages } from "@analysis/constants/classifications";
import useSettingsStore from "@/stores/SettingsStore";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import * as styles from "./Move.module.css";

export interface MoveActions {
    onMoveClick: (node: StateTreeNode) => void;
    onMenu: (event: React.MouseEvent, node: StateTreeNode) => void;
}

function Move({ node, onMoveClick, onMenu }: MoveActions & { node: StateTreeNode }) {
    const hidden = useSettingsStore(state => state.settings.analysis.classifications.hide);
    const current = useAnalysisBoardStore(state => state.currentStateTreeNode === node);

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
            data-current-move={current}
            onClick={() => onMoveClick(node)}
            onContextMenu={event => onMenu(event, node)}
        >
            {node.state.move?.san || "?"}
        </span>
    </div>;
}

export default Move;
