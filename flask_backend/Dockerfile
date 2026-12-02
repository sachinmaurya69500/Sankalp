FROM python:3.12-slim

WORKDIR /app

# Install system fonts for Hindi/Devanagari rendering
RUN apt-get update && apt-get install -y --no-install-recommends \
    fonts-noto-core \
    fonts-noto-extra \
    fonts-lohit-deva \
    fonts-deva \
    && rm -rf /var/lib/apt/lists/*

COPY flask_backend/requirements.txt requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

COPY flask_backend/app.py .
COPY app/public /app/public
RUN mkdir -p /app/uploads /app/public/certificates /app/flask_backend

ENV PORT=8088
ENV HOST=0.0.0.0
ENV PUBLIC_DIR=/app/public
ENV UPLOADS_DIR=/app/uploads
ENV DB_PATH=/app/flask_backend/sankalp.db

EXPOSE 8088

CMD ["python", "app.py"]
