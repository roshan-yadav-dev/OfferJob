const mongoose = require('mongoose');
const asyncHandler = require('../../utils/asyncHandler');
const {
    getDashboardStats,
    getAnalytics,
    getAdminJobs,
    getAdminJobById,
    updateJobStatus,
    getUsersByRole,
    updateUserActiveStatus,
} = require('./admin.service');
const { sendErrorResponse } = require('../../utils/appError');

const getDashboardController = asyncHandler(async (req, res) => {
    const stats = await getDashboardStats();

    res.status(200).json({
        success: true,
        stats,
    });
});

const getAnalyticsController = asyncHandler(async (req, res) => {
    const analytics = await getAnalytics();

    res.status(200).json({
        success: true,
        analytics,
    });
});

const getJobsController = asyncHandler(async (req, res) => {
    const { search = '', status = '' } = req.query;

    const jobs = await getAdminJobs({ search, status });

    res.status(200).json({
        success: true,
        jobs,
    });
});

const getJobByIdController = asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return sendErrorResponse(
            res,
            400,
            'INVALID_JOB_ID',
            'Invalid Job ID',
            req.requestId,
        );
    }

    const job = await getAdminJobById(req.params.id);

    if (!job) {
        return sendErrorResponse(
            res,
            404,
            'JOB_NOT_FOUND',
            'Job not found',
            req.requestId,
        );
    }

    res.status(200).json({
        success: true,
        job,
    });
});

const updateJobStatusController = asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return sendErrorResponse(
            res,
            400,
            'INVALID_JOB_ID',
            'Invalid Job ID',
            req.requestId,
        );
    }

    const { status } = req.body;

    if (!status) {
        return sendErrorResponse(
            res,
            400,
            'STATUS_REQUIRED',
            'Status is required',
            req.requestId,
        );
    }

    try {
        const job = await updateJobStatus(req.params.id, status);

        res.status(200).json({
            success: true,
            message: `Job status updated to ${status}`,
            job,
        });
    } catch (error) {
        sendErrorResponse(
            res,
            400,
            'INVALID_JOB_STATUS',
            error.message,
            req.requestId,
        );
    }
});

const getRecruitersController = asyncHandler(async (req, res) => {
    const { search = '' } = req.query;
    const recruiters = await getUsersByRole('recruiter', { search });

    res.status(200).json({
        success: true,
        recruiters,
    });
});

const updateRecruiterStatusController = asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return sendErrorResponse(
            res,
            400,
            'INVALID_RECRUITER_ID',
            'Invalid recruiter ID',
            req.requestId,
        );
    }

    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
        return sendErrorResponse(
            res,
            400,
            'INVALID_ACTIVE_STATUS',
            'isActive must be a boolean',
            req.requestId,
        );
    }

    try {
        const recruiter = await updateUserActiveStatus(
            req.params.id,
            isActive,
            'recruiter',
        );

        res.status(200).json({
            success: true,
            message: `Recruiter ${isActive ? 'activated' : 'suspended'} successfully`,
            recruiter,
        });
    } catch (error) {
        sendErrorResponse(
            res,
            404,
            'RECRUITER_NOT_FOUND',
            error.message,
            req.requestId,
        );
    }
});

const getStudentsController = asyncHandler(async (req, res) => {
    const { search = '' } = req.query;
    const students = await getUsersByRole('student', { search });

    res.status(200).json({
        success: true,
        students,
    });
});

const updateStudentStatusController = asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return sendErrorResponse(
            res,
            400,
            'INVALID_STUDENT_ID',
            'Invalid student ID',
            req.requestId,
        );
    }

    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
        return sendErrorResponse(
            res,
            400,
            'INVALID_ACTIVE_STATUS',
            'isActive must be a boolean',
            req.requestId,
        );
    }

    try {
        const student = await updateUserActiveStatus(
            req.params.id,
            isActive,
            'student',
        );

        res.status(200).json({
            success: true,
            message: `Student ${isActive ? 'activated' : 'suspended'} successfully`,
            student,
        });
    } catch (error) {
        sendErrorResponse(
            res,
            404,
            'STUDENT_NOT_FOUND',
            error.message,
            req.requestId,
        );
    }
});

module.exports = {
    getDashboardController,
    getAnalyticsController,
    getJobsController,
    getJobByIdController,
    updateJobStatusController,
    getRecruitersController,
    updateRecruiterStatusController,
    getStudentsController,
    updateStudentStatusController,
};
