"use client";

import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send,
  Download,
  RotateCcw,
  Cpu,
  Loader2,
  Sparkles,
  Box,
  Eye,
  EyeOff,
  Grid3X3,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Home,
  ChevronRight,
  History,
  Upload,
  Image as ImageIcon,
  X,
  Sun,
  Lightbulb,
} from "lucide-react";
import type { LightingSettings } from "@/components/ThreeViewer";
import dynamic from "next/dynamic";

const ThreeViewer = dynamic(() => import("@/components/ThreeViewer"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-[#0a0a0f]">
      <div className="spinner" />
    </div>
  ),
});

export default function WorkspaceClient() {
  const [prompt, setPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [modelUrl, setModelUrl] = useState<string | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [showGrid, setShowGrid] = useState(true);
  const [showWireframe, setShowWireframe] = useState(false);
  const [history, setHistory] = useState<{ prompt: string; timestamp: Date }[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [status, setStatus] = useState<string>("");
  const [mode, setMode] = useState<"text" | "image">("image");
  const [showLighting, setShowLighting] = useState(false);
  const [lighting, setLighting] = useState<LightingSettings>({
    ambientIntensity: 0.6,
    directionalIntensity: 1.0,
    pointLightIntensity: 0.5,
    lightColor: "#ffffff",
    environmentPreset: "studio",
    showEnvironment: true,
  });
  const viewerRef = useRef<{ resetCamera: () => void; zoomIn: () => void; zoomOut: () => void } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        setUploadedImage(base64);
        setPreviewImage(base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearImage = () => {
    setUploadedImage(null);
    setUploadedFile(null);
    setPreviewImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleGenerate = useCallback(async () => {
    if (mode === "image" && !uploadedFile) {
      setStatus("Please upload an image first");
      return;
    }
    if (mode === "text" && !prompt.trim()) {
      setStatus("Please enter a prompt");
      return;
    }
    if (isGenerating) return;

    setIsGenerating(true);
    setModelUrl(null);
    
    // Different status messages based on mode
    if (mode === "text") {
      setStatus("Step 1/2: Generating image from text (Gemini)...");
    } else {
      setStatus("Converting to 3D... (this takes 30-60 seconds)");
    }
    
    try {
      const formData = new FormData();
      formData.append('mode', mode);
      
      if (mode === "image" && uploadedFile) {
        formData.append('image', uploadedFile);
      } else if (mode === "text") {
        formData.append('prompt', prompt);
      }

      const response = await fetch("/api/generate", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();
      console.log("API Response:", data);

      if (!response.ok) {
        throw new Error(data.details || "Generation failed");
      }

      // Show generated image preview if in text mode
      if (data.generatedImageUrl && mode === "text") {
        setPreviewImage(data.generatedImageUrl);
        setStatus("Step 2/2: Converting image to 3D (Trellis)...");
      }

      // Check for GLB URL in response
      const glbUrl = data.glbUrl;
      
      if (glbUrl && typeof glbUrl === 'string' && glbUrl.includes('http')) {
        console.log("Found GLB URL:", glbUrl);
        setModelUrl(glbUrl);
        const historyPrompt = mode === "text" ? prompt : "Image upload";
        setHistory((prev) => [{ prompt: historyPrompt, timestamp: new Date() }, ...prev.slice(0, 9)]);
        setStatus("✓ 3D model ready!");
      } else {
        console.log("No GLB URL found:", data);
        setStatus("Processing complete. Check console for details.");
      }
    } catch (error) {
      console.error("Generation error:", error);
      setStatus(`Error: ${error instanceof Error ? error.message : "Failed"}`);
    } finally {
      setIsGenerating(false);
    }
  }, [uploadedFile, isGenerating, mode, prompt]);

  const handleDownload = useCallback(() => {
    if (!modelUrl) return;
    window.open(modelUrl, "_blank");
  }, [modelUrl]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleGenerate();
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0f] flex flex-col">
      {/* Header */}
      <header className="h-14 border-b border-[#27272a] flex items-center justify-between px-4 bg-[#12121a]/50 backdrop-blur-sm">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#00d4ff] to-[#8b5cf6] flex items-center justify-center">
              <Cpu className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold" style={{ fontFamily: "Space Grotesk, sans-serif" }}>
              ForgeAI
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-[#a1a1aa]" />
          <span className="text-[#a1a1aa] text-sm">Image to 3D (Trellis AI)</span>
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 flex">
        {/* Sidebar */}
        <aside className="w-72 border-r border-[#27272a] bg-[#12121a]/30 flex flex-col">
          {/* Mode Toggle */}
          <div className="p-4 border-b border-[#27272a]">
            <h3 className="text-xs font-semibold text-[#a1a1aa] uppercase tracking-wider mb-3">
              Input Mode
            </h3>
            <div className="flex gap-2">
              <button
                onClick={() => setMode("image")}
                className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                  mode === "image" 
                    ? "bg-[#00d4ff]/20 text-[#00d4ff] border border-[#00d4ff]/50" 
                    : "hover:bg-[#27272a] border border-transparent"
                }`}
              >
                <ImageIcon className="w-4 h-4" />
                Image
              </button>
              <button
                onClick={() => setMode("text")}
                className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                  mode === "text" 
                    ? "bg-[#8b5cf6]/20 text-[#8b5cf6] border border-[#8b5cf6]/50" 
                    : "hover:bg-[#27272a] border border-transparent"
                }`}
              >
                <Sparkles className="w-4 h-4" />
                Text
              </button>
            </div>
          </div>

          {/* Text Input Section */}
          {mode === "text" && (
            <div className="p-4 border-b border-[#27272a]">
              <h3 className="text-xs font-semibold text-[#a1a1aa] uppercase tracking-wider mb-3">
                Text Prompt
              </h3>
              
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe a single object... (e.g., 'red sports car', 'cute robot', 'golden trophy', 'wooden chair')"
                className="w-full h-24 bg-[#18181b] border border-[#27272a] rounded-lg p-3 text-sm text-white placeholder-[#71717a] resize-none focus:outline-none focus:border-[#8b5cf6] transition-colors"
              />

              <button
                onClick={handleGenerate}
                disabled={!prompt.trim() || isGenerating}
                className="w-full mt-3 bg-gradient-to-r from-[#8b5cf6] to-[#a855f7] hover:from-[#7c3aed] hover:to-[#9333ea] py-3 text-sm rounded-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-all"
              >
                {isGenerating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                {isGenerating ? "Generating..." : "Generate 3D Model"}
              </button>

              <p className="text-xs text-[#71717a] mt-2 text-center">
                Text → Gemini Imagen 3 → Trellis 3D
              </p>
            </div>
          )}

          {/* Image Upload Section */}
          {mode === "image" && (
            <div className="p-4 border-b border-[#27272a]">
              <h3 className="text-xs font-semibold text-[#a1a1aa] uppercase tracking-wider mb-3">
                Upload Image
              </h3>
              
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />

              {!uploadedImage ? (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full h-32 border-2 border-dashed border-[#27272a] rounded-lg flex flex-col items-center justify-center gap-2 hover:border-[#00d4ff] hover:bg-[#00d4ff]/5 transition-colors"
                >
                  <Upload className="w-8 h-8 text-[#a1a1aa]" />
                  <span className="text-sm text-[#a1a1aa]">Click to upload</span>
                  <span className="text-xs text-[#71717a]">PNG, JPG up to 10MB</span>
                </button>
              ) : (
                <div className="relative">
                  <img 
                    src={uploadedImage} 
                    alt="Uploaded" 
                    className="w-full rounded-lg border border-[#27272a]"
                  />
                  <button
                    onClick={clearImage}
                    className="absolute top-2 right-2 p-1 bg-red-500 rounded-full hover:bg-red-600 transition-colors"
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                </div>
              )}

              <button
                onClick={handleGenerate}
                disabled={!uploadedImage || isGenerating}
                className="w-full mt-3 btn-primary py-3 text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isGenerating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Box className="w-4 h-4" />
                )}
                {isGenerating ? "Generating..." : "Convert to 3D"}
              </button>
            </div>
          )}

          {/* Quick actions */}
          <div className="p-4 border-b border-[#27272a]">
            <h3 className="text-xs font-semibold text-[#a1a1aa] uppercase tracking-wider mb-3">
              Quick Actions
            </h3>
            <div className="space-y-2">
              <button
                onClick={handleDownload}
                disabled={!modelUrl}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-left disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#27272a] transition-colors"
              >
                <Download className="w-4 h-4 text-[#00d4ff]" />
                Download GLB
              </button>
              <button
                onClick={() => viewerRef.current?.resetCamera()}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-left hover:bg-[#27272a] transition-colors"
              >
                <RotateCcw className="w-4 h-4 text-[#8b5cf6]" />
                Reset View
              </button>
            </div>
          </div>

          {/* View options */}
          <div className="p-4 border-b border-[#27272a]">
            <h3 className="text-xs font-semibold text-[#a1a1aa] uppercase tracking-wider mb-3">
              View Options
            </h3>
            <div className="space-y-2">
              <button
                onClick={() => setShowGrid(!showGrid)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm ${
                  showGrid ? "bg-[#00d4ff]/10 text-[#00d4ff]" : "hover:bg-[#27272a]"
                } transition-colors`}
              >
                <span className="flex items-center gap-3">
                  <Grid3X3 className="w-4 h-4" />
                  Grid
                </span>
                {showGrid ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setShowWireframe(!showWireframe)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm ${
                  showWireframe ? "bg-[#8b5cf6]/10 text-[#8b5cf6]" : "hover:bg-[#27272a]"
                } transition-colors`}
              >
                <span className="flex items-center gap-3">
                  <Box className="w-4 h-4" />
                  Wireframe
                </span>
                {showWireframe ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Lighting Controls */}
          <div className="p-4 border-b border-[#27272a]">
            <button
              onClick={() => setShowLighting(!showLighting)}
              className="w-full flex items-center justify-between text-xs font-semibold text-[#a1a1aa] uppercase tracking-wider mb-3"
            >
              <span className="flex items-center gap-2">
                <Sun className="w-3 h-3" />
                Lighting
              </span>
              <ChevronRight
                className={`w-3 h-3 transition-transform ${showLighting ? "rotate-90" : ""}`}
              />
            </button>
            <AnimatePresence>
              {showLighting && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="space-y-3 overflow-hidden"
                >
                  {/* Ambient Light */}
                  <div className="space-y-1">
                    <label className="text-xs text-[#a1a1aa] flex items-center gap-2">
                      <Lightbulb className="w-3 h-3" /> Ambient
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="2"
                      step="0.1"
                      value={lighting.ambientIntensity}
                      onChange={(e) => setLighting({ ...lighting, ambientIntensity: parseFloat(e.target.value) })}
                      className="w-full h-1 bg-[#27272a] rounded-lg appearance-none cursor-pointer accent-[#00d4ff]"
                    />
                  </div>

                  {/* Directional Light */}
                  <div className="space-y-1">
                    <label className="text-xs text-[#a1a1aa] flex items-center gap-2">
                      <Sun className="w-3 h-3" /> Directional
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="3"
                      step="0.1"
                      value={lighting.directionalIntensity}
                      onChange={(e) => setLighting({ ...lighting, directionalIntensity: parseFloat(e.target.value) })}
                      className="w-full h-1 bg-[#27272a] rounded-lg appearance-none cursor-pointer accent-[#00d4ff]"
                    />
                  </div>

                  {/* Point Light */}
                  <div className="space-y-1">
                    <label className="text-xs text-[#a1a1aa]">Point Light</label>
                    <input
                      type="range"
                      min="0"
                      max="2"
                      step="0.1"
                      value={lighting.pointLightIntensity}
                      onChange={(e) => setLighting({ ...lighting, pointLightIntensity: parseFloat(e.target.value) })}
                      className="w-full h-1 bg-[#27272a] rounded-lg appearance-none cursor-pointer accent-[#00d4ff]"
                    />
                  </div>

                  {/* Light Color */}
                  <div className="space-y-1">
                    <label className="text-xs text-[#a1a1aa]">Light Color</label>
                    <div className="flex gap-2">
                      <input
                        type="color"
                        value={lighting.lightColor}
                        onChange={(e) => setLighting({ ...lighting, lightColor: e.target.value })}
                        className="w-8 h-8 rounded cursor-pointer bg-transparent border border-[#27272a]"
                      />
                      <input
                        type="text"
                        value={lighting.lightColor}
                        onChange={(e) => setLighting({ ...lighting, lightColor: e.target.value })}
                        className="flex-1 bg-[#18181b] border border-[#27272a] rounded px-2 text-xs"
                      />
                    </div>
                  </div>

                  {/* Environment Toggle */}
                  <button
                    onClick={() => setLighting({ ...lighting, showEnvironment: !lighting.showEnvironment })}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm ${
                      lighting.showEnvironment ? "bg-[#00d4ff]/10 text-[#00d4ff]" : "hover:bg-[#27272a]"
                    } transition-colors`}
                  >
                    <span>Environment Map</span>
                    {lighting.showEnvironment ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>

                  {/* Environment Preset */}
                  {lighting.showEnvironment && (
                    <div className="space-y-1">
                      <label className="text-xs text-[#a1a1aa]">Environment</label>
                      <select
                        value={lighting.environmentPreset}
                        onChange={(e) => setLighting({ ...lighting, environmentPreset: e.target.value as LightingSettings["environmentPreset"] })}
                        className="w-full bg-[#18181b] border border-[#27272a] rounded px-2 py-2 text-sm text-white"
                      >
                        <option value="studio">Studio</option>
                        <option value="sunset">Sunset</option>
                        <option value="dawn">Dawn</option>
                        <option value="night">Night</option>
                        <option value="warehouse">Warehouse</option>
                        <option value="forest">Forest</option>
                        <option value="apartment">Apartment</option>
                        <option value="city">City</option>
                        <option value="park">Park</option>
                        <option value="lobby">Lobby</option>
                      </select>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Preview Image */}
          {previewImage && (
            <div className="p-4 border-b border-[#27272a]">
              <h3 className="text-xs font-semibold text-[#a1a1aa] uppercase tracking-wider mb-3">
                {mode === "text" ? "AI Generated Image" : "Source Image"}
              </h3>
              <img 
                src={previewImage} 
                alt="Preview" 
                className="w-full rounded-lg border border-[#27272a]"
              />
              {mode === "text" && (
                <p className="text-xs text-[#71717a] mt-2 text-center">
                  Generated by Gemini → Converted to 3D
                </p>
              )}
            </div>
          )}

          {/* History */}
          <div className="flex-1 p-4 overflow-hidden">
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="w-full flex items-center justify-between text-xs font-semibold text-[#a1a1aa] uppercase tracking-wider mb-3"
            >
              <span className="flex items-center gap-2">
                <History className="w-3 h-3" />
                History
              </span>
              <ChevronRight
                className={`w-3 h-3 transition-transform ${showHistory ? "rotate-90" : ""}`}
              />
            </button>
            <AnimatePresence>
              {showHistory && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="space-y-1 overflow-hidden"
                >
                  {history.length === 0 ? (
                    <p className="text-xs text-[#a1a1aa]">No history yet</p>
                  ) : (
                    history.map((item, idx) => (
                      <button
                        key={idx}
                        onClick={() => setPrompt(item.prompt)}
                        className="w-full text-left p-2 rounded-lg hover:bg-[#27272a] transition-colors group"
                      >
                        <p className="text-xs text-white truncate group-hover:text-[#00d4ff]">
                          {item.prompt}
                        </p>
                        <p className="text-[10px] text-[#a1a1aa]">
                          {item.timestamp.toLocaleTimeString()}
                        </p>
                      </button>
                    ))
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </aside>

        {/* Viewport */}
        <main className="flex-1 flex flex-col">
          {/* Toolbar */}
          <div className="h-10 border-b border-[#27272a] flex items-center justify-between px-4 bg-[#12121a]/30">
            <div className="flex items-center gap-2">
              <button
                onClick={() => viewerRef.current?.zoomIn()}
                className="p-1.5 rounded hover:bg-[#27272a] transition-colors text-[#a1a1aa] hover:text-white"
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                onClick={() => viewerRef.current?.zoomOut()}
                className="p-1.5 rounded hover:bg-[#27272a] transition-colors text-[#a1a1aa] hover:text-white"
                title="Zoom Out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <div className="w-px h-4 bg-[#27272a] mx-1" />
              <button
                onClick={() => viewerRef.current?.resetCamera()}
                className="p-1.5 rounded hover:bg-[#27272a] transition-colors text-[#a1a1aa] hover:text-white"
                title="Reset View"
              >
                <Home className="w-4 h-4" />
              </button>
              <button
                className="p-1.5 rounded hover:bg-[#27272a] transition-colors text-[#a1a1aa] hover:text-white"
                title="Fullscreen"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center gap-2">
              {status && (
                <span className={`text-xs ${status.includes("✓") ? "text-green-400" : status.includes("Error") ? "text-red-400" : "text-[#a1a1aa]"}`}>
                  {status}
                </span>
              )}
            </div>
          </div>

          {/* 3D Viewer */}
          <div className="flex-1 relative canvas-container m-4 rounded-xl overflow-hidden">
            <ThreeViewer
              ref={viewerRef}
              modelUrl={modelUrl}
              showGrid={showGrid}
              showWireframe={showWireframe}
              lighting={lighting}
            />

            {/* Empty state */}
            {!modelUrl && !isGenerating && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center">
                  <Box className="w-16 h-16 text-[#27272a] mx-auto mb-4" />
                  <p className="text-[#a1a1aa]">
                    {mode === "image" 
                      ? "Upload an image to convert to 3D" 
                      : "Enter a prompt to generate a 3D model"}
                  </p>
                  <p className="text-[#a1a1aa] text-xs mt-2">Powered by Trellis AI</p>
                </div>
              </div>
            )}

            {/* Loading state */}
            {isGenerating && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#0a0a0f]/80 backdrop-blur-sm">
                <div className="text-center">
                  <Loader2 className="w-12 h-12 text-[#00d4ff] mx-auto mb-4 animate-spin" />
                  <p className="text-white font-medium">
                    {mode === "image" ? "Converting to 3D..." : "Generating..."}
                  </p>
                  <p className="text-[#a1a1aa] text-sm mt-1">This may take 30-60 seconds</p>
                </div>
              </div>
            )}
          </div>

          {/* Text Prompt input - only show in text mode */}
          {mode === "text" && (
            <div className="p-4 border-t border-[#27272a] bg-[#12121a]/50">
              <div className="max-w-4xl mx-auto">
                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2">
                    <Sparkles className="w-5 h-5 text-[#8b5cf6]" />
                  </div>
                  <input
                    type="text"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Describe the 3D object you want to create..."
                    className="input-field pl-12 pr-24"
                    disabled={isGenerating}
                  />
                  <button
                    onClick={handleGenerate}
                    disabled={!prompt.trim() || isGenerating}
                    className="absolute right-2 top-1/2 -translate-y-1/2 btn-primary py-2 px-4 text-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {isGenerating ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    Generate
                  </button>
                </div>
                <p className="text-xs text-[#a1a1aa] mt-2 text-center">
                  First generates an image, then converts to 3D
                </p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
