const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database with proper data for graphs...');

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

  console.log('✅ Users restored');

  // Create alumni with dates spread over 12 months
  const alumni = [];
  const alumniNames = [
    { name: 'John Smith', email: 'john.smith@email.com', area: 'Amman', education: 'Computer Science', job: 'Software Engineer', monthsAgo: 1 },
    { name: 'Sarah Johnson', email: 'sarah.j@email.com', area: 'Irbid', education: 'Business Administration', job: 'Marketing Manager', monthsAgo: 2 },
    { name: 'Michael Brown', email: 'michael.b@email.com', area: 'Zarqa', education: 'Engineering', job: 'Civil Engineer', monthsAgo: 3 },
    { name: 'Emily Davis', email: 'emily.d@email.com', area: 'Aqaba', education: 'Medicine', job: 'Doctor', monthsAgo: 4 },
    { name: 'David Wilson', email: 'david.w@email.com', area: 'Amman', education: 'Law', job: 'Lawyer', monthsAgo: 5 },
    { name: 'Lisa Martinez', email: 'lisa.m@email.com', area: 'Madaba', education: 'Education', job: 'Teacher', monthsAgo: 6 },
    { name: 'James Taylor', email: 'james.t@email.com', area: 'Amman', education: 'Finance', job: 'Financial Analyst', monthsAgo: 7 },
    { name: 'Jennifer Anderson', email: 'jennifer.a@email.com', area: 'Jerash', education: 'Psychology', job: 'Psychologist', monthsAgo: 8 },
    { name: 'Robert Thomas', email: 'robert.t@email.com', area: 'Karak', education: 'Architecture', job: 'Architect', monthsAgo: 9 },
    { name: 'Maria Garcia', email: 'maria.g@email.com', area: 'Amman', education: 'Nursing', job: 'Nurse', monthsAgo: 10 },
    { name: 'Ahmed Hassan', email: 'ahmed.h@email.com', area: 'Amman', education: 'Business', job: 'Entrepreneur', monthsAgo: 11 },
    { name: 'Fatima Ali', email: 'fatima.a@email.com', area: 'Irbid', education: 'Medicine', job: 'Surgeon', monthsAgo: 12 },
    { name: 'Omar Khalil', email: 'omar.k@email.com', area: 'Amman', education: 'Engineering', job: 'Software Developer', monthsAgo: 13 },
    { name: 'Layla Mohammed', email: 'layla.m@email.com', area: 'Zarqa', education: 'Education', job: 'Principal', monthsAgo: 14 },
    { name: 'Yousef Ibrahim', email: 'yousef.i@email.com', area: 'Aqaba', education: 'Business', job: 'Manager', monthsAgo: 15 },
  ];

  for (const data of alumniNames) {
    const createdDate = new Date();
    createdDate.setMonth(createdDate.getMonth() - data.monthsAgo);

    const lastContactedDate = new Date();
    lastContactedDate.setMonth(lastContactedDate.getMonth() - Math.floor(Math.random() * data.monthsAgo));

    const alumnus = await prisma.alumni.create({
      data: {
        email: data.email,
        fullName: data.name,
        phone: `+962 7${Math.floor(Math.random() * 90000000 + 10000000)}`,
        area: data.area,
        education: data.education,
        currentJob: data.job,
        birthday: new Date(1990 + Math.floor(Math.random() * 10), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
        description: `${data.name} is a dedicated alumnus.`,
        lastContacted: lastContactedDate,
        doNotContact: false, // Will be updated based on activity
        createdAt: createdDate,
      },
    });
    alumni.push(alumnus);
  }

  console.log(`✅ Created ${alumni.length} alumni`);

  // Create events spread over 12 months
  const events = [];
  const eventData = [
    { name: 'Leadership Workshop Jan 2024', monthsAgo: 11 },
    { name: 'Peace Building Conference Feb 2024', monthsAgo: 10 },
    { name: 'Community Service Day Mar 2024', monthsAgo: 9 },
    { name: 'Alumni Networking Apr 2024', monthsAgo: 8 },
    { name: 'Youth Summit May 2024', monthsAgo: 7 },
    { name: 'Career Fair Jun 2024', monthsAgo: 6 },
    { name: 'Cultural Exchange Jul 2024', monthsAgo: 5 },
    { name: 'Innovation Workshop Aug 2024', monthsAgo: 4 },
    { name: 'Sports Day Sep 2024', monthsAgo: 3 },
    { name: 'Mentorship Program Oct 2024', monthsAgo: 2 },
    { name: 'Annual Gala Nov 2024', monthsAgo: 1 },
    { name: 'New Year Celebration 2025', monthsAgo: 0 },
    { name: 'Spring Workshop 2025', monthsAgo: -1 }, // Future
    { name: 'Summer Camp 2025', monthsAgo: -2 }, // Future
  ];

  for (const data of eventData) {
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - data.monthsAgo);
    startDate.setDate(15); // Mid-month
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 2);

    const event = await prisma.event.create({
      data: {
        name: data.name,
        description: `${data.name} - Engaging our alumni community.`,
        startDate,
        endDate,
        location: 'Amman, Jordan',
        createdById: user1.id,
      },
    });
    events.push(event);

    // Add participants to past events (not future ones)
    if (data.monthsAgo >= 0) {
      const participantCount = Math.floor(Math.random() * 8) + 5; // 5-12 participants
      const selectedAlumni = alumni.sort(() => 0.5 - Math.random()).slice(0, participantCount);

      for (const alumnus of selectedAlumni) {
        await prisma.eventParticipant.create({
          data: {
            eventId: event.id,
            alumniId: alumnus.id,
            role: ['PARTICIPANT', 'STAFF', 'FACILITATOR', 'ORGANIZER'][Math.floor(Math.random() * 4)],
            notes: `Participated in ${data.name}`,
            createdAt: startDate,
          },
        });
      }
    }
  }

  console.log(`✅ Created ${events.length} events with participants`);

  // Create surveys
  const surveys = [];

  // Create surveys for some past events
  const pastEvents = events.filter(e => eventData.find(ed => ed.name === e.name && ed.monthsAgo >= 0));

  for (let i = 0; i < Math.min(5, pastEvents.length); i++) {
    const event = pastEvents[i];

    // Before survey
    const beforeSurvey = await prisma.survey.create({
      data: {
        title: `Before: ${event.name}`,
        description: 'Pre-event expectations survey',
        surveyType: 'BEFORE_EVENT',
        eventId: event.id,
        isActive: false,
        createdById: user1.id,
        createdAt: new Date(event.startDate.getTime() - 7 * 24 * 60 * 60 * 1000),
      },
    });
    surveys.push(beforeSurvey);

    // After survey
    const afterSurvey = await prisma.survey.create({
      data: {
        title: `After: ${event.name}`,
        description: 'Post-event feedback',
        surveyType: 'AFTER_EVENT',
        eventId: event.id,
        isActive: false,
        createdById: user1.id,
        createdAt: new Date(event.endDate.getTime() + 1 * 24 * 60 * 60 * 1000),
      },
    });
    surveys.push(afterSurvey);
  }

  // Standalone surveys
  const standaloneSurvey = await prisma.survey.create({
    data: {
      title: 'General Alumni Satisfaction 2024',
      description: 'Annual satisfaction survey',
      surveyType: 'STANDALONE',
      isActive: true,
      createdById: user1.id,
    },
  });
  surveys.push(standaloneSurvey);

  // Add questions to surveys
  for (const survey of surveys) {
    await prisma.surveyQuestion.create({
      data: {
        surveyId: survey.id,
        questionText: 'How satisfied are you with this program?',
        questionType: 'RATING',
        required: true,
        order: 1,
      },
    });

    await prisma.surveyQuestion.create({
      data: {
        surveyId: survey.id,
        questionText: 'What did you find most valuable?',
        questionType: 'TEXTAREA',
        required: false,
        order: 2,
      },
    });

    await prisma.surveyQuestion.create({
      data: {
        surveyId: survey.id,
        questionText: 'Would you recommend this to others?',
        questionType: 'SELECT',
        options: JSON.stringify(['Yes', 'No', 'Maybe']),
        required: true,
        order: 3,
      },
    });
  }

  console.log(`✅ Created ${surveys.length} surveys with questions`);

  // Add survey responses
  let responseCount = 0;
  for (const survey of surveys) {
    const numResponses = Math.floor(Math.random() * 10) + 5; // 5-14 responses per survey
    const respondents = alumni.sort(() => 0.5 - Math.random()).slice(0, numResponses);

    for (const alumnus of respondents) {
      const submittedDate = survey.createdAt ? new Date(survey.createdAt.getTime() + Math.random() * 30 * 24 * 60 * 60 * 1000) : new Date();

      const response = await prisma.surveyResponse.create({
        data: {
          surveyId: survey.id,
          alumniId: alumnus.id,
          submittedAt: submittedDate,
        },
      });

      const questions = await prisma.surveyQuestion.findMany({
        where: { surveyId: survey.id },
      });

      for (const question of questions) {
        let answerText = '';
        if (question.questionType === 'RATING') {
          answerText = String(Math.floor(Math.random() * 5) + 1);
        } else if (question.questionType === 'SELECT') {
          const options = JSON.parse(question.options);
          answerText = options[Math.floor(Math.random() * options.length)];
        } else {
          answerText = 'This is a sample response text with feedback.';
        }

        await prisma.surveyAnswer.create({
          data: {
            responseId: response.id,
            questionId: question.id,
            answer: answerText,
          },
        });
      }
      responseCount++;
    }
  }

  console.log(`✅ Created ${responseCount} survey responses`);

  // Mark alumni as "Do Not Contact" if inactive for 1+ year
  const oneYearAgo = new Date();
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

  for (const alumnus of alumni) {
    // Check if they have any recent activity (events or surveys)
    const recentEventParticipation = await prisma.eventParticipant.findFirst({
      where: {
        alumniId: alumnus.id,
        createdAt: { gte: oneYearAgo },
      },
    });

    const recentSurveyResponse = await prisma.surveyResponse.findFirst({
      where: {
        alumniId: alumnus.id,
        submittedAt: { gte: oneYearAgo },
      },
    });

    const hasRecentActivity = recentEventParticipation || recentSurveyResponse;

    if (!hasRecentActivity) {
      await prisma.alumni.update({
        where: { id: alumnus.id },
        data: { doNotContact: true },
      });
      console.log(`  ⚠️  Marked ${alumnus.fullName} as Do Not Contact (inactive 1+ year)`);
    }
  }

  // Create todos
  await prisma.todo.create({
    data: {
      title: 'Follow up with inactive alumni',
      description: 'Reach out to alumni marked as Do Not Contact',
      priority: 'HIGH',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      assignedToId: user1.id,
    },
  });

  await prisma.todo.create({
    data: {
      title: 'Prepare Spring Workshop',
      description: 'Book venue and send invitations',
      priority: 'URGENT',
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      assignedToId: user1.id,
    },
  });

  await prisma.todo.create({
    data: {
      title: 'Review survey feedback',
      description: 'Analyze responses from recent surveys',
      priority: 'MEDIUM',
      completed: false,
      assignedToId: user2.id,
    },
  });

  console.log('✅ Created 3 todos');

  // Final stats
  const stats = {
    alumni: await prisma.alumni.count(),
    activeAlumni: await prisma.alumni.count({ where: { doNotContact: false } }),
    inactiveAlumni: await prisma.alumni.count({ where: { doNotContact: true } }),
    events: await prisma.event.count(),
    participants: await prisma.eventParticipant.count(),
    surveys: await prisma.survey.count(),
    responses: await prisma.surveyResponse.count(),
  };

  console.log('\n📊 Database Statistics:');
  console.log(`   Total Alumni: ${stats.alumni}`);
  console.log(`   Active: ${stats.activeAlumni} | Inactive (Do Not Contact): ${stats.inactiveAlumni}`);
  console.log(`   Events: ${stats.events}`);
  console.log(`   Total Event Participants: ${stats.participants}`);
  console.log(`   Surveys: ${stats.surveys}`);
  console.log(`   Survey Responses: ${stats.responses}`);

  console.log('\n🎉 Database seeding completed successfully with proper data for graphs!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
