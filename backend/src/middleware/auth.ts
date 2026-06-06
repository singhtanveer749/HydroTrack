import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: 'User' | 'Admin';
  };
}

export const authMiddleware = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authorization token missing or invalid' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const secret = process.env.JWT_SECRET || 'hydrotrack_jwt_secret_key_2026';
    const decoded = jwt.verify(token, secret) as {
      id: string;
      email: string;
      role: 'User' | 'Admin';
    };
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Token verification failed or expired' });
  }
};

export const adminOnlyMiddleware = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (!req.user || req.user.role !== 'Admin') {
    return res.status(403).json({ error: 'Forbidden: Admin access only' });
  }
  next();
};
