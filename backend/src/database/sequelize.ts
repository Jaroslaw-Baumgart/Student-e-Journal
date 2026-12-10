import { Sequelize } from "sequelize";
import "dotenv/config";

const dbName = process.env.DB_NAME;
const dbUser = process.env.DB_USER;
const dbPassword = process.env.DB_PASSWORD;
const dbHost = process.env.DB_HOST;

if (!dbName) {
  throw new Error("Brakuje nazwy bazy danych");
}
if (!dbUser) {
  throw new Error("Brakuje użytkownika bazy danych");
}
if (dbPassword === undefined) {
  throw new Error("Brakuje hasła bazy danych");
}
if (!dbHost) {
  throw new Error("Brakuje hosta bazy danych");
}

const sequelize = new Sequelize(dbName, dbUser, dbPassword, {
  host: dbHost,
  dialect: "mysql",
});

export default sequelize;
