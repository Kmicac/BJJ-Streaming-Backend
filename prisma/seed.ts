import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Create admin user
  const hashedPassword = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@bjjstreaming.com' },
    update: {},
    create: {
      email: 'admin@bjjstreaming.com',
      password: hashedPassword,
      name: 'Admin User',
      role: 'admin',
    },
  });
  console.log('✅ Admin user created:', admin.email);

  // Create some famous athletes
  const athletes = [
    {
      name: 'Gordon Ryan',
      nickname: 'The King',
      team: 'New Wave Jiu-Jitsu',
      belt: 'black',
      weightClass: 'heavyweight',
      nationality: 'USA',
    },
    {
      name: 'Marcus Almeida',
      nickname: 'Buchecha',
      team: 'Checkmat',
      belt: 'black',
      weightClass: 'heavyweight',
      nationality: 'Brazil',
    },
    {
      name: 'Mikey Musumeci',
      nickname: '',
      team: 'Pedigo Submission Fighting',
      belt: 'black',
      weightClass: 'roosterweight',
      nationality: 'USA',
    },
    {
      name: 'Thamara Ferreira',
      nickname: '',
      team: 'Gracie Barra',
      belt: 'black',
      weightClass: 'featherweight',
      nationality: 'Brazil',
    },
  ];

  for (const athleteData of athletes) {
    const athlete = await prisma.athlete.upsert({
      where: { id: athleteData.name.toLowerCase().replace(/\s+/g, '-') },
      update: {},
      create: {
        id: athleteData.name.toLowerCase().replace(/\s+/g, '-'),
        ...athleteData,
        aliases: [],
        metadata: {
          socialMedia: {
            instagram: `@${athleteData.name.toLowerCase().replace(/\s+/g, '')}`,
          },
        },
      },
    });
    console.log('✅ Athlete created:', athlete.name);
  }

  // Create sample events
  const events = [
    {
      name: 'IBJJF World Championship 2024',
      date: new Date('2024-06-01'),
      endDate: new Date('2024-06-05'),
      location: 'Long Beach, CA',
      city: 'Long Beach',
      country: 'USA',
      organization: 'IBJJF',
      category: 'gi',
    },
    {
      name: 'ADCC World Championship 2024',
      date: new Date('2024-09-15'),
      endDate: new Date('2024-09-17'),
      location: 'Las Vegas, NV',
      city: 'Las Vegas',
      country: 'USA',
      organization: 'ADCC',
      category: 'nogi',
    },
  ];

  for (const eventData of events) {
    const event = await prisma.event.create({
      data: eventData,
    });
    console.log('✅ Event created:', event.name);
  }

  // Create sample video
  const video = await prisma.video.create({
    data: {
      source: 'youtube',
      sourceId: 'dQw4w9WgXcQ',
      title: 'Gordon Ryan vs Buchecha - ADCC 2022 Final',
      description: 'Epic match between two legends',
      duration: 1200,
      thumbnailUrl: 'https://img.youtube.com/vi/dQw4w9WgXcQ/maxresdefault.jpg',
      status: 'completed',
      metadata: {
        views: 1000000,
        uploadDate: '2022-09-17',
      },
    },
  });
  console.log('✅ Video created:', video.title);

  // Create sample clips
  const clip = await prisma.clip.create({
    data: {
      videoId: video.id,
      startTime: 60,
      endTime: 180,
      duration: 120,
      title: 'Gordon Ryan heel hook attempt',
      description: 'Gordon attempts a heel hook but Buchecha defends',
      metadata: {
        technique: 'heel_hook',
        position: 'ashi_garami',
      },
    },
  });
  console.log('✅ Clip created:', clip.title);

  console.log('🎉 Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
