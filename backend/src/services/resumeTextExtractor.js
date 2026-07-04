const axios = require('axios');
const pdfParse = require('pdf-parse');
const cloudinary = require('../config/cloudinary');
const logger = require('../config/logger');

const MAX_RESUME_BYTES = 5 * 1024 * 1024;
const FETCH_TIMEOUT_MS = 15000;

function getTrustedCloudinaryHosts() {
    const config = cloudinary.config() || {};
    const cloudName = config.cloud_name || process.env.CLOUDINARY_CLOUD_NAME;
    const secureDistribution =
        config.secure_distribution || process.env.CLOUDINARY_SECURE_DISTRIBUTION;
    const hostnames = new Set();

    if (typeof secureDistribution === 'string' && secureDistribution.trim()) {
        hostnames.add(secureDistribution.trim());
    }

    if (typeof cloudName === 'string' && cloudName.trim()) {
        hostnames.add('res.cloudinary.com');
    }

    return Array.from(hostnames);
}

function isTrustedCloudinaryUrl(url) {
    if (!url || typeof url !== 'string') {
        return false;
    }

    let parsed;
    try {
        parsed = new URL(url);
    } catch (error) {
        return false;
    }

    if (parsed.username || parsed.password) {
        return false;
    }

    if (parsed.protocol !== 'https:') {
        return false;
    }

    const allowedHosts = getTrustedCloudinaryHosts();
    if (allowedHosts.length === 0) {
        return false;
    }

    const host = parsed.host.toLowerCase();
    const pathSegments = parsed.pathname.split('/').filter(Boolean);
    const cloudName =
        cloudinary.config().cloud_name || process.env.CLOUDINARY_CLOUD_NAME;

    if (!cloudName) {
        return false;
    }

    const isAllowedHost = allowedHosts.includes(host);
    const hasCloudNameSegment = pathSegments[0] === cloudName;

    return isAllowedHost && hasCloudNameSegment;
}

function validateResumeUrl(resumeReference) {
    if (!resumeReference || typeof resumeReference !== 'string') {
        return null;
    }

    const trimmedReference = resumeReference.trim();
    if (!trimmedReference) {
        return null;
    }

    if (!isTrustedCloudinaryUrl(trimmedReference)) {
        logger.warn('Resume URL rejected by trust validation', {
            resume_reference: trimmedReference,
        });
        return null;
    }

    return trimmedReference;
}

async function fetchResumeBuffer(resumeUrl) {
    const response = await axios.get(resumeUrl, {
        responseType: 'arraybuffer',
        timeout: FETCH_TIMEOUT_MS,
        maxRedirects: 0,
        maxContentLength: MAX_RESUME_BYTES,
        maxBodyLength: MAX_RESUME_BYTES,
        validateStatus: (status) => status >= 200 && status < 300,
    });

    if (!response.data || response.data.length === 0) {
        throw new Error('Resume download returned no content');
    }

    const buffer = Buffer.from(response.data);
    if (buffer.length > MAX_RESUME_BYTES) {
        throw new Error('Resume file is too large to process');
    }

    const header = buffer.slice(0, 5).toString('utf8');
    const hasPdfHeader = header === '%PDF-';
    const hasPdfFooter = buffer.includes(Buffer.from('%%EOF'));

    if (!hasPdfHeader || !hasPdfFooter) {
        throw new Error('Resume file is not a valid PDF');
    }

    return buffer;
}

async function extractResumeText(resumeUrl) {
    const buffer = await fetchResumeBuffer(resumeUrl);
    const data = await pdfParse(buffer);
    return data.text;
}

async function extractResumeTextFromReference(resumeReference, context) {
    const resumeUrl = validateResumeUrl(resumeReference);

    if (!resumeUrl) {
        logger.warn('Unable to validate resume URL for AI matching', {
            ...context,
            resume_reference: resumeReference,
        });

        return null;
    }

    try {
        const resumeText = await extractResumeText(resumeUrl);
        const cleanResumeText = resumeText?.trim();

        if (!cleanResumeText) {
            logger.warn('Resume text extraction returned empty content', {
                ...context,
                resume_url: resumeUrl,
            });

            return null;
        }

        logger.info('Resume text extracted for AI matching', {
            ...context,
            resume_url: resumeUrl,
            resume_text_length: cleanResumeText.length,
        });

        return cleanResumeText;
    } catch (error) {
        logger.error('Resume text extraction failed', {
            ...context,
            resume_url: resumeUrl,
            error_name: error.name,
            error_message: error.message,
        });

        return null;
    }
}

module.exports = {
    extractResumeText,
    extractResumeTextFromReference,
    validateResumeUrl,
};
