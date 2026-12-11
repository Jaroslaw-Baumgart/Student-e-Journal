import User from "./user";
import SchoolClass from "./school-class";
import ClassSubject from "./class-subject";
import Subject from "./subject";
import Grade from "./grade";
import TimetableEntry from "./timetable-entry";

SchoolClass.hasMany(User, {
  foreignKey: "class_id",
  as: "users",
});

User.belongsTo(SchoolClass, {
  foreignKey: "class_id",
  as: "schoolClass",
});

SchoolClass.hasMany(ClassSubject, {
  foreignKey: "class_id",
  as: "classSubjects",
});

ClassSubject.belongsTo(SchoolClass, {
  foreignKey: "class_id",
  as: "schoolClass",
});

Subject.hasMany(ClassSubject, {
  foreignKey: "subject_id",
  as: "classSubjects",
});

ClassSubject.belongsTo(Subject, {
  foreignKey: "subject_id",
  as: "subject",
});

User.hasMany(ClassSubject, {
  foreignKey: "teacher_id",
  as: "classSubjects",
});

ClassSubject.belongsTo(User, {
  foreignKey: "teacher_id",
  as: "teacher",
});

User.hasMany(Grade, {
  foreignKey: "student_id",
  as: "grades",
});

Grade.belongsTo(User, {
  foreignKey: "student_id",
  as: "student",
});

User.hasMany(Grade, {
  foreignKey: "author_id",
  as: "authoredGrades",
});

Grade.belongsTo(User, {
  foreignKey: "author_id",
  as: "author",
});

ClassSubject.hasMany(Grade, {
  foreignKey: "class_subject_id",
  as: "grades",
});

Grade.belongsTo(ClassSubject, {
  foreignKey: "class_subject_id",
  as: "classSubject",
});

ClassSubject.hasMany(TimetableEntry, {
  foreignKey: "class_subject_id",
  as: "timetableEntries",
});

TimetableEntry.belongsTo(ClassSubject, {
  foreignKey: "class_subject_id",
  as: "classSubject",
});
