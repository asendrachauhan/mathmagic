import { Pipe, PipeTransform, ChangeDetectorRef, inject } from '@angular/core';
import { LanguageService } from '../services/language.service';

@Pipe({
  name: 'translate',
  pure: false,
  standalone: true
})
export class TranslatePipe implements PipeTransform {
  private languageService = inject(LanguageService);
  private cdr = inject(ChangeDetectorRef);

  transform(key: string): string {
    return this.languageService.translate(key);
  }
}
