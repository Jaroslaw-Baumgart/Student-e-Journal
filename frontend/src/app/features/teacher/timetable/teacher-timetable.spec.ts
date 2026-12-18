import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { TeacherTimetable } from './teacher-timetable';
import { TimetableApi } from './timetable-api';

describe('TeacherTimetable', () => {
  let api: { getTimetable: ReturnType<typeof vi.fn> };
  let router: { navigate: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    api = { getTimetable: vi.fn().mockReturnValue(of([])) };
    router = { navigate: vi.fn() };
    TestBed.configureTestingModule({ imports: [TeacherTimetable], providers: [
      { provide: TimetableApi, useValue: api },
      { provide: Router, useValue: router },
    ] });
  });

  it('pokazuje plan i szczegóły wybranej lekcji', () => {
    api.getTimetable.mockReturnValue(of([
      { id: 3, dayOfWeek: 3, lessonNumber: 5, time: { start: '10:50', end: '11:35' }, subject: 'Matematyka', schoolClass: { id: 2, name: '2B' } },
    ]));
    const fixture = TestBed.createComponent(TeacherTimetable);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const rows = element.querySelectorAll('tbody tr');
    expect(rows).toHaveLength(5);
    expect(rows[3].querySelector('th')?.textContent).toContain('09:55 - 10:40');
    const button = rows[4].querySelectorAll('td')[2].querySelector('button')!;
    expect(button.textContent).toContain('Matematyka');
    button.click();
    fixture.detectChanges();
    const details = element.querySelector('.lesson-details')!;
    expect(details.textContent).toContain('2B');
    expect(details.textContent).toContain('Środa');
    expect(button.getAttribute('aria-pressed')).toBe('true');
  });

  it('przekierowuje po wygaśnięciu sesji', () => {
    api.getTimetable.mockReturnValue(throwError(() => ({ status: 401 })));
    const fixture = TestBed.createComponent(TeacherTimetable);
    fixture.detectChanges();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});
