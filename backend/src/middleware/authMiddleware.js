import env from '../config/env.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { verifyAuthToken } from '../utils/token.js';

export async function protect(req, _res, next) {
  try {
    let token = req.cookies?.[env.cookieName];

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return next(new AppError('Authentication required. Please sign in.', 401));
    }

    let decoded;
    try {
      decoded = verifyAuthToken(token);
    } catch {
      return next(new AppError('Session expired or invalid. Please sign in again.', 401));
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return next(new AppError('Account no longer exists. Please sign in again.', 401));
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}
