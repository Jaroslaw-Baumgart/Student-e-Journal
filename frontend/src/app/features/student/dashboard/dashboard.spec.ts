import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';
import { GradesApi, type Grade, type SubjectGrades } from '../grades/grades-api';
import { StudentLayout } from '../layout/student-layout';
import { Dashboard } from './dashboard';

describe('Dashboard', () => {
  let api: { getGrades: ReturnType<typeof vi.fn> };

  const grade = (id: number, value: number, day: number): Grade => ({
    id,
    value,
    date: `2026-12-${String(day).padStart(2, '0')}T12:00:00Z`,
    description: null,
    author: { id: 1, name: 'Anna', surname: 'Nowak' },
  });

  beforeEach(() => {
    api = { getGrades: vi.fn().mockReturnValue(of([])) };
    TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [
        provideRouter([]),
        { provide: GradesApi, useValue: api },
        {
          provide: StudentLayout,
          useValue: { state: signal({ status: 'ready', user: { name: 'Jan' } }) },
        },
      ],
    });
  });

  it('wyświetla powitanie i link do ocen', () => {
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Cześć, Jan!');
    expect(element.querySelector('a.recent-grades-card')?.getAttribute('href')).toBe('/student/grades');
  });

  it('pokazuje trzy najnowsze przedmioty i do trzech ocen z każdego', () => {
    const data: SubjectGrades[] = [
      { subject: { id: 1, name: 'Matematyka' }, average: 3, grades: [grade(1, 1, 1), grade(2, 2, 9), grade(3, 3, 7), grade(4, 4, 8)] },
      { subject: { id: 2, name: 'Fizyka' }, average: 4, grades: [grade(5, 5, 11)] },
      { subject: { id: 3, name: 'Historia' }, average: 3, grades: [grade(6, 3, 10)] },
      { subject: { id: 4, name: 'Biologia' }, average: 2, grades: [grade(7, 2, 2)] },
      { subject: { id: 5, name: 'Informatyka' }, average: null, grades: [] },
    ];
    api.getGrades.mockReturnValue(of(data));
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    const rows = (fixture.nativeElement as HTMLElement).querySelectorAll('.recent-grades-card .overview-row');
    expect(rows).toHaveLength(3);
    expect(Array.from(rows, (row) => row.querySelector('strong')?.textContent?.trim())).toEqual([
      'Fizyka', 'Historia', 'Matematyka',
    ]);
    const values = rows[2].querySelectorAll('.recent-grade-values > span');
    expect(Array.from(values, (value) => value.textContent?.trim())).toEqual(['2,', '4,', '3']);
    expect(data[0].grades.map((item) => item.id)).toEqual([1, 2, 3, 4]);
  });

  it('pokazuje loading do czasu otrzymania odpowiedzi', () => {
    const response = new Subject<SubjectGrades[]>();
    api.getGrades.mockReturnValue(response.asObservable());
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Ładowanie ocen');
    response.next([]);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Brak ocen.');
    response.complete();
  });

  it('pokazuje pusty stan, gdy przedmioty nie mają ocen', () => {
    api.getGrades.mockReturnValue(of([{ subject: { id: 1, name: 'Fizyka' }, average: null, grades: [] }]));
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Brak ocen.');
  });

  it('pokazuje błąd pobierania zamiast pustej listy', () => {
    api.getGrades.mockReturnValue(throwError(() => new Error('Błąd połączenia')));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const fixture = TestBed.createComponent(Dashboard);
      fixture.detectChanges();
      const element = fixture.nativeElement as HTMLElement;
      expect(element.textContent).toContain('Nie udało się pobrać ocen.');
      expect(element.textContent).not.toContain('Brak ocen.');
    } finally {
      log.mockRestore();
    }
  });
});
