import { Router } from "express";

import publicApiRouter from "./public";
import accountRouter from "./account";
import analyzeRouter from "./analysis/analyze";
import archiveRouter from "./analysis/archive";

const router = Router();

router.use("/api",
    publicApiRouter,
    accountRouter,
    analyzeRouter,
    archiveRouter
);

export default router;