import { z } from 'zod';
import { USER_ROLES } from '../constants/roles.js';

const registerRoleSchema = z.enum([USER_ROLES.CUSTOMER, USER_ROLES.FARMER], {
  errorMap: () => ({
    message: 'Registration is only allowed for customer or farmer accounts.',
  }),
});

const avatarSchema = z
  .string()
  .optional()
  .refine(
    (value) =>
      !value ||
      value.startsWith('http://') ||
      value.startsWith('https://') ||
      value.startsWith('data:image/'),
    { message: 'Avatar must be a valid image URL or data URL.' },
  );

const farmerSpecializations = ['vegetables', 'fruits', 'grains', 'dairy', 'mixed'];

const farmSizeUnits = ['acres', 'hectares', 'sq_ft', 'sq_m'];

export const loginSchema = z.object({
  email: z.string().trim().email('A valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z
  .object({
    firstName: z.string().trim().min(1, 'First name is required'),
    lastName: z.string().trim().min(1, 'Last name is required'),
    email: z.string().trim().email('A valid email is required'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Confirm password is required'),
    role: registerRoleSchema,
    phone: z.string().trim().min(1, 'Phone number is required'),
    address: z.string().trim().min(1, 'Address is required'),
    bio: z.string().max(250, 'Bio must be 250 characters or less').optional(),
    avatar: avatarSchema,
    farmName: z.string().optional(),
    specialization: z.string().optional(),
    farmSize: z.string().optional(),
    farmSizeUnit: z.enum(farmSizeUnits).optional(),
    termsAccepted: z.literal(true, {
      errorMap: () => ({ message: 'You must accept the Terms and Conditions.' }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })
  .refine((data) => data.role !== USER_ROLES.FARMER || Boolean(data.farmName?.trim()), {
    message: 'Farm name is required for farmers.',
    path: ['farmName'],
  })
  .refine(
    (data) =>
      data.role !== USER_ROLES.FARMER ||
      Boolean(data.specialization?.trim() && farmerSpecializations.includes(data.specialization)),
    {
      message: 'A valid specialization is required for farmers.',
      path: ['specialization'],
    },
  );

export const updateProfileSchema = z
  .object({
    name: z.string().min(1).optional(),
    phone: z.string().optional(),
    address: z.string().optional(),
    bio: z.string().max(250, 'Bio must be 250 characters or less').optional(),
    avatar: avatarSchema,
    farmName: z.string().optional(),
    specialization: z.string().optional(),
    farmSize: z.string().optional(),
    farmSizeUnit: z.enum(farmSizeUnits).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field is required to update.',
  });
