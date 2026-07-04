const asyncHandler = require('../../utils/asyncHandler');
const logger = require('../../config/logger');

const {
    getRecruiterJobs,
    getJobApplicants,
    getRecruiterDashboardStats,
    updateApplicationStatus,
    sendInterviewInvitation,
} = require('./recruiter.service');
const {
    sendApplicationStatusNotification,
} = require('../../services/notificationService');
const {
    dispatchEmail,
    sendInterviewInviteEmail,
} = require('../../services/emailService');

// Get Recruiter Jobs
const getRecruiterJobsController = asyncHandler(async (req, res) => {
    const jobs = await getRecruiterJobs(req.user._id);

    res.status(200).json({
        success: true,
        jobs,
    });
});

// Get Applicants For Specific Job
const getJobApplicantsController = asyncHandler(async (req, res) => {
    const applications = await getJobApplicants(req.user._id, req.params.jobId);

    res.status(200).json({
        success: true,
        applications,
    });
});

// Recruiter Dashboard Stats
const getDashboardStatsController = asyncHandler(async (req, res) => {
    const stats = await getRecruiterDashboardStats(req.user._id);

    res.status(200).json({
        success: true,
        stats,
    });
});

// Update Application Status
const updateApplicationStatusController = asyncHandler(async (req, res) => {
    const application = await updateApplicationStatus(
        req.user._id,
        req.params.applicationId,
        req.body.status,
    );

    if (application.statusChange?.changed) {
        sendApplicationStatusNotification({
            to: application.student.email,
            studentName: application.student.name,
            jobTitle: application.job.title,
            status: application.status.toUpperCase(),
            userId: application.student._id,
            applicationId: application._id,
            previousStatus: application.statusChange.previousStatus,
            requestId: req.requestId,
        });
    } else {
        logger.info('Application status update was idempotent', {
            event: 'application_status_idempotent',
            request_id: req.requestId || null,
            recruiter_id: req.user._id.toString(),
            application_id: req.params.applicationId,
            status: req.body.status,
        });
    }

    res.status(200).json({
        success: true,
        message: application.statusChange?.changed
            ? 'Application status updated'
            : 'Application status already up to date',
        statusChange: application.statusChange,
        application,
    });
});

const sendInterviewInviteController = asyncHandler(async (req, res) => {
    const { interviewDate, interviewTime, interviewLocation, notes } = req.body;

    const application = await sendInterviewInvitation(
        req.user._id,
        req.params.applicationId,
        {
            interviewDate,
            interviewTime,
            interviewLocation,
            notes,
        },
    );

    if (application.interviewInvitation?.changed) {
        dispatchEmail(() =>
            sendInterviewInviteEmail({
                userId: application.student._id,
                email: application.student.email,
                studentName: application.student.name,
                jobTitle: application.job.title,
                company: application.job.company,
                interviewDate,
                interviewTime,
                interviewLocation,
                notes,
            }),
        );
    } else {
        logger.info('Interview invitation was idempotent', {
            event: 'interview_invitation_idempotent',
            request_id: req.requestId || null,
            recruiter_id: req.user._id.toString(),
            application_id: req.params.applicationId,
        });
    }

    res.status(200).json({
        success: true,
        message: application.interviewInvitation?.changed
            ? 'Interview invitation sent'
            : 'Interview invitation already up to date',
        interviewInvitation: application.interviewInvitation,
        application,
    });
});

module.exports = {
    getRecruiterJobsController,
    getJobApplicantsController,
    getDashboardStatsController,
    updateApplicationStatusController,
    sendInterviewInviteController,
};
