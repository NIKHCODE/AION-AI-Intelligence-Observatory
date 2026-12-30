
from fastapi import APIRouter, HTTPException

from app.services.persistence_service import PersistenceService

router = APIRouter()
persistence_service = PersistenceService()


@router.get(
    "",
    summary="List saved investigations",
)
async def list_investigations():
    try:
        return {
            "investigations": persistence_service.list_investigations()
        }
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Failed to retrieve investigation history.",
        ) from exc


@router.get(
    "/{investigation_id}",
    summary="Retrieve a saved investigation",
)
async def get_investigation(investigation_id: str):
    try:
        investigation = persistence_service.get_investigation(
            investigation_id
        )

        if investigation is None:
            raise HTTPException(
                status_code=404,
                detail="Investigation not found.",
            )

        return investigation

    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Failed to retrieve the investigation.",
        ) from exc


@router.delete(
    "/{investigation_id}",
    summary="Delete a saved investigation",
)
async def delete_investigation(investigation_id: str):
    try:
        deleted = persistence_service.delete_investigation(
            investigation_id
        )

        if not deleted:
            raise HTTPException(
                status_code=404,
                detail="Investigation not found.",
            )

        return {
            "message": "Investigation deleted successfully.",
            "investigation_id": investigation_id,
        }

    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Failed to delete the investigation.",
        ) from exc
