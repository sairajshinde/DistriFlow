import bcrypt from "bcrypt";
import { env } from "../config/env";
import { refreshTokenRepository } from "../repositories/refresh-token.repository";
import { userRepository } from "../repositories/user.repository";
import { AppError } from "../utils/app-error";
import {
  generateJti,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../utils/jwt";
import type { LoginInput, SignupInput } from "../validators/auth.validator";

export interface AuthSessionResult {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
  user: ReturnType<import("../models/user.model").User["toPublicJSON"]>;
}

async function issueSession(user: import("../models/user.model").User): Promise<AuthSessionResult> {
  const jti = generateJti();
  const accessToken = signAccessToken({
    sub: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  });
  const refreshToken = signRefreshToken(user.id, jti);
  const refreshExpiresAt = new Date(
    Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000
  );

  await refreshTokenRepository.create({
    userId: user.id,
    jti,
    tokenHash: hashToken(refreshToken),
    expiresAt: refreshExpiresAt,
  });

  return {
    accessToken,
    refreshToken,
    refreshExpiresAt,
    user: user.toPublicJSON(),
  };
}

export const authService = {
  async signup(input: SignupInput) {
    const existing = await userRepository.findByEmail(input.email);
    if (existing) {
      throw AppError.conflict("An account with this email already exists");
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await userRepository.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: input.role,
      status: "pending",
      companyName: input.companyName ?? null,
      phone: input.phone ?? null,
      region: input.region ?? null,
    });

    return {
      message: "Registration submitted successfully. Awaiting admin approval.",
      user: user.toPublicJSON(),
    };
  },

  async login(input: LoginInput): Promise<AuthSessionResult> {
    const user = await userRepository.findByEmail(input.email);
    if (!user) {
      throw AppError.unauthorized("Invalid email or password");
    }

    const valid = await user.matchPassword(input.password);
    if (!valid) {
      throw AppError.unauthorized("Invalid email or password");
    }

    if (user.status === "pending") {
      throw AppError.forbidden("Your account is awaiting admin approval");
    }
    if (user.status === "rejected") {
      throw AppError.forbidden("Your onboarding request was rejected. Contact support.");
    }

    return issueSession(user);
  },

  async refresh(rawRefreshToken: string | undefined): Promise<AuthSessionResult> {
    if (!rawRefreshToken) {
      throw AppError.unauthorized("Missing refresh token");
    }

    let payload;
    try {
      payload = verifyRefreshToken(rawRefreshToken);
    } catch {
      throw AppError.unauthorized("Invalid or expired refresh token");
    }

    const stored = await refreshTokenRepository.findByJti(payload.jti);
    if (!stored || stored.userId !== payload.sub) {
      throw AppError.unauthorized("Refresh token not recognized");
    }

    if (stored.revokedAt) {
      // Potential token reuse — revoke all active sessions for the user
      await refreshTokenRepository.revokeAllForUser(payload.sub);
      throw AppError.unauthorized("Refresh token has already been rotated. Please sign in again.");
    }

    if (stored.expiresAt.getTime() < Date.now()) {
      throw AppError.unauthorized("Refresh token expired");
    }

    if (stored.tokenHash !== hashToken(rawRefreshToken)) {
      await refreshTokenRepository.revokeAllForUser(payload.sub);
      throw AppError.unauthorized("Refresh token mismatch");
    }

    const user = await userRepository.findById(payload.sub);
    if (!user || user.status !== "approved") {
      await refreshTokenRepository.revokeByJti(payload.jti);
      throw AppError.unauthorized("Account is not active");
    }

    // Rotate: revoke old token and issue new pair
    await refreshTokenRepository.revokeByJti(payload.jti);
    return issueSession(user);
  },

  async logout(rawRefreshToken: string | undefined): Promise<void> {
    if (!rawRefreshToken) return;
    try {
      const payload = verifyRefreshToken(rawRefreshToken);
      await refreshTokenRepository.revokeByJti(payload.jti);
    } catch {
      // Best-effort logout revocation
    }
  },

  async getMe(userId: number) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw AppError.notFound("User not found");
    }
    return user.toPublicJSON();
  },
};

