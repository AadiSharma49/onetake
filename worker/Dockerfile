FROM python:3.12-slim

# ffmpeg is a system binary, not a pip package - render_job.py shells out to
# the `ffmpeg` CLI directly via subprocess.
RUN apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Long-running BRPOP consumer, not an HTTP service - no port to expose.
# app.py's /health endpoint is for a platform that wants to probe a web
# process instead; run it with `uvicorn app:app` if your host needs that.
CMD ["python", "worker.py"]
