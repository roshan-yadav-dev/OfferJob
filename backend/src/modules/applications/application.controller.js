const mongoose = require('mongoose');

const {
    createApplication,
    getStudentApplications,
    getStudentDashboardStats,
} = require('./application.service');

const asyncHandler = require('../../utils/asyncHandler');
const Job = require('../jobs/job.model');
const { extractResumeTextFromReference } = require('./application.service');
const { matchResumeToJob } = require('../../services/aiMatchingService');
const {
    dispatchEmail,
    sendApplicationSubmittedEmail,
    sendRecruiterNotificationEmail,
} = require('../../services/emailService');
const { sendErrorResponse } = require('../../utils/appError');

// Apply To Job
const applyToJobController = asyncHandler(async (req, res) => {
    const { jobId } = req.body;

    if (req.user.isActive === false) {
        return sendErrorResponse(
            res,
            403,
            'ACCOUNT_INACTIVE',
            'Your account is suspended. Contact support.',
            req.requestId,
        );
    }

    // Validate Job ID
    if (!mongoose.Types.ObjectId.isValid(jobId)) {
        return sendErrorResponse(
            res,
            400,
            'INVALID_JOB_ID',
            'Invalid Job ID',
            req.requestId,
        );
    }

    // Derive resume reference from authenticated student's stored profile only.
    // Ignore any client-supplied resumeUrl/resumePath fields for safety.
    const resumeReference = req.user?.resumeUrl;

    if (!resumeReference) {
        return sendErrorResponse(
            res,
            400,
            'RESUME_REQUIRED',
            'Resume not uploaded. Please upload your verified resume before applying.',
            req.requestId,
        );
    }

    const job = await Job.findOne({
        _id: jobId,
        $or: [{ status: 'ACTIVE' }, { status: { $exists: false } }],
    });

    if (!job) {
        return sendErrorResponse(
            res,
            404,
            'JOB_NOT_ACCEPTING_APPLICATIONS',
            'Job not found or no longer accepting applications',
            req.requestId,
        );
    }

    const applicationData = {
        student: req.user._id,
        job: jobId,
        resumeUrl: resumeReference,
    };

    const application = await createApplication(applicationData);

    const populatedJob = await Job.findById(jobId)
        .populate('postedBy', 'name email')
        .lean();

    if (populatedJob) {
        dispatchEmail(() =>
            sendApplicationSubmittedEmail({
                userId: req.user._id,
                email: req.user.email,
                studentName: req.user.name,
                jobTitle: populatedJob.title,
                company: populatedJob.company,
            }),
        );

        if (populatedJob.postedBy?.email) {
            dispatchEmail(() =>
                sendRecruiterNotificationEmail({
                    userId: populatedJob.postedBy._id,
                    email: populatedJob.postedBy.email,
                    recruiterName: populatedJob.postedBy.name,
                    studentName: req.user.name,
                    jobTitle: populatedJob.title,
                    company: populatedJob.company,
                }),
            );
        }
    }

    res.status(201).json({
        success: true,
        message: 'Application submitted successfully',
        application,
    });
});

// Student View Own Applications
const getMyApplicationsController = asyncHandler(async (req, res) => {
    const applications = await getStudentApplications(req.user._id);

    res.status(200).json({
        success: true,
        applications,
    });
});

// Get Pre-Application AI Match Score
const getPreApplicationScoreController = asyncHandler(async (req, res) => {
    const { jobId } = req.body;

    // Validate Job ID
    if (!mongoose.Types.ObjectId.isValid(jobId)) {
        return sendErrorResponse(
            res,
            400,
            'INVALID_JOB_ID',
            'Invalid Job ID',
            req.requestId,
        );
    }

    // Get job description
    const job = await Job.findOne({
        _id: jobId,
        $or: [{ status: 'ACTIVE' }, { status: { $exists: false } }],
    })
        .select('description title')
        .lean();
    if (!job) {
        return sendErrorResponse(
            res,
            404,
            'JOB_NOT_ACCEPTING_APPLICATIONS',
            'Job not found or no longer accepting applications',
            req.requestId,
        );
    }

    if (!job.description?.trim()) {
        return sendErrorResponse(
            res,
            400,
            'JOB_DESCRIPTION_UNAVAILABLE',
            'Job description unavailable',
            req.requestId,
        );
    }

    // Get student resume URL
    const student = await mongoose
        .model('User')
        .findById(req.user._id)
        .select('resumeUrl')
        .lean();
    if (!student?.resumeUrl) {
        return sendErrorResponse(
            res,
            400,
            'RESUME_REQUIRED',
            'Resume not uploaded',
            req.requestId,
        );
    }

    // Extract resume text
    const resumeText = await extractResumeTextFromReference(student.resumeUrl, {
        user_id: req.user._id.toString(),
        job_id: jobId,
        context: 'pre-application-score',
    });

    if (!resumeText) {
        return sendErrorResponse(
            res,
            400,
            'RESUME_TEXT_UNAVAILABLE',
            'Unable to extract resume content',
            req.requestId,
        );
    }

    // Get matching score
    try {
        const similarityScore = await matchResumeToJob({
            resumeText,
            jobDescription: job.description,
            userId: req.user._id.toString(),
            jobId: jobId,
        });

        // Convert to percentage (0-100)
        const percentage = Math.round(similarityScore * 100);

        // Determine match category
        let matchCategory = 'Low Match';
        if (percentage >= 75) {
            matchCategory = 'Strong Match';
        } else if (percentage >= 50) {
            matchCategory = 'Moderate Match';
        }

        res.status(200).json({
            success: true,
            score: percentage,
            matchCategory,
            rawScore: similarityScore,
        });
    } catch (error) {
        sendErrorResponse(
            res,
            503,
            'AI_SERVICE_UNAVAILABLE',
            'AI service temporarily unavailable',
            req.requestId,
        );
    }
});

// Student Dashboard Stats
const getStudentDashboardController = asyncHandler(async (req, res) => {
    const stats = await getStudentDashboardStats(req.user._id);

    res.status(200).json({
        success: true,
        stats,
    });
});

module.exports = {
    applyToJobController,
    getMyApplicationsController,
    getPreApplicationScoreController,
    getStudentDashboardController,
};
