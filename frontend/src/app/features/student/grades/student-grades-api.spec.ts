import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { GradesApi } from './student-grades-api';

describe('GradesApi', () => {
  it('pobiera oceny z API', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const api = TestBed.inject(GradesApi);
    const http = TestBed.inject(HttpTestingController);
    const expected = [{ subject: { id: 1, name: 'Matematyka' }, average: null, grades: [] }];
    let result: unknown;

    api.getGrades().subscribe((data) => { result = data; });
    const request = http.expectOne('/api/student/grades');
    expect(request.request.method).toBe('GET');
    request.flush(expected);
    expect(result).toEqual(expected);
    http.verify();
  });
});
