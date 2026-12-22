import { describe, expect, it } from "vitest";
import request from "supertest";
import app from "./app";
import { afterEach, vi } from "vitest";
import User from "./database/models/user";
import bcrypt from "bcrypt";
import ClassSubject from "./database/models/class-subject";
import Grade from "./database/models/grade";
import Subject from "./database/models/subject";
import TimetableEntry from "./database/models/timetable-entry";
import SchoolClass from "./database/models/school-class";

describe("GET /health", () => {
  it("zwraca status 200 i informację o działaniu backendu", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });
});

describe("POST /auth/login", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("potwierdza poprawny e-mail i hasło", async () => {
    const user = {
      id: 1,
      email: "uczen@example.com",
      password_hash: "przykladowy-hash",
    } as User;

    vi.spyOn(User, "findOne").mockResolvedValue(user);
    vi.spyOn(bcrypt, "compare").mockImplementation(async () => true);

    const response = await request(app)
      .post("/auth/login")
      .send({ email: "uczen@example.com", password: "Demo123!" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: "Dane poprawne" });
  });

  it("odrzuca niepoprawne hasło", async () => {
    const user = {
      email: "uczen@example.com",
      password_hash: "przykladowy-hash",
    } as User;

    vi.spyOn(User, "findOne").mockResolvedValue(user);
    vi.spyOn(bcrypt, "compare").mockImplementation(async () => false);

    const response = await request(app)
      .post("/auth/login")
      .send({ email: "uczen@example.com", password: "zle-haslo" });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      message: "Nieprawidłowy e-mail lub hasło",
    });
  });

  it("zwraca ten sam komunikat, gdy użytkownik nie istnieje", async () => {
    vi.spyOn(User, "findOne").mockResolvedValue(null);

    const response = await request(app)
      .post("/auth/login")
      .send({ email: "brak@example.com", password: "Demo123!" });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      message: "Nieprawidłowy e-mail lub hasło",
    });
  });

  it("odrzuca brakujące dane", async () => {
    const response = await request(app)
      .post("/auth/login")
      .send({ email: "uczen@example.com" });

    expect(response.status).toBe(400);
  });

  it("odrzuca dane niewłaściwego typu bez szukania użytkownika", async () => {
    const findOne = vi.spyOn(User, "findOne");
    const response = await request(app)
      .post("/auth/login")
      .send({ email: { test: "x" }, password: "Demo123!" });

    expect(response.status).toBe(400);
    expect(findOne).not.toHaveBeenCalled();
  });
});

describe("GET /auth/me", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("odrzuca użytkownika bez sesji", async () => {
    const response = await request(app).get("/auth/me");

    expect(response.status).toBe(401);
  });

  it("rozpoznaje użytkownika po zalogowaniu", async () => {
    const loginUser = {
      id: 1,
      email: "uczen@example.com",
      password_hash: "przykladowy-hash",
    } as User;

    const publicUser = {
      id: 1,
      name: "Jan",
      surname: "Kowalski",
      role: "student",
      class_id: 1,
    } as User;

    vi.spyOn(User, "findOne").mockResolvedValue(loginUser);
    vi.spyOn(bcrypt, "compare").mockImplementation(async () => true);

    const findByPk = vi.spyOn(User, "findByPk").mockResolvedValue(publicUser);

    // Agent zachowuje ciasteczko między żądaniami.
    const agent = request.agent(app);

    const login = await agent
      .post("/auth/login")
      .send({ email: "uczen@example.com", password: "Demo123!" });

    expect(login.status).toBe(200);
    expect(login.headers["set-cookie"]).toBeDefined();
    expect(String(login.headers["set-cookie"])).toMatch(/httponly/i);
    expect(String(login.headers["set-cookie"])).toMatch(/samesite=lax/i);

    const response = await agent.get("/auth/me");

    expect(response.status).toBe(200);
    expect(response.body).toEqual(publicUser);
    expect(findByPk).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        attributes: ["id", "name", "surname", "role", "class_id"],
      }),
    );
  });
});

describe("POST /auth/logout", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("zwraca 204 również bez aktywnej sesji", async () => {
    const response = await request(app).post("/auth/logout");
    expect(response.status).toBe(204);
  });

  it("kończy sesję zalogowanego użytkownika", async () => {
    const user = {
      id: 1,
      email: "uczen@example.com",
      password_hash: "przykladowy-hash",
    } as User;

    vi.spyOn(User, "findOne").mockResolvedValue(user);
    vi.spyOn(bcrypt, "compare").mockImplementation(async () => true);

    const agent = request.agent(app);

    const login = await agent
      .post("/auth/login")
      .send({ email: "uczen@example.com", password: "Demo123!" });

    expect(login.status).toBe(200);

    const logout = await agent.post("/auth/logout");
    expect(logout.status).toBe(204);

    const me = await agent.get("/auth/me");
    expect(me.status).toBe(401);
  });
});

describe("GET /api/student/grades", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("odrzuca żądanie bez sesji", async () => {
    const response = await request(app).get("/api/student/grades");

    expect(response.status).toBe(401);
  });

  it("odrzuca zalogowanego nauczyciela", async () => {
    vi.spyOn(User, "findOne").mockResolvedValue({
      id: 2,
      password_hash: "hash",
    } as User);

    vi.spyOn(bcrypt, "compare").mockImplementation(async () => true);

    vi.spyOn(User, "findByPk").mockResolvedValue({
      id: 2,
      role: "teacher",
      class_id: null,
    } as User);

    const agent = request.agent(app);

    const login = await agent
      .post("/auth/login")
      .send({ email: "nauczyciel@example.com", password: "Demo123!" });

    expect(login.status).toBe(200);

    const response = await agent.get("/api/student/grades");

    expect(response.status).toBe(403);
  });

  it("zwraca własne oceny oraz przedmiot bez ocen", async () => {
    vi.spyOn(User, "findOne").mockResolvedValue({
      id: 1,
      password_hash: "hash",
    } as User);

    vi.spyOn(bcrypt, "compare").mockImplementation(async () => true);

    vi.spyOn(User, "findByPk").mockResolvedValue({
      id: 1,
      role: "student",
      class_id: 7,
    } as User);

    const findAll = vi.spyOn(ClassSubject, "findAll").mockResolvedValue([
      {
        subject: { id: 1, name: "Matematyka" },
        grades: [
          {
            id: 10,
            value: 5,
            date: new Date("2026-12-10T09:00:00.000Z"),
            description: "Sprawdzian",
            author: { id: 3, name: "Anna", surname: "Nowak" },
          },
          {
            id: 11,
            value: 4,
            date: new Date("2026-12-12T10:00:00.000Z"),
            description: null,
            author: { id: 3, name: "Anna", surname: "Nowak" },
          },
        ],
      },
      {
        subject: { id: 2, name: "Informatyka" },
        grades: [],
      },
    ] as unknown as ClassSubject[]);

    const agent = request.agent(app);

    const login = await agent
      .post("/auth/login")
      .send({ email: "uczen@example.com", password: "Demo123!" });

    expect(login.status).toBe(200);

    const response = await agent.get("/api/student/grades");

    expect(response.status).toBe(200);
    expect(response.body).toEqual([
      {
        subject: { id: 1, name: "Matematyka" },
        average: 4.5,
        grades: [
          {
            id: 10,
            value: 5,
            date: "2026-12-10T09:00:00.000Z",
            description: "Sprawdzian",
            author: { id: 3, name: "Anna", surname: "Nowak" },
          },
          {
            id: 11,
            value: 4,
            date: "2026-12-12T10:00:00.000Z",
            description: null,
            author: { id: 3, name: "Anna", surname: "Nowak" },
          },
        ],
      },
      {
        subject: { id: 2, name: "Informatyka" },
        average: null,
        grades: [],
      },
    ]);

    expect(findAll).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { class_id: 7 },
        include: expect.arrayContaining([
          expect.objectContaining({
            model: Grade,
            as: "grades",
            where: { student_id: 1 },
            required: false,
          }),
        ]),
      }),
    );
  });
});

describe("GET /api/student/timetable", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("odrzuca żądanie bez sesji", async () => {
    const response = await request(app).get("/api/student/timetable");

    expect(response.status).toBe(401);
  });

  it("odrzuca zalogowanego nauczyciela", async () => {
    vi.spyOn(User, "findOne").mockResolvedValue({
      id: 2,
      password_hash: "hash",
    } as User);

    vi.spyOn(bcrypt, "compare").mockImplementation(async () => true);

    vi.spyOn(User, "findByPk").mockResolvedValue({
      id: 2,
      role: "teacher",
      class_id: null,
    } as User);

    const agent = request.agent(app);

    const login = await agent
      .post("/auth/login")
      .send({ email: "nauczyciel@example.com", password: "Demo123!" });

    expect(login.status).toBe(200);

    const response = await agent.get("/api/student/timetable");

    expect(response.status).toBe(403);
  });

  it("zwraca lekcje klasy ucznia z godzinami i nauczycielem", async () => {
    vi.spyOn(User, "findOne").mockResolvedValue({
      id: 1,
      password_hash: "hash",
    } as User);
    vi.spyOn(bcrypt, "compare").mockImplementation(async () => true);
    vi.spyOn(User, "findByPk").mockResolvedValue({
      id: 1,
      role: "student",
      class_id: 7,
    } as User);

    const findAll = vi.spyOn(TimetableEntry, "findAll").mockResolvedValue([
      {
        id: 1,
        day_of_week: 1,
        lesson_number: 1,
        classSubject: {
          subject: { id: 3, name: "Matematyka" },
          teacher: { id: 2, name: "Anna", surname: "Nowak" },
        },
      },
      {
        id: 2,
        day_of_week: 2,
        lesson_number: 13,
        classSubject: {
          subject: { id: 4, name: "Historia" },
          teacher: { id: 3, name: "Piotr", surname: "Wiśniewski" },
        },
      },
    ] as unknown as TimetableEntry[]);

    const agent = request.agent(app);
    const login = await agent
      .post("/auth/login")
      .send({ email: "uczen@example.com", password: "Demo123!" });
    expect(login.status).toBe(200);

    const response = await agent.get("/api/student/timetable");
    expect(response.status).toBe(200);
    expect(response.body).toEqual([
      {
        id: 1,
        dayOfWeek: 1,
        lessonNumber: 1,
        time: { start: "07:05", end: "07:50" },
        subject: "Matematyka",
        teacher: { name: "Anna", surname: "Nowak" },
      },
      {
        id: 2,
        dayOfWeek: 2,
        lessonNumber: 13,
        time: null,
        subject: "Historia",
        teacher: { name: "Piotr", surname: "Wiśniewski" },
      },
    ]);

    expect(findAll).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.arrayContaining([
          expect.objectContaining({
            model: ClassSubject,
            as: "classSubject",
            where: { class_id: 7 },
            include: expect.arrayContaining([
              expect.objectContaining({ model: Subject, as: "subject" }),
              expect.objectContaining({ model: User, as: "teacher" }),
            ]),
          }),
        ]),
      }),
    );
  });
});

describe('GET /api/teacher/assignments/:id/students', () => {
  afterEach(() => vi.restoreAllMocks());

  async function loginAs(role: 'student' | 'teacher') {
    vi.spyOn(User, 'findOne').mockResolvedValue({ id: 2, password_hash: 'hash' } as User);
    vi.spyOn(bcrypt, 'compare').mockImplementation(async () => true);
    vi.spyOn(User, 'findByPk').mockResolvedValue({ id: 2, role } as User);
    const agent = request.agent(app);
    expect((await agent.post('/auth/login').send({ email: 'demo@example.com', password: 'Demo123!' })).status).toBe(200);
    return agent;
  }

  it('odrzuca żądanie bez sesji', async () => {
    expect((await request(app).get('/api/teacher/assignments/1/students')).status).toBe(401);
  });

  it('odrzuca ucznia', async () => {
    const agent = await loginAs('student');
    const find = vi.spyOn(ClassSubject, 'findByPk');
    expect((await agent.get('/api/teacher/assignments/1/students')).status).toBe(403);
    expect(find).not.toHaveBeenCalled();
  });

  it('odrzuca nieprawidłowe identyfikatory przed zapytaniem o prowadzenie', async () => {
    const agent = await loginAs('teacher');
    const find = vi.spyOn(ClassSubject, 'findByPk');
    for (const id of ['abc', '0', '-1', '1.5', '1e2', '9007199254740992']) {
      expect((await agent.get(`/api/teacher/assignments/${id}/students`)).status).toBe(400);
    }
    expect(find).not.toHaveBeenCalled();
  });

  it('zwraca 404 dla nieistniejącego prowadzenia', async () => {
    const agent = await loginAs('teacher');
    vi.spyOn(ClassSubject, 'findByPk').mockResolvedValue(null);
    expect((await agent.get('/api/teacher/assignments/1/students')).status).toBe(404);
  });

  it('nie pobiera uczniów cudzego prowadzenia', async () => {
    const agent = await loginAs('teacher');
    vi.spyOn(ClassSubject, 'findByPk').mockResolvedValue({ teacher_id: 3, class_id: 7 } as ClassSubject);
    const findStudents = vi.spyOn(User, 'findAll');
    expect((await agent.get('/api/teacher/assignments/1/students')).status).toBe(403);
    expect(findStudents).not.toHaveBeenCalled();
  });

  it('zwraca uczniów własnej klasy i dopuszcza pustą listę', async () => {
    const agent = await loginAs('teacher');
    vi.spyOn(ClassSubject, 'findByPk').mockResolvedValue({ teacher_id: 2, class_id: 7 } as ClassSubject);
    const findStudents = vi.spyOn(User, 'findAll').mockResolvedValueOnce([
      { id: 4, name: 'Jan', surname: 'Nowak', grades: [{ id: 8, value: 4 }, { id: 9, value: 5 }] } as User,
      { id: 5, name: 'Anna', surname: 'Nowak', grades: [] } as unknown as User,
    ]).mockResolvedValueOnce([]);
    const response = await agent.get('/api/teacher/assignments/1/students');
    expect(response.status).toBe(200);
    expect(response.body).toEqual([
      { id: 4, name: 'Jan', surname: 'Nowak', grades: [{ id: 8, value: 4 }, { id: 9, value: 5 }], average: 4.5 },
      { id: 5, name: 'Anna', surname: 'Nowak', grades: [], average: null },
    ]);
    expect(findStudents).toHaveBeenCalledWith(expect.objectContaining({
      where: { class_id: 7, role: 'student' }, attributes: ['id', 'name', 'surname'],
      include: expect.arrayContaining([expect.objectContaining({ model: Grade, as: 'grades', where: { class_subject_id: 1 }, required: false })]),
    }));
    const empty = await agent.get('/api/teacher/assignments/1/students');
    expect(empty.status).toBe(200);
    expect(empty.body).toEqual([]);
  });
});

describe("GET /api/teacher/classes", () => {
  afterEach(() => vi.restoreAllMocks());

  async function loginAs(role: 'student' | 'teacher') {
    vi.spyOn(User, 'findOne').mockResolvedValue({ id: 2, password_hash: 'hash' } as User);
    vi.spyOn(bcrypt, 'compare').mockImplementation(async () => true);
    vi.spyOn(User, 'findByPk').mockResolvedValue({ id: 2, role } as User);
    const agent = request.agent(app);
    const login = await agent.post('/auth/login').send({ email: 'demo@example.com', password: 'Demo123!' });
    expect(login.status).toBe(200);
    return agent;
  }

  it('odrzuca żądanie bez sesji', async () => {
    const findAll = vi.spyOn(ClassSubject, 'findAll');
    expect((await request(app).get('/api/teacher/classes')).status).toBe(401);
    expect(findAll).not.toHaveBeenCalled();
  });

  it('odrzuca ucznia', async () => {
    const agent = await loginAs('student');
    const findAll = vi.spyOn(ClassSubject, 'findAll');
    expect((await agent.get('/api/teacher/classes')).status).toBe(403);
    expect(findAll).not.toHaveBeenCalled();
  });

  it('zwraca prowadzenia i liczy uczniów raz dla każdej klasy', async () => {
    const agent = await loginAs('teacher');
    const findAll = vi.spyOn(ClassSubject, 'findAll').mockResolvedValue([
      { id: 10, class_id: 1, schoolClass: { id: 1, name: '2A' }, subject: { id: 1, name: 'Matematyka' } },
      { id: 11, class_id: 1, schoolClass: { id: 1, name: '2A' }, subject: { id: 2, name: 'Fizyka' } },
    ] as ClassSubject[]);
    const count = vi.spyOn(User, 'count').mockResolvedValue(27);
    const response = await agent.get('/api/teacher/classes');
    expect(response.status).toBe(200);
    expect(response.body).toEqual([
      { id: 10, schoolClass: { id: 1, name: '2A' }, subject: { id: 1, name: 'Matematyka' }, studentCount: 27 },
      { id: 11, schoolClass: { id: 1, name: '2A' }, subject: { id: 2, name: 'Fizyka' }, studentCount: 27 },
    ]);
    expect(count).toHaveBeenCalledTimes(1);
    expect(count).toHaveBeenCalledWith({ where: { class_id: 1, role: 'student' } });
    expect(findAll).toHaveBeenCalledWith(expect.objectContaining({
      where: { teacher_id: 2 },
      include: expect.arrayContaining([expect.objectContaining({
        model: SchoolClass, as: 'schoolClass', attributes: ['id', 'name'],
      }), expect.objectContaining({
        model: Subject, as: 'subject', attributes: ['id', 'name'],
      })]),
    }));
  });
});

describe("GET /api/teacher/timetable", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("odrzuca żądanie bez sesji", async () => {
    const response = await request(app).get("/api/teacher/timetable");

    expect(response.status).toBe(401);
  });

  it("odrzuca zalogowanego ucznia", async () => {
    vi.spyOn(User, "findOne").mockResolvedValue({
      id: 1,
      password_hash: "hash",
    } as User);

    vi.spyOn(bcrypt, "compare").mockImplementation(async () => true);

    vi.spyOn(User, "findByPk").mockResolvedValue({
      id: 1,
      role: "student",
      class_id: 7,
    } as User);

    const agent = request.agent(app);

    const login = await agent
      .post("/auth/login")
      .send({ email: "uczen@example.com", password: "Demo123!" });

    expect(login.status).toBe(200);

    const response = await agent.get("/api/teacher/timetable");

    expect(response.status).toBe(403);
  });

  it("zwraca lekcje prowadzone przez nauczyciela", async () => {
    vi.spyOn(User, "findOne").mockResolvedValue({
      id: 2,
      password_hash: "hash",
    } as User);

    vi.spyOn(bcrypt, "compare").mockImplementation(async () => true);

    vi.spyOn(User, "findByPk").mockResolvedValue({
      id: 2,
      role: "teacher",
      class_id: null,
    } as User);

    const findAll = vi.spyOn(TimetableEntry, "findAll").mockResolvedValue([
      {
        id: 1,
        day_of_week: 1,
        lesson_number: 1,
        classSubject: {
          subject: { id: 3, name: "Matematyka" },
          schoolClass: { id: 7, name: "2A" },
        },
      },
    ] as unknown as TimetableEntry[]);

    const agent = request.agent(app);

    const login = await agent
      .post("/auth/login")
      .send({ email: "nauczyciel@example.com", password: "Demo123!" });

    expect(login.status).toBe(200);

    const response = await agent.get("/api/teacher/timetable");

    expect(response.status).toBe(200);
    expect(response.body).toEqual([
      {
        id: 1,
        dayOfWeek: 1,
        lessonNumber: 1,
        time: { start: "07:05", end: "07:50" },
        subject: "Matematyka",
        schoolClass: { id: 7, name: "2A" },
      },
    ]);

    expect(findAll).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.arrayContaining([
          expect.objectContaining({
            model: ClassSubject,
            as: "classSubject",
            where: { teacher_id: 2 },
          }),
        ]),
      }),
    );
  });
});
