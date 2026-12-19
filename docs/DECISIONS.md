
# CS Venue Management System
# Project Decisions

## 1. Technology Stack

- Frontend: React
- Backend: Python
- API Framework: FastAPI
- Database: SQL

## 2. User Roles

- Teacher
- Administrator
- Initial Approval Authority
- Subject Head
- Principal
- Event Coordinator
- Microphone Coordinator

## 3. Booking Types

- Period-wise booking
- Day-wise booking
- Multi-day booking

## 4. Venues

| Venue | Capacity |
|---|---:|
| CS Hall | 400 |
| CS Auditorium | 400 |
| Pergola | 100 |
| Multipurpose Hall | 50–60 |

## 5. Approval Workflow

1. Initial Approval
2. Subject Head Approval
3. Principal Approval
4. Event Coordinator Approval

## 6. Resource Responsibilities

- Event Coordinator: Chair arrangements
- Microphone Coordinator: Microphone arrangements

## 7. Important Business Rules

- Only teachers can submit booking applications.
- Students cannot submit bookings.
- A booking is confirmed only after all four approval stages.
- Pending applications must not appear as confirmed calendar bookings.
- Consecutive periods can be booked without an artificial transition gap.
- Resource acknowledgement and arrangement completion are separate statuses.

## 8. Pending Decisions

- Confirm the person responsible for Initial Approval.
- Confirm any special timetable exceptions.
- Confirm the SQL database product.
