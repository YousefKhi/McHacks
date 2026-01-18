# ForgeAI - AI-Powered CAD Generation

Transform your ideas into 3D models using natural language. ForgeAI is a web-based CAD tool that lets you create 3D models by simply describing what you want.

![ForgeAI](https://via.placeholder.com/1200x630/0a0a0f/00d4ff?text=ForgeAI+-+AI+Powered+CAD)

## Features

- 🎨 **Natural Language Input** - Describe your 3D model in plain English
- 🔄 **Real-time 3D Preview** - Powered by Three.js with interactive controls
- 📥 **STL Export** - Download models for 3D printing or CAD software
- 🔐 **Secure Authentication** - Auth0 integration for user management
- 🌗 **Beautiful Dark UI** - Modern, futuristic interface

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **3D Rendering**: Three.js + React Three Fiber
- **Authentication**: Auth0
- **Styling**: Tailwind CSS
- **Animation**: Framer Motion
- **Language**: TypeScript

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Auth0 account (free tier works)

### 1. Clone and Install

```bash
cd cad-ai
npm install
```

### 2. Configure Auth0

1. Create a new application in [Auth0 Dashboard](https://manage.auth0.com/)
2. Choose "Regular Web Application"
3. Configure the following settings:
   - **Allowed Callback URLs**: `http://localhost:3000/api/auth/callback`
   - **Allowed Logout URLs**: `http://localhost:3000`
   - **Allowed Web Origins**: `http://localhost:3000`

### 3. Environment Variables

Create a `.env.local` file in the root directory:

```env
# Auth0 Configuration
AUTH0_SECRET='use [openssl rand -hex 32] to generate a 32 bytes value'
AUTH0_BASE_URL='http://localhost:3000'
AUTH0_ISSUER_BASE_URL='https://YOUR_AUTH0_DOMAIN.auth0.com'
AUTH0_CLIENT_ID='YOUR_AUTH0_CLIENT_ID'
AUTH0_CLIENT_SECRET='YOUR_AUTH0_CLIENT_SECRET'

# Optional: OpenAI API Key (for advanced AI generation)
OPENAI_API_KEY='your-openai-api-key'
```

To generate `AUTH0_SECRET`:
```bash
# On Unix/Mac:
openssl rand -hex 32

# On Windows (PowerShell):
-join ((1..32) | ForEach-Object { "{0:X2}" -f (Get-Random -Maximum 256) })
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

### Supported Shapes

ForgeAI understands various shape descriptions:

| Shape | Example Prompts |
|-------|-----------------|
| **Box/Cube** | "Create a box", "Make a 2x3x1 cube" |
| **Sphere** | "Generate a sphere", "A ball with radius 2" |
| **Cylinder** | "Create a cylinder", "A tube 3 units tall" |
| **Cone** | "Make a cone", "A cone with height 2" |
| **Torus** | "Create a donut", "A ring shape" |
| **Gear** | "A gear with 12 teeth", "Create a cog" |
| **Pyramid** | "Make a pyramid", "Egyptian pyramid" |
| **House** | "Create a simple house", "A small building" |
| **Vase** | "Make a vase", "A decorative pot" |
| **Star** | "A 5-pointed star", "Create a star with 8 points" |

### Keyboard Shortcuts

- **Enter** - Generate model from prompt
- **Mouse Drag** - Rotate view
- **Scroll** - Zoom in/out
- **Right-click Drag** - Pan view

### Export Options

Click "Export STL" to download your model in STL format, compatible with:
- 3D Printing software (Cura, PrusaSlicer, etc.)
- CAD applications (Fusion 360, SolidWorks, etc.)
- 3D modeling tools (Blender, etc.)

## Project Structure

```
cad-ai/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/[auth0]/    # Auth0 endpoints
│   │   │   └── generate/        # 3D generation API
│   │   ├── workspace/           # Main CAD workspace
│   │   ├── layout.tsx
│   │   ├── page.tsx             # Landing page
│   │   └── globals.css
│   ├── components/
│   │   └── ThreeViewer.tsx      # 3D viewport component
│   ├── types/
│   │   └── model.ts             # TypeScript interfaces
│   └── utils/
│       ├── geometryGenerators.ts # Shape generation
│       └── stlExporter.ts       # STL export utility
├── public/
├── package.json
└── README.md
```

## API Reference

### POST /api/generate

Generate a 3D model from a text prompt.

**Request:**
```json
{
  "prompt": "Create a gear with 8 teeth"
}
```

**Response:**
```json
{
  "model": {
    "vertices": [...],
    "indices": [...],
    "name": "Gear"
  },
  "prompt": "Create a gear with 8 teeth"
}
```

## Customization

### Adding New Shapes

1. Add a generator function in `src/utils/geometryGenerators.ts`
2. Update the prompt parser in `src/app/api/generate/route.ts`

### Styling

The app uses CSS variables for theming. Customize in `src/app/globals.css`:

```css
:root {
  --accent-cyan: #00d4ff;
  --accent-magenta: #ff00aa;
  --accent-purple: #8b5cf6;
}
```

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see LICENSE file for details.

## Acknowledgments

- [Three.js](https://threejs.org/) - 3D graphics library
- [React Three Fiber](https://docs.pmnd.rs/react-three-fiber) - React renderer for Three.js
- [Auth0](https://auth0.com/) - Authentication platform
- [Next.js](https://nextjs.org/) - React framework
