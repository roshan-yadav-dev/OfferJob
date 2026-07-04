const Job = require('../jobs/job.model');

const Application = require('../applications/application.model');
const logger = require('../../config/logger');
const { createAppError } = require('../../utils/appError');

const APPLICATION_STATUS_TRANSITIONS = {
    applied: ['shortlisted', 'rejected'],
    shortlisted: ['rejected'],
    rejected: [],
};

const APPLICATION_STATUSES = Object.keys(APPLICATION_STATUS_TRANSITIONS);

function isSameInterviewInvitation(existingDetails, nextDetails) {
    if (!existingDetails) {
        return false;
    }

    const fields = [
        'interviewDate',
        'interviewTime',
        'interviewLocation',
        'notes',
    ];

    return fields.every(
        (field) => (existingDetails[field] || '') === (nextDetails[field] || ''),
    );
}

// Get Recruiter Jobs
const getRecruiterJobs = async (recruiterId) => {
    return await Job.find({
        postedBy: recruiterId,
        status: { $ne: 'DELETED' },
    })
        .sort({ createdAt: -1 })
        .lean();
};

// Get Applications For Recruiter Job
const getJobApplicants = async (recruiterId, jobId) => {
    // Verify Job Ownership
    const job = await Job.findOne({
        _id: jobId,
        postedBy: recruiterId,
    });

    if (!job) {
        throw createAppError('Job not found or unauthorized', 404, 'JOB_NOT_FOUND');
    }

    // Get Applications
    const applications = await Application.find({
        job: jobId,
    })
        .populate('student', 'name email')
        .populate('job', 'title company')
        .sort({
            createdAt: -1,
        })
        .lean();

    return applications;
};

// Recruiter Dashboard Stats
const getRecruiterDashboardStats = async (recruiterId) => {
    // Total Jobs
    const totalJobs = await Job.countDocuments({
        postedBy: recruiterId,
    });

    // Recruiter Jobs
    const recruiterJobs = await Job.find({
        postedBy: recruiterId,
    }).select('_id');

    const jobIds = recruiterJobs.map((job) => job._id);

    // Total Applications
    const totalApplications = await Application.countDocuments({
        job: {
            $in: jobIds,
        },
    });

    // Shortlisted Applications
    const shortlistedApplications = await Application.countDocuments({
        job: {
            $in: jobIds,
        },
        status: 'shortlisted',
    });

    return {
        totalJobs,
        totalApplications,
        shortlistedApplications,
    };
};

// Update Application Status
const updateApplicationStatus = async (recruiterId, applicationId, status) => {
    if (!APPLICATION_STATUSES.includes(status)) {
        throw createAppError(
            'Invalid application status',
            400,
            'INVALID_APPLICATION_STATUS',
        );
    }

    const application = await Application.findById(applicationId)
        .populate('job')
        .populate('student', 'name email');

    if (!application) {
        throw createAppError(
            'Application not found',
            404,
            'APPLICATION_NOT_FOUND',
        );
    }

    if (application.job.postedBy.toString() !== recruiterId.toString()) {
        throw createAppError('Unauthorized access', 403, 'FORBIDDEN');
    }

    if (application.status === status) {
        application.statusChange = {
            changed: false,
            previousStatus: application.status,
            newStatus: status,
        };

        return application;
    }

    const allowedNextStatuses =
        APPLICATION_STATUS_TRANSITIONS[application.status] || [];

    if (!allowedNextStatuses.includes(status)) {
        throw createAppError(
            `Cannot transition application from ${application.status} to ${status}`,
            409,
            'INVALID_APPLICATION_STATUS_TRANSITION',
        );
    }

    const updatedApplication = await Application.findOneAndUpdate(
        {
            _id: applicationId,
            status: application.status,
        },
        { $set: { status } },
        { new: true, runValidators: true },
    )
        .populate('job')
        .populate('student', 'name email');

    if (!updatedApplication) {
        const latestApplication = await Application.findById(applicationId)
            .populate('job')
            .populate('student', 'name email');

        if (latestApplication?.status === status) {
            latestApplication.statusChange = {
                changed: false,
                previousStatus: status,
                newStatus: status,
            };

            return latestApplication;
        }

        throw createAppError(
            'Application status changed during update. Please retry.',
            409,
            'APPLICATION_STATUS_CONFLICT',
        );
    }

    updatedApplication.statusChange = {
        changed: true,
        previousStatus: application.status,
        newStatus: status,
    };

    logger.info('Application status changed', {
        event: 'application_status_changed',
        recruiter_id: recruiterId.toString(),
        application_id: applicationId.toString(),
        job_id: updatedApplication.job?._id?.toString?.() || null,
        previous_status: application.status,
        new_status: status,
    });

    return updatedApplication;
};

const sendInterviewInvitation = async (
    recruiterId,
    applicationId,
    interviewDetails = {},
) => {
    const application = await Application.findById(applicationId)
        .populate('job')
        .populate('student', 'name email');

    if (!application) {
        throw createAppError(
            'Application not found',
            404,
            'APPLICATION_NOT_FOUND',
        );
    }

    if (application.job.postedBy.toString() !== recruiterId.toString()) {
        throw createAppError('Unauthorized access', 403, 'FORBIDDEN');
    }

    if (isSameInterviewInvitation(application.interviewDetails, interviewDetails)) {
        application.interviewInvitation = {
            changed: false,
        };

        return application;
    }

    application.interviewDetails = {
        ...interviewDetails,
        invitedAt: new Date(),
    };

    await application.save();

    application.interviewInvitation = {
        changed: true,
    };

    return application;
};

module.exports = {
    getRecruiterJobs,
    getJobApplicants,
    getRecruiterDashboardStats,
    updateApplicationStatus,
    sendInterviewInvitation,
    APPLICATION_STATUS_TRANSITIONS,
};
