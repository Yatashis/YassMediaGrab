/**
 * ========================================
 * YASSMEDIAGRAB - SECURITY MODULE
 * ========================================
 * 
 * Comprehensive security measures including:
 * - DevTools detection and prevention
 * - Right-click protection
 * - Keyboard shortcut blocking
 * - Console protection
 * - XSS prevention utilities
 * - Input sanitization
 */

(function() {
    'use strict';

    // ========================================
    // CONSOLE PROTECTION
    // ========================================
    
    // Clear console and override methods
    const noop = function() {};
    
    // Store original console for internal use only
    const _console = {
        log: console.log.bind(console),
        warn: console.warn.bind(console),
        error: console.error.bind(console)
    };

    // Override console methods in production
    if (location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
        console.log = noop;
        console.warn = noop;
        console.error = noop;
        console.info = noop;
        console.debug = noop;
        console.table = noop;
        console.trace = noop;
        console.dir = noop;
        console.dirxml = noop;
        console.group = noop;
        console.groupCollapsed = noop;
        console.groupEnd = noop;
        console.clear = noop;
        console.count = noop;
        console.countReset = noop;
        console.assert = noop;
        console.profile = noop;
        console.profileEnd = noop;
        console.time = noop;
        console.timeEnd = noop;
        console.timeLog = noop;
        console.timeStamp = noop;
    }

    // ========================================
    // DEVTOOLS DETECTION
    // ========================================

    let devToolsOpen = false;

    // Method 1: Size-based detection
    function checkDevTools() {
        const threshold = 160;
        const widthThreshold = window.outerWidth - window.innerWidth > threshold;
        const heightThreshold = window.outerHeight - window.innerHeight > threshold;
        
        if (widthThreshold || heightThreshold) {
            if (!devToolsOpen) {
                devToolsOpen = true;
                onDevToolsOpen();
            }
        } else {
            devToolsOpen = false;
        }
    }

    // Method 2: Debugger-based detection
    function detectDebugger() {
        const start = performance.now();
        debugger;
        const end = performance.now();
        
        if (end - start > 100) {
            onDevToolsOpen();
        }
    }

    // Action when DevTools detected
    function onDevToolsOpen() {
        // Clear sensitive data from memory
        if (window.YassMediaGrab && window.YassMediaGrab.state) {
            window.YassMediaGrab.state = {};
        }
        
        // Optional: Show warning (disabled to be less intrusive)
        // document.body.innerHTML = '<h1 style="text-align:center;margin-top:50px;">DevTools Detected</h1>';
    }

    // Check periodically (less aggressive for better UX)
    setInterval(checkDevTools, 2000);

    // ========================================
    // KEYBOARD SHORTCUT BLOCKING
    // ========================================

    document.addEventListener('keydown', function(e) {
        // Block F12
        if (e.key === 'F12' || e.keyCode === 123) {
            e.preventDefault();
            return false;
        }
        
        // Block Ctrl+Shift+I (DevTools)
        if (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.keyCode === 73)) {
            e.preventDefault();
            return false;
        }
        
        // Block Ctrl+Shift+J (Console)
        if (e.ctrlKey && e.shiftKey && (e.key === 'J' || e.key === 'j' || e.keyCode === 74)) {
            e.preventDefault();
            return false;
        }
        
        // Block Ctrl+Shift+C (Element Inspector)
        if (e.ctrlKey && e.shiftKey && (e.key === 'C' || e.key === 'c' || e.keyCode === 67)) {
            e.preventDefault();
            return false;
        }
        
        // Block Ctrl+U (View Source)
        if (e.ctrlKey && (e.key === 'U' || e.key === 'u' || e.keyCode === 85)) {
            e.preventDefault();
            return false;
        }
        
        // Block Ctrl+S (Save Page)
        if (e.ctrlKey && (e.key === 'S' || e.key === 's' || e.keyCode === 83)) {
            e.preventDefault();
            return false;
        }
    }, true);

    // ========================================
    // RIGHT-CLICK PROTECTION
    // ========================================

    document.addEventListener('contextmenu', function(e) {
        e.preventDefault();
        return false;
    }, true);

    // ========================================
    // DRAG PROTECTION
    // ========================================

    document.addEventListener('dragstart', function(e) {
        e.preventDefault();
        return false;
    }, true);

    // ========================================
    // TEXT SELECTION PROTECTION (Optional)
    // ========================================

    // Uncomment to disable text selection
    // document.addEventListener('selectstart', function(e) {
    //     e.preventDefault();
    //     return false;
    // }, true);

    // ========================================
    // XSS PREVENTION UTILITIES
    // ========================================

    window.SecurityUtils = {
        /**
         * Sanitize HTML to prevent XSS attacks
         * @param {string} str - String to sanitize
         * @returns {string} - Sanitized string
         */
        sanitizeHTML: function(str) {
            if (typeof str !== 'string') return '';
            
            const div = document.createElement('div');
            div.textContent = str;
            return div.innerHTML;
        },

        /**
         * Sanitize URL to prevent javascript: and data: attacks
         * @param {string} url - URL to sanitize
         * @returns {string|null} - Sanitized URL or null if invalid
         */
        sanitizeURL: function(url) {
            if (typeof url !== 'string') return null;
            
            const trimmed = url.trim().toLowerCase();
            
            // Block dangerous protocols
            const dangerousProtocols = [
                'javascript:',
                'data:',
                'vbscript:',
                'file:',
                'about:'
            ];
            
            for (const protocol of dangerousProtocols) {
                if (trimmed.startsWith(protocol)) {
                    return null;
                }
            }
            
            // Ensure URL starts with http:// or https://
            if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
                return 'https://' + url.trim();
            }
            
            return url.trim();
        },

        /**
         * Validate and sanitize input
         * @param {string} input - User input
         * @param {object} options - Validation options
         * @returns {string|null} - Validated input or null
         */
        validateInput: function(input, options = {}) {
            if (typeof input !== 'string') return null;
            
            let sanitized = input.trim();
            
            // Remove null bytes
            sanitized = sanitized.replace(/\0/g, '');
            
            // Max length check
            if (options.maxLength && sanitized.length > options.maxLength) {
                sanitized = sanitized.substring(0, options.maxLength);
            }
            
            // Min length check
            if (options.minLength && sanitized.length < options.minLength) {
                return null;
            }
            
            // Pattern check
            if (options.pattern && !options.pattern.test(sanitized)) {
                return null;
            }
            
            return sanitized;
        },

        /**
         * Escape string for use in HTML attributes
         * @param {string} str - String to escape
         * @returns {string} - Escaped string
         */
        escapeAttribute: function(str) {
            if (typeof str !== 'string') return '';
            
            return str
                .replace(/&/g, '&amp;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#x27;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;');
        },

        /**
         * Generate a random nonce for CSP
         * @returns {string} - Random nonce
         */
        generateNonce: function() {
            const array = new Uint8Array(16);
            crypto.getRandomValues(array);
            return btoa(String.fromCharCode.apply(null, array));
        }
    };

    // ========================================
    // IFRAME BUSTING (Disabled for VS Code Simple Browser)
    // ========================================

    // Prevent site from being loaded in an iframe
    // Note: Disabled for local development in VS Code
    // Uncomment for production:
    /*
    if (window.self !== window.top) {
        window.top.location = window.self.location;
    }
    */

    // ========================================
    // CLICKJACKING PROTECTION
    // ========================================

    // Add invisible overlay detection
    document.addEventListener('DOMContentLoaded', function() {
        const checkOverlay = function() {
            const elements = document.elementsFromPoint(
                window.innerWidth / 2,
                window.innerHeight / 2
            );
            
            for (const el of elements) {
                const style = getComputedStyle(el);
                if (style.opacity === '0' && style.pointerEvents !== 'none') {
                    el.remove();
                }
            }
        };
        
        // Check periodically
        setInterval(checkOverlay, 5000);
    });

    // ========================================
    // RATE LIMITING (Client-side)
    // ========================================

    window.RateLimiter = {
        requests: new Map(),
        
        /**
         * Check if action is rate limited
         * @param {string} action - Action identifier
         * @param {number} maxRequests - Max requests allowed
         * @param {number} windowMs - Time window in ms
         * @returns {boolean} - True if allowed, false if rate limited
         */
        check: function(action, maxRequests = 10, windowMs = 60000) {
            const now = Date.now();
            const key = action;
            
            if (!this.requests.has(key)) {
                this.requests.set(key, []);
            }
            
            const timestamps = this.requests.get(key);
            
            // Remove old timestamps
            const validTimestamps = timestamps.filter(t => now - t < windowMs);
            this.requests.set(key, validTimestamps);
            
            if (validTimestamps.length >= maxRequests) {
                return false;
            }
            
            validTimestamps.push(now);
            return true;
        }
    };

    // ========================================
    // ANTI-AUTOMATION DETECTION (Disabled for development)
    // ========================================

    // Detect headless browsers and automation
    // Note: Disabled to prevent false positives in VS Code browser
    const isAutomated = false;
    
    // Production-only automation detection
    // Uncomment for production deployment:
    /*
    const isAutomated = (function() {
        if (navigator.webdriver) return true;
        if (window._phantom || window.callPhantom) return true;
        if (window.__nightmare) return true;
        if (/HeadlessChrome/.test(navigator.userAgent)) return true;
        return false;
    })();
    */

    // ========================================
    // SECURE STORAGE WRAPPER
    // ========================================

    window.SecureStorage = {
        /**
         * Securely store data
         * @param {string} key - Storage key
         * @param {*} value - Value to store
         */
        set: function(key, value) {
            try {
                const data = JSON.stringify({
                    v: value,
                    t: Date.now()
                });
                localStorage.setItem(key, btoa(data));
            } catch (e) {
                // Storage not available
            }
        },

        /**
         * Retrieve stored data
         * @param {string} key - Storage key
         * @param {number} maxAge - Max age in ms (default 24h)
         * @returns {*} - Stored value or null
         */
        get: function(key, maxAge = 86400000) {
            try {
                const stored = localStorage.getItem(key);
                if (!stored) return null;
                
                const data = JSON.parse(atob(stored));
                
                // Check if expired
                if (Date.now() - data.t > maxAge) {
                    localStorage.removeItem(key);
                    return null;
                }
                
                return data.v;
            } catch (e) {
                return null;
            }
        },

        /**
         * Remove stored data
         * @param {string} key - Storage key
         */
        remove: function(key) {
            try {
                localStorage.removeItem(key);
            } catch (e) {
                // Ignore
            }
        }
    };

    // ========================================
    // INITIALIZATION COMPLETE
    // ========================================

    // Signal that security module is loaded
    window.YassMediaGrabSecure = true;

})();
