import { Router } from "express";
import User from "../database/models/user";
import ClassSubject from "../database/models/class-subject";
import Subject from "../database/models/subject";
import Grade from "../database/models/grade";
import TimetableEntry from "../database/models/timetable-entry";
import { LESSON_TIMES } from "../timetable/lesson-times";
import authenticate from "../middleware/authenticate";
import requireRole from "../middleware/require-role";

const router = Router();

router.get(
  "/grades",
  authenticate,
  requireRole("student"),
  async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ message: "Brak sesji" });
    }

    try {
      const user = req.user;

      if (user.class_id === null) {
        return res
          .status(500)
          .json({ message: "Nie przypisano klasy uczniowi" });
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
            ? grades.reduce((sum, grade) => sum + grade.value, 0) /
              grades.length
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
  },
);

router.get(
  "/timetable",
  authenticate,
  requireRole("student"),
  async (req, res) => {
    try {
      const user = req.user;

      if (!user) {
        return res.status(401).json({ message: "Nie znaleziono użytkownika" });
      }

      if (user.class_id === null) {
        return res
          .status(500)
          .json({ message: "Nie przypisano klasy uczniowi" });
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
  },
);

export default router;
