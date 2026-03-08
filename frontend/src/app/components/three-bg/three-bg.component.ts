import { Component, OnInit, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import * as THREE from 'three';

@Component({
  selector: 'app-three-bg',
  standalone: true,
  template: '<canvas #canvas></canvas>',
  styleUrl: './three-bg.component.css'
})
export class ThreeBgComponent implements OnInit, OnDestroy {
  @ViewChild('canvas', { static: true }) canvas!: ElementRef<HTMLCanvasElement>;

  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private shapes: THREE.Mesh[] = [];
  private stars: THREE.Points[] = [];
  private animationId!: number;
  private mouseX = 0;
  private mouseY = 0;
  private isHidden = false;

  ngOnInit(): void {
    this.initScene();
    this.createShapes();
    this.createStars();
    this.setupEventListeners();
    this.animate();
  }

  ngOnDestroy(): void {
    this.cleanup();
  }

  private initScene(): void {
    // Scene
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0x0a0015, 10, 50);

    // Camera
    this.camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    this.camera.position.z = 20;

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas.nativeElement,
      antialias: true,
      alpha: true
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x0a0015, 1);
  }

  private createShapes(): void {
    const geometries = [
      new THREE.OctahedronGeometry(1, 0),
      new THREE.TetrahedronGeometry(1, 0),
      new THREE.IcosahedronGeometry(1, 0),
      new THREE.BoxGeometry(1, 1, 1)
    ];

    const colors = [0xFFD700, 0x9B59B6]; // Gold and Purple

    for (let i = 0; i < 8; i++) {
      const geometry = geometries[Math.floor(Math.random() * geometries.length)];
      const material = new THREE.MeshPhongMaterial({
        color: colors[Math.floor(Math.random() * colors.length)],
        emissive: colors[Math.floor(Math.random() * colors.length)],
        emissiveIntensity: 0.2,
        shininess: 100,
        specular: 0xffffff
      });

      const shape = new THREE.Mesh(geometry, material);

      // Random position
      shape.position.x = (Math.random() - 0.5) * 30;
      shape.position.y = (Math.random() - 0.5) * 20;
      shape.position.z = (Math.random() - 0.5) * 20;

      // Random scale
      const scale = 0.3 + Math.random() * 0.5;
      shape.scale.set(scale, scale, scale);

      // Random rotation speed
      shape.userData = {
        rotationSpeed: {
          x: Math.random() * 0.01,
          y: Math.random() * 0.01
        }
      };

      this.shapes.push(shape);
      this.scene.add(shape);
    }

    // Add lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
    this.scene.add(ambientLight);

    const pointLight1 = new THREE.PointLight(0xFFD700, 1, 100);
    pointLight1.position.set(10, 10, 10);
    this.scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(0x9B59B6, 1, 100);
    pointLight2.position.set(-10, -10, -10);
    this.scene.add(pointLight2);
  }

  private createStars(): void {
    const starsGeometry = new THREE.BufferGeometry();
    const starsMaterial = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.1,
      transparent: true,
      opacity: 0.8
    });

    const starsVertices = [];
    for (let i = 0; i < 200; i++) {
      const x = (Math.random() - 0.5) * 100;
      const y = (Math.random() - 0.5) * 100;
      const z = (Math.random() - 0.5) * 100;
      starsVertices.push(x, y, z);
    }

    starsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starsVertices, 3));

    const stars = new THREE.Points(starsGeometry, starsMaterial);
    this.stars.push(stars);
    this.scene.add(stars);
  }

  private setupEventListeners(): void {
    // Mouse movement for parallax
    window.addEventListener('mousemove', (event) => {
      this.mouseX = (event.clientX / window.innerWidth) * 2 - 1;
      this.mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
    });

    // Window resize
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // Page visibility
    document.addEventListener('visibilitychange', () => {
      this.isHidden = document.hidden;
    });
  }

  private animate(): void {
    if (!this.isHidden) {
      this.animationId = requestAnimationFrame(() => this.animate());

      // Rotate shapes
      this.shapes.forEach(shape => {
        shape.rotation.x += (shape.userData as any)['rotationSpeed'].x;
        shape.rotation.y += (shape.userData as any)['rotationSpeed'].y;
      });

      // Rotate stars slowly
      this.stars.forEach(stars => {
        stars.rotation.y += 0.0001;
        stars.rotation.x += 0.0001;
      });

      // Camera parallax effect
      this.camera.position.x += (this.mouseX * 2 - this.camera.position.x) * 0.05;
      this.camera.position.y += (this.mouseY * 2 - this.camera.position.y) * 0.05;
      this.camera.lookAt(0, 0, 0);

      // Render at max 30fps for performance
      setTimeout(() => {
        this.renderer.render(this.scene, this.camera);
      }, 1000 / 30);
    } else {
      // Pause animation when page is hidden
      setTimeout(() => {
        this.animate();
      }, 1000 / 30);
    }
  }

  private cleanup(): void {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }

    // Clean up geometries and materials
    this.shapes.forEach(shape => {
      shape.geometry.dispose();
      if (shape.material instanceof THREE.Material) {
        shape.material.dispose();
      }
    });

    this.stars.forEach(stars => {
      stars.geometry.dispose();
      if (stars.material instanceof THREE.Material) {
        stars.material.dispose();
      }
    });

    this.renderer.dispose();
  }
}
