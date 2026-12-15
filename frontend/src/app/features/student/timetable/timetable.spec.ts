import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { Timetable } from './timetable';
import { TimetableApi, type TimetableEntry } from './timetable-api';

describe('Timetable', () => {
  let api: { getTimetable: ReturnType<typeof vi.fn> };
  let router: { navigate: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    api = { getTimetable: vi.fn().mockReturnValue(of([])) };
    router = { navigate: vi.fn() };
    TestBed.configureTestingModule({
      imports: [Timetable],
      providers: [
        { provide: TimetableApi, useValue: api },
        { provide: Router, useValue: router },
      ],
    });
  });

  it('pokazuje ładowanie, a potem lekcje we właściwych dniach i godzinach', () => {
    const response = new Subject<TimetableEntry[]>();
    api.getTimetable.mockReturnValue(response.asObservable());
    const fixture = TestBed.createComponent(Timetable);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Ładowanie planu');

    response.next([
      { id: 1, dayOfWeek: 1, lessonNumber: 1, time: { start: '07:05', end: '07:50' }, subject: 'Matematyka', teacher: { name: 'Anna', surname: 'Nowak' } },
      { id: 2, dayOfWeek: 3, lessonNumber: 2, time: { start: '08:00', end: '08:45' }, subject: 'Fizyka', teacher: { name: 'Jan', surname: 'Nowak' } },
    ]);
    response.complete();
    fixture.detectChanges();

    const rows = element.querySelectorAll('tbody tr');
    expect(rows).toHaveLength(8);
    expect(rows[0].querySelector('th')?.textContent).toContain('07:05–07:50');
    expect(rows[0].querySelectorAll('td')[0].textContent).toContain('Matematyka');
    expect(rows[0].querySelectorAll('td')[1].textContent?.trim()).toBe('');
    expect(rows[1].querySelector('th')?.textContent).toContain('08:00–08:45');
    expect(rows[1].querySelectorAll('td')[2].textContent).toContain('Fizyka');
    expect(rows[2].querySelector('th')?.textContent).toContain('—');
  });

  it('przekierowuje na logowanie przy braku sesji', () => {
    api.getTimetable.mockReturnValue(throwError(() => ({ status: 401 })));
    const fixture = TestBed.createComponent(Timetable);
    fixture.detectChanges();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('pokazuje błąd pobierania planu', () => {
    api.getTimetable.mockReturnValue(throwError(() => ({ status: 500 })));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const fixture = TestBed.createComponent(Timetable);
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('Nie udało się pobrać planu');
      expect(router.navigate).not.toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });
});
