import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Grades } from './student-grades';
import { GradesApi, type SubjectGrades } from './student-grades-api';

describe('Grades', () => {
  let api: { getGrades: ReturnType<typeof vi.fn> };
  let router: { navigate: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    api = { getGrades: vi.fn().mockReturnValue(of([])) };
    router = { navigate: vi.fn() };
    TestBed.configureTestingModule({
      imports: [Grades],
      providers: [
        { provide: GradesApi, useValue: api },
        { provide: Router, useValue: router },
      ],
    });
  });

  it('pokazuje loading, a następnie oceny i przedmiot bez ocen', () => {
    const response = new Subject<SubjectGrades[]>();
    api.getGrades.mockReturnValue(response.asObservable());
    const fixture = TestBed.createComponent(Grades);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('[role="status"]')?.textContent).toContain('Ładowanie ocen');

    response.next([
      { subject: { id: 1, name: 'Matematyka' }, average: 4.5, grades: [
        { id: 10, value: 5, date: '2026-12-10', description: null, author: { id: 2, name: 'Anna', surname: 'Nowak' } },
      ] },
      { subject: { id: 2, name: 'Fizyka' }, average: null, grades: [] },
    ]);
    response.complete();
    fixture.detectChanges();

    const rows = element.querySelectorAll('tbody tr');
    expect(rows).toHaveLength(2);
    expect(rows[0].textContent).toContain('Matematyka');
    expect(rows[0].textContent).toContain('4.5');
    expect(rows[1].textContent).toContain('Brak ocen');
    expect(rows[1].textContent).toContain('—');
    expect(element.querySelector('[role="status"]')).toBeNull();
  });

  it('pokazuje pusty stan, gdy uczeń nie ma przedmiotów', () => {
    const fixture = TestBed.createComponent(Grades);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Nie znaleziono przedmiotów');
  });

  it('pokazuje szczegóły wybranej oceny i zmienia wybór', () => {
    api.getGrades.mockReturnValue(of([{
      subject: { id: 1, name: 'Matematyka' },
      average: 4.5,
      grades: [
        { id: 10, value: 5, date: '2026-12-10', description: 'Sprawdzian', author: { id: 2, name: 'Anna', surname: 'Nowak' } },
        { id: 11, value: 4, date: '2026-12-11', description: null, author: { id: 3, name: 'Jan', surname: 'Kowalski' } },
      ],
    }]));
    const fixture = TestBed.createComponent(Grades);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const buttons = element.querySelectorAll<HTMLButtonElement>('.grade-badge');
    const details = element.querySelector('aside')!;

    expect(details.textContent).toContain('Wybierz ocenę');
    buttons[0].click();
    fixture.detectChanges();
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
    expect(details.textContent).toContain('Anna Nowak');
    expect(details.textContent).toContain('10.12.2026');
    expect(details.textContent).toContain('Sprawdzian');

    buttons[1].click();
    fixture.detectChanges();
    expect(buttons[0].getAttribute('aria-pressed')).toBe('false');
    expect(buttons[1].getAttribute('aria-pressed')).toBe('true');
    expect(details.textContent).toContain('Jan Kowalski');
    expect(details.textContent).toContain('11.12.2026');
    expect(details.textContent).toContain('Brak opisu');
  });

  it('przekierowuje na logowanie przy braku sesji', () => {
    api.getGrades.mockReturnValue(throwError(() => ({ status: 401 })));
    const fixture = TestBed.createComponent(Grades);
    fixture.detectChanges();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('pokazuje błąd serwera bez przekierowania na logowanie', () => {
    api.getGrades.mockReturnValue(throwError(() => ({ status: 500 })));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const fixture = TestBed.createComponent(Grades);
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent)
        .toContain('Nie udało się pobrać ocen');
      expect(router.navigate).not.toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });
});
