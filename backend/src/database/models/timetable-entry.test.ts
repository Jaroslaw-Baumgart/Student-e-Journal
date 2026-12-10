import { describe, expect, it } from "vitest";
import TimetableEntry from "./timetable-entry";

const validEntry = {
  class_subject_id: 1,
  day_of_week: 1,
  lesson_number: 1,
};

describe("Walidacja modelu TimetableEntry", () => {
  it.each([1, 7])("akceptuje dzień tygodnia %s", async (day_of_week) => {
    const entry = TimetableEntry.build({ ...validEntry, day_of_week });

    await expect(entry.validate()).resolves.toBeDefined();
  });

  it.each([0, 8, 2.5])("odrzuca dzień tygodnia %s", async (day_of_week) => {
    const entry = TimetableEntry.build({ ...validEntry, day_of_week });

    await expect(entry.validate()).rejects.toMatchObject({
      errors: expect.arrayContaining([
        expect.objectContaining({ path: "day_of_week" }),
      ]),
    });
  });

  it.each([1, 16])("akceptuje numer lekcji %s", async (lesson_number) => {
    const entry = TimetableEntry.build({ ...validEntry, lesson_number });

    await expect(entry.validate()).resolves.toBeDefined();
  });

  it.each([0, 17, 1.5])("odrzuca numer lekcji %s", async (lesson_number) => {
    const entry = TimetableEntry.build({ ...validEntry, lesson_number });

    await expect(entry.validate()).rejects.toMatchObject({
      errors: expect.arrayContaining([
        expect.objectContaining({ path: "lesson_number" }),
      ]),
    });
  });
});
