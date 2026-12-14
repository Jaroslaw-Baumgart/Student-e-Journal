import {
  Model,
  type InferAttributes,
  type InferCreationAttributes,
  type CreationOptional,
  type NonAttribute,
} from "sequelize";
import { DataTypes, literal } from "sequelize";
import type User from "./user";
import sequelize from "../sequelize";

class Grade extends Model<
  InferAttributes<Grade>,
  InferCreationAttributes<Grade>
> {
  declare id: CreationOptional<number>;
  declare student_id: number;
  declare class_subject_id: number;
  declare author_id: number;
  declare value: number;
  declare description: string | null;
  declare date: CreationOptional<Date>;
  declare author?: NonAttribute<User | null>;
}

Grade.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    student_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    class_subject_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    author_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
    },
    value: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      validate: {
        min: 1,
        max: 6,
        isInt: true,
      },
    },
    description: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    date: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: literal("CURRENT_TIMESTAMP"),
    },
  },
  {
    sequelize,
    tableName: "grades",
    timestamps: false,
  },
);

export default Grade;
