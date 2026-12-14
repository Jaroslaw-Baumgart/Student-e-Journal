import express from "express";
import "./database/models/associations";
import User from "./database/models/user";
import bcrypt from "bcrypt";
import "dotenv/config";
import session from "express-session";
import ClassSubject from "./database/models/class-subject";
import Subject from "./database/models/subject";
import Grade from "./database/models/grade";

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

app.get("/api/student/grades", async (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Brak sesji" });
  }

  try {
    const user = await User.findByPk(req.session.userId);

    if (!user) {
      return res.status(401).json({ message: "Nie znaleziono użytkownika" });
    }

    if (user.role !== "student") {
      return res.status(403).json({ message: "Brak dostępu" });
    }

    if (user.class_id === null) {
      return res.status(500).json({ message: "Nie przypisano klasy uczniowi" });
    }

    const classSubjects = await ClassSubject.findAll({
      where: { class_id: user.class_id },
      include: [
        {
          model: Subject,
          as: "subject",
          attributes: ["id", "name"],
        },
        {
          model: Grade,
          as: "grades",
          where: { student_id: user.id },
          required: false,
          attributes: ["id", "value", "date", "description"],
          include: [
            {
              model: User,
              as: "author",
              attributes: ["id", "name", "surname"],
            },
          ],
        },
      ],
    });

    const result = classSubjects.map((classSubject) => {
      const grades = classSubject.grades;

      if (typeof grades === "undefined") {
        throw new Error("Nie dołączono relacji grades");
      }

      if (!classSubject.subject) {
        throw new Error("Nie znaleziono przedmiotu dla klasy ucznia");
      }

      const average =
        grades.length > 0
          ? grades.reduce((sum, grade) => sum + grade.value, 0) / grades.length
          : null;

      const formattedGrades = grades.map((grade) => {
        if (!grade.author) {
          throw new Error("Nie dołączono relacji author dla oceny");
        }

        return {
          id: grade.id,
          value: grade.value,
          date: grade.date,
          description: grade.description,
          author: {
            id: grade.author.id,
            name: grade.author.name,
            surname: grade.author.surname,
          },
        };
      });

      return {
        subject: {
          id: classSubject.subject.id,
          name: classSubject.subject.name,
        },
        average,
        grades: formattedGrades,
      };
    });

    return res.json(result);
  } catch (error) {
    console.error("Nie udało się pobrać ocen:", error);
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
