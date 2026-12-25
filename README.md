

\# FoodSafe AI – Intelligent Food Safety Compliance Platform



FoodSafe AI is an AI-assisted food safety compliance platform designed to support food safety monitoring, complaint management, inspections, evidence tracking, and vendor verification.



\## Technology Stack



| Component | Technologies |

|---|---|

| Frontend | React.js, JavaScript, HTML, CSS, Vite |

| Backend | Java 21, Spring Boot, Spring Data JPA, Hibernate |

| Database | MySQL |

| AI Service | Python, FastAPI, PyTorch, YOLO, BERT, XGBoost, SHAP |



\## Key Features



\- Role-based access for Citizens, Inspectors, Admins, and Authorities.

\- Vendor management and QR-based vendor verification.

\- Citizen complaint registration and tracking.

\- Inspection management and evidence handling.

\- Food safety risk assessment and dashboard analytics.

\- AI-assisted food image analysis.

\- Explainable model outputs using SHAP.

\- Complaint reminders and escalation scheduling.



\## AI Components



\- \*\*YOLO:\*\* Food image analysis and visual detection.

\- \*\*BERT:\*\* Text classification for food safety-related information.

\- \*\*XGBoost:\*\* Machine learning-based food safety prediction.

\- \*\*SHAP:\*\* Model explanation and feature importance.



AI predictions are intended as decision-support outputs and do not replace professional food safety inspections.



\## Project Structure



```text

FoodSafe-AI/

├── food-safety-frontend/

├── food-safety-backend/

├── food-safety-ai/

├── .gitignore

└── README.md

```



\## Prerequisites



\- Java Development Kit (JDK) 21

\- Node.js and npm

\- Python 3.11

\- MySQL 8

\- Git



\## Running the Project



\### Backend



Navigate to `food-safety-backend`.



Create your local `src/main/resources/application.properties` using `application.properties.example` as a reference. Configure your database credentials, JWT secret, and AI service URL.



Run:



```powershell

.\\mvnw.cmd spring-boot:run

```



Backend URL: `http://localhost:8080`



\### Frontend



Navigate to `food-safety-frontend`.



Install dependencies:



```bash

npm install

```



Start the development server:



```bash

npm run dev

```



Frontend URL: `http://localhost:5173`



\### AI Service



Navigate to `food-safety-ai`.



Create and activate a Python virtual environment, then install the dependencies listed in `requirements.txt`. Install a compatible PyTorch build for your system if required.



Start the API:



```bash

uvicorn services.api:app --host 0.0.0.0 --port 8001

```



AI service URL: `http://localhost:8001`



\## Security



\- Do not commit passwords, JWT secrets, API keys, or environment files.

\- Local configuration files and uploaded evidence are excluded from version control.

\- Dataset and development-only files are excluded from the repository.



\## Project Information



Developed as an academic major project focused on food safety compliance and AI-assisted monitoring.



