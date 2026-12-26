export enum Classification {
    BRILLIANT = "brilliant",
    CRITICAL = "critical",
    BEST = "best",
    EXCELLENT = "excellent",
    OKAY = "okay",
    TRICKY = "tricky",
    INACCURACY = "inaccuracy",
    MISTAKE = "mistake",
    BLUNDER = "blunder",
    THEORY = "theory",
    FORCED = "forced"
}

// https://en.wikipedia.org/wiki/Portable_Game_Notation#Standard_NAGs
export const classifNags: Record<string, string | undefined> = {
    [Classification.BRILLIANT]: "$3",
    [Classification.CRITICAL]: "$1",
    [Classification.INACCURACY]: "$6",
    [Classification.MISTAKE]: "$2",
    [Classification.BLUNDER]: "$4",
    [Classification.TRICKY]: "$5"
};