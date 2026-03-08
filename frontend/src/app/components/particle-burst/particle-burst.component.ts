import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { Particle, ParticleService } from '../../services/particle.service';

@Component({
  selector: 'app-particle-burst',
  standalone: true,
  template: `
    @for (particle of particles; track particle.id) {
      <div 
        class="particle"
        [style.left.px]="particle.x"
        [style.top.px]="particle.y"
        [style.width.px]="particle.size"
        [style.height.px]="particle.size"
        [style.background-color]="particle.color"
        [style.opacity]="particle.life"
      ></div>
    }
  `,
  styleUrl: './particle-burst.component.css'
})
export class ParticleBurstComponent implements OnChanges {
  @Input() x = 0;
  @Input() y = 0;
  @Input() trigger = false;
  
  particles: Particle[] = [];
  private animationFrame: number | null = null;

  constructor(private particleService: ParticleService) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['trigger'] && changes['trigger'].currentValue) {
      this.createBurst();
    }
  }

  private createBurst(): void {
    // Clear existing particles
    this.particles = [];
    
    // Create new burst
    this.particles = this.particleService.createParticleBurst(this.x, this.y);
    
    // Start animation
    this.animate();
  }

  private animate(): void {
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
    }
    
    const animate = () => {
      this.particles = this.particles.map(particle => {
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.vy += 0.2; // gravity
        particle.life -= 0.02;
        
        return particle;
      }).filter(particle => particle.life > 0);
      
      if (this.particles.length > 0) {
        this.animationFrame = requestAnimationFrame(animate);
      } else {
        this.animationFrame = null;
      }
    };
    
    this.animationFrame = requestAnimationFrame(animate);
  }
}
