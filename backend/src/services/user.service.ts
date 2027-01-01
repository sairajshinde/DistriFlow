import { cacheDeleteByPrefix } from "../config/redis";
import { refreshTokenRepository } from "../repositories/refresh-token.repository";
import { userRepository } from "../repositories/user.repository";
import { AppError } from "../utils/app-error";
import { buildPaginationMeta } from "../utils/pagination";
import type { ListUsersQuery, UpdateUserStatusInput } from "../validators/user.validator";

export const userService = {
  async listUsers(query: ListUsersQuery) {
    const { rows, count } = await userRepository.findPaginated(query);
    return {
      items: rows.map((u) => u.toPublicJSON()),
      pagination: buildPaginationMeta(query.page, query.limit, count),
    };
  },

  async listPending() {
    const users = await userRepository.findPending();
    return users.map((u) => u.toPublicJSON());
  },

  async updateStatus(userId: number, input: UpdateUserStatusInput, actorId: number) {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw AppError.notFound("User not found");
    }
    if (user.id === actorId && input.status !== "approved") {
      throw AppError.badRequest("You cannot deactivate your own admin account");
    }

    user.status = input.status;
    await user.save();

    if (input.status !== "approved") {
      await refreshTokenRepository.revokeAllForUser(user.id);
    }

    await cacheDeleteByPrefix("dashboard:");
    return user.toPublicJSON();
  },

  async deleteUser(userId: number, actorId: number) {
    if (userId === actorId) {
      throw AppError.badRequest("You cannot delete your own account");
    }
    const user = await userRepository.findById(userId);
    if (!user) {
      throw AppError.notFound("User not found");
    }
    await userRepository.deleteById(userId);
    await cacheDeleteByPrefix("dashboard:");
  },
};

