import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { StudentLayout } from '../layout/student-layout';
import { Dashboard } from './dashboard';

describe('Dashboard', () => {
  it('wy?wietla powitanie u?ytkownika z layoutu', () => {
    TestBed.configureTestingModule({ imports: [Dashboard], providers: [{
      provide: StudentLayout, useValue: { state: signal({ status: 'ready', user: { name: 'Jan' } }) },
    }] });
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Jan!');
  });
});
