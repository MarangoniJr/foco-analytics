from functools import lru_cache

from cryptography.fernet import Fernet

from app.core.config import settings


@lru_cache
def _fernet() -> Fernet:
    return Fernet(settings.encryption_key.encode("utf-8"))


def encrypt(plain_text: str) -> str:
    return _fernet().encrypt(plain_text.encode("utf-8")).decode("utf-8")


def decrypt(cipher_text: str) -> str:
    return _fernet().decrypt(cipher_text.encode("utf-8")).decode("utf-8")
