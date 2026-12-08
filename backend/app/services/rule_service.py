from datetime import datetime, timezone
from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models import AuditLog, HouseRule, User
from app.schemas.rules import HouseRuleCreate, HouseRuleUpdate


def list_rules(db: Session) -> list[HouseRule]:
    """Return all house rules ordered by sort_order, then id."""
    return (
        db.query(HouseRule)
        .order_by(HouseRule.sort_order.asc(), HouseRule.id.asc())
        .all()
    )


def create_rule(db: Session, data: HouseRuleCreate, admin: User) -> HouseRule:
    rule = HouseRule(
        title=data.title.strip(),
        description=data.description.strip(),
        sort_order=data.sort_order,
        created_by=admin.id,
    )
    db.add(rule)
    db.flush()

    db.add(
        AuditLog(
            user_id=admin.id,
            action="create_house_rule",
            entity="house_rule",
            entity_id=rule.id,
            details={"title": rule.title, "sort_order": rule.sort_order},
        )
    )
    db.commit()
    db.refresh(rule)
    return rule


def update_rule(db: Session, rule_id: int, data: HouseRuleUpdate, admin: User) -> HouseRule:
    rule = db.query(HouseRule).filter(HouseRule.id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")

    rule.title = data.title.strip()
    rule.description = data.description.strip()
    rule.sort_order = data.sort_order
    rule.updated_at = datetime.now(timezone.utc)

    db.add(
        AuditLog(
            user_id=admin.id,
            action="update_house_rule",
            entity="house_rule",
            entity_id=rule.id,
            details={"title": rule.title, "sort_order": rule.sort_order},
        )
    )
    db.commit()
    db.refresh(rule)
    return rule


def delete_rule(db: Session, rule_id: int, admin: User) -> dict:
    rule = db.query(HouseRule).filter(HouseRule.id == rule_id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")

    db.add(
        AuditLog(
            user_id=admin.id,
            action="delete_house_rule",
            entity="house_rule",
            entity_id=rule.id,
            details={"title": rule.title},
        )
    )
    db.delete(rule)
    db.commit()
    return {"detail": "Rule deleted"}
