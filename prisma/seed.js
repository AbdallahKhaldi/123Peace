const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Restore users
  const hashedPassword1 = '$2a$10$1ab6iHjdtWaWRqYYTJwWcOp0AVdfANne1cYsJpiC2vv7vlO7TNL6u';
  const hashedPassword2 = '$2a$10$0hm7gHhU68HsMgNo3h677OfTxxL1YU8JKeRuuQOpax/mNS9/bMf06';

  const user1 = await prisma.user.create({
    data: {
      id: 'a1705934-1b5b-4bdf-940d-84631a04e653',
      email: 'abdallah.kh1@hotmail.com',
      fullName: 'Abdallah Khaldi',
      role: 'ADMIN',
      password: hashedPassword1,
      isActive: true,
    },
  });

  const user2 = await prisma.user.create({
    data: {
      id: '6891f860-d509-4335-961e-83f3231a107f',
      email: 'admin@peace.com',
      fullName: 'Admin User',
      role: 'ADMIN',
      password: hashedPassword2,
      isActive: true,
    },
  });

  console.log('✅ Users restored:', user1.email, user2.email);

  // Create alumni
  const alumni = [];
  const alumniNames = [
    { name: 'John Smith', email: 'john.smith@email.com', area: 'Amman', education: 'Computer Science', job: 'Software Engineer' },
    { name: 'Sarah Johnson', email: 'sarah.j@email.com', area: 'Irbid', education: 'Business Administration', job: 'Marketing Manager' },
    { name: 'Michael Brown', email: 'michael.b@email.com', area: 'Zarqa', education: 'Engineering', job: 'Civil Engineer' },
    { name: 'Emily Davis', email: 'emily.d@email.com', area: 'Aqaba', education: 'Medicine', job: 'Doctor' },
    { name: 'David Wilson', email: 'david.w@email.com', area: 'Amman', education: 'Law', job: 'Lawyer' },
    { name: 'Lisa Martinez', email: 'lisa.m@email.com', area: 'Madaba', education: 'Education', job: 'Teacher' },
    { name: 'James Taylor', email: 'james.t@email.com', area: 'Amman', education: 'Finance', job: 'Financial Analyst' },
    { name: 'Jennifer Anderson', email: 'jennifer.a@email.com', area: 'Jerash', education: 'Psychology', job: 'Psychologist' },
    { name: 'Robert Thomas', email: 'robert.t@email.com', area: 'Karak', education: 'Architecture', job: 'Architect' },
    { name: 'Maria Garcia', email: 'maria.g@email.com', area: 'Amman', education: 'Nursing', job: 'Nurse' },
  ];

  for (const data of alumniNames) {
    const alumnus = await prisma.alumni.create({
      data: {
        email: data.email,
        fullName: data.name,
        phone: `+962 7${Math.floor(Math.random() * 90000000 + 10000000)}`,
        area: data.area,
        education: data.education,
        currentJob: data.job,
        birthday: new Date(1990 + Math.floor(Math.random() * 10), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
        description: `${data.name} is a dedicated alumnus who has been actively involved in our programs.`,
        lastContacted: new Date(Date.now() - Math.random() * 180 * 24 * 60 * 60 * 1000),
      },
    });
    alumni.push(alumnus);
  }

  console.log(`✅ Created ${alumni.length} alumni`);

  // Create events
  const events = [];
  const eventData = [
    { name: 'Leadership Workshop 2024', days: -30 },
    { name: 'Peace Building Conference', days: -60 },
    { name: 'Alumni Networking Event', days: -15 },
    { name: 'Community Service Day', days: -45 },
    { name: 'Annual Reunion 2024', days: 30 },
    { name: 'Youth Empowerment Summit', days: 60 },
  ];

  for (const data of eventData) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() + data.days);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 1);

    const event = await prisma.event.create({
      data: {
        name: data.name,
        description: `${data.name} - Bringing our community together for meaningful engagement and growth.`,
        startDate,
        endDate,
        location: 'Amman, Jordan',
        createdById: user1.id,
      },
    });
    events.push(event);

    // Add random participants to past events
    if (data.days < 0) {
      const participantCount = Math.floor(Math.random() * 5) + 3;
      const selectedAlumni = alumni.sort(() => 0.5 - Math.random()).slice(0, participantCount);

      for (const alumnus of selectedAlumni) {
        await prisma.eventParticipant.create({
          data: {
            eventId: event.id,
            alumniId: alumnus.id,
            role: ['PARTICIPANT', 'STAFF', 'FACILITATOR'][Math.floor(Math.random() * 3)],
            notes: `Participated actively in ${data.name}`,
          },
        });
      }
    }
  }

  console.log(`✅ Created ${events.length} events`);

  // Create surveys
  const surveys = [];

  const survey1 = await prisma.survey.create({
    data: {
      title: 'Before Event: Leadership Workshop 2024',
      description: 'Pre-workshop expectations survey',
      surveyType: 'BEFORE_EVENT',
      eventId: events[0].id,
      isActive: true,
      createdById: user1.id,
    },
  });
  surveys.push(survey1);

  const survey2 = await prisma.survey.create({
    data: {
      title: 'After Event: Peace Building Conference',
      description: 'Post-conference feedback',
      surveyType: 'AFTER_EVENT',
      eventId: events[1].id,
      isActive: false,
      createdById: user1.id,
    },
  });
  surveys.push(survey2);

  const survey3 = await prisma.survey.create({
    data: {
      title: 'General Alumni Satisfaction Survey',
      description: 'Overall program satisfaction',
      surveyType: 'STANDALONE',
      isActive: true,
      createdById: user1.id,
    },
  });
  surveys.push(survey3);

  // Add questions to surveys
  for (const survey of surveys) {
    await prisma.surveyQuestion.create({
      data: {
        surveyId: survey.id,
        questionText: 'How satisfied are you with the program?',
        questionType: 'RATING',
        required: true,
        order: 1,
      },
    });

    await prisma.surveyQuestion.create({
      data: {
        surveyId: survey.id,
        questionText: 'What suggestions do you have for improvement?',
        questionType: 'TEXTAREA',
        required: false,
        order: 2,
      },
    });
  }

  // Add some survey responses
  for (let i = 0; i < 15; i++) {
    const randomSurvey = surveys[Math.floor(Math.random() * surveys.length)];
    const randomAlumni = alumni[Math.floor(Math.random() * alumni.length)];

    const response = await prisma.surveyResponse.create({
      data: {
        surveyId: randomSurvey.id,
        alumniId: randomAlumni.id,
        submittedAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
      },
    });

    const questions = await prisma.surveyQuestion.findMany({
      where: { surveyId: randomSurvey.id },
    });

    for (const question of questions) {
      await prisma.surveyAnswer.create({
        data: {
          responseId: response.id,
          questionId: question.id,
          answer: question.questionType === 'RATING' ? String(Math.floor(Math.random() * 5) + 1) : 'Sample response text',
        },
      });
    }
  }

  console.log(`✅ Created ${surveys.length} surveys with questions and 15 responses`);

  // Create todos
  await prisma.todo.create({
    data: {
      title: 'Follow up with inactive alumni',
      description: 'Reach out to alumni who haven\'t participated in 6+ months',
      priority: 'HIGH',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      assignedToId: user1.id,
    },
  });

  await prisma.todo.create({
    data: {
      title: 'Prepare for Annual Reunion',
      description: 'Book venue and send invitations',
      priority: 'URGENT',
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      assignedToId: user1.id,
    },
  });

  await prisma.todo.create({
    data: {
      title: 'Review survey responses',
      description: 'Analyze feedback from recent surveys',
      priority: 'MEDIUM',
      completed: false,
      assignedToId: user2.id,
    },
  });

  console.log('✅ Created 3 todos');

  console.log('\n🎉 Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
