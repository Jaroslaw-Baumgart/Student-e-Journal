import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import 'dotenv/config';

// Test zawsze wskazuje odrębną bazę, niezależnie od DB_NAME w .env.
process.env.DB_NAME = 'student_journal_test';
process.env.SESSION_SECRET = 'integration-test-secret-only';

describe('Klasy nauczyciela — integracja z bazą', () => {
  const suffix = randomUUID().replaceAll('-', '').slice(0, 10);
  const password = 'IntegrationTest123!';
  const emails = [`a-${suffix}@example.com`, `b-${suffix}@example.com`, `c-${suffix}@example.com`];
  let sequelize: typeof import('../src/database/sequelize').default;
  let app: typeof import('../src/app').default;
  let User: typeof import('../src/database/models/user').default;
  let SchoolClass: typeof import('../src/database/models/school-class').default;
  let Subject: typeof import('../src/database/models/subject').default;
  let ClassSubject: typeof import('../src/database/models/class-subject').default;
  let Grade: typeof import('../src/database/models/grade').default;
  const ids = { users: [] as number[], classes: [] as number[], subjects: [] as number[], assignments: [] as number[], grades: [] as number[] };

  beforeAll(async () => {
    if (!['localhost', '127.0.0.1', '::1'].includes(process.env.DB_HOST ?? '')) {
      throw new Error('Testy integracyjne wymagają lokalnej bazy student_journal_test.');
    }
    ({ default: sequelize } = await import('../src/database/sequelize'));
    ({ default: app } = await import('../src/app'));
    ({ default: User } = await import('../src/database/models/user'));
    ({ default: SchoolClass } = await import('../src/database/models/school-class'));
    ({ default: Subject } = await import('../src/database/models/subject'));
    ({ default: ClassSubject } = await import('../src/database/models/class-subject'));
    ({ default: Grade } = await import('../src/database/models/grade'));
    await sequelize.authenticate();
    const hash = await bcrypt.hash(password, 4);
    for (const [index, email] of emails.entries()) {
      const user = await User.create({ name: 'Test', surname: `Teacher${index}`, email, password_hash: hash, role: 'teacher', class_id: null });
      ids.users.push(user.id);
    }
    for (const name of [`A${suffix}`, `B${suffix}`]) {
      const item = await SchoolClass.create({ name });
      ids.classes.push(item.id);
    }
    for (let index = 0; index < 2; index++) {
      const student = await User.create({ name: 'Test', surname: `Student${index}`, email: `student${index}-${suffix}@example.com`, password_hash: hash, role: 'student', class_id: ids.classes[0]! });
      ids.users.push(student.id);
    }
    for (const name of [`Math${suffix}`, `Art${suffix}`]) {
      const item = await Subject.create({ name });
      ids.subjects.push(item.id);
    }
    for (const [classId, subjectId, teacherId] of [
      [ids.classes[0]!, ids.subjects[0]!, ids.users[0]!],
      [ids.classes[0]!, ids.subjects[1]!, ids.users[0]!],
      [ids.classes[1]!, ids.subjects[0]!, ids.users[1]!],
    ]) {
      const item = await ClassSubject.create({ class_id: classId!, subject_id: subjectId!, teacher_id: teacherId! });
      ids.assignments.push(item.id);
    }
    for (const [assignmentId, authorId, value] of [
      [ids.assignments[0]!, ids.users[0]!, 4],
      [ids.assignments[0]!, ids.users[1]!, 5],
      [ids.assignments[1]!, ids.users[0]!, 1],
    ]) {
      const grade = await Grade.create({ student_id: ids.users[3]!, class_subject_id: assignmentId!, author_id: authorId!, value: value!, description: 'test' });
      ids.grades.push(grade.id);
    }
  });

  afterAll(async () => {
    if (!sequelize) return;
    try {
      if (ids.grades.length) await Grade.destroy({ where: { id: ids.grades } });
      if (ids.assignments.length) await ClassSubject.destroy({ where: { id: ids.assignments } });
      if (ids.users.length) await User.destroy({ where: { id: ids.users } });
      if (ids.subjects.length) await Subject.destroy({ where: { id: ids.subjects } });
      if (ids.classes.length) await SchoolClass.destroy({ where: { id: ids.classes } });
    } finally {
      await sequelize.close();
    }
  });

  async function classesFor(email: string) {
    const agent = request.agent(app);
    const login = await agent.post('/auth/login').send({ email, password });
    expect(login.status).toBe(200);
    return agent.get('/api/teacher/classes');
  }

  it('zwraca dwa prowadzenia z liczbą uczniów i nie pokazuje cudzej klasy', async () => {
    const response = await classesFor(emails[0]!);
    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(2);
    expect(response.body).toEqual(expect.arrayContaining([
      { id: ids.assignments[0], schoolClass: { id: ids.classes[0], name: `A${suffix}` }, subject: { id: ids.subjects[0], name: `Math${suffix}` }, studentCount: 2 },
      { id: ids.assignments[1], schoolClass: { id: ids.classes[0], name: `A${suffix}` }, subject: { id: ids.subjects[1], name: `Art${suffix}` }, studentCount: 2 },
    ]));
  });

  it('zwraca pustą listę nauczycielowi bez przydziałów', async () => {
    const response = await classesFor(emails[2]!);
    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it('zwraca tylko uczniów własnego prowadzenia i nie ujawnia danych kont', async () => {
    const agent = request.agent(app);
    expect((await agent.post('/auth/login').send({ email: emails[0], password })).status).toBe(200);
    const response = await agent.get(`/api/teacher/assignments/${ids.assignments[0]}/students`);
    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(2);
    expect(response.body).toEqual(expect.arrayContaining([
      { id: ids.users[3], name: 'Test', surname: 'Student0', average: 4.5, grades: expect.arrayContaining([
        expect.objectContaining({ id: ids.grades[0], value: 4, author_id: ids.users[0], description: 'test', date: expect.any(String) }),
        expect.objectContaining({ id: ids.grades[1], value: 5, author_id: ids.users[1], description: 'test', date: expect.any(String) }),
      ]) },
      { id: ids.users[4], name: 'Test', surname: 'Student1', grades: [], average: null },
    ]));
    const gradedStudent = response.body.find((student: { id: number }) => student.id === ids.users[3]);
    expect(gradedStudent.grades).toHaveLength(2);
    expect(gradedStudent.grades.map((grade: { id: number }) => grade.id)).not.toContain(ids.grades[2]);
    expect((await agent.get(`/api/teacher/assignments/${ids.assignments[2]}/students`)).status).toBe(403);
  });

  it('zwraca pustą listę uczniów w pustej klasie', async () => {
    const agent = request.agent(app);
    expect((await agent.post('/auth/login').send({ email: emails[1], password })).status).toBe(200);
    const response = await agent.get(`/api/teacher/assignments/${ids.assignments[2]}/students`);
    expect(response.status).toBe(200);
    expect(response.body).toEqual([]);
  });

  it('wystawia ocenę tylko uczniowi swojej klasy i zapisuje autora z sesji', async () => {
    const agent = request.agent(app);
    expect((await agent.post('/auth/login').send({ email: emails[0], password })).status).toBe(200);
    const outsider = await User.create({ name: 'Test', surname: 'OtherClass', email: `outside-${suffix}@example.com`, password_hash: await bcrypt.hash(password, 4), role: 'student', class_id: ids.classes[1]! });
    ids.users.push(outsider.id);
    const before = await Grade.count({ where: { student_id: outsider.id } });
    expect((await agent.post(`/api/teacher/assignments/${ids.assignments[0]}/grades`).send({ studentId: outsider.id, value: 5 })).status).toBe(400);
    expect((await agent.post(`/api/teacher/assignments/${ids.assignments[2]}/grades`).send({ studentId: outsider.id, value: 5 })).status).toBe(403);
    expect(await Grade.count({ where: { student_id: outsider.id } })).toBe(before);

    const response = await agent.post(`/api/teacher/assignments/${ids.assignments[0]}/grades`)
      .send({ studentId: ids.users[3], value: 6, author_id: ids.users[1] });
    if (response.status === 201) ids.grades.push(response.body.id);
    expect(response.status).toBe(201);
    expect(response.body).toEqual(expect.objectContaining({ value: 6, description: null, author_id: ids.users[0] }));
    const saved = await Grade.findByPk(response.body.id);
    expect(saved).not.toBeNull();
    expect(saved?.student_id).toBe(ids.users[3]);
    expect(saved?.class_subject_id).toBe(ids.assignments[0]);
    expect(saved?.author_id).toBe(ids.users[0]);
  });

  it('edytuje i usuwa tylko własne oceny z aktualnie prowadzonego przedmiotu', async () => {
    const agent = request.agent(app);
    expect((await agent.post('/auth/login').send({ email: emails[0], password })).status).toBe(200);
    const ownId = ids.grades[0]!;
    const otherAuthorId = ids.grades[1]!;
    const lostAssignmentId = ids.assignments[1]!;
    const lostGradeId = ids.grades[2]!;

    expect((await agent.patch(`/api/teacher/grades/${otherAuthorId}`).send({ value: 2 })).status).toBe(403);
    expect((await agent.delete(`/api/teacher/grades/${otherAuthorId}`)).status).toBe(403);
    expect((await Grade.findByPk(otherAuthorId))?.value).toBe(5);

    await ClassSubject.update({ teacher_id: ids.users[1]! }, { where: { id: lostAssignmentId } });
    try {
      expect((await agent.patch(`/api/teacher/grades/${lostGradeId}`).send({ value: 2 })).status).toBe(403);
      expect((await agent.delete(`/api/teacher/grades/${lostGradeId}`)).status).toBe(403);
      expect((await Grade.findByPk(lostGradeId))?.value).toBe(1);
    } finally {
      await ClassSubject.update({ teacher_id: ids.users[0]! }, { where: { id: lostAssignmentId } });
    }

    expect((await agent.patch(`/api/teacher/grades/${ownId}`).send({ value: 5 })).status).toBe(200);
    expect((await Grade.findByPk(ownId))?.value).toBe(5);
    expect((await agent.patch(`/api/teacher/grades/${ownId}`).send({ description: null })).status).toBe(200);
    const changed = await Grade.findByPk(ownId);
    expect(changed?.description).toBeNull();
    expect(changed?.author_id).toBe(ids.users[0]);
    expect((await agent.delete(`/api/teacher/grades/${ownId}`)).status).toBe(204);
    expect(await Grade.findByPk(ownId)).toBeNull();
  });
});
