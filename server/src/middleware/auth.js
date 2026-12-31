import { User } from "../models/User.js";
import { verifyToken } from "../utils/token.js";
import { unauthorized, forbidden } from "../utils/ApiError.js";

const readToken = (req) => {
  const header = req.headers.authorization || "";
  if (header.startsWith("Bearer ")) return header.slice(7);
  if (req.cookies && req.cookies.kitaab_token) return req.cookies.kitaab_token;
  return null;
};

export const optionalAuth = async (req, _res, next) => {
  const token = readToken(req);
  if (!token) return next();
  try {
    const payload = verifyToken(token);
    const user = await User.findById(payload.sub).populate("college");
    if (user && !user.suspended) req.user = user;
  } catch {
    /* ignore invalid tokens on public routes */
  }
  next();
};

export const requireAuth = async (req, _res, next) => {
  const token = readToken(req);
  if (!token) return next(unauthorized());
  try {
    const payload = verifyToken(token);
    const user = await User.findById(payload.sub).populate("college");
    if (!user) return next(unauthorized("Account no longer exists"));
    if (user.suspended) return next(forbidden("This account is suspended. Contact the admin."));
    req.user = user;
    next();
  } catch {
    next(unauthorized("Session expired, please sign in again"));
  }
};

export const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user) return next(unauthorized());
  if (!roles.includes(req.user.role)) return next(forbidden("Only " + roles.join(" or ") + " accounts can do this"));
  next();
};

export const requireAdmin = requireRole("admin");
