FROM python:3.12-slim

# Install ffmpeg (faster than imageio-ffmpeg and more reliable)
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 3000

CMD ["gunicorn", "--bind", "0.0.0.0:3000", "--timeout", "300", "--workers", "2", "server:app"]
