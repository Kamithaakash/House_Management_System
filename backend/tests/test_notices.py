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
    db.add(User(name="Admin", email="admin@test.com", password_hash=hash_password("StrongPass123!"), role="admin"))
    db.add(User(name="Member", email="member@test.com", password_hash=hash_password("StrongPass123!"), role="member"))
    db.commit()
    db.close()

    yield
    Base.metadata.drop_all(bind=test_engine)
    app.dependency_overrides.clear()


client = TestClient(app)


def login(email: str):
    client.post("/api/auth/login", json={"email": email, "password": "StrongPass123!"})


def test_notices_require_auth():
    assert client.get("/api/notices").status_code == 401


def test_member_cannot_modify_notices():
    login("member@test.com")
    assert client.get("/api/notices").status_code == 200
    assert client.post("/api/admin/notices", json={"title": "Water", "message": "Off at 9am"}).status_code == 403


def test_admin_notice_crud():
    login("admin@test.com")
    created = client.post("/api/admin/notices", json={"title": "Water Tank", "message": "Cleaning tomorrow 9 AM"})
    assert created.status_code == 201
    notice_id = created.json()["id"]

    updated = client.put(f"/api/admin/notices/{notice_id}", json={"title": "Water Tank", "message": "Cleaning 10 AM"})
    assert updated.status_code == 200
    assert "10 AM" in updated.json()["message"]

    login("member@test.com")
    assert len(client.get("/api/notices").json()) == 1
    assert client.delete(f"/api/admin/notices/{notice_id}").status_code == 403

    login("admin@test.com")
    assert client.delete(f"/api/admin/notices/{notice_id}").status_code == 200
    assert client.delete(f"/api/admin/notices/{notice_id}").status_code == 404
