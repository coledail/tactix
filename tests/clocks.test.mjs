import assert from "node:assert/strict";
import test from "node:test";
import { defaultRootNode } from "shared/constants/utils";
import { addChildMove } from "shared/types/game/position/StateTreeNode";
import { clockHistory } from "../client/src/apps/features/analysis/components/AnalysisPanel/Lab/clocks.ts";

test("clock history respects increments, missing readings, subsecond clocks and edited lines", () => {
    const root = structuredClone(defaultRootNode);
    ["e4", "e5", "Nf3", "Nc6", "Bc4"].reduce(addChildMove, root);
    const pgn = '[TimeControl "180+2"]\n\n1. e4 {[%clk 0:02:57.8]} e5 2. Nf3 {[%clk 0:02:55]} Nc6 {[%clk 0:02:29]} 3. Bb5 {[%clk 0:02:10]} *';
    assert.deepEqual(clockHistory(root, pgn).map(row => [row.label, row.time, row.spent]), [
        ["1.e4", 177.8, 4.2], ["2.Nf3", 175, 4.8], ["2…Nc6", 149, undefined]
    ]);
    assert.equal(clockHistory(root, pgn.replace("180+2", "?"))[1].spent, undefined);
    assert.deepEqual(clockHistory(root, "invalid [%clk"), []);
});
