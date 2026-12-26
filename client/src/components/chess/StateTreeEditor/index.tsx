import React, { memo, useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import { findNodeRecursively, getNodeChain, StateTreeNode } from "shared/types/game/position/StateTreeNode";
import ContextMenu from "@/components/common/ContextMenu";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import iconInterfaceDelete from "@assets/img/interface/delete.svg";
import iconInterfaceUp from "@assets/img/interface/up.svg";

import groupMoves from "./treeParser";
import LineGroup from "./components/LineGroup";
import StateTreeEditorProps from "./StateTreeEditorProps";
import * as styles from "./StateTreeEditor.module.css";

function StateTreeEditor({ stateTreeRootNode, onMoveClick }: StateTreeEditorProps) {
    const { t } = useTranslation("analysis");
    const [menu, setMenu] = useState<{ node: StateTreeNode; x: number; y: number }>();
    const revision = useAnalysisBoardStore(state => state.currentStateTreeNodeUpdate);

    // Nodes are mutated in place. Rebuild for tree edits and classification updates.
    const lines = useMemo(() => {
        function onMenu(event: React.MouseEvent, node: StateTreeNode) {
            event.preventDefault();
            setMenu({ node, x: event.clientX, y: event.clientY });
        }

        return groupMoves(stateTreeRootNode).map(group => <LineGroup
            key={group.nodes[0].id}
            {...group}
            onMoveClick={onMoveClick}
            onMenu={onMenu}
        />);
    }, [stateTreeRootNode, revision, onMoveClick]);

    useEffect(() => setMenu(undefined), [stateTreeRootNode]);
    useEffect(() => {
        if (!menu) return;
        const close = () => setMenu(undefined);
        window.addEventListener("click", close);
        window.addEventListener("scroll", close, true);
        return () => {
            window.removeEventListener("click", close);
            window.removeEventListener("scroll", close, true);
        };
    }, [menu]);

    function editMove(action: "delete" | "promote") {
        const node = menu?.node;
        if (!node?.parent) return;
        const siblings = node.parent.children;
        const index = siblings.indexOf(node);
        if (index < 0) return;

        const board = useAnalysisBoardStore.getState();
        siblings.splice(index, 1);
        if (action === "promote") {
            siblings.unshift(node);
            board.setCurrentStateTreeNode(node);
        } else {
            if (node.mainline && siblings.length) {
                for (const next of getNodeChain(siblings[0])) next.mainline = true;
            }
            if (findNodeRecursively(node, child => child === board.currentStateTreeNode)) {
                board.setCurrentStateTreeNode(node.parent);
            }
        }
        board.dispatchCurrentNodeUpdate();
    }

    return <div>
        {lines.length ? lines : <i className={styles.addNodePrompt}>
            {t("stateTreeEditor.addNodePrompt")}
        </i>}
        {menu && <ContextMenu
            position={menu}
            options={[
                {
                    icon: iconInterfaceDelete,
                    label: t("stateTreeEditor.moveContextMenu.delete"),
                    onSelect: () => editMove("delete")
                },
                {
                    icon: iconInterfaceUp,
                    label: t("stateTreeEditor.moveContextMenu.promote"),
                    onSelect: () => editMove("promote")
                }
            ]}
        />}
    </div>;
}

export default memo(StateTreeEditor);
