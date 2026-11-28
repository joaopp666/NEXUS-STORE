from datetime import datetime, timedelta, timezone
from jose import jwt
import os
import hashlib
import secrets
import hmac
import base64


def hash_password(password: str) -> str:
    # Gera um salt aleatório para cada senha
    salt = secrets.token_bytes(16)

    # Gera o hash usando scrypt
    password_hash = hashlib.scrypt(
        password.encode("utf-8"),
        salt=salt,
        n=16384,
        r=8,
        p=1
    )

    # Converte os dados para texto
    salt_encoded = base64.b64encode(salt).decode("utf-8")
    hash_encoded = base64.b64encode(password_hash).decode("utf-8")

    return f"scrypt${salt_encoded}${hash_encoded}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        algorithm, salt_encoded, hash_encoded = stored_hash.split("$")

        if algorithm != "scrypt":
            return False

        salt = base64.b64decode(salt_encoded)
        original_hash = base64.b64decode(hash_encoded)

        new_hash = hashlib.scrypt(
            password.encode("utf-8"),
            salt=salt,
            n=16384,
            r=8,
            p=1
        )

        return hmac.compare_digest(new_hash, original_hash)

    except (ValueError, TypeError):
        return False
def create_access_token(user_id: int):
    secret_key = os.getenv("SECRET_KEY")

    expiration = datetime.now(timezone.utc) + timedelta(minutes=60)

    payload = {
        "sub": str(user_id),
        "exp": expiration
    }

    token = jwt.encode(payload, secret_key, algorithm="HS256")

    return token