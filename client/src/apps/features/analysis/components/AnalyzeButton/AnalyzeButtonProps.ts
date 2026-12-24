import { CSSProperties } from "react";

interface AnalyzeButtonProps {
    style?: CSSProperties;
    disabled?: boolean;
    onClick?: () => void;
    labelKey?: "analyzeButton"
        | "analyzeGameButton"
        | "analyzeLatestGameButton"
        | "analyzeSelectedGameButton";
}

export default AnalyzeButtonProps;
