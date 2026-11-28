# MS Dhoni — 3D Museum Gallery

An interactive, walkable two-level 3D museum gallery built with React Three Fiber, Three.js, and Vite. This architectural gallery pays tribute to the historic career and championship legacy of Mahendra Singh Dhoni, featuring detailed 3D models of India's World Cups, Champions Trophy, and IPL titles, alongside curated archival photography, a lifelike cutout standee, and real-time lighting.

## Features

- **Walkable Two-Level Loft**: Full first-person museum exploration with pointer-lock mouse look, smooth WASD movement, natural step-by-step stair climbing, realistic collision boundaries, and mezzanine balustrades.
- **3D Championship Trophies**: Procedural, physically-based Three.js representations of the 2011 ICC Cricket World Cup, 2007 ICC World Twenty20, 2013 ICC Champions Trophy, and CSK 5× IPL Championship Trophies, housed within protective museum glass vitrines on dual-tone stone plinths with brushed-gold trim and dedication plaques.
- **Curated Photo Gallery**: 9 framed archival photographs along shared eye-level datum lines ( = 1.6\,\text{m}$ on ground floor,  = 4.6\,\text{m}$ on mezzanine) with museum card plaques and soft exhibit lighting pools.
- **MS Dhoni Cutout Standee**: High-resolution cutout standee mounted on a dedicated plinth featuring gentle breathing sway and gaze-tracking facing visitors as they enter.
- **Click-to-Fly Spline Camera**: Seamless cinematic Catmull-Rom spline camera transitions that smoothly guide visitors between ground and mezzanine exhibits upon selection.
- **Split-Screen & Fullscreen Transition**: Editorial grotesque typography split layout that seamlessly expands into the full 3D interactive gallery on entry.
- **Accessible 2D Fallback**: Automatic responsive 2D card grid fallback for mobile screens (< 640px), reduced-motion preferences, or devices without WebGL support.

## Tech Stack

- **Framework**: [React 19](https://react.dev/)
- **Build Tool**: [Vite](https://vitejs.dev/)
- **3D Engine**: [Three.js](https://threejs.org/) (r187)
- **3D React Renderer**: [@react-three/fiber](https://docs.pmnd.rs/react-three-fiber)
- **3D Helpers & Text**: [@react-three/drei](https://github.com/pmndrs/drei)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **Icons**: [Lucide React](https://lucide.dev/)

## Getting Started

### Installation

`ash
npm install
`

### Development

`ash
npm run dev
`

Open http://localhost:5173 (or the port Vite reports) in your WebGL-capable browser.

### Production Build

`ash
npm run build
npm run preview
`

## Gallery Controls

- **WASD / Arrow Keys**: Walk across the ground floor, navigate between plinths, and climb the staircase.
- **Mouse Movement**: Look around the gallery hall in all directions (Pointer Lock).
- **Click on Exhibit**: Click any trophy, photo frame, or standee to trigger a smooth cinematic camera flight into inspection mode.
- **E**: Inspect the exhibit currently centered in your crosshairs.
- **ESC**: Exit exhibit inspection mode or exit first-person walking back to the split preview screen.

## Image Credits

Photographs and player likenesses belong to their respective copyright holders, news agencies, and cricket boards. They are presented here solely for non-commercial portfolio showcase and creative WebGL demonstration purposes. All third-party photographs will be replaced with authorized, licensed imagery before any commercial release.
