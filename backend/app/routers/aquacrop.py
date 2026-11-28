from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
from starlette.concurrency import run_in_threadpool

from app.security import get_current_user

from app.schemas_aquacrop import (
    AquaCropRunRequest,
    AquaCropSimulationRequest,
)

from app.services.aquacrop_engine.aquacrop_runner import (
    run_project,
    AquaCropError,
)

from app.services.aquacrop_engine.output_parser import (
    parse_seasonal_output,
    parse_daily_output,
    AquaCropOutputError,
)

from app.services.aquacrop_engine.project_generator import (
    get_project_options,
    create_dynamic_project,
    ProjectGenerationError,
)

from app.services.aquacrop_engine.weather_service import (
    WeatherDataError,
)


router = APIRouter(
    prefix="/aquacrop",
    tags=["AquaCrop"]
)


PROJECTS_DIR = (
    Path(__file__).resolve().parents[1]
    / "services"
    / "aquacrop_engine"
    / "projects"
).resolve()


@router.get("/options")
async def aquacrop_options(
    current_user=Depends(get_current_user),
):
    try:
        return await run_in_threadpool(
            get_project_options
        )

    except ProjectGenerationError as exc:
        raise HTTPException(
            status_code=500,
            detail=str(exc)
        )


@router.post("/simulate")
async def simulate_aquacrop(
    request: AquaCropSimulationRequest,
    current_user=Depends(get_current_user),
):
    try:
        # 1. Generate a dynamic project from farmer inputs.
        project_data = await run_in_threadpool(
            create_dynamic_project,
            request
        )

        project_dir = project_data["project_dir"]

        # 2. Run the FAO AquaCrop engine.
        engine_result = await run_in_threadpool(
            run_project,
            project_dir
        )

        # 3. Parse seasonal results.
        seasonal_result = await run_in_threadpool(
            parse_seasonal_output,
            project_dir
        )

        # 4. Parse daily results.
        daily_result = await run_in_threadpool(
            parse_daily_output,
            project_dir
        )

        return {
            "message": "AquaCrop simulation completed successfully",
            "user": current_user["email"],
            "project": project_data,
            "engine": engine_result,
            "seasonal_results": seasonal_result,
            "daily_results": daily_result,
        }

    except ProjectGenerationError as exc:
        raise HTTPException(
            status_code=400,
            detail=f"Project generation failed: {str(exc)}"
        )

    except WeatherDataError as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Weather data error: {str(exc)}"
        )

    except AquaCropError as exc:
        raise HTTPException(
            status_code=400,
            detail=f"AquaCrop execution failed: {str(exc)}"
        )

    except AquaCropOutputError as exc:
        raise HTTPException(
            status_code=500,
            detail=f"AquaCrop output parsing failed: {str(exc)}"
        )

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected AquaCrop error: {str(exc)}"
        )


@router.post("/run")
async def execute_aquacrop(
    request: AquaCropRunRequest,
    current_user=Depends(get_current_user),
):
    # Resolve and validate project directory.
    project_dir = (
        PROJECTS_DIR / request.project_id
    ).resolve()

    if project_dir.parent != PROJECTS_DIR:
        raise HTTPException(
            status_code=400,
            detail="Invalid project directory."
        )

    if not project_dir.is_dir():
        raise HTTPException(
            status_code=404,
            detail="AquaCrop project does not exist."
        )

    try:
        engine_result = await run_in_threadpool(
            run_project,
            str(project_dir)
        )

        seasonal_result = await run_in_threadpool(
            parse_seasonal_output,
            str(project_dir)
        )

        daily_result = await run_in_threadpool(
            parse_daily_output,
            str(project_dir)
        )

        return {
            "message": "AquaCrop simulation completed successfully",
            "user": current_user["email"],
            "result": {
                "engine": engine_result["engine"],
                "project": engine_result["project"],
                "status": engine_result["status"],
                "output_files": engine_result["output_files"],
                "seasonal_results": seasonal_result,
                "daily_results": daily_result,
                "engine_log": engine_result.get("engine_log", ""),
            }
        }

    except AquaCropError as exc:
        raise HTTPException(
            status_code=400,
            detail=f"AquaCrop execution failed: {str(exc)}"
        )

    except AquaCropOutputError as exc:
        raise HTTPException(
            status_code=500,
            detail=f"AquaCrop output parsing failed: {str(exc)}"
        )

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected AquaCrop error: {str(exc)}"
        )
