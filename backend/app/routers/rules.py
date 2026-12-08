from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.schemas.rules import HouseRuleCreate, HouseRuleResponse, HouseRuleUpdate
from app.security import get_current_user, require_admin
from app.services import rule_service

router = APIRouter(prefix="/api", tags=["House Rules"])


@router.get("/rules", response_model=list[HouseRuleResponse])
def get_rules(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return rule_service.list_rules(db)


@router.post("/admin/rules", response_model=HouseRuleResponse, status_code=status.HTTP_201_CREATED)
def add_rule(
    data: HouseRuleCreate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return rule_service.create_rule(db, data, admin)


@router.put("/admin/rules/{rule_id}", response_model=HouseRuleResponse)
def edit_rule(
    rule_id: int,
    data: HouseRuleUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return rule_service.update_rule(db, rule_id, data, admin)


@router.delete("/admin/rules/{rule_id}")
def remove_rule(
    rule_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return rule_service.delete_rule(db, rule_id, admin)
