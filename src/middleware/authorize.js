import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { USER_ROLES } from '../constants/roles.js';

/**
 * Role-based authorization middleware
 *
 * authenticate middleware এর পরে চালাতে হবে (req.user তখন উপলব্ধ)
 * নির্দিষ্ট role ছাড়া অন্য কেউ API তে ঢুকতে পারবে না
 *
 * উদাহরণ: router.get('/admin', authenticate, requireAdmin, handler)
 */
export const authorizeRoles = (...roles) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Unauthorized'));
  }

  if (!roles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to access this resource.'));
  }

  next();
};

/** শুধু admin role এর জন্য shortcut */
export const requireAdmin = authorizeRoles(USER_ROLES.ADMIN);
