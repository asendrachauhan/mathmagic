import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { WizardCharacterComponent } from '../../components/wizard-character/wizard-character.component';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { LanguageService } from '../../services/language.service';
import { SoundService } from '../../services/sound.service';
import { VoiceService } from '../../services/voice.service';
import { ParticleService } from '../../services/particle.service';
import { ParticleBurstComponent } from '../../components/particle-burst/particle-burst.component';

interface Problem {
  story: string;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  imageUrl?: string;
}

interface GenerateLessonResponse {
  childId: string;
  topic: string;
  grade: string;
  problems: Problem[];
}

interface CompleteLessonResponse {
  lesson: unknown;
  progress: unknown;
  gamification: {
    pointsEarned: number;
    totalPoints: number;
    newStreak: number;
    newLevel: string;
    sessionBadges: string[];
  };
}

interface ConfettiPiece {
  color: string;
  left: number;
  delay: number;
}

@Component({
  selector: 'app-learning-session',
  standalone: true,
  imports: [CommonModule, RouterLink, WizardCharacterComponent, TranslatePipe, ParticleBurstComponent],
  templateUrl: './learning-session.component.html',
  styleUrl: './learning-session.component.css',
})
export class LearningSessionComponent implements OnInit, OnDestroy {
  loading = true;
  errorMessage = '';
  problems: Problem[] = [];
  currentIndex = 0;
  selectedOption: string | null = null;
  isCorrect: boolean | null = null;
  showExplanation = false;
  sessionStartedAt: number = Date.now();
  timerSeconds = 60;
  private timerId: any;

  points = 0;
  correctCount = 0;

  sessionComplete = false;
  summary: CompleteLessonResponse['gamification'] | null = null;

  childId!: string;
  topic = 'mixed operations';
  grade = '';

  // Battle Arena Properties
  playerMaxHp = 100;
  playerHp = 100;
  monsterMaxHp = 100;
  monsterHp = 100;
  wizardMood: 'idle' | 'happy' | 'sad' | 'thinking' = 'idle';
  showDamageFlash = false;
  floatingPoints = false;
  correctAnswerGlow = false;

  // Session Complete Properties
  confettiPieces: ConfettiPiece[] = [];
  animatedXp = 0;
  finalXp = 0;

  // Particle Burst Properties
  showParticleBurst = false;
  burstX = 0;
  burstY = 0;
  burstParticles: any[] = [];

  // Loading State Properties
  loadingTexts = [
    "🔮 Brewing your math potion...",
    "⭐ Calling the math stars...",
    "🧪 Mixing number magic...",
    "🌙 Almost ready, young wizard..."
  ];
  currentLoadingText = '';
  loadingTextIndex = 0;
  miniGameActive = false;
  miniGameNumbers: number[] = [];
  nextExpected = 1;
  gameScore = 0;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private api: ApiService,
    private languageService: LanguageService,
    private soundService: SoundService,
    private voiceService: VoiceService,
    private particleService: ParticleService
  ) {}

  ngOnInit(): void {
    this.childId = this.route.snapshot.paramMap.get('childId')!;
    this.fetchProblems();
  }

  ngOnDestroy(): void {
    if (this.timerId) {
      clearInterval(this.timerId);
    }
  }

  private startTimer() {
    this.timerSeconds = 60;
    if (this.timerId) {
      clearInterval(this.timerId);
    }
    this.timerId = setInterval(() => {
      this.timerSeconds--;
      if (this.timerSeconds <= 0) {
        this.handleTimeout();
      }
    }, 1000);
  }

  public fetchProblems() {
    this.loading = true;
    this.errorMessage = '';
    this.miniGameActive = false;
    this.gameScore = 0;
    this.nextExpected = 1;
    this.miniGameNumbers = [];

    // Start loading text cycling
    this.startLoadingTextCycle();

    // Start mini game after 4 seconds
    setTimeout(() => {
      if (this.loading) {
        this.startMiniGame();
      }
    }, 4000);

    this.api
      .get<GenerateLessonResponse>(`/lesson/generate/${this.childId}`)
      .subscribe({
        next: (res) => {
          if (res.success && res.data?.problems?.length) {
            this.problems = res.data.problems;
            this.topic = res.data.topic;
            this.grade = res.data.grade;
            this.sessionStartedAt = Date.now();
            this.startTimer();

            // Speak the first problem after a short delay
            setTimeout(() => {
              this.voiceService.speakProblem(this.currentProblem);
            }, 1000);
          } else {
            this.errorMessage = 'No problems received.';
          }
          this.loading = false;
          this.stopLoadingTextCycle();
          this.stopMiniGame();
        },
        error: (err) => {
          this.errorMessage = err?.message || 'Could not start session.';
          this.loading = false;
          this.stopLoadingTextCycle();
          this.stopMiniGame();
        },
      });
  }

  private startLoadingTextCycle(): void {
    this.currentLoadingText = this.languageService.getRandomMessage('loading_messages');

    const textInterval = setInterval(() => {
      this.currentLoadingText = this.languageService.getRandomMessage('loading_messages');
    }, 2000);

    // Store interval ID for cleanup
    (this as any).loadingTextInterval = textInterval;
  }

  private stopLoadingTextCycle(): void {
    if ((this as any).loadingTextInterval) {
      clearInterval((this as any).loadingTextInterval);
      (this as any).loadingTextInterval = null;
    }
  }

  private startMiniGame(): void {
    this.miniGameActive = true;
    this.miniGameNumbers = [];
    this.nextExpected = 1;
    this.gameScore = 0;

    // Generate 10 random numbers 1-10
    const numbers = Array.from({ length: 10 }, (_, i) => i + 1);
    this.miniGameNumbers = numbers.sort(() => Math.random() - 0.5);
  }

  private stopMiniGame(): void {
    this.miniGameActive = false;
  }

  tapMiniGameNumber(number: number): void {
    if (!this.miniGameActive) return;

    if (number === this.nextExpected) {
      this.gameScore++;
      this.nextExpected++;
      if (this.nextExpected > 10) {
        this.stopMiniGame();
      }
    }
  }

  get currentProblem(): Problem | null {
    return this.problems[this.currentIndex] ?? null;
  }

  getMonsterEmoji(): string {
    const topicLower = this.topic.toLowerCase();
    switch (topicLower) {
      case 'addition': return '🟢';
      case 'subtraction': return '👻';
      case 'multiplication': return '🐉';
      case 'division': return '🕷️';
      default: return '👾';
    }
  }

  getMonsterName(): string {
    const topicLower = this.topic.toLowerCase();
    switch (topicLower) {
      case 'addition': return 'Slime King';
      case 'subtraction': return 'Phantom';
      case 'multiplication': return 'Dragon';
      case 'division': return 'Spider Queen';
      default: return 'Alien Overlord';
    }
  }

  getFirstBadge(): string {
    return this.summary?.sessionBadges?.[0] || '';
  }

  getRandomPosition(): { top: number; left: number } {
    return {
      top: Math.random() * 300 + 100,
      left: Math.random() * 300 + 100
    };
  }

  selectOption(option: string): void {
    this.selectedOption = option;
    this.isCorrect = option === this.currentProblem?.correctAnswer;
    this.showExplanation = true;

    // Play sound based on answer
    if (this.isCorrect) {
      this.soundService.playCorrect();
      this.voiceService.speakResult(true);
      this.triggerParticleBurst();

      // Calculate points based on difficulty
      const basePoints =
        this.currentProblem?.difficulty === 'hard' ? 30
        : this.currentProblem?.difficulty === 'medium' ? 20
        : 10;
      this.points += basePoints;

      // Reduce monster HP
      const damage = 25;
      this.monsterHp = Math.max(0, this.monsterHp - damage);

      // Show effects
      this.wizardMood = 'happy';
      this.floatingPoints = true;

      // Reset effects after animation
      setTimeout(() => {
        this.floatingPoints = false;
      }, 1000);
    } else {
      this.soundService.playWrong();
      this.voiceService.speakResult(false);

      // Wrong answer - damage player
      const damage = 20;
      this.playerHp = Math.max(0, this.playerHp - damage);

      // Show effects
      this.wizardMood = 'sad';
      this.showDamageFlash = true;
      this.correctAnswerGlow = true;

      // Reset effects after animation
      setTimeout(() => {
        this.showDamageFlash = false;
        this.correctAnswerGlow = false;
      }, 500);
    }
  }

  nextQuestion() {
    this.soundService.playClick();

    if (this.currentIndex < this.problems.length - 1) {
      this.currentIndex++;
      this.selectedOption = null;
      this.isCorrect = null;
      this.showExplanation = false;
      this.wizardMood = 'idle';
      this.startTimer();

      // Speak the new problem
      setTimeout(() => {
        this.voiceService.speakProblem(this.currentProblem);
      }, 500);
    } else {
      this.finishSession();
    }
  }

  private handleTimeout() {
    clearInterval(this.timerId);
    if (this.selectedOption === null && !this.sessionComplete) {
      this.isCorrect = false;
      this.showExplanation = true;
    }
  }

  private triggerParticleBurst(): void {
    this.showParticleBurst = true;
    this.burstX = window.innerWidth / 2;
    this.burstY = window.innerHeight / 2;
    this.burstParticles = this.particleService.createParticleBurst(this.burstX, this.burstY);

    // Hide particle burst after animation
    setTimeout(() => {
      this.showParticleBurst = false;
      this.burstParticles = [];
    }, 1000);
  }

  private finishSession() {
    this.sessionComplete = true;
    if (this.timerId) {
      clearInterval(this.timerId);
    }
    const durationSeconds = Math.round((Date.now() - this.sessionStartedAt) / 1000);
    const difficulty =
      this.problems[0]?.difficulty ?? 'easy';

    // Generate confetti
    this.generateConfetti();

    // Play completion sound
    if (this.correctCount === this.problems.length) {
      this.soundService.playLevelUp();
    } else {
      this.soundService.playSessionComplete();
    }

    this.api
      .post<CompleteLessonResponse>('/lesson/complete', {
        childId: this.childId,
        topic: this.topic,
        grade: this.grade,
        problems: this.problems,
        totalQuestions: this.problems.length,
        correctAnswers: this.correctCount,
        difficulty,
        durationSeconds,
      })
      .subscribe({
        next: (res) => {
          if (res.success && res.data?.gamification) {
            this.summary = res.data.gamification;
            this.finalXp = res.data.gamification.pointsEarned;
            this.animateXp();

            // Play streak bonus sound if badge earned
            if (res.data.gamification.sessionBadges?.length > 0) {
              this.soundService.playStreakBonus();
            }

            // Play completion sound
            if (this.correctCount === this.problems.length) {
              this.soundService.playLevelUp();
            } else {
              this.soundService.playSessionComplete();
            }
          }
        },
        error: () => {
          // silent – keep local summary
          this.finalXp = this.points;
          this.animateXp();
        },
      });
  }

  private generateConfetti(): void {
    const colors = ['#FF6B6B', '#4ECDC4', '#FFE66D', '#A8E6CF', '#FF8B94'];
    this.confettiPieces = [];

    for (let i = 0; i < 60; i++) {
      this.confettiPieces.push({
        color: colors[Math.floor(Math.random() * colors.length)],
        left: Math.random() * 100,
        delay: Math.random() * 3
      });
    }
  }

  private animateXp(): void {
    this.animatedXp = 0;
    const increment = Math.ceil(this.finalXp / 20);
    const interval = setInterval(() => {
      this.animatedXp = Math.min(this.animatedXp + increment, this.finalXp);
      if (this.animatedXp >= this.finalXp) {
        clearInterval(interval);
      }
    }, 50);
  }

  getRandomCorrectMessage(): string {
    return this.languageService.getRandomMessage('correct_messages');
  }

  getRandomWrongMessage(): string {
    return this.languageService.getRandomMessage('wrong_messages');
  }

  playAgain() {
    this.sessionComplete = false;
    this.currentIndex = 0;
    this.selectedOption = null;
    this.isCorrect = null;
    this.showExplanation = false;
    this.points = 0;
    this.correctCount = 0;
    this.summary = null;

    // Reset battle arena
    this.playerHp = this.playerMaxHp;
    this.monsterHp = this.monsterMaxHp;
    this.wizardMood = 'idle';
    this.showDamageFlash = false;
    this.floatingPoints = false;
    this.correctAnswerGlow = false;

    // Reset session complete
    this.confettiPieces = [];
    this.animatedXp = 0;
    this.finalXp = 0;

    // Reset loading state
    this.miniGameActive = false;
    this.gameScore = 0;
    this.nextExpected = 1;
    this.miniGameNumbers = [];
    this.stopLoadingTextCycle();
    this.stopMiniGame();

    this.fetchProblems();
  }
}
