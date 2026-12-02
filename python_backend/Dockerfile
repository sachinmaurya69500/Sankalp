FROM python:3.12-slim
WORKDIR /app
COPY python_backend/requirements.txt requirements.txt
RUN pip install --no-cache-dir -r requirements.txt
COPY python_backend/main.py .
COPY app/public /app/public
RUN mkdir -p /app/uploads
EXPOSE 8088
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8088"]
