import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User, UserRole } from '../database/models/index.js';
import { UnauthorizedError, ForbiddenError } from '../utils/errors.js';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    displayName: string;
    role: UserRole;
  };
}

interface JwtPayload {
  sub: string;
  role: UserRole;
}

export const AUTH_COOKIE_NAME = 'pq_session';

export async function requireAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    let token: string | undefined = req.cookies?.[AUTH_COOKIE_NAME];

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.slice(7).trim();
    }

    if (!token) {
      throw new UnauthorizedError('Authentication required. Please sign in.');
    }

    let decoded: JwtPayload;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    } catch {
      throw new UnauthorizedError('Session expired or invalid. Please sign in again.');
    }

    const user = await User.findById(decoded.sub).lean();
    if (!user || !user.isActive) {
      throw new UnauthorizedError('Account not found or inactive.');
    }

    req.user = {
      id: String(user._id),
      email: user.email,
      displayName: user.displayName,
      role: user.role,
    };

    next();
  } catch (err) {
    next(err);
  }
}

export function requireAdmin(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    next(new UnauthorizedError());
    return;
  }
  if (req.user.role !== 'admin') {
    next(new ForbiddenError('Administrator access required'));
    return;
  }
  next();
}
