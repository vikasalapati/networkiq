FROM python:3.11-slim

WORKDIR /app


# Install lightweight dependencies first
RUN pip install --no-cache-dir fastapi uvicorn sqlalchemy psycopg2-binary pydantic

# Install numpy and pandas in a separate layer
RUN pip install --no-cache-dir numpy pandas

# Install scipy in its own layer (very heavy)
RUN pip install --no-cache-dir scipy

# Install scikit-learn in its own layer (heavy)
RUN pip install --no-cache-dir scikit-learn

# Install xgboost (locked to CPU-friendly version)
RUN pip install --no-cache-dir xgboost==1.7.6

COPY . .

EXPOSE 5000

ENV PORT=5000

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "5000"]
