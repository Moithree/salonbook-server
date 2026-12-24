import jwt from "jsonwebtoken";
import { User } from "../models/User.js";

// Bearer JWT যাচাই + MongoDB থেকে সর্বশেষ role ও isBlocked চেক
export const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: Missing or invalid token",
      });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.userId).select(
      "name email image phone role isBlocked"
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: User account not found",
      });
    }

    if (user.isBlocked) {
      return res.status(403).json({
        success: false,
        message: "Access denied: Your account has been blocked",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: Token expired or invalid",
    });
  }
};

// Role-based access guard (যেমন: requireRole("admin") বা requireRole("customer", "admin"))
export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: Insufficient permissions for this resource",
      });
    }

    next();
  };
};
// verified isBlocked guard for private routes
