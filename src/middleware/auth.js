import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { findUserById } from '../services/authService.js';

/**
 * JWT Authentication middleware (re-authentication এর মূল অংশ)
 *
 * প্রতিটি protected API রিকোয়েস্টে চলে:
 * 1. Authorization: Bearer <token> হেডার পড়ে
 * 2. jwt.verify() দিয়ে টোকেনের স্বাক্ষর ও মেয়াদ যাচাই করে
 * 3. টোকেনের sub (user id) দিয়ে DB থেকে ইউজার খোঁজে
 * 4. সফল হলে req.user এ ইউজার বসায় — পরের controller/service এ ব্যবহার হয়
 *
 * Frontend থেকে GET /auth/me, POST /logout, PATCH /profile — সব এখান দিয়ে যায়
 */
export const authenticate = async (req, _res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    return next(new ApiError(401, 'Unauthorized'));
  }

  const token = authHeader.slice(7);

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const user = await findUserById(payload.sub);

    if (!user) {
      return next(new ApiError(401, 'Unauthorized'));
    }

    req.user = user;
    next();
  } catch {
    next(new ApiError(401, 'Unauthorized'));
  }
};
