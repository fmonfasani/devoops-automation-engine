import { Request, Response, NextFunction } from 'express';
import { config } from '../../config';

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace('Bearer ', '');

  if (!token || token !== config.api.token) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  next();
}
