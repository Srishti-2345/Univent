import AuditLog from "../models/AuditLog.js";

const recordAuditEvent = async ({ actorId, action, targetType, targetId, metadata = {} }) => {
  try {
    await AuditLog.create({ actorId, action, targetType, targetId, metadata });
    return true;
  } catch (error) {
    console.error("Audit log write failed:", error);
    return false;
  }
};

export { recordAuditEvent };
