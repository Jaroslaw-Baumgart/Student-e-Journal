import { afterEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import app from '../app';
import User from '../database/models/user';
import ClassSubject from '../database/models/class-subject';
import Grade from '../database/models/grade';

describe('POST /api/teacher/assignments/:id/grades', () => {
  afterEach(() => vi.restoreAllMocks());

  async function login(role: 'student' | 'teacher' = 'teacher') {
    vi.spyOn(User, 'findOne').mockResolvedValue({ id: 2, password_hash: 'hash' } as User);
    vi.spyOn(bcrypt, 'compare').mockImplementation(async () => true);
    vi.spyOn(User, 'findByPk').mockImplementation(async (id) => id === 2
      ? { id: 2, role } as User
      : { id: 7, role: 'student', class_id: 3 } as User);
    const agent = request.agent(app);
    expect((await agent.post('/auth/login').send({ email: 'test@example.com', password: 'test' })).status).toBe(200);
    return agent;
  }

  it('odrzuca żądanie bez sesji i zalogowanego ucznia', async () => {
    expect((await request(app).post('/api/teacher/assignments/1/grades').send({ studentId: 7, value: 5 })).status).toBe(401);
    const agent = await login('student');
    expect((await agent.post('/api/teacher/assignments/1/grades').send({ studentId: 7, value: 5 })).status).toBe(403);
  });

  it('odrzuca nieprawidłowe dane bez zapisu', async () => {
    const agent = await login();
    vi.spyOn(ClassSubject, 'findByPk').mockResolvedValue({ id: 1, teacher_id: 2, class_id: 3 } as ClassSubject);
    const create = vi.spyOn(Grade, 'create');
    const invalid = [
      { studentId: 0, value: 5 }, { studentId: 1.5, value: 5 },
      { studentId: 7, value: 1.5 }, { studentId: 7, value: 7 },
      { studentId: 7, value: 5, description: '' },
      { studentId: 7, value: 5, description: 'x'.repeat(256) },
      { studentId: 7, value: 5, description: 123 },
    ];
    for (const body of invalid) {
      expect((await agent.post('/api/teacher/assignments/1/grades').send(body)).status).toBe(400);
    }
    expect(create).not.toHaveBeenCalled();
  });

  it('nie zapisuje oceny w cudzym prowadzeniu ani uczniowi innej klasy', async () => {
    const agent = await login();
    const assignment = vi.spyOn(ClassSubject, 'findByPk').mockResolvedValueOnce({ id: 1, teacher_id: 3, class_id: 3 } as ClassSubject)
      .mockResolvedValueOnce({ id: 1, teacher_id: 2, class_id: 99 } as ClassSubject);
    const create = vi.spyOn(Grade, 'create');
    expect((await agent.post('/api/teacher/assignments/1/grades').send({ studentId: 7, value: 5 })).status).toBe(403);
    expect((await agent.post('/api/teacher/assignments/1/grades').send({ studentId: 7, value: 5 })).status).toBe(400);
    expect(assignment).toHaveBeenCalledTimes(2);
    expect(create).not.toHaveBeenCalled();
  });

  it('zapisuje ocenę bez opisu i wybiera autora z sesji', async () => {
    const agent = await login();
    vi.spyOn(ClassSubject, 'findByPk').mockResolvedValue({ id: 1, teacher_id: 2, class_id: 3 } as ClassSubject);
    const create = vi.spyOn(Grade, 'create').mockResolvedValue({ id: 10, value: 5, description: null, date: new Date('2026-01-01T00:00:00Z'), author_id: 2 } as Grade);
    const response = await agent.post('/api/teacher/assignments/1/grades').send({ studentId: 7, value: 5, author_id: 999 });
    expect(response.status).toBe(201);
    expect(response.body).toEqual({ id: 10, value: 5, description: null, date: '2026-01-01T00:00:00.000Z', author_id: 2 });
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ student_id: 7, class_subject_id: 1, author_id: 2, description: null, value: 5 }));
  });
});

describe('PATCH i DELETE /api/teacher/grades/:id', () => {
  afterEach(() => vi.restoreAllMocks());

  async function setup(role: 'student' | 'teacher' = 'teacher') {
    vi.spyOn(User, 'findOne').mockResolvedValue({ id: 2, password_hash: 'hash' } as User);
    vi.spyOn(bcrypt, 'compare').mockImplementation(async () => true);
    vi.spyOn(User, 'findByPk').mockResolvedValue({ id: 2, role } as User);
    const agent = request.agent(app);
    expect((await agent.post('/auth/login').send({ email: 'test@example.com', password: 'test' })).status).toBe(200);
    const grade = {
      id: 10, value: 4, description: 'Sprawdzian', date: new Date('2026-01-01T00:00:00Z'),
      author_id: 2, class_subject_id: 3, save: vi.fn().mockResolvedValue(undefined), destroy: vi.fn().mockResolvedValue(undefined),
    };
    vi.spyOn(Grade, 'findByPk').mockResolvedValue(grade as unknown as Grade);
    vi.spyOn(ClassSubject, 'findByPk').mockResolvedValue({ id: 3, teacher_id: 2 } as ClassSubject);
    return { agent, grade };
  }

  it('odrzuca żądania bez sesji oraz użytkownika z rolą ucznia', async () => {
    expect((await request(app).patch('/api/teacher/grades/10').send({ value: 5 })).status).toBe(401);
    expect((await request(app).delete('/api/teacher/grades/10')).status).toBe(401);
    const { agent, grade } = await setup('student');
    expect((await agent.patch('/api/teacher/grades/10').send({ value: 5 })).status).toBe(403);
    expect((await agent.delete('/api/teacher/grades/10')).status).toBe(403);
    expect(grade.save).not.toHaveBeenCalled();
    expect(grade.destroy).not.toHaveBeenCalled();
  });

  it('odrzuca nieprawidłowe ID i brakującą ocenę', async () => {
    const { agent } = await setup();
    for (const id of ['0', '1e2', '12abc', '1.5', '9007199254740992']) {
      expect((await agent.patch(`/api/teacher/grades/${id}`).send({ value: 5 })).status).toBe(400);
      expect((await agent.delete(`/api/teacher/grades/${id}`)).status).toBe(400);
    }
    vi.mocked(Grade.findByPk).mockResolvedValue(null);
    expect((await agent.patch('/api/teacher/grades/99').send({ value: 5 })).status).toBe(404);
    expect((await agent.delete('/api/teacher/grades/99')).status).toBe(404);
  });

  it('nie pozwala zmieniać cudzego wpisu ani własnego po utracie prowadzenia', async () => {
    const { agent, grade } = await setup();
    grade.author_id = 9;
    expect((await agent.patch('/api/teacher/grades/10').send({ value: 5 })).status).toBe(403);
    expect((await agent.delete('/api/teacher/grades/10')).status).toBe(403);
    grade.author_id = 2;
    vi.mocked(ClassSubject.findByPk).mockResolvedValue({ id: 3, teacher_id: 9 } as ClassSubject);
    expect((await agent.patch('/api/teacher/grades/10').send({ value: 5 })).status).toBe(403);
    expect((await agent.delete('/api/teacher/grades/10')).status).toBe(403);
    expect(grade.save).not.toHaveBeenCalled();
    expect(grade.destroy).not.toHaveBeenCalled();
  });

  it('odrzuca puste i nieprawidłowe zmiany bez zapisu', async () => {
    const { agent, grade } = await setup();
    for (const body of [{}, { value: 4.5 }, { value: 0 }, { value: 7 }, { description: '' }, { description: 'x'.repeat(256) }, { description: 123 }]) {
      expect((await agent.patch('/api/teacher/grades/10').send(body)).status).toBe(400);
    }
    expect(grade.save).not.toHaveBeenCalled();
  });

  it('zmienia samą wartość lub opis i umożliwia usunięcie opisu', async () => {
    const { agent, grade } = await setup();
    const value = await agent.patch('/api/teacher/grades/10').send({ value: 5 });
    expect(value.status).toBe(200);
    expect(value.body).toEqual({ id: 10, value: 5, description: 'Sprawdzian', date: '2026-01-01T00:00:00.000Z', author_id: 2 });
    const description = await agent.patch('/api/teacher/grades/10').send({ description: 'Poprawa' });
    expect(description.status).toBe(200);
    expect(description.body).toEqual(expect.objectContaining({ value: 5, description: 'Poprawa' }));
    const clear = await agent.patch('/api/teacher/grades/10').send({ description: null });
    expect(clear.status).toBe(200);
    expect(clear.body).toEqual(expect.objectContaining({ value: 5, description: null }));
    expect(grade.save).toHaveBeenCalledTimes(3);
  });

  it('usuwa własną ocenę bez body', async () => {
    const { agent, grade } = await setup();
    expect((await agent.delete('/api/teacher/grades/10')).status).toBe(204);
    expect(grade.destroy).toHaveBeenCalledOnce();
  });
});
