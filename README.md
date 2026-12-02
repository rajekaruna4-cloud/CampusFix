# CampusFix – Smart Campus Issue Reporting & Resolution System

## Overview

CampusFix is an AWS-powered smart campus management platform designed to simplify campus issue reporting, tracking and resolution.

Students can report problems within their campus, while administrators can monitor complaints, manage priorities and update resolution statuses through a centralized dashboard.

## Problem Statement

Students often face difficulties reporting campus issues and tracking whether those issues have been addressed. Traditional complaint systems can lack transparency, centralized tracking and efficient communication.

CampusFix provides a digital platform to improve campus issue management.

## Key Features

### Student Portal
- Submit campus complaints.
- Select issue categories.
- Set complaint priority.
- View submitted complaints.
- Track complaint status.

### Admin Dashboard
- Secure administrator login.
- View all submitted complaints.
- Monitor pending and resolved complaints.
- Update complaint status.
- Track overall complaint statistics.

## AWS Architecture

- **Amazon API Gateway:** Exposes backend REST endpoints.
- **AWS Lambda:** Processes complaint operations.
- **Amazon DynamoDB:** Stores complaint information.
- **Amazon Cognito:** Provides administrator authentication.
- **Amazon CloudWatch:** Supports Lambda logging and monitoring.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | Python |
| Cloud | AWS |
| API | Amazon API Gateway |
| Database | Amazon DynamoDB |
| Authentication | Amazon Cognito |
| Monitoring | Amazon CloudWatch |

## Application Workflow

1. Student opens the CampusFix portal.
2. Student submits a campus complaint.
3. API Gateway forwards the request to AWS Lambda.
4. Lambda stores the complaint in DynamoDB.
5. Administrator signs in through Amazon Cognito.
6. Administrator views and updates complaints.
7. Updated complaint statuses are stored in DynamoDB.

## Project Structure

```text
CampusFix/
│
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
│
├── backend/
│   └── lambda_function.py
│
├── docs/
│
└── README.md
```

## API Operations

| Method | Purpose |
|---|---|
| GET | Retrieve complaints |
| POST | Submit a new complaint |
| PATCH | Update complaint status |

## Current Implementation Status

- Student complaint submission – Implemented
- AWS DynamoDB integration – Implemented
- Admin authentication – Implemented
- Complaint status management – Implemented
- Dashboard statistics – Implemented

## Future Enhancements

- Complaint image uploads using Amazon S3.
- AI-based complaint classification.
- Smart priority prediction.
- Analytics and reporting dashboard.
- Email notifications for complaint updates.

## AWS Region

Asia Pacific (Sydney) – `ap-southeast-2`

## Project Goal

To create a transparent, accessible and efficient campus complaint management system using AWS cloud services.
