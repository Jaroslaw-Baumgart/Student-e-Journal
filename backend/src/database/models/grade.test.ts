import { describe, expect, it } from "vitest";
import Grade from "./grade";

const validGrade = {
  student_id: 1,
  class_subject_id: 1,
  author_id: 2,
  value: 5,
  description: null,
  date: new Date("2026-01-01T12:00:00Z"),
};

describe("Walidacja modelu Grade", () => {
  it.each([1, 6])("akceptuje ocenę %s", async (value) => {
    const grade = Grade.build({ ...validGrade, value });

    await expect(grade.validate()).resolves.toBeDefined();
  });

  it.each([0, 7, 4.5])("odrzuca ocenę %s", async (value) => {
    const grade = Grade.build({ ...validGrade, value });

    await expect(grade.validate()).rejects.toMatchObject({
      errors: expect.arrayContaining([
        expect.objectContaining({ path: "value" }),
      ]),
    });
  });
});
