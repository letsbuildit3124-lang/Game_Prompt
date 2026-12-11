import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../../middleware/auth.middleware.js';
import {
  loginController,
  logoutController,
  meController,
  registerController,
} from './auth.controller.js';

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many authentication attempts. Please try again shortly.',
    },
  },
});

export const authRouter = Router();

authRouter.post('/register', authLimiter, registerController);
authRouter.post('/login', authLimiter, loginController);
authRouter.post('/logout', logoutController);
authRouter.get('/me', requireAuth, meController);
