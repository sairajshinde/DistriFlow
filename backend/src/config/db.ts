import { Sequelize, type Options } from "sequelize";
import { env } from "./env";
import { logger } from "./logger";

function buildSslOptions(): Options["dialectOptions"] | undefined {
  const urlRequestsSsl =
    env.MYSQL_URL !== undefined &&
    /ssl-mode=REQUIRED|ssl=true|sslmode=require/i.test(env.MYSQL_URL);

  if (!env.DB_SSL && !urlRequestsSsl) {
    return undefined;
  }

  return {
    ssl: {
      minVersion: "TLSv1.2",
      rejectUnauthorized: env.DB_SSL_REJECT_UNAUTHORIZED,
    },
  };
}

function createSequelize(): Sequelize {
  const commonOptions: Options = {
    dialect: "mysql",
    logging: (sql) => logger.debug({ sql }, "sequelize"),
    dialectOptions: buildSslOptions(),
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
  };

  if (env.MYSQL_URL && env.MYSQL_URL.trim().length > 0) {
    // Strip ssl-mode query parameter so mysql2 uses dialectOptions.ssl cleanly
    const cleanUrl = env.MYSQL_URL.replace(/([?&])ssl-mode=[^&]*(&?)/i, (_m, p1, p2) =>
      p2 ? p1 : ""
    ).replace(/[?&]$/, "");
    return new Sequelize(cleanUrl, commonOptions);
  }

  return new Sequelize(env.DB_NAME, env.DB_USER, env.DB_PASS, {
    ...commonOptions,
    host: env.DB_HOST,
    port: env.DB_PORT,
  });
}

export const sequelize = createSequelize();

export async function connectDB(): Promise<void> {
  await sequelize.authenticate();
  logger.info(
    {
      source: env.MYSQL_URL ? "MYSQL_URL" : "DB_*",
      host: env.MYSQL_URL ? "cloud-url" : env.DB_HOST,
      ssl: Boolean(buildSslOptions()),
    },
    "MySQL connected"
  );
}

export async function pingDB(): Promise<"up" | "down"> {
  try {
    await sequelize.authenticate();
    return "up";
  } catch (err) {
    logger.warn({ err }, "MySQL health ping failed");
    return "down";
  }
}

