# Devansh Rahatal — Data Analyst & Business Intelligence Portfolio

Official repository for the personal Data Analytics and Business Intelligence portfolio of **Devansh Rahatal** (CPI: 9.15, B.Tech in Artificial Intelligence & Data Science). 

This web application features a responsive dark-mode architecture built with vanilla HTML5, CSS3, ES6 JavaScript, GSAP animations, interactive skill analytics, an authentic bash terminal contact form, and **HeroBot**—an embedded portfolio AI assistant.

---

## Technical Overview & Key Features

- **Interactive Skill Radar & Analytics**: Dynamic visual radar breakdown highlighting core competencies across Business Intelligence, SQL & Data Warehousing, Data Analysis, and Machine Learning.
- **HeroBot Portfolio AI Assistant**: Embedded zero-latency chatbot engineered to answer recruiter queries regarding project architecture, academic CPI, technical certifications, and resume access.
- **Bash Terminal Contact Interface**: Interactive Linux-inspired shell interface for message transmission and contact inquiry.

---

## Featured Data Analytics Projects

### 1. ReadmitIQ — Patient Readmission Risk Analyzer
- **Domain**: Healthcare Data Analytics & Predictive Risk Modeling
- **Architecture**: 6-table MySQL star schema ETL data warehouse processing 100,000+ EHR records.
- **Implementation**: XGBoost classification model with SMOTE class balancing (0.65 ROC-AUC, 43.4% recall) and sub-100ms FastAPI REST API containerized using Docker.
- **Visualization**: 4-page interactive Power BI dashboard covering Executive Overview, Clinical Risk, Patient Explorer, and Model Performance.

### 2. DriveGuard — Driver State Monitoring & Safety Analytics
- **Domain**: Computer Vision & Telemetry Forensic Analytics
- **Architecture**: 30 FPS real-time vision pipeline utilizing OpenCV and MediaPipe 3D Face Mesh tracking Eye Aspect Ratio (EAR < 0.23) and Mouth Aspect Ratio (MAR > 0.6).
- **Implementation**: 0–100% fatigue scoring engine triggering escalating local audio sirens and automated SMTP emergency SOS emails within 15 seconds.
- **Visualization**: Forensic analytics engine processing continuous 10-metric CSV logs into Matplotlib trend charts and A–F graded PDF safety reports.

### 3. Zomato Operations Intelligence — Executive & Logistics Dashboard
- **Domain**: Logistics Analytics & Business Intelligence
- **Architecture**: Production MySQL star schema warehouse featuring 7 dimension tables and 2 fact tables (`fact_orders`, `fact_payments`).
- **Implementation**: Python data simulation pipeline modeling 18 months of logistics operations (119,994 orders, 123,275 payment attempts across 15 Indian cities).
- **Visualization**: 38 custom DAX measures powering a 3-page Power BI dashboard (Executive & Financial, Operations & Delivery, Customer Behavior & Churn).

---

## Core Technical Competencies

- **Business Intelligence**: Power BI, DAX, Power Query, Executive Dashboarding, Matplotlib, Seaborn
- **Databases & Warehousing**: MySQL, Star Schema Data Warehousing, CTEs, Window Functions, Dimensional Modeling
- **Python & Data Analytics**: Pandas, NumPy, Exploratory Data Analysis (EDA), Scikit-Learn, XGBoost, Inferential Statistics
- **Deployment & Engineering**: FastAPI, Docker, Git, RESTful APIs, Linux/Bash Scripting

---

## Academic Credentials & Certifications

- **B.Tech in Artificial Intelligence & Data Science**: ITM SLS Baroda University (CPI: 9.15 | 2023 – 2027)
- **Data Analytics & BI Training**: LinuxWorld Informatics Pvt. Ltd. (2026)
- **Analytics Project Certification**: LinuxWorld Informatics Pvt. Ltd. (2026)
- **Python, Data Analysis & AI**: Edunet Foundation | SAP Code Unnati (2025)
- **Machine Learning & SAP Analytics**: Edunet Foundation | SAP Code Unnati (2026)

---

## Contact Form Setup

The contact form posts to `api/contact.js`, a Vercel serverless function that emails each message to Devansh through [Resend](https://resend.com). Hitting **Reply** on the email answers the visitor. It includes a hidden spam-trap field and a limit of 5 messages per visitor every 10 minutes. No npm packages are needed.

Set these in **Vercel → Project → Settings → Environment Variables**, then redeploy:

| Variable | Value |
| --- | --- |
| `RESEND_API_KEY` | Required. API key from resend.com → API Keys (starts with `re_`). |
| `CONTACT_TO` | Optional. Inbox that receives messages (defaults to `devanshrahatal@gmail.com`). Until a domain is verified in Resend, this must be the email the Resend account was created with. |
| `RESEND_FROM` | Optional. Sender address once a domain is verified, e.g. `Portfolio <contact@yourdomain.com>`. Defaults to Resend's test sender `onboarding@resend.dev`. |

To test locally, run `vercel dev`; opening `index.html` directly has no `/api` server behind it.

---

## Contact & Professional Links

- **Email**: [devanshrahatal@gmail.com](mailto:devanshrahatal@gmail.com)
- **Phone**: [phone removed]
- **LinkedIn**: [linkedin.com/in/devansh-rahatal-547016285](https://www.linkedin.com/in/devansh-rahatal-547016285/)
- **GitHub**: [github.com/devanshrahatal](https://github.com/devanshrahatal)
