import {
  Model,
  type InferAttributes,
  type InferCreationAttributes,
  type CreationOptional,
  type NonAttribute,
} from "sequelize";
import { DataTypes } from "sequelize";
import sequelize from "../sequelize";
import type Subject from "./subject";
import type Grade from "./grade";
import type User from "./user";
import type SchoolClass from "./school-class"; 

class ClassSubject extends Model<
  InferAttributes<ClassSubject>,
  InferCreationAttributes<ClassSubject>
> {
  declare id: CreationOptional<number>;
  declare class_id: number;
  declare subject_id: number;
  declare teacher_id: number;
  declare subject?: NonAttribute<Subject | null>;
  declare grades?: NonAttribute<Grade[]>;
  declare teacher?: NonAttribute<User | null>;
  declare schoolClass?: NonAttribute<SchoolClass | null>;
}

ClassSubject.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    class_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    subject_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    teacher_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
  },
  {
    sequelize,
    tableName: "class_subjects",
    timestamps: false,
  },
);

export default ClassSubject;
