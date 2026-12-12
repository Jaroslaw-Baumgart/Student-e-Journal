import { describe, expect, it } from "vitest";
import request from "supertest";
import app from "./app";
import { afterEach, vi } from "vitest";
import User from "./database/models/user";
import bcrypt from "bcrypt";

describe("GET /health", () => {
  it("zwraca status 200 i informację o działaniu backendu", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
  });
});

describe("GET /demo/student", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("zwraca dane ucznia i jego klasy", async () => {
    const student = {
      id: 1,
      name: "Jan",
      surname: "Kowalski",
      schoolClass: { id: 1, name: "2A" },
    };

    const findOne = vi
      .spyOn(User, "findOne")
      .mockResolvedValue(student as unknown as User);

    const response = await request(app).get("/demo/student");

    expect(response.status).toBe(200);
    expect(response.body).toEqual(student);

    expect(findOne).toHaveBeenCalledWith(
      expect.objectContaining({
        attributes: ["id", "name", "surname"],
      }),
    );
  });

  it("zwraca 404, gdy uczeń nie istnieje", async () => {
    vi.spyOn(User, "findOne").mockResolvedValue(null);

    const response = await request(app).get("/demo/student");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ message: "Nie znaleziono ucznia" });
  });
});

describe("POST /auth/login", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("potwierdza poprawny e-mail i hasło", async () => {
    const user = {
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
