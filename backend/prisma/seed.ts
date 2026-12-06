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

  // 5. Additional Sample Workers for Discovery & Comparison (total 10)
  const additionalWorkers = [
    {
      email: 'karthik.plumber@demo.kaamsetu.local',
      fullName: 'Karthik Reddy (Sample Worker)',
      phone: '9000000003',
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
      dailyRateMin: 650,
      dailyRateMax: 950,
    },
    {
      email: 'imran.carpenter@demo.kaamsetu.local',
      fullName: 'Imran Ali (Sample Worker)',
      phone: '9000000004',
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
      dailyRateMin: 800,
      dailyRateMax: 1200,
    },
    {
      email: 'suresh.mason@demo.kaamsetu.local',
      fullName: 'Suresh Yadav (Sample Worker)',
      phone: '9000000005',
      workerCode: 'KS-W-0004',
      profession: 'Mason',
      experienceYears: 9,
      city: 'Pune',
      district: 'Pune',
      area: 'Kothrud',
      state: 'Maharashtra',
      bio: 'Experienced mason specializing in brick masonry, plastering, and compound wall construction.',
      availabilityStatus: 'AVAILABLE',
      preferredLanguage: 'hi',
      verificationStatus: 'VERIFIED',
      kaamScore: 68,
      dailyRateMin: 750,
      dailyRateMax: 1050,
    },
    {
      email: 'lakshmi.painter@demo.kaamsetu.local',
      fullName: 'Lakshmi Devi (Sample Worker)',
      phone: '9000000006',
      workerCode: 'KS-W-0005',
      profession: 'Painter',
      experienceYears: 5,
      city: 'Hyderabad',
      district: 'Hyderabad',
      area: 'Jubilee Hills',
      state: 'Telangana',
      bio: 'Interior wall painting, texture finishes, putty, and exterior weatherproofing specialist.',
      availabilityStatus: 'AVAILABLE',
      preferredLanguage: 'te',
      verificationStatus: 'VERIFIED',
      kaamScore: 62,
      dailyRateMin: 600,
      dailyRateMax: 900,
    },
    {
      email: 'vikram.welder@demo.kaamsetu.local',
      fullName: 'Vikram Singh (Sample Worker)',
      phone: '9000000007',
      workerCode: 'KS-W-0006',
      profession: 'Welder',
      experienceYears: 7,
      city: 'Delhi',
      district: 'South Delhi',
      area: 'Saket',
      state: 'Delhi',
      bio: 'Arc & MIG welding, custom MS gates, window grills, and structural fabrication.',
      availabilityStatus: 'AVAILABLE',
      preferredLanguage: 'hi',
      verificationStatus: 'UNVERIFIED',
      kaamScore: 54,
      dailyRateMin: 750,
      dailyRateMax: 1100,
    },
    {
      email: 'manoj.tiler@demo.kaamsetu.local',
      fullName: 'Manoj Kumar (Sample Worker)',
      phone: '9000000008',
      workerCode: 'KS-W-0007',
      profession: 'Tile Installer',
      experienceYears: 6,
      city: 'Mumbai',
      district: 'Mumbai Suburban',
      area: 'Andheri West',
      state: 'Maharashtra',
      bio: 'Precision floor and wall vitrified tile laying, granite kitchen platforms, and bathroom tiling.',
      availabilityStatus: 'AVAILABLE',
      preferredLanguage: 'hi',
      verificationStatus: 'VERIFIED',
      kaamScore: 70,
      dailyRateMin: 850,
      dailyRateMax: 1250,
    },
    {
      email: 'raju.labour@demo.kaamsetu.local',
      fullName: 'Raju Nayak (Sample Worker)',
      phone: '9000000009',
      workerCode: 'KS-W-0008',
      profession: 'Construction Labourer',
      experienceYears: 3,
      city: 'Hyderabad',
      district: 'Hyderabad',
      area: 'Kukatpally',
      state: 'Telangana',
      bio: 'Reliable construction helper for site material handling, concrete mixing, and excavation support.',
      availabilityStatus: 'AVAILABLE',
      preferredLanguage: 'te',
      verificationStatus: 'UNVERIFIED',
      kaamScore: 42,
      dailyRateMin: 500,
      dailyRateMax: 650,
    },
    {
      email: 'arjun.furniture@demo.kaamsetu.local',
      fullName: 'Arjun Verma (Sample Worker)',
      phone: '9000000010',
      workerCode: 'KS-W-0009',
      profession: 'Furniture Craftsman',
      experienceYears: 10,
      city: 'Bengaluru',
      district: 'Bengaluru Urban',
      area: 'Koramangala',
      state: 'Karnataka',
      bio: 'Modular kitchen assembly, custom wardrobes, and office workstation carpentry.',
      availabilityStatus: 'AVAILABLE',
      preferredLanguage: 'en',
      verificationStatus: 'VERIFIED',
      kaamScore: 75,
      dailyRateMin: 900,
      dailyRateMax: 1400,
    },
    {
      email: 'deepak.electrician@demo.kaamsetu.local',
      fullName: 'Deepak Patel (Sample Worker)',
      phone: '9000000011',
      workerCode: 'KS-W-0010',
      profession: 'Electrician',
      experienceYears: 5,
      city: 'Ahmedabad',
      district: 'Ahmedabad',
      area: 'Satellite',
      state: 'Gujarat',
      bio: 'Residential and shop wiring, inverter/UPS installation, and earthing setup.',
      availabilityStatus: 'AVAILABLE',
      preferredLanguage: 'hi',
      verificationStatus: 'UNVERIFIED',
      kaamScore: 50,
      dailyRateMin: 700,
      dailyRateMax: 950,
    },
  ];

  for (const w of additionalWorkers) {
    await prisma.user.upsert({
      where: { email: w.email },
      update: {},
      create: {
        fullName: w.fullName,
        email: w.email,
        phone: w.phone,
        passwordHash: sampleWorkerHash,
        role: 'WORKER',
        isActive: true,
        isSample: true,
        workerProfile: {
          create: {
            workerCode: w.workerCode,
            profession: w.profession,
            experienceYears: w.experienceYears,
            city: w.city,
            district: w.district,
            area: w.area,
            state: w.state,
            bio: w.bio,
            dailyRateMin: w.dailyRateMin,
            dailyRateMax: w.dailyRateMax,
            availabilityStatus: w.availabilityStatus,
            preferredLanguage: w.preferredLanguage,
            verificationStatus: w.verificationStatus,
            kaamScore: w.kaamScore,
          },
        },
      },
    });
  }

  // 6. Seed Sample Jobs (idempotent by title so additional jobs are added safely)
  const skillByName = async (name: string) => prisma.skill.findUnique({ where: { name } });
  const sampleJobs = [
    {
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
      skillName: 'House Wiring',
    },
    {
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
      skillName: 'Pipe Fitting',
    },
    {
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
      skillName: 'Custom Woodwork',
    },
    {
      title: '3BHK Interior Wall Painting & Putty Finish',
      description:
        'Full interior repainting for a 3BHK residence including two coats of wall putty, primer, and royal emulsion finish.',
      tradeCategory: 'Painter',
      state: 'Telangana',
      district: 'Hyderabad',
      city: 'Hyderabad',
      area: 'Jubilee Hills',
      workType: 'CONTRACT',
      budgetMin: 12000,
      budgetMax: 18000,
      budgetType: 'FIXED',
      expectedDuration: '6 days',
      workersRequired: 2,
      minExperienceYears: 3,
      urgency: 'NORMAL',
      skillName: 'Interior Wall Painting',
    },
    {
      title: 'Boundary Wall Brick Masonry & Cement Plastering',
      description:
        'Need skilled masons for 80-foot compound wall brickwork and smooth exterior cement plastering at a residential plot.',
      tradeCategory: 'Mason',
      state: 'Maharashtra',
      district: 'Pune',
      city: 'Pune',
      area: 'Kothrud',
      workType: 'DAILY',
      budgetMin: 800,
      budgetMax: 1100,
      budgetType: 'DAILY',
      expectedDuration: '7 days',
      workersRequired: 2,
      minExperienceYears: 4,
      urgency: 'IMMEDIATE',
      skillName: 'Brick Masonry & Plastering',
    },
    {
      title: 'MS Main Gate & Balcony Safety Grill Fabrication',
      description:
        'Fabrication and on-site arc welding of a heavy-duty mild steel main gate and 4 window safety grills.',
      tradeCategory: 'Welder',
      state: 'Delhi',
      district: 'South Delhi',
      city: 'Delhi',
      area: 'Saket',
      workType: 'ONE_TIME',
      budgetMin: 7500,
      budgetMax: 11000,
      budgetType: 'FIXED',
      expectedDuration: '3 days',
      workersRequired: 1,
      minExperienceYears: 3,
      urgency: 'NORMAL',
      skillName: 'Gate & Grill Fabrication',
    },
    {
      title: 'Living Room Vitrified Floor Tile Laying (900 sq ft)',
      description:
        'Looking for an experienced tile installer for laser-leveled 2x4 vitrified floor tiling and skirting in a new apartment.',
      tradeCategory: 'Tile Installer',
      state: 'Maharashtra',
      district: 'Mumbai Suburban',
      city: 'Mumbai',
      area: 'Andheri West',
      workType: 'CONTRACT',
      budgetMin: 14000,
      budgetMax: 19000,
      budgetType: 'FIXED',
      expectedDuration: '5 days',
      workersRequired: 2,
      minExperienceYears: 3,
      urgency: 'IMMEDIATE',
      skillName: 'Floor & Wall Tile Laying',
    },
    {
      title: 'Site Material Shifting & Concrete Support Helpers',
      description:
        'Need 4 dependable construction helpers for shifting cement bags, bricks, and assisting with slab curing.',
      tradeCategory: 'Construction Labourer',
      state: 'Telangana',
      district: 'Hyderabad',
      city: 'Hyderabad',
      area: 'Kukatpally',
      workType: 'DAILY',
      budgetMin: 550,
      budgetMax: 700,
      budgetType: 'DAILY',
      expectedDuration: '10 days',
      workersRequired: 4,
      minExperienceYears: 1,
      urgency: 'IMMEDIATE',
      skillName: 'Site Material Handling',
    },
    {
      title: 'Modular Kitchen Cabinets & Loft Assembly',
      description:
        'Installation of L-shaped modular kitchen base units, soft-close channels, and overhead loft shutters.',
      tradeCategory: 'Furniture Craftsman',
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      city: 'Bengaluru',
      area: 'Koramangala',
      workType: 'ONE_TIME',
      budgetMin: 8000,
      budgetMax: 12000,
      budgetType: 'FIXED',
      expectedDuration: '4 days',
      workersRequired: 1,
      minExperienceYears: 4,
      urgency: 'FLEXIBLE',
      skillName: 'Modular Kitchen Assembly',
    },
    {
      title: 'Home Inverter & UPS Backup Installation',
      description:
        'Install a 1500VA sine-wave inverter with dual tubular batteries and connect essential lighting and fan circuits.',
      tradeCategory: 'Electrician',
      state: 'Gujarat',
      district: 'Ahmedabad',
      city: 'Ahmedabad',
      area: 'Satellite',
      workType: 'ONE_TIME',
      budgetMin: 1200,
      budgetMax: 2000,
      budgetType: 'FIXED',
      expectedDuration: '1 day',
      workersRequired: 1,
      minExperienceYears: 2,
      urgency: 'IMMEDIATE',
      skillName: 'Inverter & UPS Installation',
    },
  ];

  for (const jobData of sampleJobs) {
    const existing = await prisma.job.findFirst({
      where: { title: jobData.title, customerId: sampleCustomer.id },
      select: { id: true },
    });
    if (!existing) {
      const skill = await skillByName(jobData.skillName);
      await prisma.job.create({
        data: {
          customerId: sampleCustomer.id,
          title: jobData.title,
          description: jobData.description,
          tradeCategory: jobData.tradeCategory,
          state: jobData.state,
          district: jobData.district,
          city: jobData.city,
          area: jobData.area,
          workType: jobData.workType,
          budgetMin: jobData.budgetMin,
          budgetMax: jobData.budgetMax,
          budgetType: jobData.budgetType,
          expectedDuration: jobData.expectedDuration,
          workersRequired: jobData.workersRequired,
          minExperienceYears: jobData.minExperienceYears,
          urgency: jobData.urgency,
          status: 'OPEN',
          isSample: true,
          ...(skill ? { requiredSkills: { create: [{ skillId: skill.id }] } } : {}),
        },
      });
    }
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
