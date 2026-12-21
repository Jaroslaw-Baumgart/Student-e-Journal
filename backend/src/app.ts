import express from "express";
import "./database/models/associations";
import User from "./database/models/user";
import bcrypt from "bcrypt";
import "dotenv/config";
import session from "express-session";
import ClassSubject from "./database/models/class-subject";
import Subject from "./database/models/subject";
import Grade from "./database/models/grade";
import TimetableEntry from "./database/models/timetable-entry";
import { LESSON_TIMES } from "./timetable/lesson-times";
import SchoolClass from "./database/models/school-class";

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

app.get("/api/student/timetable", async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Brak sesji" });
    }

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

    const timetable = await TimetableEntry.findAll({
      include: [
        {
          model: ClassSubject,
          as: "classSubject",
          where: { class_id: user.class_id },
          include: [
            {
              model: Subject,
              as: "subject",
              attributes: ["id", "name"],
            },
            {
              model: User,
              as: "teacher",
              attributes: ["id", "name", "surname"],
            },
          ],
        },
      ],
    });

    const result = timetable.map((entry) => {
      if (!entry.classSubject) {
        throw new Error(
          "Nie dołączono relacji classSubject dla wpisu w planie lekcji",
        );
      }

      if (!entry.classSubject.subject) {
        throw new Error(
          "Nie dołączono relacji subject dla wpisu w planie lekcji",
        );
      }
      if (!entry.classSubject.teacher) {
        throw new Error(
          "Nie dołączono relacji teacher dla wpisu w planie lekcji",
        );
      }

      return {
        id: entry.id,
        dayOfWeek: entry.day_of_week,
        lessonNumber: entry.lesson_number,
        time: LESSON_TIMES[entry.lesson_number] ?? null,
        subject: entry.classSubject.subject.name,
        teacher: {
          name: entry.classSubject.teacher.name,
          surname: entry.classSubject.teacher.surname,
        },
      };
    });

    return res.json(result);
  } catch (error) {
    console.error("Nie udało się pobrać planu lekcji:", error);
    return res.status(500).json({ message: "Błąd serwera" });
  }
});

app.get("/api/teacher/timetable", async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Brak sesji" });
    }

    const user = await User.findByPk(req.session.userId);

    if (!user) {
      return res.status(401).json({ message: "Nie znaleziono użytkownika" });
    }

    if (user.role !== "teacher") {
      return res.status(403).json({ message: "Brak dostępu" });
    }

    const timetable = await TimetableEntry.findAll({
      include: [
        {
          model: ClassSubject,
          as: "classSubject",
          where: { teacher_id: user.id },
          include: [
            {
              model: Subject,
              as: "subject",
              attributes: ["id", "name"],
            },
            {
              model: SchoolClass,
              as: "schoolClass",
              attributes: ["id", "name"],
            },
          ],
        },
      ],
    });

    const result = timetable.map((entry) => {
      if (!entry.classSubject) {
        throw new Error(
          "Nie dołączono relacji classSubject dla wpisu w planie lekcji",
        );
      }

      if (!entry.classSubject.subject) {
        throw new Error(
          "Nie dołączono relacji subject dla wpisu w planie lekcji",
        );
      }
      if (!entry.classSubject.schoolClass) {
        throw new Error(
          "Nie dołączono relacji schoolClass dla wpisu w planie lekcji",
        );
      }

      return {
        id: entry.id,
        dayOfWeek: entry.day_of_week,
        lessonNumber: entry.lesson_number,
        time: LESSON_TIMES[entry.lesson_number] ?? null,
        subject: entry.classSubject.subject.name,
        schoolClass: {
          id: entry.classSubject.schoolClass.id,
          name: entry.classSubject.schoolClass.name,
        },
      };
    });

    return res.json(result);
  } catch (error) {
    console.error("Nie udało się pobrać planu lekcji:", error);
    return res.status(500).json({ message: "Błąd serwera" });
  }
});

app.get("/api/teacher/classes", async (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Brak sesji" });
  }

  try {
    const user = await User.findByPk(req.session.userId);

    if (!user) {
      return res.status(401).json({ message: "Nie znaleziono użytkownika" });
    }

    if (user.role !== "teacher") {
      return res.status(403).json({ message: "Brak dostępu" });
    }

    const assignments = await ClassSubject.findAll({
      where: { teacher_id: user.id },
      include: [
        {
          model: SchoolClass,
          as: "schoolClass",
          attributes: ["id", "name"],
        },
        {
          model: Subject,
          as: "subject",
          attributes: ["id", "name"],
        },
      ],
    });

    const classIds = [...new Set(assignments.map((item) => item.class_id))];

    const counts = await Promise.all(
      classIds.map(async (classId) => {
        const count = await User.count({
          where: { class_id: classId, role: "student" },
        });

        return [classId, count] as const;
      }),
    );

    const studentCounts = new Map(counts);

    const result = assignments.map((assignment) => {
      if (!assignment.schoolClass || !assignment.subject) {
        throw new Error("Nie dołączono klasy lub przedmiotu do prowadzenia");
      }

      return {
        id: assignment.id,
        schoolClass: {
          id: assignment.schoolClass.id,
          name: assignment.schoolClass.name,
        },
        subject: {
          id: assignment.subject.id,
          name: assignment.subject.name,
        },
        studentCount: studentCounts.get(assignment.class_id) ?? 0,
      };
    });

    return res.json(result);
  } catch (error) {
    console.error("Nie udało się pobrać klas:", error);
    return res.status(500).json({ message: "Błąd serwera" });
  }
});

app.get("/api/teacher/assignments/:id/students", async (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Brak sesji" });
  }

  try {
    const user = await User.findByPk(req.session.userId);

    if (!user) {
      return res.status(401).json({ message: "Nie znaleziono użytkownika" });
    }

    if (user.role !== "teacher") {
      return res.status(403).json({ message: "Brak dostępu" });
    }

    const paramId = Number(req.params.id);

    if (
      !/^\d+$/.test(req.params.id) ||
      !Number.isSafeInteger(paramId) ||
      paramId <= 0
    ) {
      return res.status(400).json({ message: "Nieprawidłowe ID przypisania" });
    }

    const assignment = await ClassSubject.findByPk(paramId);

    if (!assignment) {
      return res.status(404).json({ message: "Nie znaleziono przypisania" });
    }

    if (assignment.teacher_id !== user.id) {
      return res.status(403).json({ message: "Brak dostępu" });
    }

    const students = await User.findAll({
      where: { class_id: assignment.class_id, role: "student" },
      attributes: ["id", "name", "surname"],
      include: [
        {
          model: Grade,
          as: "grades",
          where: { class_subject_id: paramId },
          required: false,
          attributes: ["id", "value", "description", "date", "author_id"],
        },
      ],
    });

    const result = students.map((student) => {
      const grades = student.grades;

      if (grades === undefined) {
        throw new Error("Nie dołączono ocen ucznia");
      }

      const average =
        grades.length > 0
          ? grades.reduce((sum, grade) => sum + grade.value, 0) / grades.length
          : null;

      return {
        id: student.id,
        name: student.name,
        surname: student.surname,
        grades,
        average,
      };
    });

    return res.json(result);
  } catch (error) {
    console.error("Nie udało się pobrać uczniów:", error);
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
