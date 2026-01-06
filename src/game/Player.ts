import * as THREE from "three";

export class Player {
  private scene: THREE.Scene;
  private group: THREE.Group;
  private body: THREE.Mesh;
  private head: THREE.Mesh;
  private leftArm: THREE.Mesh;
  private rightArm: THREE.Mesh;
  private color: number;

  constructor(scene: THREE.Scene, color: number, position: THREE.Vector3) {
    this.scene = scene;
    this.color = color;
    this.group = new THREE.Group();

    const material = new THREE.MeshLambertMaterial({ color });

    // Body (capsule-like)
    const bodyGeometry = new THREE.CapsuleGeometry(0.4, 1, 8, 16);
    this.body = new THREE.Mesh(bodyGeometry, material);
    this.body.position.y = 1;
    this.body.castShadow = true;
    this.group.add(this.body);

    // Head
    const headGeometry = new THREE.SphereGeometry(0.3, 16, 16);
    this.head = new THREE.Mesh(headGeometry, material);
    this.head.position.y = 2;
    this.head.castShadow = true;
    this.group.add(this.head);

    // Left Arm
    const armGeometry = new THREE.CapsuleGeometry(0.12, 0.6, 4, 8);
    this.leftArm = new THREE.Mesh(armGeometry, material);
    this.leftArm.position.set(-0.55, 1.3, 0);
    this.leftArm.rotation.z = Math.PI / 6;
    this.leftArm.castShadow = true;
    this.group.add(this.leftArm);

    // Right Arm
    this.rightArm = new THREE.Mesh(armGeometry, material);
    this.rightArm.position.set(0.55, 1.3, 0);
    this.rightArm.rotation.z = -Math.PI / 6;
    this.rightArm.castShadow = true;
    this.group.add(this.rightArm);

    // Legs
    const legGeometry = new THREE.CapsuleGeometry(0.15, 0.5, 4, 8);
    const leftLeg = new THREE.Mesh(legGeometry, material);
    leftLeg.position.set(-0.2, 0.3, 0);
    leftLeg.castShadow = true;
    this.group.add(leftLeg);

    const rightLeg = new THREE.Mesh(legGeometry, material);
    rightLeg.position.set(0.2, 0.3, 0);
    rightLeg.castShadow = true;
    this.group.add(rightLeg);

    // Position the group
    this.group.position.copy(position);

    this.scene.add(this.group);
  }

  public getPosition(): THREE.Vector3 {
    return this.group.position.clone();
  }

  public setPosition(position: THREE.Vector3): void {
    this.group.position.copy(position);
  }

  public throwAnimation(): void {
    // Simple throw animation - arm moves forward
    const originalRotation = this.rightArm.rotation.z;

    // Wind up
    this.rightArm.rotation.z = -Math.PI / 2;
    this.rightArm.rotation.x = -Math.PI / 4;

    setTimeout(() => {
      // Release
      this.rightArm.rotation.z = Math.PI / 4;
      this.rightArm.rotation.x = Math.PI / 6;

      setTimeout(() => {
        // Return to normal
        this.rightArm.rotation.z = originalRotation;
        this.rightArm.rotation.x = 0;
      }, 200);
    }, 100);
  }

  public catchAnimation(): void {
    // Jump animation
    const originalY = this.group.position.y;

    // Jump up
    const jumpUp = () => {
      this.group.position.y = originalY + 0.5;
      this.leftArm.rotation.z = Math.PI / 2;
      this.rightArm.rotation.z = -Math.PI / 2;

      setTimeout(() => {
        this.group.position.y = originalY;
        this.leftArm.rotation.z = Math.PI / 6;
        this.rightArm.rotation.z = -Math.PI / 6;
      }, 200);
    };

    jumpUp();
  }

  public remove(): void {
    this.scene.remove(this.group);

    // Dispose geometries and materials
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
