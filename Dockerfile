# Stage 1: Build the React Frontend
FROM node:20 as frontend-build
WORKDIR /app/frontend
COPY ai-companion-ui/package*.json ./
RUN npm install
COPY ai-companion-ui/ ./
RUN npm run build

# Stage 2: Setup the Python Backend
FROM python:3.10-slim
WORKDIR /app

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV PHONEMIZER_ESPEAK_LIBRARY=/usr/lib/x86_64-linux-gnu/libespeak-ng.so.1


# Install system dependencies
RUN apt-get update && apt-get install -y \
    build-essential \
    espeak-ng \
    ffmpeg \
    libsndfile1 \
    && rm -rf /var/lib/apt/lists/* \
    && ln -s /usr/lib/x86_64-linux-gnu/libespeak-ng.so.1 /usr/lib/x86_64-linux-gnu/libespeak-ng.so \
    && ldconfig

# Install Python dependencies
# Upgrade pip and use pre-built wheel for llama-cpp-python (linux/cpu)
RUN pip install --upgrade pip && \
    pip install llama-cpp-python \
    --prefer-binary \
    --extra-index-url https://abetlen.github.io/llama-cpp-python/whl/cpu

COPY AI_therapy_project/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend code
COPY AI_therapy_project/ .

# Copy built frontend assets from Stage 1
COPY --from=frontend-build /app/frontend/dist /app/static

# Expose port (Hugging Face Spaces uses 7860)
EXPOSE 7860

# Run the application
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "7860"]
