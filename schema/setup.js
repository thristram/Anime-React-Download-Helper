const fs = import('fs');
const path = import('path');

/**
 * Parse YAML file and extract anchor definitions
 * @param {string} filePath - Path to YAML file
 * @returns {Object} Object with anchor names as keys and values as values
 */
function parseYAMLAnchors(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    const anchors = {};
    
    // Regex to match YAML anchors: &ANCHOR_NAME value
    // Matches patterns like: &COLLECTION_TYPE_INTERESTED 3
    const anchorRegex = /&([A-Z_]+)\s+(-?\d+)/g;
    let match;
    
    while ((match = anchorRegex.exec(content)) !== null) {
        const anchorName = match[1];
        const value = parseInt(match[2], 10);
        anchors[anchorName] = value;
    }
    
    return anchors;
}

/**
 * Load all schema files and extract anchors
 */
function loadSchemaAnchors() {
    const schemaDir = __dirname;
    const anchors = {};
    
    // Parse collection schema
    const collectionPath = path.join(schemaDir, 'collection.schema.yml');
    if (fs.existsSync(collectionPath)) {
        Object.assign(anchors, parseYAMLAnchors(collectionPath));
    }
    
    // Parse content schema
    const contentPath = path.join(schemaDir, 'content.schema.yml');
    if (fs.existsSync(contentPath)) {
        Object.assign(anchors, parseYAMLAnchors(contentPath));
    }
    
    return anchors;
}

/**
 * Inject anchors as environment variables
 */
function injectAsEnvVariables() {
    const anchors = loadSchemaAnchors();
    
    // Set as process.env variables
    for (const [key, value] of Object.entries(anchors)) {
        process.env[key] = value.toString();
    }
    
    return anchors;
}

// Auto-inject when module is loaded
const schemaConstants = injectAsEnvVariables();

// Export the constants object for direct access


// Also export individual constants for convenience
for (const [key, value] of Object.entries(schemaConstants)) {
    module.exports[key] = value;
}
