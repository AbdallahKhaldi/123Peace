const express = require('express');
const { query, validationResult } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Global search across alumni and events
router.get('/',
  authenticateToken,
  [
    query('q').notEmpty().trim(),
    query('type').optional().isIn(['all', 'alumni', 'events'])
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const searchQuery = req.query.q;
      const searchType = req.query.type || 'all';

      const results = {
        alumni: [],
        events: []
      };

      // Search alumni
      if (searchType === 'all' || searchType === 'alumni') {
        results.alumni = await prisma.alumni.findMany({
          where: {
            OR: [
              { fullName: { contains: searchQuery, mode: 'insensitive' } },
              { email: { contains: searchQuery, mode: 'insensitive' } },
              { phone: { contains: searchQuery, mode: 'insensitive' } },
              { area: { contains: searchQuery, mode: 'insensitive' } },
              { currentJob: { contains: searchQuery, mode: 'insensitive' } },
              { description: { contains: searchQuery, mode: 'insensitive' } }
            ]
          },
          take: 20,
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            area: true,
            currentJob: true,
            lastContacted: true,
            doNotContact: true
          },
          orderBy: {
            fullName: 'asc'
          }
        });
      }

      // Search events
      if (searchType === 'all' || searchType === 'events') {
        results.events = await prisma.event.findMany({
          where: {
            OR: [
              { name: { contains: searchQuery, mode: 'insensitive' } },
              { description: { contains: searchQuery, mode: 'insensitive' } },
              { location: { contains: searchQuery, mode: 'insensitive' } },
              { notes: { contains: searchQuery, mode: 'insensitive' } }
            ]
          },
          take: 20,
          select: {
            id: true,
            name: true,
            description: true,
            startDate: true,
            endDate: true,
            location: true,
            _count: {
              select: {
                participants: true
              }
            }
          },
          orderBy: {
            startDate: 'desc'
          }
        });
      }

      res.json({
        query: searchQuery,
        results: {
          alumni: results.alumni,
          events: results.events,
          totalResults: results.alumni.length + results.events.length
        }
      });
    } catch (error) {
      console.error('Search error:', error);
      res.status(500).json({ error: 'Search failed' });
    }
  }
);

module.exports = router;
