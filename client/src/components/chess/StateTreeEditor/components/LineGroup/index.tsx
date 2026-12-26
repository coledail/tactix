import React from "react";
import { range } from "lodash-es";

import Indent from "../Indent";
import Move, { MoveActions } from "../Move";
import type { LineGroupProps } from "../../treeParser";
import * as styles from "./LineGroup.module.css";

const INDENT_GAP = 15;

function LineGroup({ indentCount, nodes, moveNumber, ...actions }: LineGroupProps & MoveActions) {
    return <div className={styles.wrapper}>
        {range(indentCount).map(index => <Indent
            key={index}
            style={{
                position: "absolute",
                top: "-3px",
                left: `${index * INDENT_GAP}px`
            }}
        />)}

        <span className={styles.moveNumber} style={{ marginLeft: `${indentCount * INDENT_GAP}px` }}>
            {moveNumber}{nodes[0].state.moveColour === "white" ? "." : "..."}
        </span>

        {nodes.map(node => <Move key={node.id} node={node} {...actions} />)}
    </div>;
}

export default LineGroup;
