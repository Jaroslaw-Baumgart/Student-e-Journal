import bcrypt from "bcrypt";
import sequelize from "./sequelize";
import User from "./models/user";

async function checkPassword() {
  try {
    const user = await User.findOne({
      where: { email: "uczen@example.com" },
    });

    if (!user) {
      console.log("Nieprawidłowy e-mail lub hasło");
      return;
    }

    const matches = await bcrypt.compare("Demo123!", user.password_hash);

    console.log(matches ? "Hasło pasuje" : "Nieprawidłowy e-mail lub hasło");
  } catch (error) {
    console.error("Nie udało się sprawdzić hasła:", error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

checkPassword();
