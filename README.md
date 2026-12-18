# Devansh Rahatal — Data Analyst & Business Intelligence Portfolio

Official repository for the personal Data Analytics and Business Intelligence portfolio of **Devansh Rahatal** (CGPA: 9.13, B.Tech in Artificial Intelligence & Data Science). 

This web application features a responsive dark-mode architecture built with vanilla HTML5, CSS3, ES6 JavaScript, GSAP animations, interactive skill analytics, an authentic bash terminal contact form, and **HeroBot**—an embedded portfolio AI assistant.

---

## Technical Overview & Key Features

- **Interactive Skill Radar & Analytics**: Dynamic visual radar breakdown highlighting core competencies across Business Intelligence, SQL & Data Warehousing, Data Analysis, and Machine Learning.
- **HeroBot Portfolio AI Assistant**: Embedded zero-latency chatbot engineered to answer recruiter queries regarding project architecture, academic CGPA, technical certifications, and resume access.
- **Bash Terminal Contact Interface**: Interactive Linux-inspired shell interface for message transmission and contact inquiry.

---

## Featured Projects (newest first)

### 1. ISMS Manager — Information Security & Compliance Portal
- **Domain**: Information Security Governance (ISO/IEC 27001:2022)
- **Architecture**: Full-stack React, TypeScript, Node.js/Express and Supabase (PostgreSQL) app with 16 normalized tables, managing 93 Annex A controls across 2 legal entities.
- **Implementation**: 37 REST API endpoints, 6-role access control, 4-Eyes approval workflows, document hygiene scanning, revision tracking and immutable audit logging.
- **Reporting**: 1-click auditor exports. Built in-house at Naabhik Solutions, so there is no public repository.

### 2. Zomato Operations Intelligence — Executive & Logistics Dashboard
- **Domain**: Logistics Analytics & Business Intelligence
- **Architecture**: Production MySQL star schema warehouse featuring 7 dimension tables and 2 fact tables (`fact_orders`, `fact_payments`).
- **Implementation**: Python data simulation pipeline modeling 18 months of logistics operations (119,994 orders, 123,275 payment attempts across 15 Indian cities).
- **Visualization**: 38 custom DAX measures powering a 3-page Power BI dashboard (Executive & Financial, Operations & Delivery, Customer Behavior & Churn).

### 3. ReadmitIQ — Patient Readmission Risk Analyzer
- **Domain**: Healthcare Data Analytics & Predictive Risk Modeling
- **Architecture**: 6-table MySQL star schema ETL data warehouse processing 100,000+ EHR records.
- **Implementation**: XGBoost classification model with SMOTE class balancing (0.65 ROC-AUC, 43.4% recall) and sub-100ms FastAPI REST API containerized using Docker.
- **Visualization**: 4-page interactive Power BI dashboard covering Executive Overview, Clinical Risk, Patient Explorer, and Model Performance.

### 4. DriveGuard — Driver State Monitoring & Safety Analytics
- **Domain**: Computer Vision & Telemetry Forensic Analytics
- **Architecture**: 30 FPS real-time vision pipeline utilizing OpenCV and MediaPipe 3D Face Mesh tracking Eye Aspect Ratio (EAR < 0.23) and Mouth Aspect Ratio (MAR > 0.6).
- **Implementation**: 0–100% fatigue scoring engine triggering escalating local audio sirens and automated SMTP emergency SOS emails within 15 seconds.
- **Visualization**: Forensic analytics engine processing continuous 10-metric CSV logs into Matplotlib trend charts and A–F graded PDF safety reports.

---

## Core Technical Competencies

- **Business Intelligence**: Power BI, DAX, Power Query, Executive Dashboarding, Matplotlib, Seaborn
- **Databases & Warehousing**: MySQL, Star Schema Data Warehousing, CTEs, Window Functions, Dimensional Modeling
- **Python & Data Analytics**: Pandas, NumPy, Exploratory Data Analysis (EDA), Scikit-Learn, XGBoost, Inferential Statistics
- **Deployment & Engineering**: FastAPI, Docker, Git, RESTful APIs, Linux/Bash Scripting

---

## Academic Credentials & Certifications

- **B.Tech in Artificial Intelligence & Data Science**: ITM SLS Baroda University (CGPA: 9.13 / 10 | 2023 – 2027)
- **Industrial Training in Data Analytics & Business Intelligence**: LinuxWorld Informatics Pvt. Ltd. (2026)
- **Analytics Project Certification**: LinuxWorld Informatics Pvt. Ltd. (2026)
- **Foundation Course in Python, Data Analysis & Artificial Intelligence**: Edunet Foundation | SAP Code Unnati (2025)
- **Advanced Course in Machine Learning, Deep Learning & SAP Analytics**: Edunet Foundation | SAP Code Unnati (2026)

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

## Code Layout

Plain HTML, CSS and JavaScript with no build step. `index.html` loads the scripts in `js/` in this order; they share top-level names, so the order matters:

| File | What it handles |
| --- | --- |
| `js/core.js` | Shared setup: GSAP, the reduced-motion flag, Lenis smooth scrolling |
| `js/intro.js` | Boot screen, scroll progress bar, hero entrance and hero loops |
| `js/interface.js` | Scroll reveals, section titles, skills accordion, back-to-top, mobile menu |
| `js/effects.js` | Cursor, timeline, typewriter, background network, ripples, image viewer, card tilt |
| `js/navigation.js` | Active-section nav pill, background colour shift, magnetic buttons, skill bars |
| `js/contact.js` | Contact form (posts to `api/contact.js`), copy buttons, local time |
| `js/sections.js` | Contact headline glitch, skills radar, stat counters, certificates strip |
| `js/popups.js` | Gooey morph helper and the timed resume preview |
| `js/herobot.js` | HeroBot chat assistant and its answers |
| `js/extras.js` | Project case studies and the easter egg |

## Site Files & Hosting Notes

| File | Purpose |
| --- | --- |
| `404.html` | Themed "page not found" page; Vercel serves it for unknown URLs |
| `robots.txt`, `sitemap.xml` | Help search engines find and index the site |
| `vercel.json` | Caches files in `assets/` for a day |
| `assets/og-image.jpg` | 1200×630 preview image for links shared on LinkedIn, WhatsApp and X |

**Visitor stats:** the page loads Vercel Web Analytics. Turn it on in the Vercel dashboard under **Analytics → Enable**; until then the script returns 404 and nothing is collected.

**Easter egg:** type `sql` anywhere on the page (outside a text box).

## Contact & Professional Links

- **Email**: [devanshrahatal@gmail.com](mailto:devanshrahatal@gmail.com)
- **LinkedIn**: [linkedin.com/in/devansh-rahatal-547016285](https://www.linkedin.com/in/devansh-rahatal-547016285/)
- **GitHub**: [github.com/devanshrahatal](https://github.com/devanshrahatal)
