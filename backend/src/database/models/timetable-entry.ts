import {
  Model,
  type InferAttributes,
  type InferCreationAttributes,
  type CreationOptional,
  type NonAttribute,
} from "sequelize";
import { DataTypes } from "sequelize";
import sequelize from "../sequelize";
import type ClassSubject from "./class-subject";

class TimetableEntry extends Model<
  InferAttributes<TimetableEntry>,
  InferCreationAttributes<TimetableEntry>
> {
  declare id: CreationOptional<number>;
  declare class_subject_id: number;
  declare day_of_week: number;
  declare lesson_number: number;
  declare classSubject?: NonAttribute<ClassSubject | null>;
}

TimetableEntry.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    class_subject_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    day_of_week: {
      type: DataTypes.TINYINT.UNSIGNED,
      allowNull: false,
      validate: {
        min: 1,
        max: 7,
        isInt: true,
      },
    },
    lesson_number: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      validate: {
        min: 1,
        max: 16,
        isInt: true,
      },
    },
  },
  {
    sequelize,
    tableName: "timetable_entries",
    timestamps: false,
  },
);

export default TimetableEntry;
