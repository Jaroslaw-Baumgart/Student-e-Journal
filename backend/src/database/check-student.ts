import sequelize from "./sequelize";
import "./models/associations";
import User from "./models/user";
import SchoolClass from "./models/school-class";

async function checkStudent() {
  try {
    const student = await User.findOne({
      where: { email: "uczen@example.com" },
      attributes: ["id", "name", "surname"],
      include: [
        {
          model: SchoolClass,
          as: "schoolClass",
          attributes: ["id", "name"],
        },
      ],
    });

    console.log(student?.toJSON() ?? "Nie znaleziono ucznia");
  } catch (error) {
    console.error("Nie udało się pobrać ucznia:", error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

checkStudent();