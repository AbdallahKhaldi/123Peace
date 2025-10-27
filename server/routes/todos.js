const express = require('express');
const { body, validationResult, query } = require('express-validator');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken, requireManager } = require('../middleware/auth');
const { createAuditLog } = require('../utils/auditLog');

const router = express.Router();
const prisma = new PrismaClient();

// Get all todos with filters
router.get('/',
  authenticateToken,
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('completed').optional().isBoolean(),
    query('priority').optional().isIn(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
    query('assignedToMe').optional().isBoolean()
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

      const where = {};

      if (req.query.completed !== undefined) {
        where.completed = req.query.completed === 'true';
      }

      if (req.query.priority) {
        where.priority = req.query.priority;
      }

      if (req.query.assignedToMe === 'true') {
        where.assignedToId = req.user.id;
      }

      const [todos, total] = await Promise.all([
        prisma.todo.findMany({
          where,
          skip,
          take: limit,
          orderBy: [
            { completed: 'asc' },
            { priority: 'desc' },
            { dueDate: 'asc' }
          ],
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
        prisma.todo.count({ where })
      ]);

      res.json({
        todos,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      console.error('Get todos error:', error);
      res.status(500).json({ error: 'Failed to get todos' });
    }
  }
);

// Get single todo by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const todo = await prisma.todo.findUnique({
      where: { id: req.params.id },
      include: {
        assignedTo: {
          select: {
            id: true,
            fullName: true,
            email: true
          }
        }
      }
    });

    if (!todo) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    res.json({ todo });
  } catch (error) {
    console.error('Get todo error:', error);
    res.status(500).json({ error: 'Failed to get todo' });
  }
});

// Create new todo
router.post('/',
  authenticateToken,
  requireManager,
  [
    body('title').notEmpty().trim(),
    body('description').optional().trim(),
    body('dueDate').optional().isISO8601(),
    body('priority').optional().isIn(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
    body('assignedToId').optional()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { title, description, dueDate, priority, assignedToId } = req.body;

      // If assignedToId is provided, verify user exists
      if (assignedToId) {
        const user = await prisma.user.findUnique({
          where: { id: assignedToId }
        });

        if (!user) {
          return res.status(404).json({ error: 'Assigned user not found' });
        }
      }

      const todo = await prisma.todo.create({
        data: {
          title,
          description,
          dueDate: dueDate ? new Date(dueDate) : null,
          priority: priority || 'MEDIUM',
          assignedToId: assignedToId || null
        },
        include: {
          assignedTo: {
            select: {
              id: true,
              fullName: true,
              email: true
            }
          }
        }
      });

      await createAuditLog(req.user.id, 'CREATE', 'Todo', todo.id, `Created todo: ${todo.title}`, req);

      res.status(201).json({
        message: 'Todo created successfully',
        todo
      });
    } catch (error) {
      console.error('Create todo error:', error);
      res.status(500).json({ error: 'Failed to create todo' });
    }
  }
);

// Update todo
router.put('/:id',
  authenticateToken,
  [
    body('title').optional().notEmpty().trim(),
    body('description').optional().trim(),
    body('dueDate').optional().isISO8601(),
    body('completed').optional().isBoolean(),
    body('priority').optional().isIn(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
    body('assignedToId').optional()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { title, description, dueDate, completed, priority, assignedToId } = req.body;

      const existing = await prisma.todo.findUnique({
        where: { id: req.params.id }
      });

      if (!existing) {
        return res.status(404).json({ error: 'Todo not found' });
      }

      // Check if user can update this todo
      if (existing.assignedToId && existing.assignedToId !== req.user.id && req.user.role !== 'ADMIN' && req.user.role !== 'MANAGER') {
        return res.status(403).json({ error: 'You can only update your own todos' });
      }

      const updateData = {};
      if (title !== undefined) updateData.title = title;
      if (description !== undefined) updateData.description = description;
      if (dueDate !== undefined) updateData.dueDate = dueDate ? new Date(dueDate) : null;
      if (completed !== undefined) updateData.completed = completed;
      if (priority !== undefined) updateData.priority = priority;
      if (assignedToId !== undefined) updateData.assignedToId = assignedToId;

      const todo = await prisma.todo.update({
        where: { id: req.params.id },
        data: updateData,
        include: {
          assignedTo: {
            select: {
              id: true,
              fullName: true,
              email: true
            }
          }
        }
      });

      await createAuditLog(req.user.id, 'UPDATE', 'Todo', todo.id, `Updated todo: ${todo.title}`, req);

      res.json({
        message: 'Todo updated successfully',
        todo
      });
    } catch (error) {
      console.error('Update todo error:', error);
      res.status(500).json({ error: 'Failed to update todo' });
    }
  }
);

// Delete todo
router.delete('/:id', authenticateToken, requireManager, async (req, res) => {
  try {
    const todo = await prisma.todo.findUnique({
      where: { id: req.params.id }
    });

    if (!todo) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    await prisma.todo.delete({
      where: { id: req.params.id }
    });

    await createAuditLog(req.user.id, 'DELETE', 'Todo', req.params.id, `Deleted todo: ${todo.title}`, req);

    res.json({ message: 'Todo deleted successfully' });
  } catch (error) {
    console.error('Delete todo error:', error);
    res.status(500).json({ error: 'Failed to delete todo' });
  }
});

// Toggle todo completion
router.patch('/:id/toggle', authenticateToken, async (req, res) => {
  try {
    const todo = await prisma.todo.findUnique({
      where: { id: req.params.id }
    });

    if (!todo) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    // Check if user can update this todo
    if (todo.assignedToId && todo.assignedToId !== req.user.id && req.user.role !== 'ADMIN' && req.user.role !== 'MANAGER') {
      return res.status(403).json({ error: 'You can only toggle your own todos' });
    }

    const updated = await prisma.todo.update({
      where: { id: req.params.id },
      data: { completed: !todo.completed },
      include: {
        assignedTo: {
          select: {
            id: true,
            fullName: true,
            email: true
          }
        }
      }
    });

    await createAuditLog(req.user.id, 'UPDATE', 'Todo', updated.id, `Toggled todo completion: ${updated.title}`, req);

    res.json({
      message: 'Todo toggled successfully',
      todo: updated
    });
  } catch (error) {
    console.error('Toggle todo error:', error);
    res.status(500).json({ error: 'Failed to toggle todo' });
  }
});

module.exports = router;
