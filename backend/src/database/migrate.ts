import migrator from "./migrator";
import sequelize from "./sequelize";

async function migrate() {
  try {
    await migrator.up();
    console.log("Migrations applied successfully.");
  } catch (error) {
    console.error("Migration failed:", error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

migrate();
