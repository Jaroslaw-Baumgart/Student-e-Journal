import { DataTypes, type QueryInterface, Op } from "sequelize";

export async function up({ context }: { context: QueryInterface }) {
  await context.createTable("timetable_entries", {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    class_subject_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      references: {
        model: "class_subjects",
        key: "id",
      },
      onUpdate: "CASCADE",
      onDelete: "RESTRICT",
    },
    day_of_week: {
      type: DataTypes.TINYINT.UNSIGNED,
      allowNull: false,
    },
    lesson_number: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
  });
  await context.addConstraint("timetable_entries", {
    fields: ["day_of_week"],
    type: "check",
    name: "timetable_entries_day_of_week_range",
    where: {
      day_of_week: { [Op.between]: [1, 7] },
    },
  });
  await context.addConstraint("timetable_entries", {
    fields: ["lesson_number"],
    type: "check",
    name: "timetable_entries_lesson_number_range",
    where: {
      lesson_number: { [Op.between]: [1, 16] },
    },
  });
}

export async function down({ context }: { context: QueryInterface }) {
  await context.dropTable("timetable_entries");
}
