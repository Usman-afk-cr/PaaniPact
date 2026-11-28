# PaaniPact

**A location-based agricultural water-sharing and intelligent irrigation management platform.**

PaaniPact is designed to help farmers discover nearby agricultural tubewells, compare water availability and rates, manage bookings, and coordinate shared irrigation more fairly. It combines a web application and API backend with an irrigation-planning component based on AquaCrop.

> **Project status:** Hackathon prototype / active development. Features and setup details may evolve as the project is improved.

## Table of Contents

- [The Problem](#the-problem)
- [Our Solution](#our-solution)
- [Core Features](#core-features)
- [How the Platform Works](#how-the-platform-works)
- [FairTurn and FairCost](#fairturn-and-faircost)
- [AquaCrop Integration](#aquacrop-integration)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [Configuration and Security](#configuration-and-security)
- [Current Scope and Future Improvements](#current-scope-and-future-improvements)
- [Contributing](#contributing)
- [License](#license)

## The Problem

Access to irrigation water can be difficult to coordinate when farmers depend on shared or privately operated tubewells. Farmers may have limited visibility into nearby water sources, their availability, and their rates. When several farmers need water around the same time, informal scheduling can also create conflicts and may not account for differences in crop water requirements.

## Our Solution

PaaniPact provides a digital workflow for discovering tubewells and coordinating irrigation access. Tubewell owners can register water sources and manage availability, while farmers can explore nearby options and request available slots. For shared-water scenarios, the platform introduces **FairTurn** and **FairCost** to support more transparent allocation and cost distribution.

The project also includes an AquaCrop-based component intended to bring crop-water requirements and irrigation impact into planning decisions.

## Core Features

- **User authentication:** Registration and login for platform users.
- **Tubewell registration:** Owners can register tubewells with location and rate information.
- **Location-based discovery:** Explore available tubewells using their geographic locations.
- **Availability management:** Manage the time slots during which a tubewell can be used.
- **Booking workflow:** Farmers can request available slots, with booking-conflict checks.
- **Shared irrigation coordination:** Create and manage water-sharing sessions.
- **FairTurn:** Support irrigation-turn allocation using farmer and crop-need information.
- **FairCost:** Support a more transparent distribution of shared irrigation costs.
- **AquaCrop integration:** Run crop and irrigation scenarios through the integrated AquaCrop engine.

> The exact availability of each feature depends on the current implementation and configuration in the repository. This README describes the intended project workflow, not a claim that every future enhancement is complete.

## How the Platform Works

1. A user registers and signs in.
2. A tubewell owner registers a tubewell and provides its location and rate.
3. Farmers discover nearby tubewells and review their availability.
4. A farmer requests an available booking slot.
5. For shared irrigation, participants can be organized into a sharing session.
6. The allocation workflow calculates FairTurn and FairCost results.
7. Crop and irrigation scenarios can be evaluated using the AquaCrop component where configured.

## FairTurn and FairCost

### FairTurn

FairTurn is intended to make shared irrigation scheduling more need-aware. Rather than relying only on a simple first-come, first-served order, allocation can consider relevant farmer and crop information so that urgent irrigation needs can be reflected in the schedule.

### FairCost

FairCost is intended to make shared irrigation expenses more transparent by calculating a distribution of costs among participants according to the sharing-session allocation and available input data.

**Important:** These are decision-support mechanisms. Their outputs depend on the quality and completeness of the data supplied to the platform. They should be reviewed by users before being treated as final operational decisions.

## AquaCrop Integration

PaaniPact includes an AquaCrop engine integration for crop-water and irrigation scenario analysis. AquaCrop is a crop-growth model developed by the Food and Agriculture Organization of the United Nations (FAO).

The integration is intended to support analysis such as:

- Crop-water requirement estimation.
- Irrigation scenario evaluation.
- Exploring the impact of limited water availability on crop performance.
- Supplying crop-related indicators to the broader irrigation-planning workflow.

Model outputs depend on the crop, climate, soil, management inputs, model configuration, and available data. They are estimates for decision support, not guaranteed yield predictions.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, JavaScript |
| Backend | Python, FastAPI |
| API server | Uvicorn |
| Database | SQL Server (project database integration) |
| Crop and irrigation modelling | AquaCrop engine integration |
| API testing/documentation | FastAPI interactive API documentation (Swagger UI) |
| Version control | Git and GitHub |

## Project Structure

```text
PaaniPact/
├── backend/
│   ├── app/
│   │   ├── routers/          # API route modules
│   │   ├── services/         # Business logic and integrations
│   │   └── ...               # Application configuration and schemas
│   └── ...                   # Backend dependencies and supporting files
│
├── frontend/
│   ├── src/                  # React application source
│   ├── public/               # Static assets
│   ├── .env.example          # Frontend environment template
│   └── ...                   # Vite configuration and dependencies
│
└── README.md
```

The structure above is a high-level guide. Refer to the actual folders and files for the latest implementation.

## Getting Started

### Prerequisites

Install the following before running the project:

- Python 3.10 or a compatible version supported by the backend dependencies.
- Node.js and npm.
- SQL Server, if using the SQL Server-backed application workflow.
- Git.

### 1. Clone the repository

```bash
git clone https://github.com/Usman-afk-cr/PaaniPact.git
cd PaaniPact
```

### 2. Set up the backend

Open a terminal in the project root, then:

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
```

Install backend dependencies using the dependency file present in `backend`. For example, if `requirements.txt` exists:

```powershell
pip install -r requirements.txt
```

Configure the backend database connection and other required settings using the configuration expected by the backend code. Do not commit local credentials or secret values.

### 3. Set up the frontend

Open a **second terminal** in the project root:

```powershell
cd frontend
npm install
```

Create your local development environment file from the example:

```powershell
Copy-Item .env.example .env.development
```

Review `.env.development` and set the API base URL to the address where your backend is running. The local development environment file is intentionally excluded from Git.

## Running the Application

### Start the backend

From the `backend` directory, with the virtual environment activated:

```powershell
uvicorn app.main:app --reload
```

The local API is expected to be available at:

```text
http://127.0.0.1:8000
```

### Start the frontend

From the `frontend` directory, in the second terminal:

```powershell
npm run dev
```

Vite will print the local frontend URL in the terminal. Open that URL in your browser.

### Build the frontend

From the `frontend` directory:

```powershell
npm run build
```

## API Documentation

When the backend is running, open FastAPI's interactive documentation:

- Swagger UI: `http://127.0.0.1:8000/docs`
- OpenAPI schema: `http://127.0.0.1:8000/openapi.json`

Use the API documentation to inspect the currently available endpoints, request schemas, authentication requirements, and responses.

## Configuration and Security

- Never commit `.env` files containing local configuration or credentials.
- Never publish database passwords, JWT signing secrets, API keys, access tokens, or private certificates.
- Use `.env.example` for safe placeholder configuration only.
- Configure the database connection locally according to the backend's settings.
- Use test data while developing and verify all inputs before using the platform with real farmers or operational irrigation data.

## Current Scope and Future Improvements

Potential areas for continued development include:

- More extensive testing of booking conflicts and concurrent slot requests.
- Better validation and explanation of FairTurn/FairCost allocation results.
- Calibration and validation of crop-water estimates with locally relevant agronomic data.
- Clear explanations of model assumptions and uncertainty.
- Improved map-based discovery and usability on low-bandwidth devices.
- Deployment, monitoring, automated tests, and CI/CD.
- More complete documentation of database setup and API workflows.

## Contributing

Contributions, suggestions, and issue reports are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Make and test your changes.
4. Commit your changes with a clear message.
5. Open a pull request describing the change.

## License

No license has been specified yet. Unless a license is added to this repository, the code should not be assumed to be available for reuse, modification, or redistribution under an open-source license.

---

**Repository:** [github.com/Usman-afk-cr/PaaniPact](https://github.com/Usman-afk-cr/PaaniPact)
