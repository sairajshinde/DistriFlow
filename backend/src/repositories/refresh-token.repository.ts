import { Op } from "sequelize";
import { RefreshToken } from "../models/refresh-token.model";

export interface CreateRefreshTokenData {
  userId: number;
  jti: string;
  tokenHash: string;
  expiresAt: Date;
}

export const refreshTokenRepository = {
  async create(data: CreateRefreshTokenData): Promise<RefreshToken> {
    return RefreshToken.create(data);
  },

  async findByJti(jti: string): Promise<RefreshToken | null> {
    return RefreshToken.findOne({ where: { jti } });
  },

  async revokeByJti(jti: string): Promise<void> {
    await RefreshToken.update({ revokedAt: new Date() }, { where: { jti, revokedAt: null } });
  },

  async revokeAllForUser(userId: number): Promise<void> {
    await RefreshToken.update(
      { revokedAt: new Date() },
      { where: { userId, revokedAt: null } }
    );
  },

  async deleteExpired(): Promise<number> {
    return RefreshToken.destroy({
      where: {
        expiresAt: { [Op.lt]: new Date() },
      },
    });
  },
};

