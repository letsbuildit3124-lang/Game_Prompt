import { Request, Response, NextFunction } from 'express';
import { env } from '../../config/env.js';
import { AUTH_COOKIE_NAME, AuthenticatedRequest } from '../../middleware/auth.middleware.js';
import { loginSchema, registerSchema } from './auth.validator.js';
import { getUserProfile, loginUser, registerUser } from './auth.service.js';

function setSessionCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.COOKIE_SECURE,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/',
  });
}

export async function registerController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = registerSchema.parse(req.body);
    const { user, token } = await registerUser(input);
    setSessionCookie(res, token);
    res.status(201).json({
      success: true,
      data: { user, token },
    });
  } catch (err) {
    next(err);
  }
}

export async function loginController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = loginSchema.parse(req.body);
    const { user, token } = await loginUser(input);
    setSessionCookie(res, token);
    res.status(200).json({
      success: true,
      data: { user, token },
    });
  } catch (err) {
    next(err);
  }
}

export function logoutController(_req: Request, res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.COOKIE_SECURE,
    path: '/',
  });
  res.status(200).json({ success: true, data: { message: 'Signed out successfully' } });
}

export async function meController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await getUserProfile(req.user!.id);
    res.status(200).json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
}
