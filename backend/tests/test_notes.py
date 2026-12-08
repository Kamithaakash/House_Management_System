import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.models import User
from app.security import _failed_logins, hash_password

test_engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


def override_get_db():
    db = TestSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.create_all(bind=test_engine)
    app.dependency_overrides[get_db] = override_get_db
    _failed_logins.clear()

    db = TestSessionLocal()
    db.add(User(name="Alice", email="alice@test.com", password_hash=hash_password("StrongPass123!"), role="member"))
    db.add(User(name="Bob", email="bob@test.com", password_hash=hash_password("StrongPass123!"), role="member"))
    db.commit()
    db.close()

    yield
    Base.metadata.drop_all(bind=test_engine)
    app.dependency_overrides.clear()


client = TestClient(app)


def login(email: str):
    client.post("/api/auth/login", json={"email": email, "password": "StrongPass123!"})


def test_notes_require_auth():
    assert client.get("/api/members/notes").status_code == 401


def test_cannot_note_self_and_notes_are_private():
    login("alice@test.com")
    # Alice cannot add a note for herself (id=1)
    assert client.put("/api/members/1/note", json={"note": "Self"}).status_code == 400

    # Alice adds a note for Bob (id=2)
    saved = client.put("/api/members/2/note", json={"note": "Paid for gas cylinder"})
    assert saved.status_code == 200
    assert saved.json()["note"] == "Paid for gas cylinder"

    # Bob cannot see Alice's note
    login("bob@test.com")
    assert client.get("/api/members/notes").json() == []

    # Alice updates and deletes her note
    login("alice@test.com")
    updated = client.put("/api/members/2/note", json={"note": "Settled gas cylinder"})
    assert updated.json()["note"] == "Settled gas cylinder"
    assert client.delete("/api/members/2/note").status_code == 200
    assert client.get("/api/members/notes").json() == []
