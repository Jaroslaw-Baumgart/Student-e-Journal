import express from "express";
import "./database/models/associations";
import User from "./database/models/user";
import SchoolClass from "./database/models/school-class";
import bcrypt from "bcrypt";
import "dotenv/config";
import session from "express-session";

const app = express();

app.use(express.json());

const sessionSecret = process.env.SESSION_SECRET;

if (!sessionSecret) {
  throw new Error("Brakuje SESSION_SECRET w konfiguracji");
}

app.use(
  session({
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
    },
  }),
);

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/demo/student", async (_req, res) => {
  try {
    const student = await User.findOne({
      where: { email: "uczen@example.com" },
      attributes: ["id", "name", "surname"],
      include: [
        {
          model: SchoolClass,
          as: "schoolClass",
          attributes: ["id", "name"],
        },
      ],
    });

    if (!student) {
      return res.status(404).json({ message: "Nie znaleziono ucznia" });
    }

    return res.json(student);
  } catch (error) {
    console.error("Nie udało się pobrać ucznia:", error);
    return res.status(500).json({ message: "Błąd serwera" });
  }
});

app.post("/auth/login", async (req, res) => {
  if (!req.body) {
    return res.status(400).json({ message: "Brakujące dane" });
  }

  const { email, password } = req.body;

  if (
    !(
      typeof email === "string" &&
      email.trim().length > 0 &&
      typeof password === "string" &&
      password.length > 0
    )
  ) {
    return res.status(400).json({ message: "Brakujące dane" });
  }

  try {
    const user = await User.findOne({ where: { email } });

    if (!user) {
      return res
        .status(401)
        .json({ message: "Nieprawidłowy e-mail lub hasło" });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      return res
        .status(401)
        .json({ message: "Nieprawidłowy e-mail lub hasło" });
    }

    return req.session.regenerate((error) => {
      if (error) {
        console.error("Nie udało się utworzyć sesji:", error);
        return res.status(500).json({ message: "Błąd serwera" });
      }

      req.session.userId = user.id;

      req.session.save((saveError) => {
        if (saveError) {
          console.error("Nie udało się zapisać sesji:", saveError);
          return res.status(500).json({ message: "Błąd serwera" });
        }

        return res.json({ message: "Dane poprawne" });
      });
    });
  } catch (error) {
    console.error("Nie udało się zalogować:", error);
    return res.status(500).json({ message: "Błąd serwera" });
  }
});

app.get("/auth/me", async (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Brak sesji" });
  }

  try {
    const user = await User.findByPk(req.session.userId, {
      attributes: ["id", "name", "surname", "role", "class_id"],
    });

    if (!user) {
      return res.status(401).json({ message: "Nie znaleziono użytkownika" });
    }

    return res.json(user);
  } catch (error) {
    console.error("Nie udało się pobrać użytkownika:", error);
    return res.status(500).json({ message: "Błąd serwera" });
  }
});

app.post("/auth/logout", (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      console.error("Nie udało się zakończyć sesji:", error);
      return res.status(500).json({ message: "Błąd serwera" });
    }

    res.clearCookie("connect.sid");
    return res.status(204).end();
  });
});

export default app;
