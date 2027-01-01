import { Op, type WhereOptions } from "sequelize";
import { User, type UserRole, type UserStatus } from "../models/user.model";
import type { ListUsersQuery } from "../validators/user.validator";

export interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  status: UserStatus;
  companyName?: string | null;
  phone?: string | null;
  region?: string | null;
}

export const userRepository = {
  async findByEmail(email: string): Promise<User | null> {
    return User.findOne({ where: { email } });
  },

  async findById(id: number): Promise<User | null> {
    return User.findByPk(id);
  },

  async create(data: CreateUserData): Promise<User> {
    return User.create(data);
  },

  async findPending(): Promise<User[]> {
    return User.findAll({
      where: { status: "pending" },
      attributes: { exclude: ["passwordHash"] },
      order: [["createdAt", "DESC"]],
    });
  },

  async findPaginated(query: ListUsersQuery): Promise<{ rows: User[]; count: number }> {
    const where: WhereOptions<User> = {};
    if (query.status) {
      where.status = query.status;
    }
    if (query.role) {
      where.role = query.role;
    }
    if (query.search) {
      const pattern = `%${query.search}%`;
      Object.assign(where, {
        [Op.or]: [
          { name: { [Op.like]: pattern } },
          { email: { [Op.like]: pattern } },
          { companyName: { [Op.like]: pattern } },
        ],
      });
    }

    return User.findAndCountAll({
      where,
      attributes: { exclude: ["passwordHash"] },
      order: [["createdAt", "DESC"]],
      limit: query.limit,
      offset: (query.page - 1) * query.limit,
    });
  },

  async deleteById(id: number): Promise<number> {
    return User.destroy({ where: { id } });
  },
};

