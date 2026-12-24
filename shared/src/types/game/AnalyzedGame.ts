import z from "zod";

import { Game, gameSchema } from "./Game";
import { gameAnalysisSchema, SerializedGameAnalysis } from "./GameAnalysis";

export const analyzedGameSchema = gameSchema.extend(gameAnalysisSchema.shape);

export type AnalyzedGame = z.infer<typeof analyzedGameSchema>;

export type SerializedAnalyzedGame = Game & SerializedGameAnalysis;

export default AnalyzedGame;