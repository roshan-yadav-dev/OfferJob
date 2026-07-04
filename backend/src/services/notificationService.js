const {
    sendApplicationStatusEmail,
    dispatchEmail,
} = require('./emailService');

const sendApplicationStatusNotification = async ({
    to,
    studentName,
    jobTitle,
    status,
    userId,
    applicationId,
    previousStatus,
    requestId,
}) => {
    dispatchEmail(() =>
        sendApplicationStatusEmail({
            userId,
            email: to,
            studentName,
            jobTitle,
            status,
            applicationId,
            previousStatus,
            requestId,
        }),
    );
};

module.exports = {
    sendApplicationStatusNotification,
};
