import React, { useEffect, useRef } from "react";

import { prepareBoardAudio, releaseBoardAudio } from "@/lib/boardAudio";
import useResizeObserver from "@/hooks/useResizeObserver";
import AnalysisPanel from "@analysis/components/AnalysisPanel";
import { prioritizeInteraction } from "@analysis/lib/analysisResponsiveness";

import BoardArea from "./BoardArea";
import * as styles from "./Analysis.module.css";

function Analysis() {
    const sectionRef = useRef<HTMLDivElement>(null);
    const { innerHeight } = useResizeObserver(sectionRef);

    useEffect(() => {
        const events = ["pointerdown", "pointerup", "click", "keydown", "wheel"];
        const prioritizeDrag = (event: PointerEvent) => {
            if (event.buttons) prioritizeInteraction();
        };
        for (const event of events) {
            window.addEventListener(event, prioritizeInteraction, { capture: true, passive: true });
        }
        window.addEventListener("pointermove", prioritizeDrag, { capture: true, passive: true });
        return () => {
            for (const event of events) {
                window.removeEventListener(event, prioritizeInteraction, true);
            }
            window.removeEventListener("pointermove", prioritizeDrag, true);
        };
    }, []);

    useEffect(() => {
        const gestures = ["touchend", "mousedown", "keydown", "pointerup", "click"];
        for (const event of gestures) {
            window.addEventListener(event, prepareBoardAudio, { capture: true, passive: true });
        }
        return () => {
            for (const event of gestures) window.removeEventListener(event, prepareBoardAudio, true);
            releaseBoardAudio();
        };
    }, []);

    return <div className={styles.wrapper}>
        <div className={styles.analysisSection} ref={sectionRef}>
            <BoardArea availableHeight={innerHeight}/>

            <AnalysisPanel className={styles.panel} />
        </div>
    </div>;
}

export default Analysis;
