const path = require('path');
const express = require('express');
const multer = require('multer');

const upload = require('../middleware/uploadMiddleware');
const protect = require('../middleware/authMiddleware');
const { resumeUploadRateLimiter } = require('../middleware/rateLimiters');
const User = require('../modules/users/user.model');
const { uploadResume } = require('../services/resumeUploadService');
const { validateResumeUrl } = require('../services/resumeTextExtractor');

const router = express.Router();

function isValidPdfBuffer(buffer) {
    if (!buffer || buffer.length < 5) {
        return false;
    }

    const header = buffer.slice(0, 5).toString('utf8');
    const hasPdfHeader = header === '%PDF-';
    const hasPdfFooter = buffer.includes(Buffer.from('%%EOF'));

    return hasPdfHeader && hasPdfFooter;
}

function handleUploadError(error, req, res, next) {
    if (!error) {
        return next();
    }

    if (error instanceof multer.MulterError) {
        return res.status(400).json({
            success: false,
            code: 'INVALID_MULTIPART_UPLOAD',
            message: 'Invalid resume upload request',
            ...(req.requestId ? { requestId: req.requestId } : {}),
        });
    }

    if (error.message === 'Only PDF files are allowed') {
        return res.status(400).json({
            success: false,
            code: 'INVALID_RESUME_FILE',
            message: error.message,
            ...(req.requestId ? { requestId: req.requestId } : {}),
        });
    }

    return res.status(400).json({
        success: false,
        code: 'INVALID_MULTIPART_UPLOAD',
        message: 'Invalid resume upload request',
        ...(req.requestId ? { requestId: req.requestId } : {}),
    });
}

// Resume Upload Route
router.post(
    '/resume',
    protect,
    resumeUploadRateLimiter,
    upload.single('resume'),
    handleUploadError,
    async (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({
                    success: false,
                    message: 'No file uploaded',
                });
            }

            const originalName = req.file.originalname || '';
            const extension = path.extname(originalName).toLowerCase();

            if (extension !== '.pdf') {
                return res.status(400).json({
                    success: false,
                    message: 'Uploaded file must use a .pdf extension',
                });
            }

            if (!isValidPdfBuffer(req.file.buffer)) {
                return res.status(400).json({
                    success: false,
                    message: 'Uploaded file is not a valid PDF',
                });
            }

            // Upload resume to Cloudinary
            const uploadResult = await uploadResume(
                req.file.buffer,
                req.file.originalname,
            );

            const validatedResumeUrl = await validateResumeUrl(
                uploadResult.secure_url,
            );
            if (!validatedResumeUrl) {
                return res.status(500).json({
                    success: false,
                    message:
                        'Resume upload completed but the resulting URL is not trusted',
                });
            }

            // Persist resumeUrl and resumePublicId to authenticated user's document
            const user = await User.findByIdAndUpdate(
                req.user._id,
                {
                    resumeUrl: validatedResumeUrl,
                    resumePublicId: uploadResult.public_id,
                },
                { new: true, runValidators: true },
            );

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'User not found',
                });
            }

            res.status(200).json({
                success: true,
                message: 'Resume uploaded successfully',
                resumeUrl: validatedResumeUrl,
                resumePublicId: uploadResult.public_id,
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: 'Resume upload failed',
            });
        }
    },
);

module.exports = router;
