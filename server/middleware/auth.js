import jwt from "jsonwebtoken";
import User from "../models/User.js";

const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Access denied. No token provided",
    });
  }

  const token = authHeader.split(" ")[1];

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }

  try {
    const user = await User.findById(decoded.id);

    if (!user || user.isActive === false) {
      return res.status(401).json({
        success: false,
        message: "Account not found or disabled",
      });
    }

    req.user = {
      id: String(user._id),
      role: user.role,
      clubId: user.clubId ? String(user.clubId) : null,
    };

    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

// Allows public requests but verifies a token if one is provided.
const optionalAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return next();
  }

  return verifyToken(req, res, next);
};

const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "You do not have permission to do this",
      });
    }

    next();
  };
};

const requireClubAccess = (getClubId) => {
  return async (req, res, next) => {
    try {
      if (req.user.role === "super_admin") {
        return next();
      }

      const clubId = await getClubId(req);

      if (
        !clubId ||
        !req.user.clubId ||
        String(clubId) !== req.user.clubId
      ) {
        return res.status(403).json({
          success: false,
          message: "You do not have access to this club",
        });
      }

      next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: "Server error",
      });
    }
  };
};

export {
  verifyToken,
  optionalAuth,
  requireRole,
  requireClubAccess,
};
