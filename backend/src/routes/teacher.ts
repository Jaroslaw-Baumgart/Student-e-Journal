import { Router } from "express";
import User from "../database/models/user";
import ClassSubject from "../database/models/class-subject";
import Subject from "../database/models/subject";
import Grade from "../database/models/grade";
import TimetableEntry from "../database/models/timetable-entry";
import { LESSON_TIMES } from "../timetable/lesson-times";
import authenticate from "../middleware/authenticate";
import requireRole from "../middleware/require-role";
import SchoolClass from "../database/models/school-class";

const router = Router();

router.get(
  "/timetable",
  authenticate,
  requireRole("teacher"),
  async (req, res) => {
    try {
      const user = req.user;

      if (!user) {
        return res.status(401).json({ message: "Nie znaleziono użytkownika" });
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
  },
);

router.get(
  "/classes",
  authenticate,
  requireRole("teacher"),
  async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ message: "Brak sesji" });
    }

    try {
      const user = req.user;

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
  },
);

router.get(
  "/assignments/:id/students",
  authenticate,
  requireRole("teacher"),
  async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ message: "Brak sesji" });
    }

    try {
      const user = req.user;

      const rawId = req.params.id;

      if (typeof rawId !== "string" || !/^\d+$/.test(rawId)) {
        return res
          .status(400)
          .json({ message: "Nieprawidłowe ID przypisania" });
      }

      const paramId = Number(rawId);

      if (!Number.isSafeInteger(paramId) || paramId <= 0) {
        return res
          .status(400)
          .json({ message: "Nieprawidłowe ID przypisania" });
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
            ? grades.reduce((sum, grade) => sum + grade.value, 0) /
              grades.length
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
  },
);

router.post(
  "/assignments/:id/grades",
  authenticate,
  requireRole("teacher"),
  async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ message: "Brak sesji" });
    }

    try {
      const user = req.user;

      const rawId = req.params.id;

      if (typeof rawId !== "string" || !/^\d+$/.test(rawId)) {
        return res
          .status(400)
          .json({ message: "Nieprawidłowe ID przypisania" });
      }

      const paramId = Number(rawId);

      if (!Number.isSafeInteger(paramId) || paramId <= 0) {
        return res
          .status(400)
          .json({ message: "Nieprawidłowe ID przypisania" });
      }

      const assignment = await ClassSubject.findByPk(paramId);

      if (!assignment) {
        return res.status(404).json({ message: "Nie znaleziono przypisania" });
      }

      if (assignment.teacher_id !== user.id) {
        return res.status(403).json({ message: "Brak dostępu" });
      }

      if (!req.body) {
        return res.status(400).json({ message: "Nieprawidłowe dane" });
      }

      const { studentId, value, description } = req.body;

      if (
        typeof studentId !== "number" ||
        !Number.isSafeInteger(studentId) ||
        studentId <= 0
      ) {
        return res.status(400).json({ message: "Nieprawidłowe ID ucznia" });
      }

      if (
        typeof value !== "number" ||
        !Number.isInteger(value) ||
        value < 1 ||
        value > 6
      ) {
        return res.status(400).json({ message: "Nieprawidłowa wartość oceny" });
      }

      if (
        description !== undefined &&
        description !== null &&
        (typeof description !== "string" ||
          description.trim().length === 0 ||
          description.length > 255)
      ) {
        return res.status(400).json({ message: "Nieprawidłowy opis oceny" });
      }

      const student = await User.findByPk(studentId);

      if (!student) {
        return res.status(404).json({ message: "Nie znaleziono ucznia" });
      }

      if (student.role !== "student") {
        return res.status(400).json({ message: "Użytkownik nie jest uczniem" });
      }

      if (student.class_id !== assignment.class_id) {
        return res
          .status(400)
          .json({ message: "Uczeń nie należy do tej klasy" });
      }

      const grade = await Grade.create({
        student_id: studentId,
        class_subject_id: paramId,
        value,
        description: description ?? null,
        date: new Date(),
        author_id: user.id,
      });

      return res.status(201).json({
        id: grade.id,
        value: grade.value,
        description: grade.description,
        date: grade.date,
        author_id: grade.author_id,
      });
    } catch (error) {
      console.error("Nie udało się zapisać ocen:", error);
      return res.status(500).json({ message: "Błąd serwera" });
    }
  },
);

router.patch(
  "/grades/:id",
  authenticate,
  requireRole("teacher"),
  async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ message: "Brak sesji" });
    }

    try {
      const rawId = req.params.id;

      if (typeof rawId !== "string" || !/^\d+$/.test(rawId)) {
        return res.status(400).json({ message: "Nieprawidłowe ID oceny" });
      }

      const gradeId = Number(rawId);

      if (!Number.isSafeInteger(gradeId) || gradeId <= 0) {
        return res.status(400).json({ message: "Nieprawidłowe ID oceny" });
      }

      const grade = await Grade.findByPk(gradeId);

      if (!grade) {
        return res.status(404).json({ message: "Nie znaleziono oceny" });
      }

      if (grade.author_id !== req.user.id) {
        return res
          .status(403)
          .json({ message: "Brak uprawnień do edycji tej oceny" });
      }

      const assignment = await ClassSubject.findByPk(grade.class_subject_id);

      if (!assignment) {
        return res
          .status(404)
          .json({ message: "Nie znaleziono przedmiotu w klasie" });
      }

      if (assignment.teacher_id !== req.user.id) {
        return res.status(403).json({
          message: "Brak uprawnień do edycji oceny w tym przedmiocie",
        });
      }

      if (
        req.body === null ||
        typeof req.body !== "object" ||
        Array.isArray(req.body) ||
        (req.body.value === undefined && req.body.description === undefined)
      ) {
        return res.status(400).json({ message: "Nieprawidłowe dane" });
      }

      const { value, description } = req.body;

      if (value !== undefined) {
        if (
          typeof value !== "number" ||
          !Number.isInteger(value) ||
          value < 1 ||
          value > 6
        ) {
          return res
            .status(400)
            .json({ message: "Nieprawidłowa wartość oceny" });
        }
        grade.value = value;
      }

      if (description !== undefined) {
        if (
          description !== null &&
          (typeof description !== "string" ||
            description.trim().length === 0 ||
            description.length > 255)
        ) {
          return res.status(400).json({ message: "Nieprawidłowy opis oceny" });
        }
        grade.description = description ?? null;
      }

      await grade.save();

      return res.json({
        id: grade.id,
        value: grade.value,
        description: grade.description,
        date: grade.date,
        author_id: grade.author_id,
      });
    } catch (error) {
      console.error("Nie udało się zaktualizować oceny:", error);
      return res.status(500).json({ message: "Błąd serwera" });
    }
  },
);

router.delete(
  "/grades/:id",
  authenticate,
  requireRole("teacher"),
  async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ message: "Brak sesji" });
    }

    try {
      const rawId = req.params.id;

      if (typeof rawId !== "string" || !/^\d+$/.test(rawId)) {
        return res.status(400).json({ message: "Nieprawidłowe ID oceny" });
      }

      const gradeId = Number(rawId);

      if (!Number.isSafeInteger(gradeId) || gradeId <= 0) {
        return res.status(400).json({ message: "Nieprawidłowe ID oceny" });
      }

      const grade = await Grade.findByPk(gradeId);

      if (!grade) {
        return res.status(404).json({ message: "Nie znaleziono oceny" });
      }

      if (grade.author_id !== req.user.id) {
        return res
          .status(403)
          .json({ message: "Brak uprawnień do usunięcia tej oceny" });
      }

      const assignment = await ClassSubject.findByPk(grade.class_subject_id);

      if (!assignment) {
        return res
          .status(404)
          .json({ message: "Nie znaleziono przedmiotu w klasie" });
      }

      if (assignment.teacher_id !== req.user.id) {
        return res.status(403).json({
          message: "Brak uprawnień do usunięcia oceny w tym przedmiocie",
        });
      }

      await grade.destroy();

      return res.status(204).end();
    } catch (error) {
      console.error("Nie udało się usunąć oceny:", error);
      return res.status(500).json({ message: "Błąd serwera" });
    }
  },
);

export default router;
