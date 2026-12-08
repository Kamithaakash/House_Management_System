from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AuditLog, HouseNotice, User
from app.schemas.notices import HouseNoticeCreate, HouseNoticeResponse, HouseNoticeUpdate
from app.security import get_current_user, require_admin

router = APIRouter(prefix="/api", tags=["House Notices"])


@router.get("/notices", response_model=list[HouseNoticeResponse])
def list_notices(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(HouseNotice)
        .order_by(HouseNotice.updated_at.desc(), HouseNotice.id.desc())
        .all()
    )


@router.post("/admin/notices", response_model=HouseNoticeResponse, status_code=status.HTTP_201_CREATED)
def create_notice(
    data: HouseNoticeCreate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    notice = HouseNotice(
        title=data.title.strip(),
        message=data.message.strip(),
        created_by=admin.id,
    )
    db.add(notice)
    db.flush()

    db.add(
        AuditLog(
            user_id=admin.id,
            action="create_house_notice",
            entity="house_notice",
            entity_id=notice.id,
            details={"title": notice.title},
        )
    )
    db.commit()
    db.refresh(notice)
    return notice


@router.put("/admin/notices/{notice_id}", response_model=HouseNoticeResponse)
def update_notice(
    notice_id: int,
    data: HouseNoticeUpdate,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    notice = db.query(HouseNotice).filter(HouseNotice.id == notice_id).first()
    if not notice:
        raise HTTPException(status_code=404, detail="Notice not found")

    notice.title = data.title.strip()
    notice.message = data.message.strip()
    notice.updated_at = datetime.now(timezone.utc)

    db.add(
        AuditLog(
            user_id=admin.id,
            action="update_house_notice",
            entity="house_notice",
            entity_id=notice.id,
            details={"title": notice.title},
        )
    )
    db.commit()
    db.refresh(notice)
    return notice


@router.delete("/admin/notices/{notice_id}")
def delete_notice(
    notice_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    notice = db.query(HouseNotice).filter(HouseNotice.id == notice_id).first()
    if not notice:
        raise HTTPException(status_code=404, detail="Notice not found")

    db.add(
        AuditLog(
            user_id=admin.id,
            action="delete_house_notice",
            entity="house_notice",
            entity_id=notice.id,
            details={"title": notice.title},
        )
    )
    db.delete(notice)
    db.commit()
    return {"detail": "Notice deleted"}
