import React, { useRef } from "react";

import useResizeObserver from "@/hooks/useResizeObserver";
import AnalysisPanel from "@analysis/components/AnalysisPanel";

import BoardArea from "./BoardArea";
import * as styles from "./Analysis.module.css";

function Analysis() {
    const sectionRef = useRef<HTMLDivElement>(null);
    const { innerHeight } = useResizeObserver(sectionRef);

    return <div className={styles.wrapper}>
        <div className={styles.analysisSection} ref={sectionRef}>
            <BoardArea availableHeight={innerHeight}/>

            <AnalysisPanel className={styles.panel} />
        </div>
    </div>;
}

export default Analysis;