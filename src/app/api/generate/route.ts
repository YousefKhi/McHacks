import { NextRequest, NextResponse } from "next/server";

const REPLICATE_API_TOKEN = process.env.REPLICATE_API_TOKEN!;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY!;

// Generate image using Gemini Imagen 3
async function generateImageWithGemini(prompt: string): Promise<string> {
  console.log("=== Generating image with Gemini Imagen 3 ===");
  console.log("Original prompt:", prompt);

  // Very strict prompt for single object generation
  const optimizedPrompt = `Create a photorealistic product photograph showing ONLY ONE single ${prompt}. 

CRITICAL REQUIREMENTS:
- EXACTLY ONE object, not multiple, not a pattern, not repeated
- Pure solid white (#FFFFFF) background with no gradients
- Object centered in frame
- Professional studio lighting
- Front-facing angle
- High detail and sharp focus
- No text, watermarks, or logos
- No other objects or elements in the scene
- Clean isolated product shot style`;

  console.log("Optimized prompt:", optimizedPrompt);

  // Try Imagen 3 with strict parameters
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-001:predict?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        instances: [{ prompt: optimizedPrompt }],
        parameters: {
          sampleCount: 1,
          aspectRatio: "1:1",
          safetyFilterLevel: "block_only_high",
          personGeneration: "allow_adult",
          negativePrompt: "multiple objects, pattern, repetition, collage, grid, tiled, duplicates, many, several, group, collection, busy background, gradient background, text, watermark, logo",
        },
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Gemini Imagen error:", errorText);
    console.log("=== Trying alternative Gemini model ===");
    
    // Try with gemini-2.0-flash-exp-image-generation
    return await generateImageWithGemini2(prompt);
  }

  const data = await response.json();
  console.log("Gemini response received");

  if (data.predictions?.[0]?.bytesBase64Encoded) {
    const base64Image = data.predictions[0].bytesBase64Encoded;
    console.log("Image generated successfully");
    return `data:image/png;base64,${base64Image}`;
  }

  // Try alternative model
  console.log("=== No image from Imagen 3, trying Gemini 2.0 ===");
  return await generateImageWithGemini2(prompt);
}

// Alternative: Gemini 2.0 Flash with image generation
async function generateImageWithGemini2(prompt: string): Promise<string> {
  console.log("=== Trying Gemini 2.0 Flash Image Generation ===");

  const optimizedPrompt = `Generate a single product photo of: ${prompt}

Requirements:
- Only ONE object
- Solid white background
- Centered composition
- Studio lighting
- No patterns or repetition`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: optimizedPrompt }]
        }],
        generationConfig: {
          responseModalities: ["image", "text"],
          responseMimeType: "image/png",
        },
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Gemini 2.0 error:", errorText);
    // Final fallback to SDXL
    return await generateImageWithSDXL(prompt);
  }

  const data = await response.json();
  console.log("Gemini 2.0 response:", JSON.stringify(data).substring(0, 500));

  // Extract image from response
  const parts = data.candidates?.[0]?.content?.parts;
  if (parts) {
    for (const part of parts) {
      if (part.inlineData?.mimeType?.startsWith('image/')) {
        console.log("Image generated with Gemini 2.0");
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
  }

  // Fallback to SDXL
  console.log("=== Falling back to SDXL ===");
  return await generateImageWithSDXL(prompt);
}

// Final fallback: SDXL on Replicate
async function generateImageWithSDXL(prompt: string): Promise<string> {
  console.log("=== Generating image with SDXL ===");

  const optimizedPrompt = `Professional product photography of a single ${prompt}, isolated on pure white background, studio lighting, centered, front view, high detail, sharp focus, commercial product shot, 8k`;

  const response = await fetch("https://api.replicate.com/v1/predictions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${REPLICATE_API_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      version: "39ed52f2a78e934b3ba6e2a89f5b1c712de7dfea535525255b1aa35c5565e08b",
      input: {
        prompt: optimizedPrompt,
        negative_prompt: "multiple objects, pattern, repetition, collage, grid, duplicates, many, group, busy background, gradient, text, watermark, blurry, low quality",
        width: 1024,
        height: 1024,
        num_outputs: 1,
        guidance_scale: 7.5,
        num_inference_steps: 50,
      },
    }),
  });

  const prediction = await response.json();
  
  if (prediction.error) {
    throw new Error(`SDXL error: ${prediction.error}`);
  }

  // Poll for completion
  let result = prediction;
  let attempts = 0;

  while ((result.status === "starting" || result.status === "processing") && attempts < 60) {
    console.log(`SDXL polling... ${result.status} (${attempts + 1}/60)`);
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const pollResponse = await fetch(`https://api.replicate.com/v1/predictions/${prediction.id}`, {
      headers: { "Authorization": `Bearer ${REPLICATE_API_TOKEN}` },
    });
    result = await pollResponse.json();
    attempts++;
  }

  if (result.status === "failed") {
    throw new Error("SDXL generation failed");
  }

  const imageUrl = Array.isArray(result.output) ? result.output[0] : result.output;
  console.log("SDXL generated image URL:", imageUrl);

  return imageUrl;
}

// Convert image to 3D using Trellis
async function convertToTrellisWith3D(imageInput: string): Promise<{ glbUrl: string; colorVideo?: string; normalVideo?: string }> {
  console.log("=== Converting to 3D with Trellis (High Accuracy) ===");

  const predictionResponse = await fetch("https://api.replicate.com/v1/predictions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${REPLICATE_API_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      version: "4876f2a8da1c544772dffa32e8889da4a1bab3a1f5c1937bfcfccb99ae347251",
      input: {
        images: [imageInput],
        seed: 0,
        randomize_seed: true,
        texture_size: 2048,
        mesh_simplify: 0.95,
        generate_color: true,
        generate_model: true,
        generate_normal: true,
        save_gaussian_ply: false,
        ss_sampling_steps: 50,
        slat_sampling_steps: 20,
        ss_guidance_strength: 10.0,
        slat_guidance_strength: 5.0,
        return_no_background: false,
      },
    }),
  });

  const prediction = await predictionResponse.json();
  console.log("Trellis Prediction ID:", prediction.id);

  if (prediction.error || prediction.detail) {
    throw new Error(prediction.error || prediction.detail);
  }

  // Poll for completion
  let result = prediction;
  let attempts = 0;
  const maxAttempts = 180;

  while ((result.status === "starting" || result.status === "processing") && attempts < maxAttempts) {
    console.log(`Trellis polling... ${result.status} (${attempts + 1}/${maxAttempts})`);
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    const pollResponse = await fetch(`https://api.replicate.com/v1/predictions/${prediction.id}`, {
      headers: { "Authorization": `Bearer ${REPLICATE_API_TOKEN}` },
    });
    result = await pollResponse.json();
    attempts++;
  }

  if (result.status === "failed") {
    throw new Error(result.error || "Trellis generation failed");
  }

  console.log("=== Trellis Complete ===");
  console.log("Output:", JSON.stringify(result.output, null, 2));

  return {
    glbUrl: result.output?.model_file,
    colorVideo: result.output?.color_video,
    normalVideo: result.output?.normal_video,
  };
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const imageFile = formData.get('image') as File | null;
    const textPrompt = formData.get('prompt') as string | null;
    const mode = formData.get('mode') as string || 'image';

    console.log("=== Request received ===");
    console.log("Mode:", mode);
    console.log("Has image:", !!imageFile);
    console.log("Text prompt:", textPrompt);

    let imageForTrellis: string;
    let generatedImageUrl: string | undefined;

    if (mode === 'text' && textPrompt) {
      // TEXT MODE: Generate image with Gemini, then convert to 3D
      console.log("=== TEXT TO 3D WORKFLOW ===");
      console.log("Step 1: Text → Image (Gemini Imagen 3)");
      
      imageForTrellis = await generateImageWithGemini(textPrompt);
      generatedImageUrl = imageForTrellis;
      
      console.log("Step 2: Image → 3D (Trellis)");
    } else if (imageFile) {
      // IMAGE MODE: Direct image to 3D conversion
      console.log("=== IMAGE TO 3D WORKFLOW ===");
      
      const arrayBuffer = await imageFile.arrayBuffer();
      const base64 = Buffer.from(arrayBuffer).toString('base64');
      imageForTrellis = `data:${imageFile.type};base64,${base64}`;
    } else {
      return NextResponse.json({ 
        error: "Either an image file or text prompt is required" 
      }, { status: 400 });
    }

    // Convert to 3D with Trellis
    const trellisResult = await convertToTrellisWith3D(imageForTrellis);

    if (!trellisResult.glbUrl) {
      throw new Error("No GLB model generated");
    }

    console.log("=== WORKFLOW COMPLETE ===");
    console.log("GLB URL:", trellisResult.glbUrl);

    return NextResponse.json({
      glbUrl: trellisResult.glbUrl,
      colorVideo: trellisResult.colorVideo,
      normalVideo: trellisResult.normalVideo,
      generatedImageUrl,
      prompt: textPrompt,
      success: true,
    });

  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({
      error: "Generation failed",
      details: String(error),
    }, { status: 500 });
  }
}
