import type { Request, Response } from "express";
import { env } from "../config/env";
import { authService } from "../services/auth.service";
import type { LoginInput, SignupInput } from "../validators/auth.validator";

const REFRESH_COOKIE_NAME = "distriflow_refresh_token";
const COOKIE_SAMESITE = (process.env.COOKIE_SAMESITE as "lax" | "none" | "strict") || "lax";
const COOKIE_SECURE_FLAG = COOKIE_SAMESITE === "none" || env.COOKIE_SECURE || env.NODE_ENV === "production";

function setRefreshCookie(res: Response, token: string, expiresAt: Date): void {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: COOKIE_SECURE_FLAG,
    sameSite: COOKIE_SAMESITE,
    path: "/api/auth",
    expires: expiresAt,
  });
}

function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: COOKIE_SECURE_FLAG,
    sameSite: COOKIE_SAMESITE,
    path: "/api/auth",
  });
}

export const authController = {
  async signup(req: Request, res: Response): Promise<void> {
    const result = await authService.signup(req.body as SignupInput);
    res.status(201).json({ success: true, data: result });
  },

  async login(req: Request, res: Response): Promise<void> {
    const session = await authService.login(req.body as LoginInput);
    setRefreshCookie(res, session.refreshToken, session.refreshExpiresAt);
    res.json({
      success: true,
      data: {
        accessToken: session.accessToken,
        user: session.user,
      },
    });
  },

  async refresh(req: Request, res: Response): Promise<void> {
    const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    try {
      const session = await authService.refresh(rawToken);
      setRefreshCookie(res, session.refreshToken, session.refreshExpiresAt);
      res.json({
        success: true,
        data: {
          accessToken: session.accessToken,
          user: session.user,
        },
      });
    } catch (err) {
      clearRefreshCookie(res);
      throw err;
    }
  },

  async logout(req: Request, res: Response): Promise<void> {
    const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    await authService.logout(rawToken);
    clearRefreshCookie(res);
    res.json({ success: true, message: "Signed out successfully" });
  },

  async me(req: Request, res: Response): Promise<void> {
    const user = await authService.getMe(req.user!.id);
    res.json({ success: true, data: user });
  },
};

