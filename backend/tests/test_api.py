
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_orders_requires_authentication():
    response = client.get("/orders/my")

    assert response.status_code == 401
    assert response.json() == {"detail": "Not authenticated"}


def test_register_user():
    response = client.post(
        "/users/register",
        json={
            "name": "Usuario Teste Pytest",
            "email": "pytest@nexusstore.com",
            "password": "Teste123"
        }
    )

    assert response.status_code == 201
    assert response.json()["email"] == "pytest@nexusstore.com"
    assert response.json()["role"] == "customer"
    assert "hashed_password" not in response.json()
def test_user_login():
    client.post(
        "/users/register",
        json={
            "name": "Usuario Login",
            "email": "login@nexusstore.com",
            "password": "Teste123"
        }
    )

    response = client.post(
        "/users/login",
        json={
            "email": "login@nexusstore.com",
            "password": "Teste123"
        }
    )

    assert response.status_code == 200
    assert "access_token" in response.json()
    assert response.json()["token_type"] == "bearer"
def test_customer_cannot_create_product():
    client.post(
        "/users/register",
        json={
            "name": "Cliente Comum",
            "email": "cliente_teste@nexusstore.com",
            "password": "Teste123"
        }
    )

    login = client.post(
        "/users/login",
        json={
            "email": "cliente_teste@nexusstore.com",
            "password": "Teste123"
        }
    )

    token = login.json()["access_token"]

    response = client.post(
        "/products/",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "name": "Produto de Teste",
            "description": "Produto usado em teste automatizado",
            "price": 100,
            "stock": 10,
            "category": "Teste"
        }
    )

    assert response.status_code == 403

def test_order_rejects_invalid_quantity():
    client.post(
        "/users/register",
        json={
            "name": "Cliente Pedido",
            "email": "pedido@nexusstore.com",
            "password": "Teste123"
        }
    )

    login = client.post(
        "/users/login",
        json={
            "email": "pedido@nexusstore.com",
            "password": "Teste123"
        }
    )

    token = login.json()["access_token"]

    response = client.post(
        "/orders/",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "items": [
                {
                    "product_id": 1,
                    "quantity": 0
                }
            ]
        }
    )

    assert response.status_code == 422
