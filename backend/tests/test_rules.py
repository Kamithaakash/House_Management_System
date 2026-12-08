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


def test_rules_require_auth():
    assert client.get("/api/rules").status_code == 401


def test_member_cannot_modify_rules():
    login("member@test.com")
    assert client.get("/api/rules").status_code == 200
    assert client.post("/api/admin/rules", json={"title": "Curfew", "description": "Lock gate at 11pm"}).status_code == 403


def test_admin_crud_and_member_read():
    login("admin@test.com")
    created = client.post(
        "/api/admin/rules",
        json={"title": "Quiet Hours", "description": "Keep noise low after 10:30 PM", "sort_order": 1},
    )
    assert created.status_code == 201
    rule_id = created.json()["id"]

    updated = client.put(
        f"/api/admin/rules/{rule_id}",
        json={"title": "Quiet Hours", "description": "Keep noise low after 11:00 PM", "sort_order": 1},
    )
    assert updated.status_code == 200
    assert "11:00 PM" in updated.json()["description"]

    login("member@test.com")
    listed = client.get("/api/rules")
    assert listed.status_code == 200
    assert len(listed.json()) == 1
    assert client.put(f"/api/admin/rules/{rule_id}", json={"title": "X", "description": "Y"}).status_code == 403
    assert client.delete(f"/api/admin/rules/{rule_id}").status_code == 403

    login("admin@test.com")
    assert client.delete(f"/api/admin/rules/{rule_id}").status_code == 200
    assert client.delete(f"/api/admin/rules/{rule_id}").status_code == 404
    assert client.get("/api/rules").json() == []
