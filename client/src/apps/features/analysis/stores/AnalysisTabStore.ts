import { create } from "zustand";

import AnalysisTab from "@analysis/constants/AnalysisTab";

interface AnalysisTabStore {
    tool?: "labRetry" | "labControl" | "labSpar";
    activeTab: AnalysisTab;

    setActiveTab: (tab: AnalysisTab) => void;
}

const useAnalysisTabStore = create<AnalysisTabStore>(set => ({
    activeTab: AnalysisTab.REPORT,

    setActiveTab(tab) {
        set({ activeTab: tab, tool: undefined });
    }
}));

export default useAnalysisTabStore;