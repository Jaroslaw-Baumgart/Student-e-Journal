import sequelize from "./sequelize";
import SchoolClass from "./models/school-class";
import Subject from "./models/subject";
import User from "./models/user";
import ClassSubject from "./models/class-subject";
import Grade from "./models/grade";
import TimetableEntry from "./models/timetable-entry";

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
