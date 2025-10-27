const express = require('express');
const { query, validationResult } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Get participants per event with date filtering
router.get('/participants-per-event',
  authenticateToken,
  [
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const where = {};
      if (req.query.startDate && req.query.endDate) {
        where.startDate = {
          gte: new Date(req.query.startDate),
          lte: new Date(req.query.endDate)
        };
      }

      const events = await prisma.event.findMany({
        where,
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

      res.json({
        data: events.map(event => ({
          eventName: event.name,
          participantCount: event._count.participants,
          date: event.startDate
        }))
      });
    } catch (error) {
      console.error('Participants per event error:', error);
      res.status(500).json({ error: 'Failed to get participants per event' });
    }
  }
);

// Get alumni contact frequency (time since last contact)
router.get('/contact-frequency',
  authenticateToken,
  async (req, res) => {
    try {
      const alumni = await prisma.alumni.findMany({
        where: {
          doNotContact: false
        },
        select: {
          id: true,
          fullName: true,
          lastContacted: true,
          _count: {
            select: { eventParticipations: true }
          }
        }
      });

      const now = new Date();
      const categorized = {
        '0-1 months': [],
        '1-3 months': [],
        '3-6 months': [],
        '6-12 months': [],
        '1+ years': [],
        'Never contacted': []
      };

      alumni.forEach(person => {
        if (!person.lastContacted) {
          categorized['Never contacted'].push(person);
          return;
        }

        const daysSinceContact = Math.floor((now - new Date(person.lastContacted)) / (1000 * 60 * 60 * 24));

        if (daysSinceContact <= 30) {
          categorized['0-1 months'].push(person);
        } else if (daysSinceContact <= 90) {
          categorized['1-3 months'].push(person);
        } else if (daysSinceContact <= 180) {
          categorized['3-6 months'].push(person);
        } else if (daysSinceContact <= 365) {
          categorized['6-12 months'].push(person);
        } else {
          categorized['1+ years'].push(person);
        }
      });

      const chartData = Object.keys(categorized).map(period => ({
        period,
        count: categorized[period].length,
        alumni: categorized[period]
      }));

      res.json({ data: chartData });
    } catch (error) {
      console.error('Contact frequency error:', error);
      res.status(500).json({ error: 'Failed to get contact frequency' });
    }
  }
);

// Get most active alumni
router.get('/most-active-alumni',
  authenticateToken,
  [
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
    query('limit').optional().isInt({ min: 1, max: 100 })
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const limit = parseInt(req.query.limit) || 20;
      const where = {
        doNotContact: false
      };

      // If date range specified, filter participations
      const participationWhere = {};
      if (req.query.startDate && req.query.endDate) {
        participationWhere.event = {
          startDate: {
            gte: new Date(req.query.startDate),
            lte: new Date(req.query.endDate)
          }
        };
      }

      const alumni = await prisma.alumni.findMany({
        where,
        select: {
          id: true,
          fullName: true,
          email: true,
          eventParticipations: {
            where: participationWhere,
            select: {
              event: {
                select: {
                  name: true,
                  startDate: true
                }
              }
            }
          },
          _count: {
            select: { eventParticipations: true, surveyResponses: true }
          }
        }
      });

      // Sort by participation count
      const sorted = alumni
        .map(a => ({
          id: a.id,
          fullName: a.fullName,
          email: a.email,
          eventsCount: a.eventParticipations.length,
          surveysCount: a._count.surveyResponses,
          totalActivity: a.eventParticipations.length + a._count.surveyResponses,
          recentEvents: a.eventParticipations.slice(0, 5)
        }))
        .filter(a => a.totalActivity > 0)
        .sort((a, b) => b.totalActivity - a.totalActivity)
        .slice(0, limit);

      res.json({ data: sorted });
    } catch (error) {
      console.error('Most active alumni error:', error);
      res.status(500).json({ error: 'Failed to get most active alumni' });
    }
  }
);

// Get alumni growth over time
router.get('/alumni-growth',
  authenticateToken,
  [
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const where = {};
      if (req.query.startDate && req.query.endDate) {
        where.createdAt = {
          gte: new Date(req.query.startDate),
          lte: new Date(req.query.endDate)
        };
      }

      const alumni = await prisma.alumni.findMany({
        where,
        select: {
          id: true,
          fullName: true,
          createdAt: true
        },
        orderBy: { createdAt: 'asc' }
      });

      // Group by month
      const monthlyGrowth = {};
      let cumulative = 0;

      alumni.forEach(person => {
        const monthKey = person.createdAt.toISOString().substring(0, 7); // YYYY-MM
        if (!monthlyGrowth[monthKey]) {
          monthlyGrowth[monthKey] = { new: 0, cumulative: 0 };
        }
        monthlyGrowth[monthKey].new += 1;
      });

      // Calculate cumulative
      const chartData = Object.keys(monthlyGrowth)
        .sort()
        .map(month => {
          cumulative += monthlyGrowth[month].new;
          return {
            month,
            newAlumni: monthlyGrowth[month].new,
            count: cumulative
          };
        });

      res.json({ data: chartData });
    } catch (error) {
      console.error('Alumni growth error:', error);
      res.status(500).json({ error: 'Failed to get alumni growth' });
    }
  }
);

// Get event participation trends
router.get('/participation-trends',
  authenticateToken,
  [
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const where = {};
      if (req.query.startDate && req.query.endDate) {
        where.startDate = {
          gte: new Date(req.query.startDate),
          lte: new Date(req.query.endDate)
        };
      }

      const events = await prisma.event.findMany({
        where,
        select: {
          name: true,
          startDate: true,
          _count: {
            select: { participants: true }
          }
        },
        orderBy: { startDate: 'asc' }
      });

      // Group by month
      const monthlyTrends = {};
      events.forEach(event => {
        const monthKey = event.startDate.toISOString().substring(0, 7);
        if (!monthlyTrends[monthKey]) {
          monthlyTrends[monthKey] = {
            month: monthKey,
            events: 0,
            totalParticipants: 0,
            avgParticipants: 0
          };
        }
        monthlyTrends[monthKey].events += 1;
        monthlyTrends[monthKey].totalParticipants += event._count.participants;
      });

      // Calculate averages
      const chartData = Object.values(monthlyTrends).map(month => ({
        ...month,
        avgParticipants: Math.round(month.totalParticipants / month.events)
      }));

      res.json({ data: chartData });
    } catch (error) {
      console.error('Participation trends error:', error);
      res.status(500).json({ error: 'Failed to get participation trends' });
    }
  }
);

// Compare two time periods
router.get('/compare-periods',
  authenticateToken,
  [
    query('period1Start').isISO8601(),
    query('period1End').isISO8601(),
    query('period2Start').isISO8601(),
    query('period2End').isISO8601()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { period1Start, period1End, period2Start, period2End } = req.query;

      // Get data for both periods
      const [period1Events, period2Events, period1Alumni, period2Alumni] = await Promise.all([
        prisma.event.findMany({
          where: {
            startDate: { gte: new Date(period1Start), lte: new Date(period1End) }
          },
          select: {
            _count: { select: { participants: true } }
          }
        }),
        prisma.event.findMany({
          where: {
            startDate: { gte: new Date(period2Start), lte: new Date(period2End) }
          },
          select: {
            _count: { select: { participants: true } }
          }
        }),
        prisma.alumni.count({
          where: {
            createdAt: { gte: new Date(period1Start), lte: new Date(period1End) }
          }
        }),
        prisma.alumni.count({
          where: {
            createdAt: { gte: new Date(period2Start), lte: new Date(period2End) }
          }
        })
      ]);

      const period1TotalParticipants = period1Events.reduce((sum, e) => sum + e._count.participants, 0);
      const period2TotalParticipants = period2Events.reduce((sum, e) => sum + e._count.participants, 0);

      const comparison = {
        period1: {
          start: period1Start,
          end: period1End,
          events: period1Events.length,
          totalParticipants: period1TotalParticipants,
          avgParticipantsPerEvent: period1Events.length > 0 ? Math.round(period1TotalParticipants / period1Events.length) : 0,
          newAlumni: period1Alumni
        },
        period2: {
          start: period2Start,
          end: period2End,
          events: period2Events.length,
          totalParticipants: period2TotalParticipants,
          avgParticipantsPerEvent: period2Events.length > 0 ? Math.round(period2TotalParticipants / period2Events.length) : 0,
          newAlumni: period2Alumni
        },
        changes: {
          eventsChange: period2Events.length - period1Events.length,
          eventsChangePercent: period1Events.length > 0 ? ((period2Events.length - period1Events.length) / period1Events.length * 100).toFixed(1) : 0,
          participantsChange: period2TotalParticipants - period1TotalParticipants,
          participantsChangePercent: period1TotalParticipants > 0 ? ((period2TotalParticipants - period1TotalParticipants) / period1TotalParticipants * 100).toFixed(1) : 0,
          alumniChange: period2Alumni - period1Alumni,
          alumniChangePercent: period1Alumni > 0 ? ((period2Alumni - period1Alumni) / period1Alumni * 100).toFixed(1) : 0
        }
      };

      res.json(comparison);
    } catch (error) {
      console.error('Compare periods error:', error);
      res.status(500).json({ error: 'Failed to compare periods' });
    }
  }
);

module.exports = router;
