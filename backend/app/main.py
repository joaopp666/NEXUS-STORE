
from fastapi import FastAPI

app = FastAPI(
    title="NEXUS STORE API",
    description="API REST da loja virtual NEXUS STORE",
    version="1.0.0"
)


@app.get("/")
def home():
    return {
        "mensagem": "Bem-vindo à API da NEXUS STORE!",
        "status": "online"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }
