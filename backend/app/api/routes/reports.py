
from fastapi import APIRouter, HTTPException

from app.models.report import (
    ReportRequest,
    InvestigationReport,
)

from app.services.report_service import (
    ReportGenerationError,
    ReportService,
)

from app.services.persistence_service import PersistenceService


router = APIRouter()

report_service = ReportService()
persistence_service = PersistenceService()


@router.post(
    "/generate",
    response_model=InvestigationReport,
    summary="Generate and save an intelligence report",
)
async def generate_report(
    request: ReportRequest,
) -> InvestigationReport:

    try:
        # Step 1: Generate the report from the supplied graph.
        graph_data = request.model_dump(
            exclude={"investigation_id"}
        )

        report = report_service.generate(graph_data)

        # Step 2: Persist the report if an investigation ID is supplied.
        if request.investigation_id:

            saved = persistence_service.save_report(
                investigation_id=request.investigation_id,
                report=report.model_dump(mode="json"),
            )

            if not saved:
                raise HTTPException(
                    status_code=404,
                    detail="Investigation not found. Report was not saved.",
                )

        # Step 3: Return the generated report.
        return report

    except HTTPException:
        raise

    except ReportGenerationError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="An unexpected error occurred while generating the report.",
        ) from exc
