import sequelize from "./sequelize";
import SchoolClass from "./models/school-class";
import Subject from "./models/subject";
import User from "./models/user";
import ClassSubject from "./models/class-subject";
import Grade from "./models/grade";
import TimetableEntry from "./models/timetable-entry";
import bcrypt from "bcrypt";

// Stały wynik dla tych samych danych pozwala ponawiać seed bez zmian celu.
function demoNumber(text: string): number {
  let value = 2166136261;
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
}

const classNames = ["2A", "2B", "3A"];

const subjectNames = [
  "Matematyka",
  "Język polski",
  "Język angielski",
  "Historia",
  "Geografia",
  "Biologia",
  "Fizyka",
  "Informatyka",
];

const teacherData = [
  { name: "Anna", surname: "Nowak", email: "nauczyciel@example.com" },
  { name: "Piotr", surname: "Wiśniewski", email: "nauczyciel2@example.com" },
  { name: "Maria", surname: "Wójcik", email: "nauczyciel3@example.com" },
  { name: "Tomasz", surname: "Kowalczyk", email: "nauczyciel4@example.com" },
  { name: "Katarzyna", surname: "Kamińska", email: "nauczyciel5@example.com" },
  { name: "Michał", surname: "Lewandowski", email: "nauczyciel6@example.com" },
  { name: "Agnieszka", surname: "Zielińska", email: "nauczyciel7@example.com" },
  { name: "Paweł", surname: "Szymański", email: "nauczyciel8@example.com" },
  { name: "Ewa", surname: "Woźniak", email: "nauczyciel9@example.com" },
  { name: "Adam", surname: "Dąbrowski", email: "nauczyciel10@example.com" },
];

const studentNames = [
  "Aleksandra",
  "Julia",
  "Zofia",
  "Maja",
  "Hanna",
  "Antoni",
  "Jakub",
  "Szymon",
  "Filip",
  "Wiktor",
];

const studentSurnames = [
  "Kowalski",
  "Nowak",
  "Wiśniewski",
  "Wójcik",
  "Kamiński",
  "Lewandowski",
  "Zieliński",
  "Szymański",
];

async function seedDemo() {
  try {
    if (sequelize.getDatabaseName() !== "student_journal_dev" ||
        !["localhost", "127.0.0.1", "::1"].includes(sequelize.config.host ?? "")) {
      throw new Error("Seed demo można uruchomić tylko w lokalnej bazie student_journal_dev.");
    }
    const classes: SchoolClass[] = [];
    const subjects: Subject[] = [];
    const teachers: User[] = [];
    const studentsByClass: User[][] = [];

    // Klasy
    for (const name of classNames) {
      const [schoolClass] = await SchoolClass.findOrCreate({
        where: { name },
        defaults: { name },
      });

      classes.push(schoolClass);
      studentsByClass.push([]);
    }

    // Przedmioty
    for (const name of subjectNames) {
      const [subject] = await Subject.findOrCreate({
        where: { name },
        defaults: { name },
      });

      subjects.push(subject);
    }

    // Nauczyciele
    for (const data of teacherData) {
      const [teacher] = await User.findOrCreate({
        where: { email: data.email },
        defaults: {
          ...data,
          password_hash: "demo-placeholder",
          role: "teacher",
          class_id: null,
        },
      });

      teachers.push(teacher);
    }

    // 80 uczniów, rozdzielonych między trzy klasy.
    for (let index = 0; index < 80; index++) {
      const classIndex = index % classes.length;
      const schoolClass = classes[classIndex];
      const classStudents = studentsByClass[classIndex];

      if (!schoolClass || !classStudents) {
        throw new Error("Nie znaleziono klasy dla ucznia demo.");
      }

      // Pierwszy rekord odpowiada Janowi dodanemu wcześniej.
      const email =
        index === 0 ? "uczen@example.com" : `uczen${index + 1}@example.com`;

      const name =
        index === 0 ? "Jan" : studentNames[index % studentNames.length];

      const surname =
        index === 0
          ? "Kowalski"
          : studentSurnames[index % studentSurnames.length];

      if (!name || !surname) {
        throw new Error("Brakuje imienia lub nazwiska ucznia demo.");
      }

      const [student] = await User.findOrCreate({
        where: { email },
        defaults: {
          name,
          surname,
          email,
          password_hash: "demo-placeholder",
          role: "student",
          class_id: schoolClass.id,
        },
      });

      classStudents.push(student);
    }

    // Prowadzenia, plan lekcji i oceny.
    for (const [classIndex, schoolClass] of classes.entries()) {
      const classStudents = studentsByClass[classIndex];

      if (!classStudents) {
        throw new Error("Nie znaleziono listy uczniów klasy.");
      }

      for (const [subjectIndex, subject] of subjects.entries()) {
        // Każdy przedmiot ma jednego nauczyciela we wszystkich klasach.
        const teacher = teachers[subjectIndex];

        if (!teacher) {
          throw new Error("Nie znaleziono nauczyciela przedmiotu.");
        }

        const [classSubject] = await ClassSubject.findOrCreate({
          where: {
            class_id: schoolClass.id,
            subject_id: subject.id,
          },
          defaults: {
            class_id: schoolClass.id,
            subject_id: subject.id,
            teacher_id: teacher.id,
          },
        });

        // Po jednym wpisie tygodniowo dla każdego przedmiotu.
        // Różne numery lekcji dla klas unikają kolizji nauczycieli.
        const dayOfWeek = (subjectIndex % 5) + 1;
        const lessonNumber = classIndex * 2 + Math.floor(subjectIndex / 5) + 1;

        await TimetableEntry.findOrCreate({
          where: {
            class_subject_id: classSubject.id,
            day_of_week: dayOfWeek,
            lesson_number: lessonNumber,
          },
          defaults: {
            class_subject_id: classSubject.id,
            day_of_week: dayOfWeek,
            lesson_number: lessonNumber,
          },
        });

        for (const student of classStudents) {
          for (let gradeIndex = 0; gradeIndex < 2; gradeIndex++) {
            const description = `Ocena demo ${gradeIndex + 1}`;
            const value = ((student.id + subjectIndex + gradeIndex) % 6) + 1;

            await Grade.findOrCreate({
              where: {
                student_id: student.id,
                class_subject_id: classSubject.id,
                description,
              },
              defaults: {
                student_id: student.id,
                class_subject_id: classSubject.id,
                author_id: teacher.id,
                value,
                description,
              },
            });
          }
        }
      }
    }

    // Dodatkowe konta pozwalają sprawdzić również uczniów bez ocen.
    for (const [classIndex, schoolClass] of classes.entries()) {
      for (const kind of ["bez-ocen", "rozne-oceny"] as const) {
        const email = `demo-${kind}-${schoolClass.name.toLowerCase()}@example.com`;
        const existing = await User.findOne({ where: { email } });
        if (existing && (existing.role !== "student" || existing.class_id !== schoolClass.id)) {
          throw new Error(`Konto ${email} nie jest uczniem właściwej klasy.`);
        }
        const student = existing ?? await User.create({
          name: kind === "bez-ocen" ? "Uczeń" : "Uczennica",
          surname: `Demo ${schoolClass.name}`,
          email,
          role: "student",
          class_id: schoolClass.id,
          password_hash: await bcrypt.hash("Demo123!", 10),
        });
        if (kind === "rozne-oceny") studentsByClass[classIndex]!.push(student);
      }
    }

    const assignments = await ClassSubject.findAll();
    const entries = await TimetableEntry.findAll();
    const assignmentById = new Map(assignments.map((item) => [item.id, item]));
    const teacherSlots = new Set<string>();
    const classSlots = new Set<string>();
    const subjectDays = new Set<string>();
    const slot = (...parts: number[]) => parts.join(":");
    for (const entry of entries) {
      const assignment = assignmentById.get(entry.class_subject_id);
      if (!assignment) throw new Error("Wpis planu ma nieznany przydział.");
      teacherSlots.add(slot(assignment.teacher_id, entry.day_of_week, entry.lesson_number));
      classSlots.add(slot(assignment.class_id, entry.day_of_week, entry.lesson_number));
      subjectDays.add(slot(assignment.class_id, assignment.subject_id, entry.day_of_week));
    }

    // Najpierw układamy cały plan w pamięci, następnie zapisujemy nowe wpisy.
    const planned: { class_subject_id: number; day_of_week: number; lesson_number: number }[] = [];
    for (let day = 1; day <= 5; day++) {
      const tasks: { classId: number; period: number }[] = [];
      for (const schoolClass of classes) {
        const existingCount = entries.filter((entry) => entry.day_of_week === day &&
          assignmentById.get(entry.class_subject_id)?.class_id === schoolClass.id).length;
        const target = 6 + demoNumber(`${schoolClass.id}:${day}`) % 3;
        const available = Array.from({ length: 8 }, (_, i) => i + 1)
          .filter((period) => !classSlots.has(slot(schoolClass.id, day, period)));
        const needed = Math.max(0, target - existingCount);
        if (available.length < needed) throw new Error("Nie ma miejsca na lekcje demo.");
        for (const period of available.slice(0, needed)) tasks.push({ classId: schoolClass.id, period });
      }
      let attempts = 0;
      const solve = (remaining: typeof tasks): boolean => {
        if (!remaining.length) return true;
        if (++attempts > 200000) return false;
        const options = (task: (typeof tasks)[number]) => assignments
          .filter((a) => a.class_id === task.classId &&
            !teacherSlots.has(slot(a.teacher_id, day, task.period)) &&
            !subjectDays.has(slot(a.class_id, a.subject_id, day)))
          .sort((a, b) => demoNumber(`${day}:${task.classId}:${task.period}:${a.id}`) -
            demoNumber(`${day}:${task.classId}:${task.period}:${b.id}`));
        let index = 0;
        let choices = options(remaining[0]!);
        for (let i = 1; i < remaining.length; i++) {
          const next = options(remaining[i]!);
          if (next.length < choices.length) { index = i; choices = next; }
        }
        const task = remaining[index]!;
        const rest = remaining.filter((_, i) => i !== index);
        for (const choice of choices) {
          const teacherSlot = slot(choice.teacher_id, day, task.period);
          const subjectDay = slot(choice.class_id, choice.subject_id, day);
          teacherSlots.add(teacherSlot);
          subjectDays.add(subjectDay);
          planned.push({ class_subject_id: choice.id, day_of_week: day, lesson_number: task.period });
          if (solve(rest)) return true;
          planned.pop();
          teacherSlots.delete(teacherSlot);
          subjectDays.delete(subjectDay);
        }
        return false;
      };
      if (!solve(tasks)) throw new Error(`Nie udało się ułożyć planu dla dnia ${day}.`);
    }
    for (const entry of planned) await TimetableEntry.findOrCreate({ where: entry, defaults: entry });

    // Istniejące oceny zostają; dopisujemy tylko brakujące do wylosowanej liczby 0–6.
    for (const [classIndex, schoolClass] of classes.entries()) {
      const classAssignments = assignments.filter((item) => item.class_id === schoolClass.id);
      for (const student of studentsByClass[classIndex]!) {
        for (const assignment of classAssignments) {
          const grades = await Grade.findAll({ where: { student_id: student.id, class_subject_id: assignment.id } });
          const target = demoNumber(`${student.email}:${assignment.subject_id}`) % 7;
          let count = grades.length;
          let index = 1;
          while (count < target) {
            const description = `Dodatkowa ocena demo ${index++}`;
            const [grade, created] = await Grade.findOrCreate({
              where: { student_id: student.id, class_subject_id: assignment.id, description },
              defaults: {
                student_id: student.id, class_subject_id: assignment.id,
                author_id: assignment.teacher_id, description,
                value: 1 + demoNumber(`${student.email}:${assignment.id}:${index}`) % 6,
                date: new Date(Date.now() - demoNumber(`${student.email}:${assignment.id}:${index}:date`) % 60 * 86400000),
              },
            });
            if (created) count++;
            else if (!grades.some((item) => item.id === grade.id)) count++;
          }
        }
      }
    }

    console.log("Dane demo są gotowe:");
    console.log(`Klasy: ${classes.length}`);
    console.log(`Przedmioty: ${subjects.length}`);
    console.log(`Nauczyciele: ${teachers.length}`);
    console.log(
      `Uczniowie: ${studentsByClass.reduce(
        (total, students) => total + students.length,
        0,
      )}`,
    );
  } catch (error) {
    console.error("Nie udało się dodać danych demo:", error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

seedDemo();
