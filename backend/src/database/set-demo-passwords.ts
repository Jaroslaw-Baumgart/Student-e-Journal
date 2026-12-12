import bcrypt from "bcrypt";
import sequelize from "./sequelize";
import User from "./models/user";

async function setDemoPasswords() {
  try {
    if (sequelize.getDatabaseName() !== "student_journal_dev") {
      throw new Error("Skrypt jest przeznaczony tylko dla bazy demo.");
    }

    const users = await User.findAll({
      where: { password_hash: "demo-placeholder" },
    });

    let updated = 0;

    for (const user of users) {
      const passwordHash = await bcrypt.hash("Demo123!", 10);

      const [count] = await User.update(
        { password_hash: passwordHash },
        {
          where: {
            id: user.id,
            password_hash: "demo-placeholder",
          },
        },
      );

      updated += count;
    }

    console.log(`Ustawiono hasła dla kont: ${updated}`);
  } catch (error) {
    console.error("Nie udało się ustawić haseł demo:", error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

setDemoPasswords();
