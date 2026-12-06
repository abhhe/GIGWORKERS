import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@kaamsetu.local').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'AdminDevPassword123!';
  const adminHash = await bcrypt.hash(adminPassword, 10);

  // 1. Seed Admin User (idempotent)
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      fullName: 'KAAM-SETU Platform Admin',
      email: adminEmail,
      passwordHash: adminHash,
      role: 'ADMIN',
      isActive: true,
      isSample: false,
    },
  });

  // 2. Seed Canonical Skills
  const skillSeeds = [
    { name: 'House Wiring', category: 'Electrician' },
    { name: 'MCB & Distribution Panel', category: 'Electrician' },
    { name: 'Inverter & UPS Installation', category: 'Electrician' },
    { name: 'Pipe Fitting', category: 'Plumber' },
    { name: 'Bathroom Fixture Installation', category: 'Plumber' },
    { name: 'Leak Repair & Waterproofing', category: 'Plumber' },
    { name: 'Custom Woodwork', category: 'Carpenter' },
    { name: 'Door & Window Fitting', category: 'Carpenter' },
    { name: 'Modular Kitchen Assembly', category: 'Furniture Craftsman' },
    { name: 'Interior Wall Painting', category: 'Painter' },
    { name: 'Exterior Weatherproofing', category: 'Painter' },
    { name: 'Brick Masonry & Plastering', category: 'Mason' },
    { name: 'Arc & MIG Welding', category: 'Welder' },
    { name: 'Gate & Grill Fabrication', category: 'Welder' },
    { name: 'Floor & Wall Tile Laying', category: 'Tile Installer' },
    { name: 'Site Material Handling', category: 'Construction Labourer' },
  ];

  for (const s of skillSeeds) {
    await prisma.skill.upsert({
      where: { name: s.name },
      update: {},
      create: s,
    });
  }

  // 3. Seed Sample Worker (clearly flagged isSample = true)
  const sampleWorkerHash = await bcrypt.hash('DemoWorker123!', 10);
  const sampleWorker = await prisma.user.upsert({
    where: { email: 'ramesh.electrician@demo.kaamsetu.local' },
    update: {},
    create: {
      fullName: 'Ramesh Kumar (Sample Worker)',
      email: 'ramesh.electrician@demo.kaamsetu.local',
      phone: '9000000001',
      passwordHash: sampleWorkerHash,
      role: 'WORKER',
      isActive: true,
      isSample: true,
      workerProfile: {
        create: {
          workerCode: 'KS-W-0001',
          profession: 'Electrician',
          experienceYears: 6,
          city: 'Hyderabad',
          area: 'Madhapur',
          state: 'Telangana',
          bio: 'Sample electrician profile for demonstration. Specializes in residential wiring and MCB panels.',
          dailyRateMin: 700,
          dailyRateMax: 1000,
          availabilityStatus: 'AVAILABLE',
          preferredLanguage: 'hi',
          verificationStatus: 'UNVERIFIED',
          kaamScore: 30,
          kaamScoreBreakdown: JSON.stringify({
            profileCompleteness: 20,
            portfolioDepth: 10,
            platformVerification: 0,
            completedJobs: 0,
            customerReviews: 0,
          }),
        },
      },
    },
  });

  // 4. Seed Sample Customer (clearly flagged isSample = true)
  const sampleCustomerHash = await bcrypt.hash('DemoCustomer123!', 10);
  const sampleCustomer = await prisma.user.upsert({
    where: { email: 'anita.contractor@demo.kaamsetu.local' },
    update: {},
    create: {
      fullName: 'Anita Sharma (Sample Contractor)',
      email: 'anita.contractor@demo.kaamsetu.local',
      phone: '9000000002',
      passwordHash: sampleCustomerHash,
      role: 'CUSTOMER',
      isActive: true,
      isSample: true,
      customerProfile: {
        create: {
          customerType: 'CONTRACTOR',
          state: 'Telangana',
          district: 'Hyderabad',
          city: 'Hyderabad',
          area: 'Gachibowli',
        },
      },
    },
  });

  // 5. Additional Sample Workers for Discovery & Comparison
  await prisma.user.upsert({
    where: { email: 'karthik.plumber@demo.kaamsetu.local' },
    update: {},
    create: {
      fullName: 'Karthik Reddy (Sample Worker)',
      email: 'karthik.plumber@demo.kaamsetu.local',
      phone: '9000000003',
      passwordHash: sampleWorkerHash,
      role: 'WORKER',
      isActive: true,
      isSample: true,
      workerProfile: {
        create: {
          workerCode: 'KS-W-0002',
          profession: 'Plumber',
          experienceYears: 4,
          city: 'Hyderabad',
          district: 'Hyderabad',
          area: 'Kondapur',
          state: 'Telangana',
          bio: 'Sample plumber profile for demonstration. Pipe fitting, bathroom fixtures, and leak repair.',
          availabilityStatus: 'AVAILABLE',
          preferredLanguage: 'te',
          verificationStatus: 'UNVERIFIED',
          kaamScore: 25,
        },
      },
    },
  });

  await prisma.user.upsert({
    where: { email: 'imran.carpenter@demo.kaamsetu.local' },
    update: {},
    create: {
      fullName: 'Imran Ali (Sample Worker)',
      email: 'imran.carpenter@demo.kaamsetu.local',
      phone: '9000000004',
      passwordHash: sampleWorkerHash,
      role: 'WORKER',
      isActive: true,
      isSample: true,
      workerProfile: {
        create: {
          workerCode: 'KS-W-0003',
          profession: 'Carpenter',
          experienceYears: 8,
          city: 'Bengaluru',
          district: 'Bengaluru Urban',
          area: 'Indiranagar',
          state: 'Karnataka',
          bio: 'Sample carpenter profile for demonstration. Custom woodwork, doors, and modular kitchen assembly.',
          availabilityStatus: 'BUSY',
          preferredLanguage: 'hi',
          verificationStatus: 'UNVERIFIED',
          kaamScore: 25,
        },
      },
    },
  });

  // 6. Seed Sample Jobs (clearly flagged isSample = true, idempotent check)
  const existingSampleJobs = await prisma.job.count({ where: { isSample: true } });
  if (existingSampleJobs === 0) {
    const wiringSkill = await prisma.skill.findUnique({ where: { name: 'House Wiring' } });
    const pipeSkill = await prisma.skill.findUnique({ where: { name: 'Pipe Fitting' } });
    const woodSkill = await prisma.skill.findUnique({ where: { name: 'Custom Woodwork' } });

    await prisma.job.create({
      data: {
        customerId: sampleCustomer.id,
        title: '2BHK Apartment Rewiring & MCB Panel Setup',
        description:
          'Looking for an experienced electrician to inspect and rewire a 2BHK flat, install an 8-way MCB distribution box, and test ceiling fan points.',
        tradeCategory: 'Electrician',
        state: 'Telangana',
        district: 'Hyderabad',
        city: 'Hyderabad',
        area: 'Gachibowli',
        workType: 'ONE_TIME',
        budgetMin: 3500,
        budgetMax: 5000,
        budgetType: 'FIXED',
        expectedDuration: '3 days',
        workersRequired: 1,
        minExperienceYears: 2,
        urgency: 'IMMEDIATE',
        status: 'OPEN',
        isSample: true,
        ...(wiringSkill ? { requiredSkills: { create: [{ skillId: wiringSkill.id }] } } : {}),
      },
    });

    await prisma.job.create({
      data: {
        customerId: sampleCustomer.id,
        title: 'Commercial Bathroom Pipe Fitting & Fixture Repair',
        description:
          'Need a plumber for concealed CPVC pipe fitting, tap replacements, and pressure testing across 3 office restrooms.',
        tradeCategory: 'Plumber',
        state: 'Telangana',
        district: 'Hyderabad',
        city: 'Hyderabad',
        area: 'Madhapur',
        workType: 'DAILY',
        budgetMin: 800,
        budgetMax: 1100,
        budgetType: 'DAILY',
        expectedDuration: '4 days',
        workersRequired: 2,
        minExperienceYears: 3,
        urgency: 'NORMAL',
        status: 'OPEN',
        isSample: true,
        ...(pipeSkill ? { requiredSkills: { create: [{ skillId: pipeSkill.id }] } } : {}),
      },
    });

    await prisma.job.create({
      data: {
        customerId: sampleCustomer.id,
        title: 'Custom Wardrobe & Main Door Frame Fitting',
        description:
          'Residential carpentry requirement for fitting a teakwood main door frame and assembling two sliding bedroom wardrobes.',
        tradeCategory: 'Carpenter',
        state: 'Karnataka',
        district: 'Bengaluru Urban',
        city: 'Bengaluru',
        area: 'Indiranagar',
        workType: 'CONTRACT',
        budgetMin: 6000,
        budgetMax: 9000,
        budgetType: 'FIXED',
        expectedDuration: '5 days',
        workersRequired: 1,
        minExperienceYears: 4,
        urgency: 'FLEXIBLE',
        status: 'OPEN',
        isSample: true,
        ...(woodSkill ? { requiredSkills: { create: [{ skillId: woodSkill.id }] } } : {}),
      },
    });
  }

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: 'SEED_DATABASE',
      entityType: 'System',
      entityId: 'seed',
      details: JSON.stringify({
        adminId: admin.id,
        sampleWorkerId: sampleWorker.id,
        sampleCustomerId: sampleCustomer.id,
      }),
    },
  });

  console.log('Seed completed:', {
    adminEmail: admin.email,
    sampleWorkerEmail: sampleWorker.email,
    sampleCustomerEmail: sampleCustomer.email,
  });
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
