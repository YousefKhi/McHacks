import { GeneratedModel } from "@/types/model";

/**
 * Exports a GeneratedModel to STL format and triggers download
 */
export function exportToSTL(model: GeneratedModel, filename: string = "model.stl"): void {
  const stlContent = generateSTLContent(model);
  downloadFile(stlContent, filename, "application/octet-stream");
}

/**
 * Generates binary STL content from a model
 */
function generateSTLContent(model: GeneratedModel): ArrayBuffer {
  const { vertices, indices } = model;
  
  // Calculate number of triangles
  const numTriangles = indices.length / 3;
  
  // STL binary format:
  // 80 bytes header
  // 4 bytes (uint32) number of triangles
  // For each triangle:
  //   12 bytes (3 x float32) normal vector
  //   36 bytes (3 x 3 x float32) vertices
  //   2 bytes (uint16) attribute byte count
  
  const bufferSize = 80 + 4 + numTriangles * 50;
  const buffer = new ArrayBuffer(bufferSize);
  const dataView = new DataView(buffer);
  
  // Write header (80 bytes)
  const header = "ForgeAI Generated STL - https://forgeai.dev";
  for (let i = 0; i < 80; i++) {
    dataView.setUint8(i, i < header.length ? header.charCodeAt(i) : 0);
  }
  
  // Write number of triangles
  dataView.setUint32(80, numTriangles, true);
  
  let offset = 84;
  
  for (let i = 0; i < indices.length; i += 3) {
    // Get vertex indices
    const i0 = indices[i];
    const i1 = indices[i + 1];
    const i2 = indices[i + 2];
    
    // Get vertices
    const v0 = [vertices[i0 * 3], vertices[i0 * 3 + 1], vertices[i0 * 3 + 2]];
    const v1 = [vertices[i1 * 3], vertices[i1 * 3 + 1], vertices[i1 * 3 + 2]];
    const v2 = [vertices[i2 * 3], vertices[i2 * 3 + 1], vertices[i2 * 3 + 2]];
    
    // Calculate normal
    const edge1 = [v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]];
    const edge2 = [v2[0] - v0[0], v2[1] - v0[1], v2[2] - v0[2]];
    
    const normal = [
      edge1[1] * edge2[2] - edge1[2] * edge2[1],
      edge1[2] * edge2[0] - edge1[0] * edge2[2],
      edge1[0] * edge2[1] - edge1[1] * edge2[0],
    ];
    
    // Normalize
    const length = Math.sqrt(normal[0] ** 2 + normal[1] ** 2 + normal[2] ** 2);
    if (length > 0) {
      normal[0] /= length;
      normal[1] /= length;
      normal[2] /= length;
    }
    
    // Write normal
    dataView.setFloat32(offset, normal[0], true);
    dataView.setFloat32(offset + 4, normal[1], true);
    dataView.setFloat32(offset + 8, normal[2], true);
    offset += 12;
    
    // Write vertices
    dataView.setFloat32(offset, v0[0], true);
    dataView.setFloat32(offset + 4, v0[1], true);
    dataView.setFloat32(offset + 8, v0[2], true);
    offset += 12;
    
    dataView.setFloat32(offset, v1[0], true);
    dataView.setFloat32(offset + 4, v1[1], true);
    dataView.setFloat32(offset + 8, v1[2], true);
    offset += 12;
    
    dataView.setFloat32(offset, v2[0], true);
    dataView.setFloat32(offset + 4, v2[1], true);
    dataView.setFloat32(offset + 8, v2[2], true);
    offset += 12;
    
    // Attribute byte count (unused, set to 0)
    dataView.setUint16(offset, 0, true);
    offset += 2;
  }
  
  return buffer;
}

/**
 * Triggers a file download in the browser
 */
function downloadFile(content: ArrayBuffer, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  
  document.body.appendChild(link);
  link.click();
  
  // Cleanup
  setTimeout(() => {
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, 100);
}

/**
 * Generate ASCII STL format (alternative, larger file size)
 */
export function exportToASCIISTL(model: GeneratedModel, filename: string = "model.stl"): void {
  const { vertices, indices } = model;
  
  let stl = "solid ForgeAI_Model\n";
  
  for (let i = 0; i < indices.length; i += 3) {
    const i0 = indices[i];
    const i1 = indices[i + 1];
    const i2 = indices[i + 2];
    
    const v0 = [vertices[i0 * 3], vertices[i0 * 3 + 1], vertices[i0 * 3 + 2]];
    const v1 = [vertices[i1 * 3], vertices[i1 * 3 + 1], vertices[i1 * 3 + 2]];
    const v2 = [vertices[i2 * 3], vertices[i2 * 3 + 1], vertices[i2 * 3 + 2]];
    
    // Calculate normal
    const edge1 = [v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]];
    const edge2 = [v2[0] - v0[0], v2[1] - v0[1], v2[2] - v0[2]];
    
    const normal = [
      edge1[1] * edge2[2] - edge1[2] * edge2[1],
      edge1[2] * edge2[0] - edge1[0] * edge2[2],
      edge1[0] * edge2[1] - edge1[1] * edge2[0],
    ];
    
    const length = Math.sqrt(normal[0] ** 2 + normal[1] ** 2 + normal[2] ** 2);
    if (length > 0) {
      normal[0] /= length;
      normal[1] /= length;
      normal[2] /= length;
    }
    
    stl += `  facet normal ${normal[0]} ${normal[1]} ${normal[2]}\n`;
    stl += `    outer loop\n`;
    stl += `      vertex ${v0[0]} ${v0[1]} ${v0[2]}\n`;
    stl += `      vertex ${v1[0]} ${v1[1]} ${v1[2]}\n`;
    stl += `      vertex ${v2[0]} ${v2[1]} ${v2[2]}\n`;
    stl += `    endloop\n`;
    stl += `  endfacet\n`;
  }
  
  stl += "endsolid ForgeAI_Model\n";
  
  const blob = new Blob([stl], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
