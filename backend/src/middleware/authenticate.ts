import type { Request, Response, NextFunction } from "express";
import User from "../database/models/user";

const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Brak sesji" });
  }

  try {
    const user = await User.findByPk(req.session.userId, {
      attributes: ["id", "role", "class_id"],
    });

    if (!user) {
      return res.status(401).json({ message: "Nie znaleziono użytkownika" });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("Błąd uwierzytelniania:", error);
    return res.status(500).json({ message: "Błąd serwera" });
  }
};

export default authenticate;
