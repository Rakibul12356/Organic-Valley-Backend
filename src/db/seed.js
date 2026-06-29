import bcrypt from 'bcryptjs';
import { prisma, disconnectDatabase } from '../config/database.js';

const seedUsers = [
  {
    email: 'customer@organicvalley.com',
    password: 'password123',
    name: 'John Doe',
    role: 'customer',
    avatar:
      'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=80&h=80&fit=crop&crop=face',
    phone: '+880 1712 345678',
    address: '12 Green Street, Dhaka 1205',
    bio: 'Love fresh organic vegetables and supporting local farmers.',
  },
  {
    email: 'farmer@organicvalley.com',
    password: 'password123',
    name: 'Rahim Ahmed',
    role: 'farmer',
    avatar:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=80&h=80&fit=crop&crop=face',
    phone: '+880 1812 987654',
    address: 'Village Road, Savar, Dhaka',
    bio: 'Third-generation organic farmer growing seasonal vegetables.',
    farmName: "Rahim's Farm",
    specialization: 'vegetables',
    farmSize: '12',
    farmSizeUnit: 'acres',
  },
  {
    email: 'admin@gmail.com',
    password: 'admin12345',
    name: 'Admin User',
    role: 'admin',
    avatar:
      'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=80&h=80&fit=crop&crop=face',
    phone: '+880 1911 000000',
    address: 'Organic Valley HQ, Dhaka',
    bio: 'Platform administrator.',
  },
];

const seed = async () => {
  for (const user of seedUsers) {
    const existing = await prisma.user.findUnique({
      where: { email: user.email },
    });

    if (existing) {
      console.log(`Skipped existing user: ${user.email}`);
      continue;
    }

    const passwordHash = await bcrypt.hash(user.password, 12);

    await prisma.user.create({
      data: {
        email: user.email,
        passwordHash,
        name: user.name,
        role: user.role,
        avatar: user.avatar,
        phone: user.phone,
        address: user.address,
        bio: user.bio,
        farmName: user.farmName || null,
        specialization: user.specialization || null,
        farmSize: user.farmSize || null,
        farmSizeUnit: user.farmSizeUnit || null,
      },
    });

    console.log(`Seeded user: ${user.email}`);
  }
};

seed()
  .then(() => {
    console.log('Seed complete.');
    return disconnectDatabase();
  })
  .catch((error) => {
    console.error('Seed failed:', error.message);
    disconnectDatabase();
    process.exit(1);
  });
