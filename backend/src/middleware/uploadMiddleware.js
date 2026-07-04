const multer = require('multer');
const path = require('path');

const upload = multer({
    storage: multer.memoryStorage(),

    fileFilter: (req, file, cb) => {
        const extension = path.extname(file.originalname || '').toLowerCase();

        if (file.mimetype !== 'application/pdf' || extension !== '.pdf') {
            return cb(new Error('Only PDF files are allowed'));
        }

        cb(null, true);
    },

    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
        fields: 5,
        parts: 10,
        fieldNameSize: 100,
        fieldSize: 10 * 1024,
    },
});

module.exports = upload;
