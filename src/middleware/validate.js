import { ApiError } from '../utils/ApiError.js';

export const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    const message = result.error.issues
      .map((issue) => {
        const field = issue.path.length > 0 ? issue.path.join('.') : 'request';
        return `${field}: ${issue.message}`;
      })
      .join(', ');
    return next(new ApiError(400, message));
  }

  req.body = result.data;
  next();
};
