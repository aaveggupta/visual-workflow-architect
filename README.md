# Visual Workflow Architect

Transform coding tasks into visual, interactive workflow diagrams.

## Tech Stack

- Next.js 14
- TypeScript
- TailwindCSS
- React Flow
- Zustand
- OpenAI API

## Getting Started

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Set up environment variables**
   Create `.env.local` and add your OpenAI API key:
   ```bash
   OPENAI_API_KEY=your_api_key_here
   ```

3. **Run the development server**
   ```bash
   npm run dev
   ```

4. **Open** [http://localhost:3000](http://localhost:3000)

## Features

- AI-powered workflow generation from natural language
- Drag-and-drop node-based workflow builder
- Four node types: File Operations, Code Blocks, Terminal Commands, Human Review
- Real-time execution simulation
- Undo/redo support

## Node Types

- **File Operation**: Create, modify, or delete files
- **Code Block**: Add or modify code in files
- **Terminal Command**: Execute terminal commands
- **Human Review**: Pause for manual review