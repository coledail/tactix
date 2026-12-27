import React from "react";
import { useTranslation } from "react-i18next";
import { Options as HotkeyOptions, useHotkeys } from "react-hotkeys-hook";

import { getNodeChain } from "shared/types/game/position/StateTreeNode";
import useAnalysisGameStore from "@analysis/stores/AnalysisGameStore";
import useAnalysisBoardStore from "@analysis/stores/AnalysisBoardStore";
import playBoardSound from "@/lib/boardSounds";

import MoveJump from "./MoveJump";
import StateTreeTraverserProps from "./StateTreeTraverserProps";
import * as styles from "./StateTreeTraverser.module.css";

import iconInterfaceStart from "@assets/img/interface/start.svg";
import iconInterfaceBack from "@assets/img/interface/previous.svg";
import iconInterfaceNext from "@assets/img/interface/next.svg";
import iconInterfaceEnd from "@assets/img/interface/end.svg";


const hotkeyConfig: HotkeyOptions = { preventDefault: true };

function StateTreeTraverser({ className, style }: StateTreeTraverserProps) {
    const { t } = useTranslation("analysis");

    const { analysisGame, gameAnalysisOpen } = useAnalysisGameStore();

    const {
        currentStateTreeNode,
        setCurrentStateTreeNode
    } = useAnalysisBoardStore();

    function traverseToBeginning() {
        setCurrentStateTreeNode(analysisGame.stateTree);
    }

    function traverseToEnd() {
        const finalNode = getNodeChain(analysisGame.stateTree).at(-1)
            || analysisGame.stateTree;

        setCurrentStateTreeNode(finalNode);
        playBoardSound(finalNode);
    }

    function traverseBackwards() {
        if (!currentStateTreeNode.parent) return;

        setCurrentStateTreeNode(currentStateTreeNode.parent);
        playBoardSound(currentStateTreeNode);
    }

    function traverseForwards() {
        setCurrentStateTreeNode(currentNode => {
            const priorityChild = currentNode.children.at(0);

            if (priorityChild) {
                playBoardSound(priorityChild);

                return priorityChild;
            } else {
                return currentNode;
            }
        });
    }

    useHotkeys("up, shift+left", traverseToBeginning, hotkeyConfig);
    useHotkeys("down, shift+right", traverseToEnd, hotkeyConfig);
    useHotkeys("left", traverseBackwards, hotkeyConfig);
    useHotkeys("right", traverseForwards, hotkeyConfig);

    return <div className={`${styles.wrapper} ${className}`} style={style}>
        {[
            { icon: iconInterfaceStart, label: t("stateTreeTraverser.beginning"), onClick: traverseToBeginning },
            { icon: iconInterfaceBack, label: t("stateTreeTraverser.back"), onClick: traverseBackwards },
            { icon: iconInterfaceNext, label: t("stateTreeTraverser.next"), onClick: traverseForwards },
            { icon: iconInterfaceEnd, label: t("stateTreeTraverser.end"), onClick: traverseToEnd }
        ].map(({ icon, label, onClick }) => <React.Fragment key={icon}>
            {gameAnalysisOpen && icon === iconInterfaceNext && <MoveJump/>}
            <button
                type="button"
                className={styles.moveButton}
                onClick={onClick}
                aria-label={label}
                data-tooltip-id="analysis-controls"
                data-tooltip-content={label}
                data-tooltip-place="top"
            >
                <img src={icon} width={26} alt="" />
            </button>
        </React.Fragment>)}
    </div>;
}

export default StateTreeTraverser;
