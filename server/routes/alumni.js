const express = require('express');
const { body, validationResult, query } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const { Parser } = require('json2csv');
const csvParser = require('csv-parser');
const multer = require('multer');
const fs = require('fs');
const { authenticateToken, requireManager } = require('../middleware/auth');
const { createAuditLog } = require('../utils/auditLog');

const router = express.Router();
const prisma = new PrismaClient();

// Configure multer for CSV uploads
const upload = multer({ dest: 'uploads/temp/' });

// Get all alumni with filters and pagination
router.get('/',
  authenticateToken,
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('search').optional().trim(),
    query('lastContacted').optional().isIn(['all', '1month', '3months', '6months', '1year', '1year+']),
    query('lastParticipated').optional().isIn(['all', '1month', '3months', '6months', '1year', '1year+']),
    query('doNotContact').optional().isBoolean()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 50;
      const skip = (page - 1) * limit;
      const search = req.query.search || '';
      const doNotContact = req.query.doNotContact === 'true' ? true : req.query.doNotContact === 'false' ? false : undefined;

      // Build where clause
      const where = {};

      if (doNotContact !== undefined) {
        where.doNotContact = doNotContact;
      }

      if (search) {
        where.OR = [
          { fullName: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search, mode: 'insensitive' } },
          { area: { contains: search, mode: 'insensitive' } },
          { currentJob: { contains: search, mode: 'insensitive' } }
        ];
      }

      // Filter by last contacted
      if (req.query.lastContacted && req.query.lastContacted !== 'all') {
        const now = new Date();
        let dateThreshold;

        switch (req.query.lastContacted) {
          case '1month':
            dateThreshold = new Date(now.setMonth(now.getMonth() - 1));
            where.lastContacted = { gte: dateThreshold };
            break;
          case '3months':
            dateThreshold = new Date(now.setMonth(now.getMonth() - 3));
            where.lastContacted = { gte: dateThreshold };
            break;
          case '6months':
            dateThreshold = new Date(now.setMonth(now.getMonth() - 6));
            where.lastContacted = { gte: dateThreshold };
            break;
          case '1year':
            dateThreshold = new Date(now.setFullYear(now.getFullYear() - 1));
            where.lastContacted = { gte: dateThreshold };
            break;
          case '1year+':
            dateThreshold = new Date(now.setFullYear(now.getFullYear() - 1));
            where.lastContacted = { lt: dateThreshold };
            break;
        }
      }

      // Get alumni with pagination
      const [alumni, total] = await Promise.all([
        prisma.alumni.findMany({
          where,
          skip,
          take: limit,
          orderBy: { fullName: 'asc' },
          include: {
            eventParticipations: {
              include: {
                event: {
                  select: {
                    id: true,
                    name: true,
                    startDate: true
                  }
                }
              },
              orderBy: {
                createdAt: 'desc'
              },
              take: 5
            },
            _count: {
              select: {
                eventParticipations: true,
                surveyResponses: true
              }
            }
          }
        }),
        prisma.alumni.count({ where })
      ]);

      res.json({
        alumni,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      console.error('Get alumni error:', error);
      res.status(500).json({ error: 'Failed to get alumni' });
    }
  }
);

// Get single alumni by ID with full history
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const alumni = await prisma.alumni.findUnique({
      where: { id: req.params.id },
      include: {
        eventParticipations: {
          include: {
            event: {
              select: {
                id: true,
                name: true,
                description: true,
                startDate: true,
                endDate: true,
                location: true
              }
            }
          },
          orderBy: {
            createdAt: 'desc'
          }
        },
        surveyResponses: {
          include: {
            survey: {
              select: {
                id: true,
                title: true,
                createdAt: true
              }
            }
          },
          orderBy: {
            submittedAt: 'desc'
          }
        },
        history: {
          orderBy: {
            date: 'desc'
          },
          take: 50
        }
      }
    });

    if (!alumni) {
      return res.status(404).json({ error: 'Alumni not found' });
    }

    await createAuditLog(req.user.id, 'VIEW', 'Alumni', alumni.id, `Viewed alumni: ${alumni.fullName}`, req);

    res.json({ alumni });
  } catch (error) {
    console.error('Get alumni error:', error);
    res.status(500).json({ error: 'Failed to get alumni' });
  }
});

// Create new alumni
router.post('/',
  authenticateToken,
  requireManager,
  [
    body('email').isEmail().normalizeEmail(),
    body('fullName').notEmpty().trim(),
    body('phone').optional().trim(),
    body('area').optional().trim(),
    body('education').optional().trim(),
    body('currentJob').optional().trim(),
    body('birthday').optional().isISO8601(),
    body('description').optional().trim()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, fullName, phone, area, education, currentJob, birthday, description } = req.body;

      // Check if alumni with email already exists
      const existing = await prisma.alumni.findUnique({
        where: { email }
      });

      if (existing) {
        return res.status(400).json({ error: 'Alumni with this email already exists' });
      }

      const alumni = await prisma.alumni.create({
        data: {
          email,
          fullName,
          phone,
          area,
          education,
          currentJob,
          birthday: birthday ? new Date(birthday) : null,
          description,
          lastContacted: new Date()
        }
      });

      // Create history entry
      await prisma.alumniHistory.create({
        data: {
          alumniId: alumni.id,
          action: 'Created',
          description: 'Alumni profile created'
        }
      });

      await createAuditLog(req.user.id, 'CREATE', 'Alumni', alumni.id, `Created alumni: ${alumni.fullName}`, req);

      res.status(201).json({
        message: 'Alumni created successfully',
        alumni
      });
    } catch (error) {
      console.error('Create alumni error:', error);
      res.status(500).json({ error: 'Failed to create alumni' });
    }
  }
);

// Update alumni
router.put('/:id',
  authenticateToken,
  requireManager,
  [
    body('email').optional().isEmail().normalizeEmail(),
    body('fullName').optional().notEmpty().trim(),
    body('phone').optional().trim(),
    body('area').optional().trim(),
    body('education').optional().trim(),
    body('currentJob').optional().trim(),
    body('birthday').optional().isISO8601(),
    body('description').optional().trim(),
    body('doNotContact').optional().isBoolean(),
    body('lastContacted').optional().isISO8601()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, fullName, phone, area, education, currentJob, birthday, description, doNotContact, lastContacted } = req.body;

      // Check if alumni exists
      const existing = await prisma.alumni.findUnique({
        where: { id: req.params.id }
      });

      if (!existing) {
        return res.status(404).json({ error: 'Alumni not found' });
      }

      // If email is being changed, check if new email is already taken
      if (email && email !== existing.email) {
        const emailTaken = await prisma.alumni.findUnique({
          where: { email }
        });

        if (emailTaken) {
          return res.status(400).json({ error: 'Email already in use' });
        }
      }

      const updateData = {};
      if (email !== undefined) updateData.email = email;
      if (fullName !== undefined) updateData.fullName = fullName;
      if (phone !== undefined) updateData.phone = phone;
      if (area !== undefined) updateData.area = area;
      if (education !== undefined) updateData.education = education;
      if (currentJob !== undefined) updateData.currentJob = currentJob;
      if (birthday !== undefined) updateData.birthday = birthday ? new Date(birthday) : null;
      if (description !== undefined) updateData.description = description;
      if (doNotContact !== undefined) updateData.doNotContact = doNotContact;
      if (lastContacted !== undefined) updateData.lastContacted = new Date(lastContacted);

      const alumni = await prisma.alumni.update({
        where: { id: req.params.id },
        data: updateData
      });

      // Create history entry
      await prisma.alumniHistory.create({
        data: {
          alumniId: alumni.id,
          action: 'Updated',
          description: 'Alumni profile updated'
        }
      });

      await createAuditLog(req.user.id, 'UPDATE', 'Alumni', alumni.id, `Updated alumni: ${alumni.fullName}`, req);

      res.json({
        message: 'Alumni updated successfully',
        alumni
      });
    } catch (error) {
      console.error('Update alumni error:', error);
      res.status(500).json({ error: 'Failed to update alumni' });
    }
  }
);

// Delete alumni
router.delete('/:id', authenticateToken, requireManager, async (req, res) => {
  try {
    const alumni = await prisma.alumni.findUnique({
      where: { id: req.params.id }
    });

    if (!alumni) {
      return res.status(404).json({ error: 'Alumni not found' });
    }

    await prisma.alumni.delete({
      where: { id: req.params.id }
    });

    await createAuditLog(req.user.id, 'DELETE', 'Alumni', req.params.id, `Deleted alumni: ${alumni.fullName}`, req);

    res.json({ message: 'Alumni deleted successfully' });
  } catch (error) {
    console.error('Delete alumni error:', error);
    res.status(500).json({ error: 'Failed to delete alumni' });
  }
});

// Export alumni to CSV
router.get('/export/csv', authenticateToken, async (req, res) => {
  try {
    const alumni = await prisma.alumni.findMany({
      where: {
        doNotContact: false
      },
      orderBy: { fullName: 'asc' }
    });

    const fields = ['email', 'fullName', 'phone', 'area', 'education', 'currentJob', 'birthday', 'lastContacted', 'description'];
    const json2csvParser = new Parser({ fields });
    const csv = json2csvParser.parse(alumni);

    await createAuditLog(req.user.id, 'EXPORT', 'Alumni', null, `Exported ${alumni.length} alumni to CSV`, req);

    res.header('Content-Type', 'text/csv');
    res.header('Content-Disposition', 'attachment; filename=alumni_export.csv');
    res.send(csv);
  } catch (error) {
    console.error('Export alumni error:', error);
    res.status(500).json({ error: 'Failed to export alumni' });
  }
});

// Import alumni from CSV
router.post('/import/csv',
  authenticateToken,
  requireManager,
  upload.single('file'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const results = [];
      const errors = [];

      // Read and parse CSV
      fs.createReadStream(req.file.path)
        .pipe(csvParser())
        .on('data', (data) => results.push(data))
        .on('end', async () => {
          let imported = 0;
          let skipped = 0;

          for (const row of results) {
            try {
              // Check if required fields exist
              if (!row.email || !row.fullName) {
                errors.push(`Skipped row: Missing email or fullName`);
                skipped++;
                continue;
              }

              // Check if alumni already exists
              const existing = await prisma.alumni.findUnique({
                where: { email: row.email }
              });

              if (existing) {
                // Update existing alumni
                await prisma.alumni.update({
                  where: { email: row.email },
                  data: {
                    fullName: row.fullName || existing.fullName,
                    phone: row.phone || existing.phone,
                    area: row.area || existing.area,
                    education: row.education || existing.education,
                    currentJob: row.currentJob || existing.currentJob,
                    birthday: row.birthday ? new Date(row.birthday) : existing.birthday,
                    description: row.description || existing.description
                  }
                });

                await prisma.alumniHistory.create({
                  data: {
                    alumniId: existing.id,
                    action: 'Updated via Import',
                    description: 'Alumni profile updated from CSV import'
                  }
                });
              } else {
                // Create new alumni
                const newAlumni = await prisma.alumni.create({
                  data: {
                    email: row.email,
                    fullName: row.fullName,
                    phone: row.phone || null,
                    area: row.area || null,
                    education: row.education || null,
                    currentJob: row.currentJob || null,
                    birthday: row.birthday ? new Date(row.birthday) : null,
                    description: row.description || null,
                    lastContacted: new Date()
                  }
                });

                await prisma.alumniHistory.create({
                  data: {
                    alumniId: newAlumni.id,
                    action: 'Created via Import',
                    description: 'Alumni profile created from CSV import'
                  }
                });

                imported++;
              }
            } catch (error) {
              errors.push(`Error processing row for ${row.email}: ${error.message}`);
              skipped++;
            }
          }

          // Delete temp file
          fs.unlinkSync(req.file.path);

          await createAuditLog(req.user.id, 'IMPORT', 'Alumni', null, `Imported ${imported} alumni, skipped ${skipped}`, req);

          res.json({
            message: 'Import completed',
            imported,
            skipped,
            errors: errors.length > 0 ? errors : undefined
          });
        });
    } catch (error) {
      console.error('Import alumni error:', error);
      // Clean up temp file
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      res.status(500).json({ error: 'Failed to import alumni' });
    }
  }
);

module.exports = router;
