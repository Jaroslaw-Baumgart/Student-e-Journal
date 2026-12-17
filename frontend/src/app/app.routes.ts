import { Routes } from '@angular/router';
import { Login } from './features/auth/login/login';
import { StudentLayout } from './features/student/layout/student-layout';
import { Dashboard } from './features/student/dashboard/dashboard';
import { Grades } from './features/student/grades/grades';
import { Timetable } from './features/student/timetable/timetable';
import { TeacherDashboard } from './features/teacher/dashboard/teacher-dashboard/teacher-dashboard';
import { TeacherLayout } from './features/teacher/layout/teacher-layout';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: Login },
  { path: 'dashboard', redirectTo: 'student', pathMatch: 'full' },
  {
    path: 'student',
    component: StudentLayout,
    children: [
      { path: '', component: Dashboard },
      { path: 'grades', component: Grades },
      { path: 'timetable', component: Timetable },
    ],
  },
  {
    path: 'teacher',
    component: TeacherLayout,
    children: [{ path: '', component: TeacherDashboard }],
  },
];
