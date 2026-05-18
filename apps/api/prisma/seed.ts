import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

/**
 * Production-safe seed script
 * Only creates an initial admin user if no users exist in the database.
 *
 * Usage:
 *   Set INITIAL_ADMIN_PASSWORD environment variable before running.
 *   npx prisma db seed
 *
 * After first login:
 *   1. Change the admin password immediately
 *   2. Create additional users through the admin panel
 *   3. Remove INITIAL_ADMIN_PASSWORD from environment
 */
async function main() {
  console.log('🌱 Starting production seed...');

  // Check if any users exist
  const userCount = await prisma.user.count();

  if (userCount > 0) {
    console.log(`📊 Database already has ${userCount} user(s). Skipping seed.`);
    console.log('   Use the admin panel to manage users.');
    return;
  }

  // Get initial admin password from environment
  const adminPassword = process.env.INITIAL_ADMIN_PASSWORD;
  const adminEmail = process.env.INITIAL_ADMIN_EMAIL || 'admin@odernix.com';

  if (!adminPassword) {
    console.error('❌ Error: INITIAL_ADMIN_PASSWORD environment variable is required for first setup.');
    console.error('   Set this variable and run seed again.');
    console.error('');
    console.error('   Example:');
    console.error('   INITIAL_ADMIN_PASSWORD="YourSecurePassword123!" npx prisma db seed');
    process.exit(1);
  }

  // Validate password strength
  if (adminPassword.length < 12) {
    console.error('❌ Error: INITIAL_ADMIN_PASSWORD must be at least 12 characters.');
    process.exit(1);
  }

  console.log('🔐 Creating initial admin user...');

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.create({
    data: {
      name: 'System Administrator',
      email: adminEmail.toLowerCase(),
      passwordHash,
      department: 'Management',
      role: 'ADMIN',
      isActive: true,
    },
  });

  console.log('✅ Initial admin user created successfully!');
  console.log('');
  console.log('📋 Next steps:');
  console.log(`   1. Login with: ${adminEmail}`);
  console.log('   2. Change the password immediately after first login');
  console.log('   3. Create additional users through the admin panel');
  console.log('   4. Remove INITIAL_ADMIN_PASSWORD from your environment');
  console.log('');
  console.log('⚠️  IMPORTANT: Do not share the initial password.');
  console.log('    Change it immediately after first login.');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
