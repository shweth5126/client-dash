"""Pluggable storage layer for Edibee.

Default implementation = LocalStorage (saves to /app/backend/uploads).
Drop-in replacements (R2, S3) only need to implement the Storage interface.

Files stored here are *private* — never served via static mount. All retrieval
goes through authenticated route handlers that enforce role-based access.
"""
from __future__ import annotations

import os
from abc import ABC, abstractmethod
from pathlib import Path
from typing import Tuple


class Storage(ABC):
    """Abstract storage interface. Future R2/S3 backends implement this."""

    @abstractmethod
    async def save(self, key: str, data: bytes, content_type: str = "application/octet-stream") -> str:
        """Persist bytes under a logical key. Returns the storage-relative key."""
        ...

    @abstractmethod
    async def read(self, key: str) -> Tuple[bytes, str]:
        """Return (bytes, content_type). Raises FileNotFoundError if missing."""
        ...

    @abstractmethod
    async def delete(self, key: str) -> None:
        ...

    @abstractmethod
    async def exists(self, key: str) -> bool:
        ...


class LocalStorage(Storage):
    """Stores files on the website server's local disk (private; not served statically)."""

    def __init__(self, root: Path):
        self.root = Path(root)
        self.root.mkdir(parents=True, exist_ok=True)

    def _path(self, key: str) -> Path:
        # Hardened against path traversal: resolve and verify the final path
        # stays under self.root. Keys must be relative.
        if not key or key.startswith("/"):
            raise ValueError("Invalid storage key")
        candidate = (self.root / key).resolve()
        root_resolved = self.root.resolve()
        try:
            candidate.relative_to(root_resolved)
        except ValueError:
            raise ValueError("Path traversal blocked")
        return candidate

    async def save(self, key: str, data: bytes, content_type: str = "application/octet-stream") -> str:
        p = self._path(key)
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(data)
        return key

    async def read(self, key: str):
        p = self._path(key)
        if not p.exists():
            raise FileNotFoundError(key)
        # Content-type inferred from extension; callers can override
        ctype = "application/pdf" if key.lower().endswith(".pdf") else "application/octet-stream"
        return p.read_bytes(), ctype

    async def delete(self, key: str) -> None:
        p = self._path(key)
        if p.exists():
            p.unlink()

    async def exists(self, key: str) -> bool:
        return self._path(key).exists()


def get_storage() -> Storage:
    """Factory. Selects backend by env var STORAGE_BACKEND. Defaults to local."""
    backend = os.environ.get("STORAGE_BACKEND", "local").lower()
    if backend == "local":
        root = Path(os.environ.get("STORAGE_ROOT", "/app/backend/uploads"))
        return LocalStorage(root)
    # Hooks for future backends:
    # if backend == "r2": return R2Storage(...)
    # if backend == "s3": return S3Storage(...)
    raise RuntimeError(f"Unsupported STORAGE_BACKEND={backend}")
