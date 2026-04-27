import type { Request, Response, NextFunction } from "express";
import { AnalyticsService } from "./analytics.service.js";
import { sendSuccess } from "../../core/utils/response.js";
import logger from "../../config/logger.js";
import type { UserRepository } from "../user/user.repository.js";

export class AnalyticsController {
  constructor(
    private service: AnalyticsService,
    private userRepository: UserRepository
  ) {}

  appSession = async (req: Request, res: Response, next: NextFunction) => {
    try {
      logger.info("AnalyticsController.appSession called");
      const { fingerprint, platform, appVersion, isFirstInstall } = req.body;
      const ipAddress = req.ip || req.socket.remoteAddress || "unknown";
      const userAgent = req.headers["user-agent"] || "unknown";
      // If auth middleware logic ran, we might have req.user (optional)

      const userUuid = (req as any).user?.id;

      let userId = undefined;
      if (userUuid) {
        const user = await this.userRepository.findByUuid(userUuid);
        if (user) {
          userId = user.id;
        }
      }

      const result = await this.service.trackAppSession({
        fingerprint,
        ipAddress: ipAddress as string,
        userAgent,
        platform: platform || "ANDROID",
        appVersion,
        userId,
        isFirstInstall: isFirstInstall === true || isFirstInstall === "true",
      });

      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  };
}
