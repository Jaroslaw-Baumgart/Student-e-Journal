import type { Request, Response, NextFunction } from "express";

function requireRole(role: "student" | "teacher") {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ message: "Brak sesji" });
    }

    if (req.user.role !== role) {
      return res.status(403).json({ message: "Brak dostępu" });
    }

    next();
  };
}

export default requireRole;