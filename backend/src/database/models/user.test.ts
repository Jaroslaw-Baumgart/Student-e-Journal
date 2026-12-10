import { describe, expect, it } from "vitest";
import User from "./user";

const validUser = {
  name: "Anna",
  surname: "Nowak",
  email: "anna@example.com",
  password_hash: "przykladowy-hash",
  role: "student" as const,
  class_id: 1,
};

describe("Walidacja modelu User", () => {
  it("akceptuje poprawny e-mail i rolę", async () => {
    const user = User.build(validUser);

    await expect(user.validate()).resolves.toBeDefined();
  });

  it("odrzuca niepoprawny e-mail", async () => {
    const user = User.build({
      ...validUser,
      email: "niepoprawny-adres",
    });

    await expect(user.validate()).rejects.toMatchObject({
      errors: expect.arrayContaining([
        expect.objectContaining({ path: "email" }),
      ]),
    });
  });

  it("odrzuca rolę spoza dozwolonej listy", async () => {
    const user = User.build({
      ...validUser,
      role: "admin" as User["role"],
    });

    await expect(user.validate()).rejects.toMatchObject({
      errors: expect.arrayContaining([
        expect.objectContaining({ path: "role" }),
      ]),
    });
  });

  it("odrzuca ucznia bez klasy", async () => {
    const user = User.build({ ...validUser, class_id: null });

    await expect(user.validate()).rejects.toThrow(
      "Student must have a class assigned",
    );
  });

  it("odrzuca ucznia, gdy nie podano klasy", async () => {
    const { class_id: _classId, ...withoutClass } = validUser;
    const user = User.build(withoutClass);

    await expect(user.validate()).rejects.toThrow(
      "Student must have a class assigned",
    );
  });

  it("akceptuje nauczyciela bez klasy", async () => {
    const user = User.build({
      ...validUser,
      role: "teacher",
      class_id: null,
    });

    await expect(user.validate()).resolves.toBeDefined();
  });

  it("odrzuca nauczyciela z przypisaną klasą", async () => {
    const user = User.build({
      ...validUser,
      role: "teacher",
      class_id: 1,
    });

    await expect(user.validate()).rejects.toThrow(
      "Teacher cannot have a class assigned",
    );
  });
});
