import { Routes } from '@angular/router';
import { LandingComponent } from './pages/landing/landing.component';
import { LoginComponent } from './pages/login/login.component';
import { RegisterComponent } from './pages/register/register.component';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { AddChildComponent } from './pages/add-child/add-child.component';
import { ChildProfileComponent } from './pages/child-profile/child-profile.component';
import { LearningSessionComponent } from './pages/learning-session/learning-session.component';
import { SubscriptionComponent } from './pages/subscription/subscription.component';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', component: LandingComponent },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'subscription', component: SubscriptionComponent },
  { path: 'dashboard', component: DashboardComponent, canActivate: [authGuard] },
  { path: 'child/add', component: AddChildComponent, canActivate: [authGuard] },
  { path: 'child/:id', component: ChildProfileComponent, canActivate: [authGuard] },
  { path: 'learn/:childId', component: LearningSessionComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: '' }
];
