import { GeneratedModel } from "@/types/model";

/**
 * Collection of primitive geometry generators for 3D model creation
 */

// Create a box/cube
export function createBox(width: number = 1, height: number = 1, depth: number = 1): GeneratedModel {
  const w = width / 2;
  const h = height / 2;
  const d = depth / 2;

  const vertices = [
    // Front face
    -w, -h, d, w, -h, d, w, h, d, -w, h, d,
    // Back face
    -w, -h, -d, -w, h, -d, w, h, -d, w, -h, -d,
    // Top face
    -w, h, -d, -w, h, d, w, h, d, w, h, -d,
    // Bottom face
    -w, -h, -d, w, -h, -d, w, -h, d, -w, -h, d,
    // Right face
    w, -h, -d, w, h, -d, w, h, d, w, -h, d,
    // Left face
    -w, -h, -d, -w, -h, d, -w, h, d, -w, h, -d,
  ];

  const indices = [
    0, 1, 2, 0, 2, 3,       // front
    4, 5, 6, 4, 6, 7,       // back
    8, 9, 10, 8, 10, 11,    // top
    12, 13, 14, 12, 14, 15, // bottom
    16, 17, 18, 16, 18, 19, // right
    20, 21, 22, 20, 22, 23, // left
  ];

  return { vertices, indices, name: "Box" };
}

// Create a sphere
export function createSphere(radius: number = 1, segments: number = 32): GeneratedModel {
  const vertices: number[] = [];
  const indices: number[] = [];

  for (let lat = 0; lat <= segments; lat++) {
    const theta = (lat * Math.PI) / segments;
    const sinTheta = Math.sin(theta);
    const cosTheta = Math.cos(theta);

    for (let lon = 0; lon <= segments; lon++) {
      const phi = (lon * 2 * Math.PI) / segments;
      const sinPhi = Math.sin(phi);
      const cosPhi = Math.cos(phi);

      const x = cosPhi * sinTheta * radius;
      const y = cosTheta * radius;
      const z = sinPhi * sinTheta * radius;

      vertices.push(x, y, z);
    }
  }

  for (let lat = 0; lat < segments; lat++) {
    for (let lon = 0; lon < segments; lon++) {
      const first = lat * (segments + 1) + lon;
      const second = first + segments + 1;

      indices.push(first, second, first + 1);
      indices.push(second, second + 1, first + 1);
    }
  }

  return { vertices, indices, name: "Sphere" };
}

// Create a cylinder
export function createCylinder(
  radiusTop: number = 1,
  radiusBottom: number = 1,
  height: number = 2,
  segments: number = 32
): GeneratedModel {
  const vertices: number[] = [];
  const indices: number[] = [];
  const halfHeight = height / 2;

  // Create side vertices
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);

    // Top vertex
    vertices.push(cos * radiusTop, halfHeight, sin * radiusTop);
    // Bottom vertex
    vertices.push(cos * radiusBottom, -halfHeight, sin * radiusBottom);
  }

  // Side faces
  for (let i = 0; i < segments; i++) {
    const topLeft = i * 2;
    const topRight = (i + 1) * 2;
    const bottomLeft = i * 2 + 1;
    const bottomRight = (i + 1) * 2 + 1;

    indices.push(topLeft, bottomLeft, topRight);
    indices.push(bottomLeft, bottomRight, topRight);
  }

  // Top cap
  const topCenterIndex = vertices.length / 3;
  vertices.push(0, halfHeight, 0);
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    vertices.push(Math.cos(angle) * radiusTop, halfHeight, Math.sin(angle) * radiusTop);
  }
  for (let i = 0; i < segments; i++) {
    indices.push(topCenterIndex, topCenterIndex + i + 1, topCenterIndex + i + 2);
  }

  // Bottom cap
  const bottomCenterIndex = vertices.length / 3;
  vertices.push(0, -halfHeight, 0);
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    vertices.push(Math.cos(angle) * radiusBottom, -halfHeight, Math.sin(angle) * radiusBottom);
  }
  for (let i = 0; i < segments; i++) {
    indices.push(bottomCenterIndex, bottomCenterIndex + i + 2, bottomCenterIndex + i + 1);
  }

  return { vertices, indices, name: "Cylinder" };
}

// Create a cone
export function createCone(radius: number = 1, height: number = 2, segments: number = 32): GeneratedModel {
  return createCylinder(0, radius, height, segments);
}

// Create a torus
export function createTorus(
  radius: number = 1,
  tube: number = 0.4,
  radialSegments: number = 16,
  tubularSegments: number = 32
): GeneratedModel {
  const vertices: number[] = [];
  const indices: number[] = [];

  for (let j = 0; j <= radialSegments; j++) {
    for (let i = 0; i <= tubularSegments; i++) {
      const u = (i / tubularSegments) * Math.PI * 2;
      const v = (j / radialSegments) * Math.PI * 2;

      const x = (radius + tube * Math.cos(v)) * Math.cos(u);
      const y = tube * Math.sin(v);
      const z = (radius + tube * Math.cos(v)) * Math.sin(u);

      vertices.push(x, y, z);
    }
  }

  for (let j = 1; j <= radialSegments; j++) {
    for (let i = 1; i <= tubularSegments; i++) {
      const a = (tubularSegments + 1) * j + i - 1;
      const b = (tubularSegments + 1) * (j - 1) + i - 1;
      const c = (tubularSegments + 1) * (j - 1) + i;
      const d = (tubularSegments + 1) * j + i;

      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  return { vertices, indices, name: "Torus" };
}

// Create a gear
export function createGear(
  outerRadius: number = 1,
  innerRadius: number = 0.3,
  teeth: number = 8,
  toothHeight: number = 0.2,
  thickness: number = 0.3
): GeneratedModel {
  const vertices: number[] = [];
  const indices: number[] = [];
  const halfThickness = thickness / 2;
  
  const teethRadius = outerRadius + toothHeight;
  const segments = teeth * 4; // 4 vertices per tooth cycle

  // Create top and bottom circles with teeth
  for (let face = 0; face < 2; face++) {
    const y = face === 0 ? halfThickness : -halfThickness;
    const baseIndex = vertices.length / 3;

    // Center point
    vertices.push(0, y, 0);

    // Inner circle points
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      vertices.push(Math.cos(angle) * innerRadius, y, Math.sin(angle) * innerRadius);
    }

    // Outer circle with teeth
    const outerBaseIndex = vertices.length / 3;
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      const toothPhase = (i % 4);
      const r = toothPhase === 1 || toothPhase === 2 ? teethRadius : outerRadius;
      vertices.push(Math.cos(angle) * r, y, Math.sin(angle) * r);
    }

    // Inner circle faces (connect to center)
    for (let i = 0; i < segments; i++) {
      if (face === 0) {
        indices.push(baseIndex, baseIndex + i + 1, baseIndex + i + 2);
      } else {
        indices.push(baseIndex, baseIndex + i + 2, baseIndex + i + 1);
      }
    }

    // Ring between inner and outer
    for (let i = 0; i < segments; i++) {
      const innerCurrent = baseIndex + 1 + i;
      const innerNext = baseIndex + 1 + ((i + 1) % (segments + 1));
      const outerCurrent = outerBaseIndex + i;
      const outerNext = outerBaseIndex + ((i + 1) % (segments + 1));

      if (face === 0) {
        indices.push(innerCurrent, outerCurrent, innerNext);
        indices.push(outerCurrent, outerNext, innerNext);
      } else {
        indices.push(innerCurrent, innerNext, outerCurrent);
        indices.push(outerCurrent, innerNext, outerNext);
      }
    }
  }

  // Side walls for teeth (outer edge)
  const topOuterBase = 1 + segments + 1;
  const bottomBase = (vertices.length / 3) / 2;
  const bottomOuterBase = bottomBase + 1 + segments + 1;

  for (let i = 0; i < segments; i++) {
    const topCurrent = topOuterBase + i;
    const topNext = topOuterBase + ((i + 1) % (segments + 1));
    const bottomCurrent = bottomOuterBase + i;
    const bottomNext = bottomOuterBase + ((i + 1) % (segments + 1));

    indices.push(topCurrent, bottomCurrent, topNext);
    indices.push(bottomCurrent, bottomNext, topNext);
  }

  // Inner cylinder walls
  for (let i = 0; i < segments; i++) {
    const topCurrent = 1 + i;
    const topNext = 1 + ((i + 1) % (segments + 1));
    const bottomCurrent = bottomBase + 1 + i;
    const bottomNext = bottomBase + 1 + ((i + 1) % (segments + 1));

    indices.push(topCurrent, topNext, bottomCurrent);
    indices.push(bottomCurrent, topNext, bottomNext);
  }

  return { vertices, indices, name: "Gear" };
}

// Create a pyramid
export function createPyramid(base: number = 1, height: number = 1.5): GeneratedModel {
  const halfBase = base / 2;

  const vertices = [
    // Base (square)
    -halfBase, 0, -halfBase,
    halfBase, 0, -halfBase,
    halfBase, 0, halfBase,
    -halfBase, 0, halfBase,
    // Apex
    0, height, 0,
  ];

  const indices = [
    // Base
    0, 2, 1,
    0, 3, 2,
    // Front
    0, 1, 4,
    // Right
    1, 2, 4,
    // Back
    2, 3, 4,
    // Left
    3, 0, 4,
  ];

  return { vertices, indices, name: "Pyramid" };
}

// Create a house shape
export function createHouse(width: number = 2, height: number = 1.5, depth: number = 2, roofHeight: number = 1): GeneratedModel {
  const w = width / 2;
  const d = depth / 2;

  const vertices = [
    // Base box vertices (0-7)
    -w, 0, -d,      // 0: front-left-bottom
    w, 0, -d,       // 1: front-right-bottom
    w, 0, d,        // 2: back-right-bottom
    -w, 0, d,       // 3: back-left-bottom
    -w, height, -d, // 4: front-left-top
    w, height, -d,  // 5: front-right-top
    w, height, d,   // 6: back-right-top
    -w, height, d,  // 7: back-left-top
    // Roof apex (8-9)
    0, height + roofHeight, -d, // 8: front roof apex
    0, height + roofHeight, d,  // 9: back roof apex
  ];

  const indices = [
    // Floor
    0, 2, 1, 0, 3, 2,
    // Front wall
    0, 1, 5, 0, 5, 4,
    // Back wall
    2, 3, 7, 2, 7, 6,
    // Left wall
    3, 0, 4, 3, 4, 7,
    // Right wall
    1, 2, 6, 1, 6, 5,
    // Front roof triangle
    4, 5, 8,
    // Back roof triangle
    6, 7, 9,
    // Left roof slope
    4, 8, 9, 4, 9, 7,
    // Right roof slope
    5, 6, 9, 5, 9, 8,
  ];

  return { vertices, indices, name: "House" };
}

// Create a vase/pot shape using lathe-like construction
export function createVase(
  height: number = 2,
  baseRadius: number = 0.3,
  middleRadius: number = 0.6,
  topRadius: number = 0.4,
  segments: number = 24
): GeneratedModel {
  const vertices: number[] = [];
  const indices: number[] = [];
  
  // Profile points (y, radius)
  const profile = [
    [0, baseRadius],
    [height * 0.1, baseRadius * 1.2],
    [height * 0.3, middleRadius],
    [height * 0.5, middleRadius * 1.1],
    [height * 0.7, middleRadius * 0.9],
    [height * 0.85, topRadius * 0.8],
    [height * 0.95, topRadius],
    [height, topRadius * 0.95],
  ];

  // Generate vertices
  for (let i = 0; i < profile.length; i++) {
    const [y, r] = profile[i];
    for (let j = 0; j <= segments; j++) {
      const angle = (j / segments) * Math.PI * 2;
      vertices.push(Math.cos(angle) * r, y, Math.sin(angle) * r);
    }
  }

  // Generate indices for the surface
  for (let i = 0; i < profile.length - 1; i++) {
    for (let j = 0; j < segments; j++) {
      const a = i * (segments + 1) + j;
      const b = a + 1;
      const c = a + segments + 1;
      const d = c + 1;

      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  // Bottom cap
  const bottomCenter = vertices.length / 3;
  vertices.push(0, 0, 0);
  for (let j = 0; j < segments; j++) {
    indices.push(bottomCenter, j + 1, j);
  }

  return { vertices, indices, name: "Vase" };
}

// Create a star shape (extruded)
export function createStar(
  outerRadius: number = 1,
  innerRadius: number = 0.5,
  points: number = 5,
  thickness: number = 0.3
): GeneratedModel {
  const vertices: number[] = [];
  const indices: number[] = [];
  const halfThickness = thickness / 2;

  // Generate star profile
  const totalPoints = points * 2;
  
  for (let face = 0; face < 2; face++) {
    const y = face === 0 ? halfThickness : -halfThickness;
    const baseIndex = vertices.length / 3;

    // Center
    vertices.push(0, y, 0);

    // Star points
    for (let i = 0; i <= totalPoints; i++) {
      const angle = (i / totalPoints) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? outerRadius : innerRadius;
      vertices.push(Math.cos(angle) * r, y, Math.sin(angle) * r);
    }

    // Create triangles to center
    for (let i = 0; i < totalPoints; i++) {
      if (face === 0) {
        indices.push(baseIndex, baseIndex + i + 1, baseIndex + i + 2);
      } else {
        indices.push(baseIndex, baseIndex + i + 2, baseIndex + i + 1);
      }
    }
  }

  // Side walls
  const bottomBase = (vertices.length / 3) / 2;
  for (let i = 0; i < totalPoints; i++) {
    const topCurrent = 1 + i;
    const topNext = 1 + ((i + 1) % (totalPoints + 1));
    const bottomCurrent = bottomBase + 1 + i;
    const bottomNext = bottomBase + 1 + ((i + 1) % (totalPoints + 1));

    indices.push(topCurrent, bottomCurrent, topNext);
    indices.push(bottomCurrent, bottomNext, topNext);
  }

  return { vertices, indices, name: "Star" };
}
