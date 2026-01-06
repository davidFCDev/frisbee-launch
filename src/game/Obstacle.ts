import * as THREE from "three";

export class Obstacle {
  private scene: THREE.Scene;
  private group: THREE.Group;
  private speed: number;
  private direction: number;
  private boundaryX = 6;
  private collisionRadius = 0.6;

  constructor(
    scene: THREE.Scene,
    position: THREE.Vector3,
    speed: number,
    direction: number
  ) {
    this.scene = scene;
    this.speed = speed;
    this.direction = direction;
    this.group = new THREE.Group();

    // Red opponent player
    const material = new THREE.MeshLambertMaterial({ color: 0xe74c3c });

    // Body
    const bodyGeometry = new THREE.CapsuleGeometry(0.35, 0.9, 8, 16);
    const body = new THREE.Mesh(bodyGeometry, material);
    body.position.y = 0.9;
    body.castShadow = true;
    this.group.add(body);

    // Head
    const headGeometry = new THREE.SphereGeometry(0.25, 16, 16);
    const head = new THREE.Mesh(headGeometry, material);
    head.position.y = 1.8;
    head.castShadow = true;
    this.group.add(head);

    // Arms spread out (blocking stance)
    const armGeometry = new THREE.CapsuleGeometry(0.1, 0.5, 4, 8);

    const leftArm = new THREE.Mesh(armGeometry, material);
    leftArm.position.set(-0.5, 1.2, 0);
    leftArm.rotation.z = Math.PI / 3;
    leftArm.castShadow = true;
    this.group.add(leftArm);

    const rightArm = new THREE.Mesh(armGeometry, material);
    rightArm.position.set(0.5, 1.2, 0);
    rightArm.rotation.z = -Math.PI / 3;
    rightArm.castShadow = true;
    this.group.add(rightArm);

    // Legs
    const legGeometry = new THREE.CapsuleGeometry(0.12, 0.4, 4, 8);

    const leftLeg = new THREE.Mesh(legGeometry, material);
    leftLeg.position.set(-0.18, 0.25, 0);
    leftLeg.castShadow = true;
    this.group.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeometry, material);
    rightLeg.position.set(0.18, 0.25, 0);
    rightLeg.castShadow = true;
    this.group.add(rightLeg);

    this.group.position.copy(position);

    // Face the direction of movement
    this.group.rotation.y = direction > 0 ? -Math.PI / 2 : Math.PI / 2;

    this.scene.add(this.group);
  }

  public update(delta: number): void {
    // Move side to side
    this.group.position.x += this.speed * this.direction * delta;

    // Bounce off boundaries
    if (this.group.position.x > this.boundaryX) {
      this.group.position.x = this.boundaryX;
      this.direction = -1;
      this.group.rotation.y = Math.PI / 2;
    } else if (this.group.position.x < -this.boundaryX) {
      this.group.position.x = -this.boundaryX;
      this.direction = 1;
      this.group.rotation.y = -Math.PI / 2;
    }

    // Bobbing animation
    this.group.position.y = Math.sin(Date.now() * 0.005) * 0.1;
  }

  public checkCollision(point: THREE.Vector3): boolean {
    const obstaclePos = this.group.position;

    // Check if point is within collision cylinder
    const dx = point.x - obstaclePos.x;
    const dz = point.z - obstaclePos.z;
    const horizontalDist = Math.sqrt(dx * dx + dz * dz);

    // Check if within horizontal radius and vertical range
    const withinRadius = horizontalDist < this.collisionRadius;
    const withinHeight = point.y > 0 && point.y < 2.2;

    return withinRadius && withinHeight;
  }

  public getPosition(): THREE.Vector3 {
    return this.group.position.clone();
  }

  public remove(): void {
    this.scene.remove(this.group);

    this.group.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        if (child.material instanceof THREE.Material) {
          child.material.dispose();
        }
      }
    });
  }
}
