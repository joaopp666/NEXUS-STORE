
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text, inspect

from app.database import engine, Base
from app.models.user import User
from app.models.product import Product
from app.models.order import Order
from app.models.order_item import OrderItem
from app.routes.users import router as users_router
from app.routes.products import router as products_router
from app.routes import orders

app = FastAPI(
    title="NEXUS STORE API",
    description="API REST da loja virtual NEXUS STORE",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Registra as rotas
app.include_router(users_router)
app.include_router(products_router)
app.include_router(orders.router)


@app.on_event("startup")
def create_tables():
    Base.metadata.create_all(bind=engine)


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


@app.get("/database")
def database_check():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "database": "connected",
            "status": "PostgreSQL funcionando!"
        }

    except Exception as error:
        return {
            "database": "disconnected",
            "erro": str(error)
        }


@app.get("/database/tables")
def list_tables():
    return {
        "tables": inspect(engine).get_table_names()
    }
