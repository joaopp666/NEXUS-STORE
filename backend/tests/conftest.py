
from pathlib import Path

import pytest
from dotenv import load_dotenv

# Carrega as configurações exclusivas dos testes
env_test = Path(__file__).resolve().parent.parent / ".env.test"
load_dotenv(env_test, override=True)

# Importa a aplicação e o banco após carregar as configurações
from app.main import app
from app.database import Base, engine

# Garante que os modelos sejam registrados
from app.models.user import User
from app.models.product import Product
from app.models.order import Order
from app.models.order_item import OrderItem


@pytest.fixture(autouse=True)
def reset_test_database():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
