const MAX_SEARCH_QUERY_LENGTH = 80;

function normalizeSearchTerm(value) {
    if (typeof value !== 'string') {
        return '';
    }

    return value.trim().slice(0, MAX_SEARCH_QUERY_LENGTH);
}

function escapeRegexLiteral(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function createSafeSearchRegex(value) {
    const normalized = normalizeSearchTerm(value);

    if (!normalized) {
        return null;
    }

    return new RegExp(escapeRegexLiteral(normalized), 'i');
}

module.exports = {
    MAX_SEARCH_QUERY_LENGTH,
    normalizeSearchTerm,
    escapeRegexLiteral,
    createSafeSearchRegex,
};
