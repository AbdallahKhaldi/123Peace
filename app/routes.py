# app/routes.py
from fastapi import APIRouter, Depends, Request, UploadFile
from fastapi import Form as FForm, File as FFile
from fastapi.responses import HTMLResponse, RedirectResponse, JSONResponse
from fastapi.templating import Jinja2Templates
from sqlmodel import select
from .db import get_session
from .models import Organization, Program, Indicator, Datapoint
from sqlmodel import Session
from datetime import datetime
import io
import pandas as pd
from .models import (
    Project, Event, Attachment, Form, FormQuestion, FormResponse, FormAnswer, QuestionType
)
from dateutil.parser import parse as dtparse
import secrets, os, shutil
from typing import List
from .routes_auth import require_login  # reuse the helper
from .security import generate_csrf_token

router = APIRouter()
templates = Jinja2Templates(directory="app/templates")

# ---------- Helpers ----------
def get_active_org(session: Session) -> Organization:
    # For hackathon: single-org mode. Create if missing.
    org = session.exec(select(Organization)).first()
    if not org:
        org = Organization(name="Demo NGO")
        session.add(org)
        session.commit()
        session.refresh(org)
    return org

# ---------- Pages ----------
@router.get("/", response_class=HTMLResponse)
def home(request: Request, session: Session = Depends(get_session)):
    require_login(request, session)
    org = get_active_org(session)
    total_programs = session.exec(select(Program).where(Program.org_id == org.id)).all()
    total_indicators = session.exec(select(Indicator).where(Indicator.org_id == org.id)).all()
    total_datapoints = session.exec(select(Datapoint).where(Datapoint.org_id == org.id)).all()
    return templates.TemplateResponse(
        "dashboard.html",
        {
            "request": request,
            "org": org,
            "programs": total_programs,
            "indicators": total_indicators,
            "datapoints_count": len(total_datapoints),
        },
    )

@router.get("/programs", response_class=HTMLResponse)
def programs_page(request: Request, session: Session = Depends(get_session)):
    require_login(request, session)
    org = get_active_org(session)
    programs = session.exec(select(Program).where(Program.org_id == org.id)).all()
    return templates.TemplateResponse(
        "programs.html",
        {"request": request, "org": org, "programs": programs},
    )

@router.post("/programs/create")
def create_program(
    request: Request,
    name: str = FForm(...),
    description: str = FForm(""),
    session: Session = Depends(get_session),
):
    require_login(request, session)
    org = get_active_org(session)
    p = Program(org_id=org.id, name=name, description=description)
    session.add(p)
    session.commit()
    return RedirectResponse("/programs", status_code=303)

@router.get("/indicators", response_class=HTMLResponse)
def indicators_page(
    request: Request,
    program_id: int | None = None,
    session: Session = Depends(get_session),
):
    require_login(request, session)
    org = get_active_org(session)
    programs = session.exec(select(Program).where(Program.org_id == org.id)).all()

    query = select(Indicator).where(Indicator.org_id == org.id)
    if program_id:
        query = query.where(Indicator.program_id == program_id)
    indicators = session.exec(query).all()

    return templates.TemplateResponse(
        "indicators.html",
        {
            "request": request,
            "org": org,
            "programs": programs,
            "indicators": indicators,
            "active_program_id": program_id,
        },
    )

@router.post("/indicators/create")
def create_indicator(
    request: Request,
    program_id: int = FForm(...),
    name: str = FForm(...),
    unit: str = FForm(...),
    baseline: float | None = FForm(None),
    target: float | None = FForm(None),
    frequency: str = FForm("monthly"),
    session: Session = Depends(get_session),
):
    require_login(request, session)
    org = get_active_org(session)
    ind = Indicator(
        org_id=org.id,
        program_id=program_id,
        name=name,
        unit=unit,
        baseline=baseline,
        target=target,
        frequency=frequency,
    )
    session.add(ind)
    session.commit()
    return RedirectResponse(f"/indicators?program_id={program_id}", status_code=303)

@router.get("/upload", response_class=HTMLResponse)
def upload_page(request: Request, session: Session = Depends(get_session)):
    require_login(request, session)
    org = get_active_org(session)
    indicators = session.exec(select(Indicator).where(Indicator.org_id == org.id)).all()
    return templates.TemplateResponse(
        "upload.html", {"request": request, "org": org, "indicators": indicators}
    )

@router.post("/upload")
async def upload_csv(
    request: Request,
    indicator_id: int = FForm(...),
    file: UploadFile = FFile(...),
    session: Session = Depends(get_session),
):
    require_login(request, session)
    org = get_active_org(session)

    raw = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(raw))
    except Exception:
        df = pd.read_excel(io.BytesIO(raw))

    df.columns = [c.strip().lower() for c in df.columns]
    required = {"observed_at", "value"}
    if not required.issubset(df.columns):
        missing = required - set(df.columns)
        return JSONResponse(
            {"ok": False, "error": f"Missing required columns: {', '.join(missing)}"},
            status_code=400,
        )

    df["observed_at"] = pd.to_datetime(df["observed_at"], errors="coerce").dt.date
    df = df.dropna(subset=["observed_at", "value"]).copy()

    rows = []
    for r in df.to_dict("records"):
        rows.append(
            Datapoint(
                org_id=org.id,
                indicator_id=indicator_id,
                value=float(r["value"]),
                observed_at=r["observed_at"],
                location=r.get("location"),
                source=r.get("source"),
            )
        )
    if rows:
        session.add_all(rows)
        session.commit()

    return RedirectResponse("/", status_code=303)

@router.get("/report", response_class=HTMLResponse)
def report_page(
    request: Request,
    program_id: int,
    session: Session = Depends(get_session),
):
    require_login(request, session)
    org = get_active_org(session)
    program = session.get(Program, program_id)
    indicators = session.exec(
        select(Indicator).where(Indicator.program_id == program_id)
    ).all()
    return templates.TemplateResponse(
        "report.html",
        {"request": request, "org": org, "program": program, "indicators": indicators},
    )

# ---------- API: time series (monthly) ----------
@router.get("/api/indicator/{indicator_id}/series")
def indicator_series(request: Request, indicator_id: int, session: Session = Depends(get_session)):
    require_login(request, session)
    points = session.exec(
        select(Datapoint).where(Datapoint.indicator_id == indicator_id)
    ).all()
    if not points:
        return []
    df = pd.DataFrame(
        [{"observed_at": p.observed_at, "value": p.value} for p in points]
    )
    df["observed_at"] = pd.to_datetime(df["observed_at"])
    monthly = (
        df.set_index("observed_at")
        .resample("MS")
        .agg(sum_value=("value", "sum"), avg_value=("value", "mean"), n=("value", "count"))
        .reset_index()
    )
    monthly["month"] = monthly["observed_at"].dt.strftime("%Y-%m")
    out = monthly[["month", "sum_value", "avg_value", "n"]].to_dict("records")
    return out

# ---------- Projects ----------
@router.get("/projects", response_class=HTMLResponse)
def projects_page(request: Request, session: Session = Depends(get_session)):
    require_login(request, session)
    org = get_active_org(session)
    projects = session.exec(select(Project).where(Project.org_id == org.id)).all()
    return templates.TemplateResponse("projects.html",
        {"request": request, "org": org, "projects": projects})

@router.post("/projects/create")
def projects_create(
    request: Request,
    name: str = FForm(...),
    description: str = FForm(""),
    session: Session = Depends(get_session)
):
    require_login(request, session)
    org = get_active_org(session)
    p = Project(org_id=org.id, name=name, description=description)
    session.add(p); session.commit()
    return RedirectResponse("/projects", status_code=303)

# ---------- Events ----------
@router.get("/events", response_class=HTMLResponse)
def events_page(request: Request, project_id: int | None = None, session: Session = Depends(get_session)):
    require_login(request, session)
    org = get_active_org(session)
    projects = session.exec(select(Project).where(Project.org_id == org.id)).all()
    q = select(Event).where(Event.org_id == org.id)
    if project_id: q = q.where(Event.project_id == project_id)
    events = session.exec(q.order_by(Event.start_date.desc())).all()
    forms = session.exec(select(Form).where(Form.org_id == org.id)).all()
    return templates.TemplateResponse("events.html",
        {"request": request, "org": org, "projects": projects, "events": events, "forms": forms, "active_project_id": project_id})

@router.post("/events/create")
def events_create(
    request: Request,
    project_id: int = FForm(...),
    title: str = FForm(...),
    start_date: str = FForm(...),
    end_date: str | None = FForm(None),
    location: str | None = FForm(None),
    before_form_id: int | None = FForm(None),
    after_form_id: int | None = FForm(None),
    session: Session = Depends(get_session),
):
    require_login(request, session)
    org = get_active_org(session)
    e = Event(
        org_id=org.id, project_id=project_id, title=title,
        start_date=dtparse(start_date).date(),
        end_date=dtparse(end_date).date() if end_date else None,
        location=location, before_form_id=before_form_id, after_form_id=after_form_id,
    )
    session.add(e); session.commit()
    return RedirectResponse("/events", status_code=303)

@router.post("/events/{event_id}/upload")
async def events_upload(
    request: Request,
    event_id: int,
    kind: str = FForm(...),
    file: UploadFile = FFile(...),
    session: Session = Depends(get_session)
):
    require_login(request, session)
    org = get_active_org(session)
    ev = session.get(Event, event_id)
    if not ev or ev.org_id != org.id: return JSONResponse({"ok": False, "error": "Not found"}, status_code=404)
    os.makedirs("app/uploads", exist_ok=True)
    ext = os.path.splitext(file.filename)[1]
    safe = f"{secrets.token_hex(12)}{ext}"
    dest = os.path.join("app/uploads", safe)
    with open(dest, "wb") as f:
        shutil.copyfileobj(file.file, f)
    att = Attachment(org_id=org.id, event_id=ev.id, kind=kind, filename=safe,
                     original_name=file.filename, mime_type=file.content_type)
    session.add(att); session.commit()
    return RedirectResponse("/events", status_code=303)

# ---------- Form Builder ----------
@router.get("/forms", response_class=HTMLResponse)
def forms_page(request: Request, session: Session = Depends(get_session)):
    require_login(request, session)
    org = get_active_org(session)
    forms = session.exec(select(Form).where(Form.org_id == org.id)).all()
    return templates.TemplateResponse("forms.html", {"request": request, "org": org, "forms": forms})

@router.post("/forms/create")
def forms_create(
    request: Request,
    name: str = FForm(...),
    description: str = FForm(""),
    is_public: bool = FForm(False),
    session: Session = Depends(get_session)
):
    require_login(request, session)
    org = get_active_org(session)
    token = secrets.token_urlsafe(10) if is_public else None
    f = Form(org_id=org.id, name=name, description=description, is_public=is_public, public_token=token)
    session.add(f); session.commit()
    return RedirectResponse(f"/forms/{f.id}/builder", status_code=303)

@router.get("/forms/{form_id}/builder", response_class=HTMLResponse)
def form_builder(request: Request, form_id: int, session: Session = Depends(get_session)):
    require_login(request, session)
    org = get_active_org(session)
    form = session.get(Form, form_id)
    if not form or form.org_id != org.id: return HTMLResponse("Not found", status_code=404)
    questions = session.exec(
        select(FormQuestion).where(FormQuestion.form_id == form.id).order_by(FormQuestion.order_idx)
    ).all()
    return templates.TemplateResponse("form_builder.html",
        {"request": request, "org": org, "form": form, "questions": questions, "qtypes": list(QuestionType)})

@router.post("/forms/{form_id}/questions/add")
def form_add_question(
    request: Request,
    form_id: int,
    text: str = FForm(...),
    qtype: str = FForm(...),
    required: bool = FForm(False),
    options: str = FForm(""),
    session: Session = Depends(get_session),
):
    require_login(request, session)
    org = get_active_org(session)
    form = session.get(Form, form_id)
    if not form or form.org_id != org.id: return RedirectResponse("/forms", status_code=303)
    count = session.exec(select(FormQuestion).where(FormQuestion.form_id == form.id)).all()
    opts = {}
    if qtype in ("select", "multiselect", "rating") and options.strip():
        opts = {"options": [o.strip() for o in options.split(",") if o.strip()]}
    q = FormQuestion(form_id=form.id, order_idx=len(count), text=text, qtype=QuestionType(qtype), required=required, options_json=opts)
    session.add(q); session.commit()
    return RedirectResponse(f"/forms/{form.id}/builder", status_code=303)

# ---------- Public Form (no login) ----------
@router.get("/f/{token}", response_class=HTMLResponse)
def public_form(request: Request, token: str, session: Session = Depends(get_session)):
    # PUBLIC: do NOT require login here
    form = session.exec(select(Form).where(Form.public_token == token, Form.is_public == True)).first()
    if not form: return HTMLResponse("Invalid link", status_code=404)
    questions = session.exec(select(FormQuestion).where(FormQuestion.form_id == form.id).order_by(FormQuestion.order_idx)).all()
    return templates.TemplateResponse("public_form.html", {"request": request, "form": form, "questions": questions})

@router.post("/f/{token}")
async def submit_public_form(token: str, request: Request, session: Session = Depends(get_session)):
    # PUBLIC: do NOT require login here
    form = session.exec(select(Form).where(Form.public_token == token, Form.is_public == True)).first()
    if not form: return HTMLResponse("Invalid link", status_code=404)
    data = await request.form()
    resp = FormResponse(org_id=form.org_id, form_id=form.id)
    session.add(resp); session.commit(); session.refresh(resp)
    questions = session.exec(select(FormQuestion).where(FormQuestion.form_id == form.id)).all()
    for q in questions:
        key = f"q_{q.id}"
        if q.qtype == QuestionType.MULTISELECT:
            vals = data.getlist(key)
            ans = FormAnswer(response_id=resp.id, question_id=q.id, value_json={"values": vals})
        else:
            val = data.get(key)
            ans = FormAnswer(response_id=resp.id, question_id=q.id, value_json={"value": val})
        session.add(ans)
    session.commit()
    return HTMLResponse("<h3>✅ Thanks! Your response was recorded.</h3>")

# ---------- Calendar API ----------
@router.get("/api/events")
def api_events(request: Request, session: Session = Depends(get_session)):
    require_login(request, session)
    org = get_active_org(session)
    events = session.exec(select(Event).where(Event.org_id == org.id)).all()
    out = []
    for e in events:
        out.append({
            "id": e.id,
            "title": e.title,
            "start": e.start_date.isoformat(),
            "end": e.end_date.isoformat() if e.end_date else e.start_date.isoformat(),
        })
    return out

# ---------- Stats API ----------
@router.get("/api/stats")
def api_stats(request: Request, session: Session = Depends(get_session)):
    require_login(request, session)
    org = get_active_org(session)
    today = datetime.utcnow().date()
    upcoming = session.exec(select(Event).where(Event.org_id == org.id, Event.start_date >= today)).all()
    recent = session.exec(select(Event).where(Event.org_id == org.id, Event.start_date < today)).all()

    def avg_rating(form_id: int | None):
        if not form_id: return None
        qids = [q.id for q in session.exec(select(FormQuestion).where(FormQuestion.form_id == form_id, FormQuestion.qtype == QuestionType.RATING)).all()]
        if not qids: return None
        answers = session.exec(select(FormAnswer).where(FormAnswer.question_id.in_(qids))).all()
        vals = []
        for a in answers:
            v = a.value_json.get("value")
            try:
                vals.append(float(v))
            except:
                pass
        return sum(vals)/len(vals) if vals else None

    scored = []
    for e in session.exec(select(Event).where(Event.org_id == org.id)).all():
        ar = avg_rating(e.after_form_id)
        if ar is not None:
            scored.append((e, ar))
    best = max(scored, key=lambda t: t[1])[0].title if scored else None
    worst = min(scored, key=lambda t: t[1])[0].title if scored else None

    return {
        "upcoming_count": len(upcoming),
        "recent_count": len(recent),
        "best_event": best,
        "worst_event": worst
    }

# ---------- Delete Endpoints ----------
@router.post("/programs/{program_id}/delete")
def delete_program(program_id: int, request: Request, session: Session = Depends(get_session)):
    """Delete a program (accessible to all logged-in users)"""
    require_login(request, session)
    org = get_active_org(session)
    program = session.get(Program, program_id)
    if program and program.org_id == org.id:
        session.delete(program)
        session.commit()
        return JSONResponse({"success": True, "message": "Program deleted successfully"})
    return JSONResponse({"success": False, "message": "Program not found"}, status_code=404)

@router.post("/indicators/{indicator_id}/delete")
def delete_indicator(indicator_id: int, request: Request, session: Session = Depends(get_session)):
    """Delete an indicator (accessible to all logged-in users)"""
    require_login(request, session)
    org = get_active_org(session)
    indicator = session.get(Indicator, indicator_id)
    if indicator and indicator.org_id == org.id:
        session.delete(indicator)
        session.commit()
        return JSONResponse({"success": True, "message": "Indicator deleted successfully"})
    return JSONResponse({"success": False, "message": "Indicator not found"}, status_code=404)

@router.post("/projects/{project_id}/delete")
def delete_project(project_id: int, request: Request, session: Session = Depends(get_session)):
    """Delete a project (accessible to all logged-in users)"""
    require_login(request, session)
    org = get_active_org(session)
    project = session.get(Project, project_id)
    if project and project.org_id == org.id:
        session.delete(project)
        session.commit()
        return JSONResponse({"success": True, "message": "Project deleted successfully"})
    return JSONResponse({"success": False, "message": "Project not found"}, status_code=404)

@router.post("/events/{event_id}/delete")
def delete_event(event_id: int, request: Request, session: Session = Depends(get_session)):
    """Delete an event (accessible to all logged-in users)"""
    require_login(request, session)
    org = get_active_org(session)
    event = session.get(Event, event_id)
    if event and event.org_id == org.id:
        # Delete associated attachments
        attachments = session.exec(select(Attachment).where(Attachment.event_id == event_id)).all()
        for att in attachments:
            try:
                os.remove(f"app/uploads/{att.filename}")
            except:
                pass
            session.delete(att)
        session.delete(event)
        session.commit()
        return JSONResponse({"success": True, "message": "Event deleted successfully"})
    return JSONResponse({"success": False, "message": "Event not found"}, status_code=404)

@router.post("/forms/{form_id}/delete")
def delete_form(form_id: int, request: Request, session: Session = Depends(get_session)):
    """Delete a form (accessible to all logged-in users)"""
    require_login(request, session)
    org = get_active_org(session)
    form = session.get(Form, form_id)
    if form and form.org_id == org.id:
        # Delete associated questions, responses, and answers
        questions = session.exec(select(FormQuestion).where(FormQuestion.form_id == form_id)).all()
        for q in questions:
            answers = session.exec(select(FormAnswer).where(FormAnswer.question_id == q.id)).all()
            for a in answers:
                session.delete(a)
            session.delete(q)

        responses = session.exec(select(FormResponse).where(FormResponse.form_id == form_id)).all()
        for r in responses:
            session.delete(r)

        session.delete(form)
        session.commit()
        return JSONResponse({"success": True, "message": "Form deleted successfully"})
    return JSONResponse({"success": False, "message": "Form not found"}, status_code=404)
