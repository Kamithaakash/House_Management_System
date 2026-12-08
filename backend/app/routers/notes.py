from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import MemberNote, User
from app.schemas.notes import MemberNoteResponse, MemberNoteUpsert
from app.security import get_current_user

router = APIRouter(prefix="/api/members", tags=["Member Notes"])


@router.get("/notes", response_model=list[MemberNoteResponse])
def list_my_member_notes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return only notes written by current_user."""
    return (
        db.query(MemberNote)
        .filter(MemberNote.owner_id == current_user.id)
        .all()
    )


@router.put("/{target_user_id}/note", response_model=MemberNoteResponse)
def upsert_member_note(
    target_user_id: int,
    data: MemberNoteUpsert,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if target_user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot add a note for yourself")

    target = db.query(User).filter(User.id == target_user_id, User.is_active.is_(True)).first()
    if not target:
        raise HTTPException(status_code=404, detail="Member not found")

    clean_note = data.note.strip()
    if not clean_note:
        raise HTTPException(status_code=422, detail="Note cannot be blank")

    row = (
        db.query(MemberNote)
        .filter(MemberNote.owner_id == current_user.id, MemberNote.target_user_id == target_user_id)
        .first()
    )
    if row:
        row.note = clean_note
        row.updated_at = datetime.now(timezone.utc)
    else:
        row = MemberNote(
            owner_id=current_user.id,
            target_user_id=target_user_id,
            note=clean_note,
        )
        db.add(row)

    db.commit()
    db.refresh(row)
    return row


@router.delete("/{target_user_id}/note")
def delete_member_note(
    target_user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    row = (
        db.query(MemberNote)
        .filter(MemberNote.owner_id == current_user.id, MemberNote.target_user_id == target_user_id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=404, detail="Note not found")

    db.delete(row)
    db.commit()
    return {"detail": "Note deleted"}
