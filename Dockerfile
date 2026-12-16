FROM python:3.12-slim
WORKDIR /app
COPY server.py index.html ./
ENV PORT=8765
EXPOSE 8765
CMD ["python3", "server.py"]
