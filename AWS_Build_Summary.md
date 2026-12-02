# CampusFix – AWS Build Summary

## 1. Project Overview
CampusFix is a cloud-based campus complaint management system that allows students to submit complaints and administrators to track and update their status.

## 2. AWS Services Used

### Amazon API Gateway
- Provides HTTP API endpoints for frontend-backend communication.
- Handles GET, POST and PATCH requests.

### AWS Lambda
- Runs the backend Python code.
- Processes complaint submission, retrieval and status updates.
- Connects the application to DynamoDB.

### Amazon DynamoDB
- Stores campus complaint records.
- Uses `complaintId` as the partition key.
- Provides scalable, on-demand database storage.

### Amazon Cognito
- Provides administrator authentication.
- Supports secure admin login.

### Amazon CloudWatch
- Stores Lambda execution logs.
- Helps monitor backend operations and troubleshoot errors.

## 3. Application Workflow

1. Student submits a complaint through the frontend.
2. API Gateway receives the request.
3. Lambda processes the request.
4. DynamoDB stores the complaint.
5. Admin logs in through Cognito.
6. Admin views complaints and updates their status.
7. Dashboard displays updated complaint statistics.

## 4. API Operations

| Method | Operation |
|---|---|
| GET | Retrieve complaints |
| POST | Submit a complaint |
| PATCH | Update complaint status |

## 5. Deployment Configuration

- AWS Region: Asia Pacific (Sydney)
- Region Code: `ap-southeast-2`
- DynamoDB Table: `CampusFixComplaints`
- Lambda Function: `CampusFixBackend`
- API: `CampusFixBackend-API`

## 6. Implementation Status

The prototype successfully supports complaint submission, cloud database storage, complaint retrieval, administrator login, status updates and dashboard statistics.

## 7. Future Enhancements

- AI-based complaint classification.
- Smart priority prediction.
- Image uploads using Amazon S3.
- Email notifications.
- Advanced analytics dashboard.

## 8. Conclusion

CampusFix demonstrates how AWS serverless services can be integrated to build a practical, scalable and transparent campus complaint management solution.