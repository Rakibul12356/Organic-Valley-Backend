import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/database.js';
import { env } from '../config/env.js';

const mapUser = (user) => {
  if (!user) return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
    phone: user.phone,
    address: user.address,
    bio: user.bio,
    ...(user.role === 'farmer' && {
      farmName: user.farmName,
      specialization: user.specialization,
      farmSize: user.farmSize,
      farmSizeUnit: user.farmSizeUnit,
    }),
  };
};

/** authenticate middleware এ JWT verify এর পর user খোঁজার জন্য */
export const findUserById = async (id) => {
  const user = await prisma.user.findUnique({ where: { id } });
  return mapUser(user);
};

export const findUserByEmail = async (email) => {
  const user = await prisma.user.findFirst({
    where: {
      email: {
        equals: email,
        mode: 'insensitive',
      },
    },
  });

  return user ? { ...user, public: mapUser(user) } : null;
};

export const findUserByCredentials = async (email, password) => {
  const record = await findUserByEmail(email);

  if (!record) {
    return null;
  }

  const isValid = await bcrypt.compare(password, record.passwordHash);
  return isValid ? record.public : null;
};

export const createUser = async (payload) => {
  const passwordHash = await bcrypt.hash(payload.password, 12);
  const name = `${payload.firstName} ${payload.lastName}`.trim();

  const user = await prisma.user.create({
    data: {
      email: payload.email,
      passwordHash,
      name,
      role: payload.role,
      avatar: payload.avatar || null,
      phone: payload.phone || null,
      address: payload.address || null,
      bio: payload.bio || '',
      farmName: payload.role === 'farmer' ? payload.farmName : null,
      specialization: payload.role === 'farmer' ? payload.specialization || null : null,
      farmSize: payload.role === 'farmer' ? payload.farmSize || null : null,
      farmSizeUnit: payload.role === 'farmer' ? payload.farmSizeUnit || null : null,
    },
  });

  return mapUser(user);
};

export const updateUserProfile = async (userId, updates) => {
  const allowedFields = [
    'name',
    'phone',
    'address',
    'bio',
    'avatar',
    'farmName',
    'specialization',
    'farmSize',
    'farmSizeUnit',
  ];

  const data = Object.fromEntries(
    Object.entries(updates).filter(([key]) => allowedFields.includes(key)),
  );

  if (Object.keys(data).length === 0) {
    return findUserById(userId);
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data,
  });

  return mapUser(user);
};

/**
 * JWT টোকেন তৈরি — লগইন/রেজিস্টার সফল হলে কল হয়
 * payload: sub (user id), role, email + exp (মেয়াদ)
 */
export const signToken = (user) =>
  jwt.sign(
    {
      sub: user.id,
      role: user.role,
      email: user.email,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn },
  );

/** লগইন ও রেজিস্টার রেসপন্স — ফ্রন্টএন্ড localStorage এ সেভ করে */
export const buildAuthResponse = (user) => ({
  token: signToken(user),
  user,
});
