import { create } from "zustand";

import { EngineLine } from "shared/types/game/position/EngineLine";

interface RealtimeEngineStore {
    displayedEngineLines: EngineLine[];

    setDisplayedEngineLines: (lines: EngineLine[]) => void;
}

const useRealtimeEngineStore = create<RealtimeEngineStore>((set, get) => ({
    displayedEngineLines: [],

    setDisplayedEngineLines(lines) {
        const previous = get().displayedEngineLines;
        if (previous.length === lines.length && previous.every((line, i) => line === lines[i])) return;
        set({ displayedEngineLines: lines });
    }
}));

export default useRealtimeEngineStore;
