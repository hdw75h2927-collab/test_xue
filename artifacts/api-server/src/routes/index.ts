import { Router, type IRouter } from "express";
import healthRouter from "./health";
import chatRouter from "./chat";
import syncRouter from "./sync";
import authRouter from "./auth";
import integrationsRouter from "./integrations";
import voiceRouter from "./voice";
import contactsRouter from "./telegram-contacts";
import secretRouter from "./telegram-secret";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(chatRouter);
router.use(syncRouter);
router.use(integrationsRouter);
router.use(voiceRouter);
router.use(contactsRouter);
router.use(secretRouter);

export default router;
