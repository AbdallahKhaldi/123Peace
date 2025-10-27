const express = require('express');
const { body, validationResult, query } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, requireManager } = require('../middleware/auth');
const { createAuditLog } = require('../utils/auditLog');

const router = express.Router();
const prisma = new PrismaClient();

// Get all surveys
router.get('/',
  authenticateToken,
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('search').optional().trim(),
    query('eventId').optional().isUUID()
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
      const eventId = req.query.eventId;

      const where = {};

      if (search) {
        where.OR = [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } }
        ];
      }

      if (eventId) {
        where.eventId = eventId;
      }

      const [surveys, total] = await Promise.all([
        prisma.survey.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            createdBy: {
              select: {
                id: true,
                fullName: true,
                email: true
              }
            },
            event: {
              select: {
                id: true,
                name: true,
                startDate: true,
                endDate: true
              }
            },
            _count: {
              select: {
                questions: true,
                responses: true
              }
            }
          }
        }),
        prisma.survey.count({ where })
      ]);

      res.json({
        surveys,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      console.error('Get surveys error:', error);
      res.status(500).json({ error: 'Failed to get surveys' });
    }
  }
);

// Get single survey by ID with questions
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const survey = await prisma.survey.findUnique({
      where: { id: req.params.id },
      include: {
        createdBy: {
          select: {
            id: true,
            fullName: true,
            email: true
          }
        },
        event: {
          select: {
            id: true,
            name: true,
            startDate: true,
            endDate: true
          }
        },
        questions: {
          orderBy: {
            order: 'asc'
          }
        },
        _count: {
          select: {
            responses: true
          }
        }
      }
    });

    if (!survey) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    await createAuditLog(req.user.id, 'VIEW', 'Survey', survey.id, `Viewed survey: ${survey.title}`, req);

    res.json({ survey });
  } catch (error) {
    console.error('Get survey error:', error);
    res.status(500).json({ error: 'Failed to get survey' });
  }
});

// Create new survey
router.post('/',
  authenticateToken,
  requireManager,
  [
    body('title').notEmpty().trim(),
    body('description').optional().trim(),
    body('isActive').optional().isBoolean(),
    body('surveyType').optional().isIn(['BEFORE_EVENT', 'AFTER_EVENT', 'STANDALONE']),
    body('eventId').optional().isUUID()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { title, description, isActive, surveyType, eventId } = req.body;

      // If eventId is provided, verify the event exists
      if (eventId) {
        const event = await prisma.event.findUnique({
          where: { id: eventId }
        });
        if (!event) {
          return res.status(404).json({ error: 'Event not found' });
        }
      }

      const survey = await prisma.survey.create({
        data: {
          title,
          description,
          isActive: isActive !== undefined ? isActive : true,
          surveyType: surveyType || null,
          eventId: eventId || null,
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

      await createAuditLog(req.user.id, 'CREATE', 'Survey', survey.id, `Created survey: ${survey.title}`, req);

      res.status(201).json({
        message: 'Survey created successfully',
        survey
      });
    } catch (error) {
      console.error('Create survey error:', error);
      res.status(500).json({ error: 'Failed to create survey' });
    }
  }
);

// Update survey
router.put('/:id',
  authenticateToken,
  requireManager,
  [
    body('title').optional().notEmpty().trim(),
    body('description').optional().trim(),
    body('isActive').optional().isBoolean(),
    body('surveyType').optional().isIn(['BEFORE_EVENT', 'AFTER_EVENT', 'STANDALONE']),
    body('eventId').optional().isUUID()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { title, description, isActive, surveyType, eventId } = req.body;

      const existing = await prisma.survey.findUnique({
        where: { id: req.params.id }
      });

      if (!existing) {
        return res.status(404).json({ error: 'Survey not found' });
      }

      // If eventId is provided, verify the event exists
      if (eventId !== undefined && eventId !== null) {
        const event = await prisma.event.findUnique({
          where: { id: eventId }
        });
        if (!event) {
          return res.status(404).json({ error: 'Event not found' });
        }
      }

      const updateData = {};
      if (title !== undefined) updateData.title = title;
      if (description !== undefined) updateData.description = description;
      if (isActive !== undefined) updateData.isActive = isActive;
      if (surveyType !== undefined) updateData.surveyType = surveyType;
      if (eventId !== undefined) updateData.eventId = eventId;

      const survey = await prisma.survey.update({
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

      await createAuditLog(req.user.id, 'UPDATE', 'Survey', survey.id, `Updated survey: ${survey.title}`, req);

      res.json({
        message: 'Survey updated successfully',
        survey
      });
    } catch (error) {
      console.error('Update survey error:', error);
      res.status(500).json({ error: 'Failed to update survey' });
    }
  }
);

// Delete survey
router.delete('/:id', authenticateToken, requireManager, async (req, res) => {
  try {
    const survey = await prisma.survey.findUnique({
      where: { id: req.params.id }
    });

    if (!survey) {
      return res.status(404).json({ error: 'Survey not found' });
    }

    await prisma.survey.delete({
      where: { id: req.params.id }
    });

    await createAuditLog(req.user.id, 'DELETE', 'Survey', req.params.id, `Deleted survey: ${survey.title}`, req);

    res.json({ message: 'Survey deleted successfully' });
  } catch (error) {
    console.error('Delete survey error:', error);
    res.status(500).json({ error: 'Failed to delete survey' });
  }
});

// Add question to survey
router.post('/:id/questions',
  authenticateToken,
  requireManager,
  [
    body('questionText').notEmpty().trim(),
    body('questionType').isIn(['TEXT', 'TEXTAREA', 'NUMBER', 'RATING', 'SELECT', 'MULTISELECT', 'DATE', 'EMAIL', 'PHONE']),
    body('options').optional(),
    body('required').optional().isBoolean(),
    body('order').optional().isInt()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { questionText, questionType, options, required, order } = req.body;

      // Check if survey exists
      const survey = await prisma.survey.findUnique({
        where: { id: req.params.id }
      });

      if (!survey) {
        return res.status(404).json({ error: 'Survey not found' });
      }

      // Validate options for SELECT and MULTISELECT types
      if ((questionType === 'SELECT' || questionType === 'MULTISELECT') && !options) {
        return res.status(400).json({ error: 'Options are required for SELECT and MULTISELECT question types' });
      }

      // Get current max order if order not provided
      let questionOrder = order;
      if (questionOrder === undefined) {
        const maxOrder = await prisma.surveyQuestion.findFirst({
          where: { surveyId: req.params.id },
          orderBy: { order: 'desc' },
          select: { order: true }
        });
        questionOrder = maxOrder ? maxOrder.order + 1 : 0;
      }

      const question = await prisma.surveyQuestion.create({
        data: {
          surveyId: req.params.id,
          questionText,
          questionType,
          options: options ? JSON.stringify(options) : null,
          required: required !== undefined ? required : false,
          order: questionOrder
        }
      });

      await createAuditLog(req.user.id, 'CREATE', 'SurveyQuestion', question.id, `Added question to survey: ${survey.title}`, req);

      res.status(201).json({
        message: 'Question added successfully',
        question: {
          ...question,
          options: question.options ? JSON.parse(question.options) : null
        }
      });
    } catch (error) {
      console.error('Add question error:', error);
      res.status(500).json({ error: 'Failed to add question' });
    }
  }
);

// Update question
router.put('/:id/questions/:questionId',
  authenticateToken,
  requireManager,
  [
    body('questionText').optional().notEmpty().trim(),
    body('questionType').optional().isIn(['TEXT', 'TEXTAREA', 'NUMBER', 'RATING', 'SELECT', 'MULTISELECT', 'DATE', 'EMAIL', 'PHONE']),
    body('options').optional(),
    body('required').optional().isBoolean(),
    body('order').optional().isInt()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { questionText, questionType, options, required, order } = req.body;

      const updateData = {};
      if (questionText !== undefined) updateData.questionText = questionText;
      if (questionType !== undefined) updateData.questionType = questionType;
      if (options !== undefined) updateData.options = JSON.stringify(options);
      if (required !== undefined) updateData.required = required;
      if (order !== undefined) updateData.order = order;

      const question = await prisma.surveyQuestion.update({
        where: { id: req.params.questionId },
        data: updateData
      });

      await createAuditLog(req.user.id, 'UPDATE', 'SurveyQuestion', question.id, `Updated question`, req);

      res.json({
        message: 'Question updated successfully',
        question: {
          ...question,
          options: question.options ? JSON.parse(question.options) : null
        }
      });
    } catch (error) {
      console.error('Update question error:', error);
      res.status(500).json({ error: 'Failed to update question' });
    }
  }
);

// Delete question
router.delete('/:id/questions/:questionId',
  authenticateToken,
  requireManager,
  async (req, res) => {
    try {
      await prisma.surveyQuestion.delete({
        where: { id: req.params.questionId }
      });

      await createAuditLog(req.user.id, 'DELETE', 'SurveyQuestion', req.params.questionId, `Deleted question`, req);

      res.json({ message: 'Question deleted successfully' });
    } catch (error) {
      console.error('Delete question error:', error);
      res.status(500).json({ error: 'Failed to delete question' });
    }
  }
);

// Submit survey response (can be by alumni email or anonymous)
router.post('/:id/responses',
  [
    body('alumniEmail').optional().isEmail(),
    body('answers').isArray(),
    body('answers.*.questionId').notEmpty(),
    body('answers.*.answer').notEmpty()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { alumniEmail, answers } = req.body;

      // Check if survey exists and is active
      const survey = await prisma.survey.findUnique({
        where: { id: req.params.id },
        include: {
          questions: true
        }
      });

      if (!survey) {
        return res.status(404).json({ error: 'Survey not found' });
      }

      if (!survey.isActive) {
        return res.status(400).json({ error: 'Survey is no longer accepting responses' });
      }

      // Find alumni by email if provided
      let alumni = null;
      if (alumniEmail) {
        alumni = await prisma.alumni.findUnique({
          where: { email: alumniEmail }
        });
      }

      // Create response
      const response = await prisma.surveyResponse.create({
        data: {
          surveyId: req.params.id,
          alumniId: alumni ? alumni.id : null
        }
      });

      // Create answers
      const answerPromises = answers.map(answer =>
        prisma.surveyAnswer.create({
          data: {
            responseId: response.id,
            questionId: answer.questionId,
            answer: typeof answer.answer === 'object' ? JSON.stringify(answer.answer) : String(answer.answer)
          }
        })
      );

      await Promise.all(answerPromises);

      // Update alumni history if alumni exists
      if (alumni) {
        await prisma.alumniHistory.create({
          data: {
            alumniId: alumni.id,
            surveyId: survey.id,
            action: 'Completed Survey',
            description: `Completed survey: ${survey.title}`
          }
        });

        // Update last contacted
        await prisma.alumni.update({
          where: { id: alumni.id },
          data: { lastContacted: new Date() }
        });
      }

      res.status(201).json({
        message: 'Response submitted successfully',
        responseId: response.id
      });
    } catch (error) {
      console.error('Submit response error:', error);
      res.status(500).json({ error: 'Failed to submit response' });
    }
  }
);

// Get survey responses
router.get('/:id/responses',
  authenticateToken,
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 })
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

      const [responses, total] = await Promise.all([
        prisma.surveyResponse.findMany({
          where: { surveyId: req.params.id },
          skip,
          take: limit,
          orderBy: { submittedAt: 'desc' },
          include: {
            alumni: {
              select: {
                id: true,
                fullName: true,
                email: true
              }
            },
            answers: {
              include: {
                question: {
                  select: {
                    id: true,
                    questionText: true,
                    questionType: true
                  }
                }
              }
            }
          }
        }),
        prisma.surveyResponse.count({ where: { surveyId: req.params.id } })
      ]);

      res.json({
        responses: responses.map(response => ({
          ...response,
          answers: response.answers.map(answer => ({
            ...answer,
            answer: answer.question.questionType === 'MULTISELECT' ? JSON.parse(answer.answer) : answer.answer
          }))
        })),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      console.error('Get responses error:', error);
      res.status(500).json({ error: 'Failed to get responses' });
    }
  }
);

// Send survey to specific alumni
router.post('/:id/send',
  authenticateToken,
  requireManager,
  [
    body('alumniIds').isArray(),
    body('alumniIds.*').notEmpty()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { alumniIds } = req.body;

      // Check if survey exists
      const survey = await prisma.survey.findUnique({
        where: { id: req.params.id }
      });

      if (!survey) {
        return res.status(404).json({ error: 'Survey not found' });
      }

      // Get alumni
      const alumni = await prisma.alumni.findMany({
        where: {
          id: { in: alumniIds },
          doNotContact: false
        }
      });

      // Here you would implement email sending logic
      // For now, we'll just log the action

      await createAuditLog(req.user.id, 'SEND', 'Survey', survey.id, `Sent survey to ${alumni.length} alumni`, req);

      res.json({
        message: `Survey sent to ${alumni.length} alumni`,
        recipients: alumni.map(a => ({ id: a.id, name: a.fullName, email: a.email }))
      });
    } catch (error) {
      console.error('Send survey error:', error);
      res.status(500).json({ error: 'Failed to send survey' });
    }
  }
);

module.exports = router;
