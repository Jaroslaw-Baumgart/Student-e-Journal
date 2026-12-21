import {
  Model,
  type InferAttributes,
  type InferCreationAttributes,
  type CreationOptional,
  type NonAttribute,
} from "sequelize";
import { DataTypes } from "sequelize";
import sequelize from "../sequelize";
import type Grade from "./grade";

type UserRole = "student" | "teacher";

class User extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
  declare id: CreationOptional<number>;
  declare name: string;
  declare surname: string;
  declare email: string;
  declare password_hash: string;
  declare role: UserRole;
  declare class_id: number | null;
  declare grades?: NonAttribute<Grade[]>;
}

User.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    surname: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true,
      },
    },
    password_hash: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    role: {
      type: DataTypes.STRING(20),
      allowNull: false,
      validate: {
        isIn: [["student", "teacher"]],
      },
    },
    class_id: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: "users",
    timestamps: false,
    validate: {
      classMatchesRole(this: User) {
        if (
          this.role === "student" &&
          (this.class_id === null || this.class_id === undefined)
        ) {
          throw new Error("Student must have a class assigned");
        }
        if (
          this.role === "teacher" &&
          this.class_id !== null &&
          this.class_id !== undefined
        ) {
          throw new Error("Teacher cannot have a class assigned");
        }
      },
    },
  },
);

export default User;
