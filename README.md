# DeskFlow — Smart IT Helpdesk & SLA Operations Portal

![Java](https://img.shields.io/badge/Core%20Java-21-orange?style=for-the-badge&logo=openjdk)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.4.2-6DB33F?style=for-the-badge&logo=springboot)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react)
![Tests](https://img.shields.io/badge/Tests-Passing-brightgreen?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)

**DeskFlow** is a market-ready enterprise IT Helpdesk & Client Support Portal built with **Core Java 21**, **Spring Boot**, **React JS**, and **modern Web Technologies (HTML5, CSS3, ES6+)**. It combines a Kanban & List service desk with a **Core Java Smart Triage Engine** that automatically classifies incoming issues, routes them to the right engineering team, and sets SLA response deadlines.

---

## Live Application Previews

### 1. Support Kanban Board & Live SLA Monitoring
Track open queues, high/critical alerts, SLA countdowns, and ticket lifecycle stages (`OPEN` → `IN PROGRESS` → `RESOLVED` → `CLOSED`).

![DeskFlow Kanban Board](docs/images/deskflow-kanban.png)

### 2. Searchable Ticket Register View
Filter by priority, category, or search by ticket key, title, or assignee, and export the service desk queue to CSV.

![DeskFlow Ticket List](docs/images/deskflow-list.png)

### 3. OpenAPI / Swagger REST Documentation
Interactive REST API explorer at `/swagger-ui.html`.

![DeskFlow Swagger API Docs](docs/images/deskflow-swagger.png)

---

## Key Features

- **Core Java Smart Auto-Triage (`TicketTriageEngine.java`):** Analyzes ticket titles and descriptions using keyword dictionaries (`Map<Category, Set<String>>`) to auto-assign Category (`ACCESS`, `NETWORK`, `HARDWARE`, `SOFTWARE_BUG`, `BILLING`), Priority (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`), Support Team, and SLA hours (`4h` / `8h` / `24h` / `48h`).
- **Live Triage Preview in React:** As users type a support request, the modal queries `/api/tickets/triage-preview` in real time to display the recommended team and SLA before submission.
- **Kanban + Table Dual Views:** Switch smoothly between Kanban workflow columns and a sortable/filterable list view.
- **Ticket Detail & Audit Comments:** Update status, reassign engineers, and post timestamped activity comments backed by a one-to-many JPA model (`Ticket` + `TicketComment`).
- **One-Click CSV Export:** Download filtered/complete ticket data for weekly IT operations reporting.

---

## Architecture Overview

```
+-----------------------+       HTTP / JSON       +----------------------------------+
|   React 18 Frontend   | <---------------------> |    Spring Boot 3.4 REST API      |
|  (Kanban + List UI)   |                         |  Controllers -> Services -> JPA  |
|   localhost:5174      |                         |  Core Java: TicketTriageEngine   |
+-----------------------+                         +----------------+-----------------+
                                                                   |
                                                                   v
                                                          +-----------------+
                                                          |   H2 / SQL DB   |
                                                          +-----------------+
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Core Logic** | Core Java 21 (Collections `Map`/`Set`, Switch Expressions, Records, Streams) |
| **Backend** | Spring Boot 3.4.2, Spring Web, Spring Data JPA, Jakarta Validation, Springdoc OpenAPI |
| **Database** | H2 SQL Database (swappable to MySQL / PostgreSQL) |
| **Frontend** | React 18, Vite, HTML5, CSS3, Lucide Icons, Fetch API |
| **Testing & CI** | JUnit 5, Spring MockMvc, Vitest, React Testing Library, GitHub Actions |

---

## Quick Start (Run Locally)

### Prerequisites
- **Java 21+** and **Maven 3.9+**
- **Node.js 20+** and **npm**

### 1. Start the Spring Boot Backend (`port 8081`)
```bash
cd backend
mvn spring-boot:run
```
- API Base URL: `http://localhost:8081/api`
- Swagger UI: `http://localhost:8081/swagger-ui.html`
- H2 Console: `http://localhost:8081/h2-console`

### 2. Start the React Frontend (`port 5174`)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5174` in your browser.

---

## Running Automated Tests

```bash
# Backend unit + MockMvc integration tests (4 tests)
cd backend
mvn test

# Frontend component tests & production build
cd frontend
npm test
npm run build
```

---

## Core REST Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/tickets` | List/search/filter tickets (`search`, `status`, `priority`, `category`) |
| `GET` | `/api/tickets/stats` | Queue metrics, SLA breach count & category breakdown |
| `GET` | `/api/tickets/triage-preview` | Real-time auto-triage category, priority, team & SLA preview |
| `POST` | `/api/tickets` | Create a new ticket (auto-triaged by default) |
| `PATCH` | `/api/tickets/{id}` | Update ticket status, priority, or assignee |
| `GET` | `/api/tickets/{id}/comments` | Fetch ticket audit trail and replies |
| `POST` | `/api/tickets/{id}/comments` | Add a support comment |
| `GET` | `/api/tickets/export` | Export all tickets to CSV |

---

## Author
**Dude Aravind** — Full Stack & AI Engineer  
[GitHub](https://github.com/novaknightx) · [Portfolio](https://novaknightx.github.io/dude-profile)
