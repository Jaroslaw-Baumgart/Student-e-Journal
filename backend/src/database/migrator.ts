import { Umzug, SequelizeStorage } from "umzug";
import sequelize from "./sequelize";

const migrator = new Umzug({
  migrations: { glob: "dist/database/migrations/*.js" },
  context: sequelize.getQueryInterface(),
  storage: new SequelizeStorage({ sequelize }),
  logger: console,
});

export default migrator;
