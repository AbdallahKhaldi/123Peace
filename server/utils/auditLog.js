const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

/**
 * Create an audit log entry
 * @param {string} userId - ID of the user performing the action
 * @param {string} action - Action being performed (e.g., 'CREATE', 'UPDATE', 'DELETE', 'VIEW')
 * @param {string} entityType - Type of entity (e.g., 'Alumni', 'Event', 'Survey')
 * @param {string} entityId - ID of the entity
 * @param {string} details - Additional details about the action
 * @param {object} req - Express request object (for IP and user agent)
 */
const createAuditLog = async (userId, action, entityType, entityId = null, details = null, req = null) => {
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        action,
        entityType,
        entityId,
        details,
        ipAddress: req ? (req.ip || req.connection.remoteAddress) : null,
        userAgent: req ? req.get('user-agent') : null
      }
    });
  } catch (error) {
    console.error('Failed to create audit log:', error);
    // Don't throw error - audit logging failure shouldn't break the main operation
  }
};

module.exports = { createAuditLog };
