import { badRequest } from "../utils/ApiError.js";

/** Turns a zod schema into express middleware with field level messages. */
export const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const details = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join(".") || "form";
      if (!details[key]) details[key] = issue.message;
    }
    return next(badRequest("Please check the highlighted fields", details));
  }
  req.body = result.data;
  next();
};
