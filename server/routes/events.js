const express = require('express');
const { body, validationResult, query } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const csvParser = require('csv-parser');
const multer = require('multer');
const fs = require('fs');
const { authenticateToken, requireManager } = require('../middleware/auth');
const { createAuditLog } = require('../utils/auditLog');

const router = express.Router();
const prisma = new PrismaClient();

// Configure multer for CSV uploads
const upload = multer({ dest: 'uploads/temp/' });

// Get all events with filters and pagination
router.get('/',
  authenticateToken,
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('search').optional().trim(),
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;
      const skip = (page - 1) * limit;
      const search = req.query.search || '';

      // Build where clause
      const where = {};

      if (search) {
        where.OR = [
          { name: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
          { location: { contains: search, mode: 'insensitive' } }
        ];
      }

      if (req.query.startDate && req.query.endDate) {
        where.startDate = {
          gte: new Date(req.query.startDate),
          lte: new Date(req.query.endDate)
        };
      }

      // Get events with pagination
      const [events, total] = await Promise.all([
        prisma.event.findMany({
          where,
          skip,
          take: limit,
          orderBy: { startDate: 'desc' },
          include: {
            createdBy: {
              select: {
                id: true,
                fullName: true,
                email: true
              }
            },
            participants: {
              include: {
                alumni: {
                  select: {
                    id: true,
                    fullName: true,
                    email: true
                  }
                }
              }
            },
            _count: {
              select: {
                participants: true
              }
            }
          }
        }),
        prisma.event.count({ where })
      ]);

      res.json({
        events,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      console.error('Get events error:', error);
      res.status(500).json({ error: 'Failed to get events' });
    }
  }
);

// Get single event by ID with full details
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const event = await prisma.event.findUnique({
      where: { id: req.params.id },
      include: {
        createdBy: {
          select: {
            id: true,
            fullName: true,
            email: true
          }
        },
        participants: {
          include: {
            alumni: {
              select: {
                id: true,
                fullName: true,
                email: true,
                phone: true,
                area: true
              }
            }
          },
          orderBy: {
            createdAt: 'asc'
          }
        }
      }
    });

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    await createAuditLog(req.user.id, 'VIEW', 'Event', event.id, `Viewed event: ${event.name}`, req);

    res.json({ event });
  } catch (error) {
    console.error('Get event error:', error);
    res.status(500).json({ error: 'Failed to get event' });
  }
});

// Create new event
router.post('/',
  authenticateToken,
  requireManager,
  [
    body('name').notEmpty().trim(),
    body('description').optional().trim(),
    body('startDate').isISO8601(),
    body('endDate').isISO8601(),
    body('location').optional().trim(),
    body('notes').optional().trim()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { name, description, startDate, endDate, location, notes } = req.body;

      // Validate dates
      if (new Date(endDate) < new Date(startDate)) {
        return res.status(400).json({ error: 'End date must be after start date' });
      }

      const event = await prisma.event.create({
        data: {
          name,
          description,
          startDate: new Date(startDate),
          endDate: new Date(endDate),
          location,
          notes,
          createdById: req.user.id
        },
        include: {
          createdBy: {
            select: {
              id: true,
              fullName: true,
              email: true
            }
          }
        }
      });

      await createAuditLog(req.user.id, 'CREATE', 'Event', event.id, `Created event: ${event.name}`, req);

      res.status(201).json({
        message: 'Event created successfully',
        event
      });
    } catch (error) {
      console.error('Create event error:', error);
      res.status(500).json({ error: 'Failed to create event' });
    }
  }
);

// Update event
router.put('/:id',
  authenticateToken,
  requireManager,
  [
    body('name').optional().notEmpty().trim(),
    body('description').optional().trim(),
    body('startDate').optional().isISO8601(),
    body('endDate').optional().isISO8601(),
    body('location').optional().trim(),
    body('notes').optional().trim()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { name, description, startDate, endDate, location, notes } = req.body;

      const existing = await prisma.event.findUnique({
        where: { id: req.params.id }
      });

      if (!existing) {
        return res.status(404).json({ error: 'Event not found' });
      }

      const updateData = {};
      if (name !== undefined) updateData.name = name;
      if (description !== undefined) updateData.description = description;
      if (startDate !== undefined) updateData.startDate = new Date(startDate);
      if (endDate !== undefined) updateData.endDate = new Date(endDate);
      if (location !== undefined) updateData.location = location;
      if (notes !== undefined) updateData.notes = notes;

      // Validate dates if both are provided
      const finalStartDate = updateData.startDate || existing.startDate;
      const finalEndDate = updateData.endDate || existing.endDate;

      if (finalEndDate < finalStartDate) {
        return res.status(400).json({ error: 'End date must be after start date' });
      }

      const event = await prisma.event.update({
        where: { id: req.params.id },
        data: updateData,
        include: {
          createdBy: {
            select: {
              id: true,
              fullName: true,
              email: true
            }
          }
        }
      });

      await createAuditLog(req.user.id, 'UPDATE', 'Event', event.id, `Updated event: ${event.name}`, req);

      res.json({
        message: 'Event updated successfully',
        event
      });
    } catch (error) {
      console.error('Update event error:', error);
      res.status(500).json({ error: 'Failed to update event' });
    }
  }
);

// Delete event
router.delete('/:id', authenticateToken, requireManager, async (req, res) => {
  try {
    const event = await prisma.event.findUnique({
      where: { id: req.params.id }
    });

    if (!event) {
      return res.status(404).json({ error: 'Event not found' });
    }

    await prisma.event.delete({
      where: { id: req.params.id }
    });

    await createAuditLog(req.user.id, 'DELETE', 'Event', req.params.id, `Deleted event: ${event.name}`, req);

    res.json({ message: 'Event deleted successfully' });
  } catch (error) {
    console.error('Delete event error:', error);
    res.status(500).json({ error: 'Failed to delete event' });
  }
});

// Add participant to event
router.post('/:id/participants',
  authenticateToken,
  requireManager,
  [
    body('alumniId').optional().isUUID(),
    body('email').optional().isEmail(),
    body('role').optional().isIn(['PARTICIPANT', 'STAFF', 'FACILITATOR', 'ORGANIZER', 'ATTENDEE', 'VOLUNTEER', 'SPEAKER']),
    body('description').optional().trim(),
    body('notes').optional().trim()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { alumniId, email, role, description, notes } = req.body;

      // Require either alumniId or email
      if (!alumniId && !email) {
        return res.status(400).json({ error: 'Either alumniId or email is required' });
      }

      // Check if event exists
      const event = await prisma.event.findUnique({
        where: { id: req.params.id }
      });

      if (!event) {
        return res.status(404).json({ error: 'Event not found' });
      }

      // Find alumni by ID or email
      let alumni;
      if (alumniId) {
        alumni = await prisma.alumni.findUnique({
          where: { id: alumniId }
        });
      } else {
        alumni = await prisma.alumni.findUnique({
          where: { email }
        });
      }

      if (!alumni) {
        return res.status(404).json({ error: 'Alumni not found' });
      }

      // Check if already participating
      const existing = await prisma.eventParticipant.findUnique({
        where: {
          eventId_alumniId: {
            eventId: req.params.id,
            alumniId: alumni.id
          }
        }
      });

      if (existing) {
        return res.status(400).json({ error: 'Alumni is already a participant in this event' });
      }

      // Map frontend roles to backend enum
      const roleMap = {
        'ATTENDEE': 'PARTICIPANT',
        'VOLUNTEER': 'STAFF',
        'SPEAKER': 'FACILITATOR'
      };
      const mappedRole = roleMap[role] || role || 'PARTICIPANT';

      const participant = await prisma.eventParticipant.create({
        data: {
          eventId: req.params.id,
          alumniId: alumni.id,
          role: mappedRole,
          description,
          notes
        },
        include: {
          alumni: {
            select: {
              id: true,
              fullName: true,
              email: true
            }
          }
        }
      });

      // Add to alumni history
      await prisma.alumniHistory.create({
        data: {
          alumniId: alumni.id,
          eventId: req.params.id,
          action: 'Participated in Event',
          description: `Added to event: ${event.name} as ${mappedRole}`
        }
      });

      // Update last contacted
      await prisma.alumni.update({
        where: { id: alumni.id },
        data: { lastContacted: new Date() }
      });

      await createAuditLog(req.user.id, 'CREATE', 'EventParticipant', participant.id, `Added ${alumni.fullName} to event: ${event.name}`, req);

      res.status(201).json({
        message: 'Participant added successfully',
        participant
      });
    } catch (error) {
      console.error('Add participant error:', error);
      res.status(500).json({ error: 'Failed to add participant' });
    }
  }
);

// Update participant info
router.put('/:id/participants/:participantId',
  authenticateToken,
  requireManager,
  [
    body('role').optional().isIn(['PARTICIPANT', 'STAFF', 'FACILITATOR', 'ORGANIZER']),
    body('description').optional().trim(),
    body('notes').optional().trim()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { role, description, notes } = req.body;

      const updateData = {};
      if (role !== undefined) updateData.role = role;
      if (description !== undefined) updateData.description = description;
      if (notes !== undefined) updateData.notes = notes;

      const participant = await prisma.eventParticipant.update({
        where: { id: req.params.participantId },
        data: updateData,
        include: {
          alumni: {
            select: {
              id: true,
              fullName: true,
              email: true
            }
          }
        }
      });

      await createAuditLog(req.user.id, 'UPDATE', 'EventParticipant', participant.id, `Updated participant info`, req);

      res.json({
        message: 'Participant updated successfully',
        participant
      });
    } catch (error) {
      console.error('Update participant error:', error);
      res.status(500).json({ error: 'Failed to update participant' });
    }
  }
);

// Remove participant from event
router.delete('/:id/participants/:participantId',
  authenticateToken,
  requireManager,
  async (req, res) => {
    try {
      const participant = await prisma.eventParticipant.findUnique({
        where: { id: req.params.participantId },
        include: {
          alumni: true,
          event: true
        }
      });

      if (!participant) {
        return res.status(404).json({ error: 'Participant not found' });
      }

      await prisma.eventParticipant.delete({
        where: { id: req.params.participantId }
      });

      await createAuditLog(req.user.id, 'DELETE', 'EventParticipant', req.params.participantId, `Removed ${participant.alumni.fullName} from event: ${participant.event.name}`, req);

      res.json({ message: 'Participant removed successfully' });
    } catch (error) {
      console.error('Remove participant error:', error);
      res.status(500).json({ error: 'Failed to remove participant' });
    }
  }
);

// Import participants from CSV
router.post('/:id/participants/import',
  authenticateToken,
  requireManager,
  upload.single('file'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const event = await prisma.event.findUnique({
        where: { id: req.params.id }
      });

      if (!event) {
        fs.unlinkSync(req.file.path);
        return res.status(404).json({ error: 'Event not found' });
      }

      const results = [];
      const errors = [];

      // Read and parse CSV
      fs.createReadStream(req.file.path)
        .pipe(csvParser())
        .on('data', (data) => results.push(data))
        .on('end', async () => {
          let added = 0;
          let skipped = 0;
          let newAlumni = 0;

          for (const row of results) {
            try {
              // Check if required fields exist
              if (!row.email || !row.fullName) {
                errors.push(`Skipped row: Missing email or fullName`);
                skipped++;
                continue;
              }

              // Find or create alumni
              let alumni = await prisma.alumni.findUnique({
                where: { email: row.email }
              });

              if (!alumni) {
                // Create new alumni
                alumni = await prisma.alumni.create({
                  data: {
                    email: row.email,
                    fullName: row.fullName,
                    phone: row.phone || null,
                    area: row.area || null,
                    education: row.education || null,
                    currentJob: row.currentJob || null,
                    lastContacted: new Date()
                  }
                });

                await prisma.alumniHistory.create({
                  data: {
                    alumniId: alumni.id,
                    action: 'Created via Event Import',
                    description: `Alumni profile created from event import: ${event.name}`
                  }
                });

                newAlumni++;
              }

              // Check if already participating
              const existing = await prisma.eventParticipant.findUnique({
                where: {
                  eventId_alumniId: {
                    eventId: req.params.id,
                    alumniId: alumni.id
                  }
                }
              });

              if (existing) {
                skipped++;
                continue;
              }

              // Add to event
              await prisma.eventParticipant.create({
                data: {
                  eventId: req.params.id,
                  alumniId: alumni.id,
                  role: row.role || 'PARTICIPANT',
                  description: row.description || null,
                  notes: row.notes || null
                }
              });

              // Add to alumni history
              await prisma.alumniHistory.create({
                data: {
                  alumniId: alumni.id,
                  eventId: req.params.id,
                  action: 'Participated in Event',
                  description: `Added to event via import: ${event.name}`
                }
              });

              // Update last contacted
              await prisma.alumni.update({
                where: { id: alumni.id },
                data: { lastContacted: new Date() }
              });

              added++;
            } catch (error) {
              errors.push(`Error processing row for ${row.email}: ${error.message}`);
              skipped++;
            }
          }

          // Delete temp file
          fs.unlinkSync(req.file.path);

          await createAuditLog(req.user.id, 'IMPORT', 'EventParticipant', req.params.id, `Imported ${added} participants to event: ${event.name}`, req);

          res.json({
            message: 'Import completed',
            added,
            newAlumni,
            skipped,
            errors: errors.length > 0 ? errors : undefined
          });
        });
    } catch (error) {
      console.error('Import participants error:', error);
      // Clean up temp file
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      res.status(500).json({ error: 'Failed to import participants' });
    }
  }
);

module.exports = router;
