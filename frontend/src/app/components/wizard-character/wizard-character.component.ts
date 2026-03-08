import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

export type WizardMood = 'idle' | 'happy' | 'sad' | 'thinking';

@Component({
  selector: 'app-wizard-character',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './wizard-character.component.html',
  styleUrl: './wizard-character.component.css',
})
export class WizardCharacterComponent implements OnChanges {
  @Input() mood: WizardMood = 'idle';

  currentEmoji = '🧙';
  currentMessage = "Let's solve this! 🌟";
  showSparkles = false;
  showSpeechBubble = false;
  speechBubbleText = '';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['mood']) {
      this.updateCharacterState();
    }
  }

  private updateCharacterState(): void {
    this.showSparkles = false;
    this.showSpeechBubble = false;

    switch (this.mood) {
      case 'idle':
        this.currentEmoji = '🧙';
        this.currentMessage = "Let's solve this! 🌟";
        break;
      case 'happy':
        this.currentEmoji = '🧙';
        this.currentMessage = 'BRILLIANT! 🎉';
        this.showSparkles = true;
        break;
      case 'sad':
        this.currentEmoji = '🧙';
        this.currentMessage = 'Keep trying! 💪';
        break;
      case 'thinking':
        this.currentEmoji = '🧙';
        this.currentMessage = 'Hmm... 🤔';
        break;
    }

    // Trigger speech bubble animation
    setTimeout(() => {
      this.speechBubbleText = this.currentMessage;
      this.showSpeechBubble = true;
    }, 100);
  }

  getMoodAnimationClass(): string {
    switch (this.mood) {
      case 'idle':
        return 'float-animation';
      case 'happy':
        return 'wiggle-animation';
      case 'sad':
        return 'droop-animation';
      case 'thinking':
        return 'thinking-animation';
      default:
        return '';
    }
  }
}
