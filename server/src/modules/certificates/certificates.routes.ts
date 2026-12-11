import { Router, Response, NextFunction } from 'express';
import { Certificate } from '../../database/models/index.js';
import { AuthenticatedRequest, requireAuth } from '../../middleware/auth.middleware.js';
import { NotFoundError } from '../../utils/errors.js';

export const certificatesRouter = Router();

certificatesRouter.get('/me', requireAuth, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const cert = await Certificate.findOne({ userId: req.user!.id }).lean();
    if (!cert) {
      res.status(200).json({ success: true, data: { certificate: null, eligible: false } });
      return;
    }
    res.status(200).json({ success: true, data: { certificate: cert, eligible: true } });
  } catch (err) {
    next(err);
  }
});

certificatesRouter.get('/verify/:certificateId', async (req, res: Response, next: NextFunction) => {
  try {
    const cert = await Certificate.findOne({ certificateId: req.params.certificateId }).lean();
    if (!cert) {
      throw new NotFoundError('Certificate not found');
    }
    res.status(200).json({
      success: true,
      data: {
        certificate: {
          certificateId: cert.certificateId,
          learnerDisplayName: cert.learnerDisplayName,
          courseTitle: cert.courseTitle,
          achievementTitle: cert.achievementTitle,
          issuedAt: cert.issuedAt,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});
