import mongoose from "mongoose";
import { ZodError } from "zod";

export function validateBody(schema) {
  return (req, res, next) => {
    try {
      req.body = schema.parse(req.body ?? {});
      return next();
    } catch (err) {
      if (err instanceof ZodError) {
        const details = err.issues.map((i) => ({
          field: i.path.join("."),
          message: i.message,
        }));
        return res.status(400).json({
          error: details[0]?.message || "Invalid request payload.",
          details,
        });
      }
      return next(err);
    }
  };
}

export function validateObjectId(paramName = "id") {
  return (req, res, next) => {
    const value = req.params[paramName];
    if (!mongoose.Types.ObjectId.isValid(value)) {
      return res.status(400).json({ error: `Invalid ${paramName}: ${value}` });
    }
    return next();
  };
}
