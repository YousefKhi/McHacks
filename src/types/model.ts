export interface GeneratedModel {
  vertices: number[];
  indices: number[];
  normals?: number[];
  colors?: number[];
  name?: string;
}

export interface GenerationRequest {
  prompt: string;
}

export interface GenerationResponse {
  model: GeneratedModel;
  prompt: string;
}
