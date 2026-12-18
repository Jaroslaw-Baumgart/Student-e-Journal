import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TimetableApi } from './timetable-api';

describe('TimetableApi nauczyciela', () => {
  it('pobiera plan nauczyciela', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const api = TestBed.inject(TimetableApi);
    const http = TestBed.inject(HttpTestingController);
    const lessons = [{ id: 1, dayOfWeek: 1, lessonNumber: 1, time: null, subject: 'Matematyka', schoolClass: { id: 2, name: '2B' } }];
    let result: unknown;
    api.getTimetable().subscribe((data) => { result = data; });
    const request = http.expectOne('/api/teacher/timetable');
    expect(request.request.method).toBe('GET');
    request.flush(lessons);
    expect(result).toEqual(lessons);
    http.verify();
  });
});
