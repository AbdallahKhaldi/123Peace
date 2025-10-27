const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Get dashboard metrics
router.get('/metrics', authenticateToken, async (req, res) => {
  try {
    const now = new Date();
    const oneYearAgo = new Date(now.setFullYear(now.getFullYear() - 1));
    const thirtyDaysAgo = new Date(now.setDate(now.getDate() - 30));

    // Total counts
    const [
      totalAlumni,
      totalEvents,
      totalSurveys,
      activeAlumni,
      doNotContactCount,
      inactiveAlumni,
      upcomingEvents,
      recentEvents,
      mostActiveAlumni,
      pendingTodos,
      recentSurveyResponses,
      activeSurveys
    ] = await Promise.all([
      // Total alumni
      prisma.alumni.count({
        where: { doNotContact: false }
      }),

      // Total events
      prisma.event.count(),

      // Total surveys
      prisma.survey.count(),

      // Active alumni (contacted or participated in last year)
      prisma.alumni.count({
        where: {
          doNotContact: false,
          OR: [
            { lastContacted: { gte: oneYearAgo } },
            {
              eventParticipations: {
                some: {
                  createdAt: { gte: oneYearAgo }
                }
              }
            }
          ]
        }
      }),

      // Do not contact count
      prisma.alumni.count({
        where: { doNotContact: true }
      }),

      // Inactive alumni (not contacted for 1 year or more)
      prisma.alumni.count({
        where: {
          doNotContact: false,
          OR: [
            { lastContacted: { lt: oneYearAgo } },
            { lastContacted: null }
          ]
        }
      }),

      // Upcoming events (next 90 days)
      prisma.event.findMany({
        where: {
          startDate: {
            gte: new Date(),
            lte: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
          }
        },
        orderBy: { startDate: 'asc' },
        take: 5,
        include: {
          _count: {
            select: { participants: true }
          }
        }
      }),

      // Recent events (last 30 days)
      prisma.event.count({
        where: {
          startDate: {
            gte: thirtyDaysAgo
          }
        }
      }),

      // Most active alumni in the last year
      prisma.alumni.findMany({
        where: {
          doNotContact: false,
          eventParticipations: {
            some: {
              createdAt: { gte: oneYearAgo }
            }
          }
        },
        include: {
          _count: {
            select: {
              eventParticipations: true,
              surveyResponses: true
            }
          }
        },
        orderBy: {
          eventParticipations: {
            _count: 'desc'
          }
        },
        take: 10
      }),

      // Pending todos (incomplete, ordered by priority and due date)
      prisma.todo.findMany({
        where: { completed: false },
        orderBy: [
          { priority: 'desc' },
          { dueDate: 'asc' }
        ],
        take: 5,
        include: {
          assignedTo: {
            select: {
              id: true,
              fullName: true,
              email: true
            }
          }
        }
      }),

      // Recent survey responses (last 30 days)
      prisma.surveyResponse.findMany({
        where: {
          submittedAt: { gte: thirtyDaysAgo }
        },
        orderBy: { submittedAt: 'desc' },
        take: 10,
        include: {
          survey: {
            select: {
              id: true,
              title: true,
              surveyType: true
            }
          },
          alumni: {
            select: {
              id: true,
              fullName: true,
              email: true
            }
          },
          _count: {
            select: { answers: true }
          }
        }
      }),

      // Active surveys
      prisma.survey.findMany({
        where: { isActive: true },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          event: {
            select: {
              id: true,
              name: true
            }
          },
          _count: {
            select: {
              questions: true,
              responses: true
            }
          }
        }
      })
    ]);

    res.json({
      metrics: {
        totalAlumni,
        totalEvents,
        totalSurveys,
        activeAlumni,
        inactiveAlumni,
        doNotContactCount,
        recentEvents,
        upcomingEventsCount: upcomingEvents.length
      },
      upcomingEvents,
      mostActiveAlumni,
      pendingTodos,
      recentSurveyResponses,
      activeSurveys
    });
  } catch (error) {
    console.error('Get dashboard metrics error:', error);
    res.status(500).json({ error: 'Failed to get dashboard metrics' });
  }
});

// Get inactive alumni (not contacted for 1 year or more)
router.get('/inactive-alumni', authenticateToken, async (req, res) => {
  try {
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

    const inactiveAlumni = await prisma.alumni.findMany({
      where: {
        doNotContact: false,
        OR: [
          { lastContacted: { lt: oneYearAgo } },
          { lastContacted: null }
        ]
      },
      orderBy: [
        { lastContacted: 'asc' }
      ],
      include: {
        _count: {
          select: {
            eventParticipations: true,
            surveyResponses: true
          }
        }
      }
    });

    res.json({ inactiveAlumni });
  } catch (error) {
    console.error('Get inactive alumni error:', error);
    res.status(500).json({ error: 'Failed to get inactive alumni' });
  }
});

// Get activity timeline (recent actions)
router.get('/activity', authenticateToken, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 20;

    const activities = await prisma.auditLog.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true
          }
        }
      }
    });

    res.json({ activities });
  } catch (error) {
    console.error('Get activity error:', error);
    res.status(500).json({ error: 'Failed to get activity' });
  }
});

// Get event participation statistics
router.get('/event-stats', authenticateToken, async (req, res) => {
  try {
    const now = new Date();
    const oneYearAgo = new Date(now.setFullYear(now.getFullYear() - 1));

    // Events per month for the last year
    const events = await prisma.event.findMany({
      where: {
        startDate: { gte: oneYearAgo }
      },
      select: {
        id: true,
        name: true,
        startDate: true,
        _count: {
          select: { participants: true }
        }
      },
      orderBy: { startDate: 'asc' }
    });

    // Group by month
    const monthlyStats = events.reduce((acc, event) => {
      const month = event.startDate.toISOString().substring(0, 7); // YYYY-MM
      if (!acc[month]) {
        acc[month] = { events: 0, participants: 0 };
      }
      acc[month].events += 1;
      acc[month].participants += event._count.participants;
      return acc;
    }, {});

    res.json({ monthlyStats, events });
  } catch (error) {
    console.error('Get event stats error:', error);
    res.status(500).json({ error: 'Failed to get event stats' });
  }
});

module.exports = router;
