import { CSSProperties } from "react";

interface AnalyzeButtonProps {
    style?: CSSProperties;
    onClick?: () => void;
    labelKey?: "analyzeButton"
        | "analyzeGameButton"
        | "analyzeLatestGameButton"
        | "analyzeSelectedGameButton";
}

export default AnalyzeButtonProps;