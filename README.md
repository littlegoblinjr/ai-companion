---
title: AI Companion
emoji: 🤖
colorFrom: blue
colorTo: indigo
sdk: docker
pinned: false
app_port: 7860
---

# AI Companion

An advanced AI-powered therapy companion application featuring real-time voice interaction, emotional intelligence, and a modern reactive UI.

## 🌟 Features

- **Voice Interaction**: Seamless voice-to-voice communication with interruptibility.
- **Emotional Intelligence**: Detects user emotion (pace, tone, silence) and adapts responses accordingly.
- **Modern UI**: Built with React, TypeScript, and Glassmorphism design principles.
- **Dockerized**: Fully containerized for easy deployment.

## 🛠️ Technology Stack

- **Frontend**: React, Vite, TypeScript, TailwindCSS, Framer Motion
- **Backend**: Python, FastAPI/Flask, NeuTTS (Text-to-Speech)
- **Infrastructure**: Docker, Docker Compose

## 🚀 Getting Started

### Prerequisites

- [Docker](https://www.docker.com/) & Docker Compose
- [Node.js](https://nodejs.org/) (for local frontend development)
- [Python 3.10+](https://www.python.org/) (for local backend development)

### Quick Start (Recommended)

1. **Clone the repository**
   ```bash
   git clone https://github.com/littlegoblinjr/ai-companion.git
   cd ai-companion
   ```

2. **Set up Environment Variables**
   Create a `.env` file in `AI_therapy_project/` with your API keys:
   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   # PERPLEXITY_API_KEY=your_perplexity_key_here (Optional)
   ```

3. **Run with Docker**
   ```bash
   docker-compose up --build
   ```
   The application will be available at:
   - Frontend: `http://localhost:80`
   - Backend: `http://localhost:8000`

### Manual Setup

#### Backend
```bash
cd AI_therapy_project
pip install -r requirements.txt
python -m app.main
```

#### Frontend
```bash
cd ai-companion-ui
npm install
npm run dev
```

## 🔒 Security Note
This repository relies on environment variables for API keys. **Never commit your `.env` file or keys to the repository.**

## 📄 License
MIT
