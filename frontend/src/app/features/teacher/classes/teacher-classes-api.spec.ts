import { TestBed } from '@angular/core/testing';
import { TeacherClassesApi } from './teacher-classes-api';

describe('TeacherClassesApi', () => {
  let service: TeacherClassesApi;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TeacherClassesApi);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
