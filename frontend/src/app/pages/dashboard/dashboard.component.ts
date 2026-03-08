import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ApiService } from '../../services/api.service';
import { Child } from '../../models/child.model';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { LanguageSwitcherComponent } from '../../components/language-switcher/language-switcher.component';
import { SoundService } from '../../services/sound.service';

interface Star {
  left: number;
  top: number;
  delay: number;
  size: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslatePipe, LanguageSwitcherComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit {
  children: Child[] = [];
  loading = true;
  errorMessage = '';
  stars: Star[] = [];

  constructor(
    public auth: AuthService,
    private api: ApiService,
    private soundService: SoundService
  ) {}

  ngOnInit() {
    this.generateStars();
    this.api.get<{ children: Child[] }>('/parent/children').subscribe({
      next: (res) => {
        if (res.success && res.data?.children) {
          this.children = res.data.children;
        }
        this.loading = false;
      },
      error: (err) => {
        this.errorMessage = err?.message || 'Could not load children.';
        this.loading = false;
      },
    });
  }

  private generateStars(): void {
    this.stars = [];
    for (let i = 0; i < 20; i++) {
      this.stars.push({
        left: Math.random() * 100,
        top: Math.random() * 100,
        delay: Math.random() * 3,
        size: Math.random() * 3 + 1
      });
    }
  }

  getAvatarEmoji(child: Child): string {
    const options = ['🦁', '🐯', '🐻', '🦊', '🐼', '🐨', '🐸', '🦄', '🐲', '🤖'];
    if (child.avatar && options.includes(child.avatar)) return child.avatar;
    const idx = child.name.length % options.length;
    return options[idx];
  }

  getCharacterClass(level: string): string {
    switch (level) {
      case 'Seedling': return 'Apprentice Wizard 🧙';
      case 'Explorer': return 'Junior Mage 🔮';
      case 'Warrior': return 'Battle Mage ⚔️';
      case 'Champion': return 'Grand Wizard 👑';
      case 'Wizard': return 'Legendary Archmage 🌟';
      default: return 'Apprentice Wizard 🧙';
    }
  }

  getStreakWidth(streak: number): number {
    return Math.min(streak * 10, 100);
  }

  getXpWidth(points: number): number {
    return Math.min(points / 10, 100);
  }

  logout(): void {
    this.soundService.playClick();
    this.auth.logout();
  }
}
