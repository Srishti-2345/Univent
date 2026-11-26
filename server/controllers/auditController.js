import AuditLog from "../models/AuditLog.js";

const listAuditLogs = async (req, res) => {
  const limitValue = req.query.limit === undefined ? 50 : Number(req.query.limit);
  const pageValue = req.query.page === undefined ? 1 : Number(req.query.page);
  if (!Number.isInteger(limitValue) || limitValue < 1 || limitValue > 100) {
    return res.status(400).json({ success: false, message: "limit must be an integer from 1 to 100" });
  }
  if (!Number.isInteger(pageValue) || pageValue < 1) {
    return res.status(400).json({ success: false, message: "page must be a positive integer" });
  }

  const filter = {};
  if (req.query.action !== undefined) {
    if (typeof req.query.action !== "string" || req.query.action.length > 100) {
      return res.status(400).json({ success: false, message: "action filter is invalid" });
    }
    filter.action = req.query.action;
  }

  try {
    const [logs, count] = await Promise.all([
      AuditLog.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageValue - 1) * limitValue)
        .limit(limitValue)
        .lean(),
      AuditLog.countDocuments(filter),
    ]);
    return res.status(200).json({ success: true, count, page: pageValue, limit: limitValue, data: logs });
  } catch (error) {
    console.error("Audit log lookup failed:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export { listAuditLogs };
