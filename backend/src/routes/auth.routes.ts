import { Router } from "express";
import { authController } from "../controllers/auth.controller";
import { authenticate } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { asyncHandler } from "../utils/async-handler";
import { loginSchema, signupSchema } from "../validators/auth.validator";

const router = Router();

/**
 * @swagger
 * /auth/signup:
 *   post:
 *     summary: Register a new dealer or distributor (pending admin approval)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name: { type: string }
 *               email: { type: string, format: email }
 *               password: { type: string, minLength: 6 }
 *               role: { type: string, enum: [dealer, distributor] }
 *               companyName: { type: string }
 *               phone: { type: string }
 *               region: { type: string }
 *     responses:
 *       201:
 *         description: Registration submitted
 */
router.post("/signup", validate({ body: signupSchema }), asyncHandler(authController.signup));

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Sign in and receive access token + HTTP-only refresh cookie
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string }
 *     responses:
 *       200:
 *         description: Authenticated session created
 */
router.post("/login", validate({ body: loginSchema }), asyncHandler(authController.login));

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     summary: Rotate HTTP-only refresh token and issue a new access token
 *     tags: [Auth]
 *     responses:
 *       200:
 *         description: New access token issued
 */
router.post("/refresh", asyncHandler(authController.refresh));

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Revoke refresh token and clear session cookie
 *     tags: [Auth]
 *     responses:
 *       200:
 *         description: Signed out
 */
router.post("/logout", asyncHandler(authController.logout));

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Get current authenticated user profile
 *     tags: [Auth]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: Current user profile
 */
router.get("/me", authenticate, asyncHandler(authController.me));

export default router;

