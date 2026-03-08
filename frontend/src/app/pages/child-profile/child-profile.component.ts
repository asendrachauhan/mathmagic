import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../services/api.service';
import { Child } from '../../models/child.model';

interface ChildResponse {
  child: Child;
}

@Component({
  selector: 'app-child-profile',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './child-profile.component.html',
  styleUrl: './child-profile.component.css',
})
export class ChildProfileComponent implements OnInit {
  child: Child | null = null;
  loading = true;
  errorMessage = '';

  private levelThresholds: Record<string, { min: number; max: number | null }> = {
    Seedling: { min: 0, max: 100 },
    Explorer: { min: 101, max: 300 },
    Warrior: { min: 301, max: 600 },
    Champion: { min: 601, max: 1000 },
    Wizard: { min: 1001, max: null },
  };

  allBadges = [
    'First Step',
    'On Fire',
    'Week Warrior',
    'Perfect Score',
    'Speed Demon',
    'Century Club',
  ];

  constructor(
    private route: ActivatedRoute,
    private api: ApiService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.api.get<ChildResponse>(`/child/${id}`).subscribe({
      next: (res) => {
        if (res.success && res.data?.child) {
          this.child = res.data.child;
        }
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = err?.message || 'Could not load child.';
        this.loading = false;
      },
    });
  }

  getAvatarEmoji(child: Child | null): string {
    if (!child) return '🙂';
    const options = ['🦁', '🐯', '🐻', '🦊', '🐼', '🐨', '🐸', '🦄', '🐲', '🤖'];
    if (child.avatar && options.includes(child.avatar)) return child.avatar;
    const idx = child.name.length % options.length;
    return options[idx];
  }

  levelProgress(child: Child | null): number {
    if (!child) return 0;
    const levelInfo = this.levelThresholds[child.level] ?? { min: 0, max: null };
    if (levelInfo.max === null) return 100;
    const span = levelInfo.max - levelInfo.min;
    if (span <= 0) return 100;
    const within = Math.min(
      Math.max(child.points - levelInfo.min, 0),
      span
    );
    return Math.round((within / span) * 100);
  }

  hasBadge(badge: string): boolean {
    return this.child?.badges?.includes(badge) ?? false;
  }
}

