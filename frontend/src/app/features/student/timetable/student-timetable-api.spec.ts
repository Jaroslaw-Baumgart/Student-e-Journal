import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TimetableApi } from './student-timetable-api';

describe('TimetableApi', () => {
  it('pobiera plan ucznia z API', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const api = TestBed.inject(TimetableApi);
    const http = TestBed.inject(HttpTestingController);
    const expected = [{ id: 1, dayOfWeek: 1, lessonNumber: 1, time: null, subject: 'Matematyka', teacher: { name: 'Anna', surname: 'Nowak' } }];
    let result: unknown;

    api.getTimetable().subscribe((data) => { result = data; });
    const request = http.expectOne('/api/student/timetable');
    expect(request.request.method).toBe('GET');
    request.flush(expected);
    expect(result).toEqual(expected);
    http.verify();
  });
});
