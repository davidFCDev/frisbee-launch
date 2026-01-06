import * as THREE from "three";

export class Frisbee {
  private scene: THREE.Scene;
  private mesh: THREE.Mesh;
  private trail: THREE.Points;
  private trailPositions: THREE.Vector3[] = [];
  private maxTrailLength = 30;

  private flying = false;
  private visible = false;
  private velocity = new THREE.Vector3();
  private targetPosition = new THREE.Vector3();
  private startPosition = new THREE.Vector3();
  private curveAmount = 0;
  private power = 0;
  private flightTime = 0;
  private flightDuration = 1;
  private onComplete: (() => void) | null = null;

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    // Create frisbee disc
    const geometry = new THREE.CylinderGeometry(0.4, 0.35, 0.08, 32);
    const material = new THREE.MeshLambertMaterial({
      color: 0xf39c12,
      emissive: 0xf39c12,
      emissiveIntensity: 0.2,
    });

    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.rotation.x = Math.PI / 2;
    this.mesh.castShadow = true;
    this.mesh.visible = false;

    scene.add(this.mesh);

    // Create trail
    const trailGeometry = new THREE.BufferGeometry();
    const trailMaterial = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.1,
      transparent: true,
      opacity: 0.6,
    });

    this.trail = new THREE.Points(trailGeometry, trailMaterial);
    scene.add(this.trail);
  }

  public launch(
    target: THREE.Vector3,
    power: number,
    curve: number,
    onComplete: () => void
  ): void {
    this.startPosition.copy(this.mesh.position);
    this.targetPosition.copy(target);
    this.targetPosition.y = target.y + 1.5; // Catch height
    this.power = power;
    this.curveAmount = curve;
    this.flightTime = 0;
    this.flightDuration = 1.2 - power * 0.4; // Faster with more power
    this.flying = true;
    this.onComplete = onComplete;
    this.trailPositions = [];
  }

  public update(delta: number): void {
    if (!this.flying) return;

    this.flightTime += delta;
    const t = Math.min(this.flightTime / this.flightDuration, 1);

    // Calculate position along curved path
    const startPos = this.startPosition;
    const endPos = this.targetPosition;

    // Horizontal curve (sin wave for left/right) - arco horizontal
    const curveOffset = Math.sin(t * Math.PI) * this.curveAmount * 5;

    // NO vertical arc - el frisbee se mantiene a altura constante
    const flyHeight = 1.5; // Altura constante de vuelo

    // Linear interpolation with horizontal curve applied
    const x = THREE.MathUtils.lerp(startPos.x, endPos.x, t) + curveOffset;
    const y = flyHeight; // Altura fija, sin arco vertical
    const z = THREE.MathUtils.lerp(startPos.z, endPos.z, t);

    this.mesh.position.set(x, y, z);

    // Frisbee siempre horizontal, girando sobre su eje vertical (Y)
    // Rotación base: disco plano (X = PI/2 para que el cilindro sea horizontal)
    this.mesh.rotation.x = Math.PI / 2;

    // Giro constante horizontal (spin del frisbee)
    this.mesh.rotation.z += delta * 20;

    // Inclinación sutil basada en la curva (roll)
    // Cuando curva a la derecha, se inclina ligeramente a la derecha y viceversa
    const tiltAmount = this.curveAmount * 0.4 * Math.sin(t * Math.PI);
    this.mesh.rotation.y = tiltAmount;

    // Update trail
    this.updateTrail();

    // Check if complete
    if (t >= 1) {
      this.flying = false;
      if (this.onComplete) {
        this.onComplete();
      }
    }
  }

  private updateTrail(): void {
    this.trailPositions.push(this.mesh.position.clone());

    if (this.trailPositions.length > this.maxTrailLength) {
      this.trailPositions.shift();
    }

    const positions = new Float32Array(this.trailPositions.length * 3);
    for (let i = 0; i < this.trailPositions.length; i++) {
      positions[i * 3] = this.trailPositions[i].x;
      positions[i * 3 + 1] = this.trailPositions[i].y;
      positions[i * 3 + 2] = this.trailPositions[i].z;
    }

    this.trail.geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(positions, 3)
    );
  }

  public stop(): void {
    this.flying = false;
  }

  public reset(): void {
    this.flying = false;
    this.velocity.set(0, 0, 0);
    this.trailPositions = [];
    this.trail.geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(0), 3)
    );
  }

  public show(): void {
    this.mesh.visible = true;
    this.visible = true;
  }

  public hide(): void {
    this.mesh.visible = false;
    this.visible = false;
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public isFlying(): boolean {
    return this.flying;
  }

  public getPosition(): THREE.Vector3 {
    return this.mesh.position.clone();
  }

  public setPosition(x: number, y: number, z: number): void {
    this.mesh.position.set(x, y, z);
  }
}
