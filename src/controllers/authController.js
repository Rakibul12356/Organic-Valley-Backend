import { ApiError } from '../utils/ApiError.js';
import { REGISTERABLE_ROLES } from '../constants/roles.js';
import {
  buildAuthResponse,
  createUser,
  findUserByCredentials,
  findUserByEmail,
  updateUserProfile,
} from '../services/authService.js';

/**
 * লগইন — ইমেইল ও পাসওয়ার্ড যাচাই করে JWT + user রিটার্ন (role DB থেকে নেওয়া হয়)
 * Frontend: authApi.login() → AuthContext.login()
 */
export const login = async (req) => {
  const { email, password } = req.body;
  const user = await findUserByCredentials(email, password);

  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  return buildAuthResponse(user);
};

/**
 * রেজিস্টার — শুধু customer ও farmer (admin public registration এ নেই)
 * সফল হলে সাথে সাথে JWT দেয় যাতে আলাদা login লাগে না
 * Frontend: authApi.register() → AuthContext.register()
 */
export const register = async (req) => {
  if (!REGISTERABLE_ROLES.includes(req.body.role)) {
    throw new ApiError(403, 'Admin accounts cannot be created through registration.');
  }

  const existing = await findUserByEmail(req.body.email);

  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const user = await createUser(req.body);
  return buildAuthResponse(user);
};

/** লগআউট — JWT stateless, তাই server এ টোকেন মুছে না; client localStorage clear করে */
export const logout = async () => ({ success: true });

/**
 * বর্তমান লগইন ইউজার — re-authentication / session verify এর জন্য
 * Frontend অ্যাপ লোডে authApi.getMe() কল করে (AuthContext.verifySession)
 * authenticate middleware আগে req.user সেট করে দেয়
 */
export const getMe = async (req) => ({ user: req.user });

/** প্রোফাইল আপডেট — authenticate দিয়ে যাচাইকৃত ইউজারের তথ্য পরিবর্তন */
export const updateProfile = async (req) => {
  const user = await updateUserProfile(req.user.id, req.body);
  return { user };
};
