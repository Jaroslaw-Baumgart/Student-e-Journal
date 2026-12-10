import {
  Model,
  type InferAttributes,
  type InferCreationAttributes,
  type CreationOptional,
} from "sequelize";
import { DataTypes } from "sequelize";
import sequelize from "../sequelize";

class ClassSubject extends Model<
  InferAttributes<ClassSubject>,
  InferCreationAttributes<ClassSubject>
> {
  declare id: CreationOptional<number>;
  declare class_id: number;
  declare subject_id: number;
  declare teacher_id: number;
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
