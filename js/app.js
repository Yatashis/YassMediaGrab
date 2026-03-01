/**
 * ========================================
 * MEDIA DOWNLOADER - FRONTEND APPLICATION
 * ========================================
 * 
 * Main JavaScript file handling:
 * - URL input and validation
 * - Platform detection
 * - API communication
 * - Download management
 * - Theme toggling
 * - Toast notifications
 */

// ========================================
// CONFIGURATION
// ========================================

const CONFIG = {
    // API endpoints
    API_BASE: '/api',
    ENDPOINTS: {
        INFO: '/api/info',
        DOWNLOAD: '/api/download',
        // Auth endpoints
        REGISTER: '/api/auth/register',
        LOGIN: '/api/auth/login',
        LOGOUT: '/api/auth/logout',
        VERIFY: '/api/auth/verify',
        // History endpoints
        HISTORY: '/api/history',
        HISTORY_DELETE: '/api/history/delete',
        HISTORY_CLEAR: '/api/history/clear',
        // Admin endpoints
        ADMIN_USERS: '/api/admin/users',
        ADMIN_STATS: '/api/admin/stats',
        ADMIN_BAN: '/api/admin/ban',
        ADMIN_UNBAN: '/api/admin/unban',
        ADMIN_MAKE_ADMIN: '/api/admin/make-admin'
    },
    
    // Platform information
    PLATFORMS: {
        youtube: { name: 'YouTube', icon: '🎬', color: '#FF0000' },
        instagram: { name: 'Instagram', icon: '📸', color: '#E4405F' },
        snapchat: { name: 'Snapchat', icon: '👻', color: '#FFFC00' },
        pinterest: { name: 'Pinterest', icon: '📌', color: '#E60023' }
    },
    
    // Theme settings
    THEME_KEY: 'yassmediagrab-theme',
    AUTH_TOKEN_KEY: 'yassmediagrab-token',
    AUTH_USER_KEY: 'yassmediagrab-user',
    
    // Toast duration in ms
    TOAST_DURATION: 4000
};

// ========================================
// DOM ELEMENTS
// ========================================

const elements = {
    // Form elements
    urlForm: document.getElementById('urlForm'),
    urlInput: document.getElementById('urlInput'),
    pasteBtn: document.getElementById('pasteBtn'),
    submitBtn: document.getElementById('submitBtn'),
    
    // Platform elements
    platforms: document.querySelectorAll('.platform'),
    platformBadge: document.getElementById('platformBadge'),
    
    // Preview elements
    previewSection: document.getElementById('previewSection'),
    previewThumbnail: document.getElementById('previewThumbnail'),
    previewTitle: document.getElementById('previewTitle'),
    previewDuration: document.getElementById('previewDuration'),
    previewUploader: document.getElementById('previewUploader'),
    previewViews: document.getElementById('previewViews'),
    viewCount: document.getElementById('viewCount'),
    
    // Download options
    downloadOptions: document.getElementById('downloadOptions'),
    videoOptions: document.getElementById('videoOptions'),
    audioOptions: document.getElementById('audioOptions'),
    imageOptions: document.getElementById('imageOptions'),
    videoButtons: document.getElementById('videoButtons'),
    audioButtons: document.getElementById('audioButtons'),
    imageButtons: document.getElementById('imageButtons'),
    
    // Progress elements
    progressSection: document.getElementById('progressSection'),
    progressBar: document.getElementById('progressBar'),
    progressPercentage: document.getElementById('progressPercentage'),
    progressStatus: document.getElementById('progressStatus'),
    
    // Other elements
    errorMessage: document.getElementById('errorMessage'),
    themeToggle: document.getElementById('themeToggle'),
    toastContainer: document.getElementById('toastContainer')
};

// ========================================
// STATE MANAGEMENT
// ========================================

const state = {
    currentUrl: '',
    currentPlatform: null,
    mediaInfo: null,
    isLoading: false,
    isDownloading: false,
    // Auth state
    isLoggedIn: false,
    user: null,
    authToken: null,
    // History
    history: [],
    // Quality enhancement settings
    enhancements: {
        video: { enabled: false, quality: '1080p' },
        image: { enabled: false, quality: 'original' },
        audio: { enabled: false, quality: '128' }
    }
};

// ========================================
// UTILITY FUNCTIONS
// ========================================

/**
 * Debounce function to limit rapid function calls
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Format file size in human-readable format
 */
function formatFileSize(bytes) {
    if (!bytes) return '';
    const units = ['B', 'KB', 'MB', 'GB'];
    let unitIndex = 0;
    let size = bytes;
    
    while (size >= 1024 && unitIndex < units.length - 1) {
        size /= 1024;
        unitIndex++;
    }
    
    return `${size.toFixed(1)} ${units[unitIndex]}`;
}

/**
 * Format view count with abbreviations
 */
function formatViewCount(count) {
    if (!count) return '';
    if (count >= 1000000) {
        return `${(count / 1000000).toFixed(1)}M views`;
    }
    if (count >= 1000) {
        return `${(count / 1000).toFixed(1)}K views`;
    }
    return `${count} views`;
}

/**
 * Format time ago for dates
 */
function formatTimeAgo(date) {
    if (!date) return 'Never';
    const now = new Date();
    const diffMs = now - date;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHr = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHr / 24);
    
    if (diffSec < 60) return 'Just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHr < 24) return `${diffHr}h ago`;
    if (diffDay < 7) return `${diffDay}d ago`;
    if (diffDay < 30) return `${Math.floor(diffDay / 7)}w ago`;
    if (diffDay < 365) return `${Math.floor(diffDay / 30)}mo ago`;
    return `${Math.floor(diffDay / 365)}y ago`;
}

/**
 * Validate URL format with security checks
 */
function isValidUrl(string) {
    // Use security utilities if available
    if (window.SecurityUtils) {
        const sanitized = window.SecurityUtils.sanitizeURL(string);
        if (!sanitized) return false;
        string = sanitized;
    }
    
    try {
        const url = new URL(string.startsWith('http') ? string : `https://${string}`);
        
        // Only allow http and https protocols
        if (!['http:', 'https:'].includes(url.protocol)) {
            return false;
        }
        
        // Block localhost and private IPs for security
        const hostname = url.hostname.toLowerCase();
        const blockedPatterns = [
            /^localhost$/i,
            /^127\.\d+\.\d+\.\d+$/,
            /^10\.\d+\.\d+\.\d+$/,
            /^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$/,
            /^192\.168\.\d+\.\d+$/,
            /^0\.0\.0\.0$/
        ];
        
        for (const pattern of blockedPatterns) {
            if (pattern.test(hostname)) {
                return false;
            }
        }
        
        return true;
    } catch {
        return false;
    }
}

/**
 * Detect platform from URL
 */
function detectPlatform(url) {
    const lowercaseUrl = url.toLowerCase();
    
    if (lowercaseUrl.includes('youtube.com') || lowercaseUrl.includes('youtu.be')) {
        return 'youtube';
    }
    if (lowercaseUrl.includes('instagram.com')) {
        return 'instagram';
    }
    if (lowercaseUrl.includes('snapchat.com') || lowercaseUrl.includes('t.snapchat.com')) {
        return 'snapchat';
    }
    if (lowercaseUrl.includes('pinterest.') || lowercaseUrl.includes('pin.it')) {
        return 'pinterest';
    }
    
    return null;
}

// ========================================
// THEME MANAGEMENT
// ========================================

/**
 * Initialize theme based on saved preference or system preference
 */
function initTheme() {
    const savedTheme = localStorage.getItem(CONFIG.THEME_KEY);
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    const theme = savedTheme || (prefersDark ? 'dark' : 'light');
    setTheme(theme);
}

/**
 * Set theme and save preference
 */
function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(CONFIG.THEME_KEY, theme);
}

/**
 * Toggle between light and dark themes
 */
function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    showToast(`Switched to ${newTheme} mode`, 'success');
}

// ========================================
// TOAST NOTIFICATIONS
// ========================================

/**
 * Show a toast notification
 */
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    
    const icons = {
        success: '✅',
        error: '❌',
        warning: '⚠️'
    };
    
    // Sanitize message to prevent XSS
    const safeMessage = window.SecurityUtils 
        ? window.SecurityUtils.sanitizeHTML(message) 
        : message.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    
    toast.innerHTML = `
        <span class="toast__icon">${icons[type] || icons.success}</span>
        <span class="toast__message">${safeMessage}</span>
        <button class="toast__close" aria-label="Close">&times;</button>
    `;
    
    elements.toastContainer.appendChild(toast);
    
    // Close button handler
    const closeBtn = toast.querySelector('.toast__close');
    closeBtn.addEventListener('click', () => removeToast(toast));
    
    // Auto remove after duration
    setTimeout(() => removeToast(toast), CONFIG.TOAST_DURATION);
}

/**
 * Remove a toast with animation
 */
function removeToast(toast) {
    toast.style.animation = 'slideOutRight 0.3s ease-out forwards';
    setTimeout(() => toast.remove(), 300);
}

// ========================================
// UI STATE MANAGEMENT
// ========================================

/**
 * Set loading state on submit button
 */
function setLoading(isLoading) {
    state.isLoading = isLoading;
    elements.submitBtn.disabled = isLoading;
    elements.submitBtn.classList.toggle('loading', isLoading);
    elements.urlInput.disabled = isLoading;
}

/**
 * Show error message
 */
function showError(message) {
    elements.errorMessage.textContent = message;
    elements.errorMessage.classList.add('visible');
    
    // Auto hide after 5 seconds
    setTimeout(() => hideError(), 5000);
}

/**
 * Hide error message
 */
function hideError() {
    elements.errorMessage.classList.remove('visible');
}

/**
 * Update platform badge display
 */
function updatePlatformBadge(platform) {
    if (!platform) {
        elements.platformBadge.classList.remove('visible');
        return;
    }
    
    const platformInfo = CONFIG.PLATFORMS[platform];
    elements.platformBadge.querySelector('.platform-badge__icon').textContent = platformInfo.icon;
    elements.platformBadge.querySelector('.platform-badge__text').textContent = 
        `Detected: ${platformInfo.name}`;
    elements.platformBadge.classList.add('visible');
    
    // Highlight corresponding platform icon
    elements.platforms.forEach(p => {
        p.classList.toggle('active', p.dataset.platform === platform);
    });
}

/**
 * Show media preview section
 */
function showPreview(info) {
    // Update thumbnail
    if (info.thumbnail) {
        elements.previewThumbnail.src = info.thumbnail;
        elements.previewThumbnail.alt = info.title || 'Media thumbnail';
    }
    
    // Update title
    elements.previewTitle.textContent = info.title || 'Untitled';
    
    // Update duration
    if (info.durationFormatted) {
        elements.previewDuration.textContent = info.durationFormatted;
        elements.previewDuration.style.display = 'block';
    } else {
        elements.previewDuration.style.display = 'none';
    }
    
    // Update uploader
    elements.previewUploader.textContent = info.uploader || '';
    
    // Update view count
    if (info.viewCount) {
        elements.viewCount.textContent = formatViewCount(info.viewCount);
        elements.previewViews.style.display = 'flex';
    } else {
        elements.previewViews.style.display = 'none';
    }
    
    // Show section
    elements.previewSection.classList.add('visible');
    
    // Build download options
    buildDownloadOptions(info);
}

/**
 * Hide preview section
 */
function hidePreview() {
    elements.previewSection.classList.remove('visible');
    elements.videoOptions.classList.remove('visible');
    elements.audioOptions.classList.remove('visible');
    elements.imageOptions.classList.remove('visible');
}

/**
 * Build download option buttons
 */
function buildDownloadOptions(info) {
    // Clear existing buttons
    elements.videoButtons.innerHTML = '';
    elements.audioButtons.innerHTML = '';
    elements.imageButtons.innerHTML = '';
    
    // Hide all option groups initially
    elements.videoOptions.classList.remove('visible');
    elements.audioOptions.classList.remove('visible');
    elements.imageOptions.classList.remove('visible');
    
    // Process formats
    info.formats.forEach(format => {
        // Mark direct formats (raw media links) for GET download
        if (format.url && (format.type === 'video' || format.type === 'audio' || format.type === 'image')) {
            format.direct = true;
        }
        const button = createDownloadButton(format);
        switch (format.type) {
            case 'video':
                elements.videoButtons.appendChild(button);
                elements.videoOptions.classList.add('visible');
                break;
            case 'audio':
                elements.audioButtons.appendChild(button);
                elements.audioOptions.classList.add('visible');
                break;
            case 'image':
                elements.imageButtons.appendChild(button);
                elements.imageOptions.classList.add('visible');
                break;
        }
    });
}

/**
 * Create a download button element
 */
function createDownloadButton(format) {
    const button = document.createElement('button');
    button.className = 'download-btn';
    button.dataset.formatId = format.formatId;
    button.dataset.type = format.type;
    button.dataset.quality = format.quality;
    
    const sizeText = format.filesize ? ` (${formatFileSize(format.filesize)})` : '';
    
    button.innerHTML = `
        <svg class="download-btn__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
        </svg>
        <span class="download-btn__quality">${format.quality}</span>
        <span class="download-btn__ext">.${format.extension}</span>
        ${sizeText ? `<span class="download-btn__size">${sizeText}</span>` : ''}
    `;
    
    button.addEventListener('click', () => handleDownload(format));
    
    return button;
}

// ========================================
// API COMMUNICATION
// ========================================

/**
 * Fetch media information from API
 */
async function fetchMediaInfo(url) {
    const response = await fetch(CONFIG.ENDPOINTS.INFO, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ url })
    });
    
    const data = await response.json();
    
    if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to fetch media information');
    }
    
    return data.data;
}

/**
 * Download media file
 */
async function downloadMedia(url, format, quality) {
    // If the format is a direct link (raw media), use GET /download?url=...
    if (format && format.direct) {
        // Use GET for direct link
        const downloadUrl = `/download?url=${encodeURIComponent(url)}`;
        return fetch(downloadUrl);
    }
    // Otherwise, fallback to POST (for advanced/legacy API)
    let enhancedQuality = quality;
    const enhancements = state.enhancements;
    if (format === 'video' && enhancements.video.enabled) {
        enhancedQuality = enhancements.video.quality;
    } else if (format === 'image' && enhancements.image.enabled) {
        enhancedQuality = enhancements.image.quality;
    } else if (format === 'audio' && enhancements.audio.enabled) {
        enhancedQuality = enhancements.audio.quality;
    }
    const thumbnail = state.mediaInfo?.thumbnail || null;
    const title = state.mediaInfo?.title || 'Unknown';
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10 * 60 * 1000);
    try {
        const response = await fetch(CONFIG.ENDPOINTS.DOWNLOAD, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ 
                url, 
                format, 
                quality: enhancedQuality,
                thumbnail,
                title,
                enhance: {
                    video: enhancements.video.enabled ? enhancements.video.quality : null,
                    image: enhancements.image.enabled ? enhancements.image.quality : null,
                    audio: enhancements.audio.enabled ? enhancements.audio.quality : null
                }
            }),
            signal: controller.signal
        });
        clearTimeout(timeoutId);
        if (!response.ok) {
            const contentType = response.headers.get('content-type');
            if (contentType && contentType.includes('application/json')) {
                const data = await response.json();
                throw new Error(data.error || 'Download failed');
            } else {
                throw new Error(`Download failed (HTTP ${response.status})`);
            }
        }
        return response;
    } catch (error) {
        clearTimeout(timeoutId);
        if (error.name === 'AbortError') {
            throw new Error('Download timed out. The file may be too large or the server is busy. Please try again.');
        }
        throw error;
    }
}

// ========================================
// EVENT HANDLERS
// ========================================

/**
 * Handle form submission
 */
async function handleSubmit(e) {
    e.preventDefault();
    
    // Rate limiting check
    if (window.RateLimiter && !window.RateLimiter.check('submit', 5, 60000)) {
        showToast('Too many requests. Please wait a moment.', 'warning');
        return;
    }
    
    let url = elements.urlInput.value.trim();
    
    // Sanitize input
    if (window.SecurityUtils) {
        url = window.SecurityUtils.sanitizeURL(url);
        if (!url) {
            showError('Invalid URL format');
            return;
        }
    }
    
    // Validate URL
    if (!url) {
        showError('Please enter a URL');
        return;
    }
    
    if (!isValidUrl(url)) {
        showError('Please enter a valid URL');
        return;
    }
    
    // Detect platform
    const platform = detectPlatform(url);
    if (!platform) {
        showError('Unsupported platform. We support YouTube, Instagram, Snapchat, and Pinterest.');
        return;
    }
    
    // Clear previous state
    hideError();
    hidePreview();
    
    // Update state
    state.currentUrl = url;
    state.currentPlatform = platform;
    updatePlatformBadge(platform);
    
    // Fetch media info
    setLoading(true);
    
    try {
        const mediaInfo = await fetchMediaInfo(url);
        state.mediaInfo = mediaInfo;
        showPreview(mediaInfo);
        showToast('Media information loaded successfully!', 'success');
    } catch (error) {
        console.error('Error fetching media info:', error);
        showError(error.message);
        showToast(error.message, 'error');
    } finally {
        setLoading(false);
    }
}

/**
 * Handle URL input changes
 */
const handleInputChange = debounce((e) => {
    const url = e.target.value.trim();
    
    if (!url) {
        updatePlatformBadge(null);
        return;
    }
    
    const platform = detectPlatform(url);
    if (platform) {
        updatePlatformBadge(platform);
    } else {
        updatePlatformBadge(null);
    }
}, 300);

/**
 * Handle paste button click
 */
async function handlePaste() {
    try {
        const text = await navigator.clipboard.readText();
        elements.urlInput.value = text;
        elements.urlInput.dispatchEvent(new Event('input'));
        showToast('URL pasted from clipboard', 'success');
    } catch (error) {
        console.error('Failed to read clipboard:', error);
        showToast('Could not access clipboard. Please paste manually.', 'warning');
    }
}

/**
 * Handle download button click
 */
async function handleDownload(format) {
    if (state.isDownloading) {
        showToast('A download is already in progress', 'warning');
        return;
    }
    
    state.isDownloading = true;
    
    // Show progress section
    elements.progressSection.classList.add('visible');
    updateProgress(0, 'Starting download...');
    
    try {
        // Simulate progress while downloading
        const progressInterval = simulateProgress();
        // If direct link, use GET /download?url=...
        if (format.direct) {
            const downloadUrl = `/download?url=${encodeURIComponent(state.currentUrl)}`;
            // Open in new tab for browser download
            window.open(downloadUrl, '_blank');
            clearInterval(progressInterval);
            updateProgress(100, 'Processing complete!');
            showToast('Download started! Check your downloads folder.', 'success');
        } else {
            // Make download request (POST)
            const response = await downloadMedia(
                state.currentUrl, 
                format.type, 
                format.quality
            );
            clearInterval(progressInterval);
            updateProgress(100, 'Processing complete!');
            // Get the blob from response
            const blob = await response.blob();
            // Get filename from Content-Disposition header or generate one
            const contentDisposition = response.headers.get('Content-Disposition');
            let filename = `download.${format.extension || 'mp4'}`;
            if (contentDisposition) {
                const filenameMatch = contentDisposition.match(/filename="?(.+?)"?$/);
                if (filenameMatch) {
                    filename = filenameMatch[1];
                }
            }
            // Create download link and trigger download
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
            showToast('Download started! Check your downloads folder.', 'success');
        }
    } catch (error) {
        console.error('Download error:', error);
        showToast(error.message || 'Download failed. Please try again.', 'error');
    } finally {
        state.isDownloading = false;
        setTimeout(() => {
            elements.progressSection.classList.remove('visible');
        }, 2000);
    }
}

/**
 * Simulate progress while downloading
 */
function simulateProgress() {
    let progress = 0;
    
    return setInterval(() => {
        // Increment progress, but slow down as we approach 90%
        const increment = Math.max(1, (90 - progress) / 10);
        progress = Math.min(90, progress + increment);
        
        const status = progress < 30 ? 'Connecting...' :
                       progress < 60 ? 'Downloading...' :
                       'Processing...';
        
        updateProgress(progress, status);
    }, 200);
}

/**
 * Update progress display
 */
function updateProgress(percent, status) {
    elements.progressBar.style.width = `${percent}%`;
    elements.progressPercentage.textContent = `${Math.round(percent)}%`;
    elements.progressStatus.textContent = status;
}

/**
 * Handle platform icon click
 */
function handlePlatformClick(e) {
    const platform = e.currentTarget.dataset.platform;
    const examples = {
        youtube: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        instagram: 'https://www.instagram.com/p/example/',
        snapchat: 'https://www.snapchat.com/spotlight/example',
        pinterest: 'https://www.pinterest.com/pin/123456789/'
    };
    
    elements.urlInput.value = examples[platform];
    elements.urlInput.dispatchEvent(new Event('input'));
    elements.urlInput.focus();
}

// ========================================
// INITIALIZATION
// ========================================

/**
 * Initialize the settings panel
 */
function initSettingsPanel() {
    const settingsToggle = document.getElementById('settingsToggle');
    const settingsPanel = document.getElementById('settingsPanel');
    const settingsClose = document.getElementById('settingsClose');
    
    // Enhancement toggles
    const videoEnhanceToggle = document.getElementById('videoEnhanceToggle');
    const imageEnhanceToggle = document.getElementById('imageEnhanceToggle');
    const audioEnhanceToggle = document.getElementById('audioEnhanceToggle');
    
    // Enhancement options containers
    const videoEnhanceOptions = document.getElementById('videoEnhanceOptions');
    const imageEnhanceOptions = document.getElementById('imageEnhanceOptions');
    const audioEnhanceOptions = document.getElementById('audioEnhanceOptions');
    
    // Toggle settings panel
    settingsToggle.addEventListener('click', () => {
        settingsPanel.classList.toggle('active');
    });
    
    settingsClose.addEventListener('click', () => {
        settingsPanel.classList.remove('active');
    });
    
    // Close panel when clicking outside
    document.addEventListener('click', (e) => {
        if (!settingsPanel.contains(e.target) && !settingsToggle.contains(e.target)) {
            settingsPanel.classList.remove('active');
        }
    });
    
    // Video enhancement toggle
    videoEnhanceToggle.addEventListener('change', (e) => {
        state.enhancements.video.enabled = e.target.checked;
        videoEnhanceOptions.classList.toggle('active', e.target.checked);
        saveEnhancementSettings();
        showToast(e.target.checked ? '🎬 Video enhancement enabled!' : 'Video enhancement disabled', e.target.checked ? 'success' : 'info');
    });
    
    // Image enhancement toggle
    imageEnhanceToggle.addEventListener('change', (e) => {
        state.enhancements.image.enabled = e.target.checked;
        imageEnhanceOptions.classList.toggle('active', e.target.checked);
        saveEnhancementSettings();
        showToast(e.target.checked ? '🖼️ Image enhancement enabled!' : 'Image enhancement disabled', e.target.checked ? 'success' : 'info');
    });
    
    // Audio enhancement toggle
    audioEnhanceToggle.addEventListener('change', (e) => {
        state.enhancements.audio.enabled = e.target.checked;
        audioEnhanceOptions.classList.toggle('active', e.target.checked);
        saveEnhancementSettings();
        showToast(e.target.checked ? '🎵 Audio enhancement enabled!' : 'Audio enhancement disabled', e.target.checked ? 'success' : 'info');
    });
    
    // Video quality selection
    document.querySelectorAll('input[name="videoQuality"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            state.enhancements.video.quality = e.target.value;
            saveEnhancementSettings();
            const qualityLabels = { '1080p': 'HD', '1440p': '2K', '2160p': '4K', '4320p': '8K UHD' };
            showToast(`📹 Video quality set to ${qualityLabels[e.target.value] || e.target.value}`, 'success');
        });
    });
    
    // Image quality selection
    document.querySelectorAll('input[name="imageQuality"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            state.enhancements.image.quality = e.target.value;
            saveEnhancementSettings();
            const qualityLabels = { 'original': 'Original', '2x': '2x HD', '4x': '4K+', 'enhance': 'AI UHD' };
            showToast(`🖼️ Image quality set to ${qualityLabels[e.target.value] || e.target.value}`, 'success');
        });
    });
    
    // Audio quality selection
    document.querySelectorAll('input[name="audioQuality"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            state.enhancements.audio.quality = e.target.value;
            saveEnhancementSettings();
            const qualityLabels = { '128': '128 kbps', '320': '320 kbps HD', 'flac': 'FLAC Lossless', 'hires': 'Hi-Res 24bit' };
            showToast(`🎵 Audio quality set to ${qualityLabels[e.target.value] || e.target.value}`, 'success');
        });
    });
    
    // Load saved settings
    loadEnhancementSettings();
}

/**
 * Save enhancement settings to localStorage
 */
function saveEnhancementSettings() {
    try {
        localStorage.setItem('yassmediagrab-enhancements', JSON.stringify(state.enhancements));
    } catch (e) {
        console.warn('Could not save enhancement settings:', e);
    }
}

/**
 * Load enhancement settings from localStorage
 */
function loadEnhancementSettings() {
    try {
        const saved = localStorage.getItem('yassmediagrab-enhancements');
        if (saved) {
            const settings = JSON.parse(saved);
            state.enhancements = { ...state.enhancements, ...settings };
            
            // Apply saved settings to UI
            const videoEnhanceToggle = document.getElementById('videoEnhanceToggle');
            const imageEnhanceToggle = document.getElementById('imageEnhanceToggle');
            const audioEnhanceToggle = document.getElementById('audioEnhanceToggle');
            
            if (state.enhancements.video.enabled) {
                videoEnhanceToggle.checked = true;
                document.getElementById('videoEnhanceOptions').classList.add('active');
            }
            if (state.enhancements.image.enabled) {
                imageEnhanceToggle.checked = true;
                document.getElementById('imageEnhanceOptions').classList.add('active');
            }
            if (state.enhancements.audio.enabled) {
                audioEnhanceToggle.checked = true;
                document.getElementById('audioEnhanceOptions').classList.add('active');
            }
            
            // Set radio buttons
            const videoQualityRadio = document.querySelector(`input[name="videoQuality"][value="${state.enhancements.video.quality}"]`);
            const imageQualityRadio = document.querySelector(`input[name="imageQuality"][value="${state.enhancements.image.quality}"]`);
            const audioQualityRadio = document.querySelector(`input[name="audioQuality"][value="${state.enhancements.audio.quality}"]`);
            
            if (videoQualityRadio) videoQualityRadio.checked = true;
            if (imageQualityRadio) imageQualityRadio.checked = true;
            if (audioQualityRadio) audioQualityRadio.checked = true;
        }
    } catch (e) {
        console.warn('Could not load enhancement settings:', e);
    }
}

/**
 * Initialize the application
 */
function init() {
    // Initialize theme
    initTheme();
    
    // Initialize settings panel
    initSettingsPanel();
    
    // Initialize auth
    initAuth();
    
    // Initialize history
    initHistory();
    
    // Initialize admin panel
    initAdmin();
    
    // Event listeners
    elements.urlForm.addEventListener('submit', handleSubmit);
    elements.urlInput.addEventListener('input', handleInputChange);
    elements.pasteBtn.addEventListener('click', handlePaste);
    elements.themeToggle.addEventListener('click', toggleTheme);
    
    // Platform click handlers
    elements.platforms.forEach(platform => {
        platform.addEventListener('click', handlePlatformClick);
    });
    
    // Handle paste shortcut (Ctrl+V / Cmd+V in input)
    elements.urlInput.addEventListener('paste', (e) => {
        // Let the paste happen, then detect platform
        setTimeout(() => {
            handleInputChange({ target: elements.urlInput });
        }, 0);
    });
    
    // Focus input on load
    elements.urlInput.focus();
    
    // Secure initialization
    if (window.YassMediaGrabSecure) {
        window.YassMediaGrab = { state };
    }
}

// ========================================
// AUTHENTICATION SYSTEM
// ========================================

function initAuth() {
    // Check for saved auth token
    const savedToken = localStorage.getItem(CONFIG.AUTH_TOKEN_KEY);
    const savedUser = localStorage.getItem(CONFIG.AUTH_USER_KEY);
    
    if (savedToken && savedUser) {
        state.authToken = savedToken;
        state.user = JSON.parse(savedUser);
        verifyToken();
    }
    
    // Auth modal elements
    const authModal = document.getElementById('authModal');
    const authModalBackdrop = document.getElementById('authModalBackdrop');
    const authModalClose = document.getElementById('authModalClose');
    const loginBtn = document.getElementById('loginBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    const showSignup = document.getElementById('showSignup');
    const showLogin = document.getElementById('showLogin');
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');
    const loginSubmit = document.getElementById('loginSubmit');
    const signupSubmit = document.getElementById('signupSubmit');
    const userMenuBtn = document.getElementById('userMenuBtn');
    const userMenu = document.getElementById('userMenu');
    
    // Open login modal
    loginBtn.addEventListener('click', () => {
        authModal.classList.add('active');
        loginForm.style.display = 'block';
        signupForm.style.display = 'none';
    });
    
    // Close modal
    authModalClose.addEventListener('click', () => authModal.classList.remove('active'));
    authModalBackdrop.addEventListener('click', () => authModal.classList.remove('active'));
    
    // Switch between login/signup
    showSignup.addEventListener('click', (e) => {
        e.preventDefault();
        loginForm.style.display = 'none';
        signupForm.style.display = 'block';
    });
    
    showLogin.addEventListener('click', (e) => {
        e.preventDefault();
        signupForm.style.display = 'none';
        loginForm.style.display = 'block';
    });
    
    // Login submit
    loginSubmit.addEventListener('click', handleLogin);
    document.getElementById('loginPassword').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleLogin();
    });
    
    // Signup submit
    signupSubmit.addEventListener('click', handleSignup);
    document.getElementById('signupPassword').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSignup();
    });
    
    // Logout
    logoutBtn.addEventListener('click', handleLogout);
    
    // User menu toggle
    userMenuBtn.addEventListener('click', () => {
        userMenu.classList.toggle('active');
    });
    
    // Close user menu when clicking outside
    document.addEventListener('click', (e) => {
        if (!userMenu.contains(e.target)) {
            userMenu.classList.remove('active');
        }
    });
}

async function verifyToken() {
    try {
        const response = await fetch(CONFIG.ENDPOINTS.VERIFY, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${state.authToken}`
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            state.isLoggedIn = true;
            state.user = data.user;
            updateAuthUI();
        } else {
            // Token invalid, clear auth
            clearAuth();
        }
    } catch (error) {
        console.error('Token verification failed:', error);
        clearAuth();
    }
}

async function handleLogin() {
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    const errorEl = document.getElementById('loginError');
    const submitBtn = document.getElementById('loginSubmit');
    
    if (!username || !password) {
        errorEl.textContent = 'Please fill in all fields';
        return;
    }
    
    submitBtn.disabled = true;
    submitBtn.querySelector('.auth-form__submit-text').style.display = 'none';
    submitBtn.querySelector('.auth-form__submit-loader').style.display = 'inline';
    
    try {
        const response = await fetch(CONFIG.ENDPOINTS.LOGIN, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            state.authToken = data.token;
            state.user = data.user;
            state.isLoggedIn = true;
            
            localStorage.setItem(CONFIG.AUTH_TOKEN_KEY, data.token);
            localStorage.setItem(CONFIG.AUTH_USER_KEY, JSON.stringify(data.user));
            
            document.getElementById('authModal').classList.remove('active');
            updateAuthUI();
            showToast(`Welcome back, ${data.user.username}! 👋`, 'success');
            
            // Clear form
            document.getElementById('loginUsername').value = '';
            document.getElementById('loginPassword').value = '';
            errorEl.textContent = '';
        } else {
            errorEl.textContent = data.error || 'Login failed';
        }
    } catch (error) {
        errorEl.textContent = 'Connection error. Please try again.';
    } finally {
        submitBtn.disabled = false;
        submitBtn.querySelector('.auth-form__submit-text').style.display = 'inline';
        submitBtn.querySelector('.auth-form__submit-loader').style.display = 'none';
    }
}

async function handleSignup() {
    const username = document.getElementById('signupUsername').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const password = document.getElementById('signupPassword').value;
    const errorEl = document.getElementById('signupError');
    const submitBtn = document.getElementById('signupSubmit');
    
    if (!username || !email || !password) {
        errorEl.textContent = 'Please fill in all fields';
        return;
    }
    
    if (username.length < 3) {
        errorEl.textContent = 'Username must be at least 3 characters';
        return;
    }
    
    if (password.length < 6) {
        errorEl.textContent = 'Password must be at least 6 characters';
        return;
    }
    
    submitBtn.disabled = true;
    submitBtn.querySelector('.auth-form__submit-text').style.display = 'none';
    submitBtn.querySelector('.auth-form__submit-loader').style.display = 'inline';
    
    try {
        const response = await fetch(CONFIG.ENDPOINTS.REGISTER, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            state.authToken = data.token;
            state.user = data.user;
            state.isLoggedIn = true;
            
            localStorage.setItem(CONFIG.AUTH_TOKEN_KEY, data.token);
            localStorage.setItem(CONFIG.AUTH_USER_KEY, JSON.stringify(data.user));
            
            document.getElementById('authModal').classList.remove('active');
            updateAuthUI();
            showToast(`Account created! Welcome, ${data.user.username}! 🎉`, 'success');
            
            // Clear form
            document.getElementById('signupUsername').value = '';
            document.getElementById('signupEmail').value = '';
            document.getElementById('signupPassword').value = '';
            errorEl.textContent = '';
        } else {
            errorEl.textContent = data.error || 'Signup failed';
        }
    } catch (error) {
        errorEl.textContent = 'Connection error. Please try again.';
    } finally {
        submitBtn.disabled = false;
        submitBtn.querySelector('.auth-form__submit-text').style.display = 'inline';
        submitBtn.querySelector('.auth-form__submit-loader').style.display = 'none';
    }
}

async function handleLogout() {
    try {
        await fetch(CONFIG.ENDPOINTS.LOGOUT, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${state.authToken}`
            }
        });
    } catch (error) {
        console.error('Logout error:', error);
    }
    
    clearAuth();
    showToast('Logged out successfully', 'info');
}

function clearAuth() {
    state.authToken = null;
    state.user = null;
    state.isLoggedIn = false;
    localStorage.removeItem(CONFIG.AUTH_TOKEN_KEY);
    localStorage.removeItem(CONFIG.AUTH_USER_KEY);
    updateAuthUI();
}

function updateAuthUI() {
    const loginBtn = document.getElementById('loginBtn');
    const userMenu = document.getElementById('userMenu');
    const historyBtn = document.getElementById('historyBtn');
    const userName = document.getElementById('userName');
    const userEmail = document.getElementById('userEmail');
    const userId = document.getElementById('userId');
    const adminBtn = document.getElementById('adminBtn');
    const adminBadge = document.getElementById('adminBadge');
    const adminDropdownBtn = document.getElementById('adminDropdownBtn');
    
    if (state.isLoggedIn && state.user) {
        loginBtn.style.display = 'none';
        userMenu.style.display = 'block';
        historyBtn.style.display = 'flex';
        userName.textContent = state.user.username;
        userEmail.textContent = state.user.email;
        userId.textContent = `ID: ${state.user.id}`;
        
        // Show admin elements if user is admin
        if (state.user.isAdmin) {
            adminBtn.style.display = 'flex';
            adminBadge.style.display = 'inline';
            adminDropdownBtn.style.display = 'flex';
        } else {
            adminBtn.style.display = 'none';
            adminBadge.style.display = 'none';
            adminDropdownBtn.style.display = 'none';
        }
    } else {
        loginBtn.style.display = 'flex';
        userMenu.style.display = 'none';
        historyBtn.style.display = 'none';
        adminBtn.style.display = 'none';
    }
}

function getAuthHeaders() {
    const headers = { 'Content-Type': 'application/json' };
    if (state.authToken) {
        headers['Authorization'] = `Bearer ${state.authToken}`;
    }
    return headers;
}

// ========================================
// HISTORY SYSTEM
// ========================================

function initHistory() {
    const historyBtn = document.getElementById('historyBtn');
    const historyPanel = document.getElementById('historyPanel');
    const historyClose = document.getElementById('historyClose');
    const clearHistoryBtn = document.getElementById('clearHistoryBtn');
    
    // Create overlay
    const overlay = document.createElement('div');
    overlay.className = 'history-overlay';
    overlay.id = 'historyOverlay';
    document.body.appendChild(overlay);
    
    // Open history
    historyBtn.addEventListener('click', () => {
        historyPanel.classList.add('active');
        overlay.classList.add('active');
        loadHistory();
    });
    
    // Close history
    historyClose.addEventListener('click', closeHistory);
    overlay.addEventListener('click', closeHistory);
    
    // Clear all history
    clearHistoryBtn.addEventListener('click', async () => {
        if (confirm('Are you sure you want to clear all download history?')) {
            await clearAllHistory();
        }
    });
}

function closeHistory() {
    document.getElementById('historyPanel').classList.remove('active');
    document.getElementById('historyOverlay').classList.remove('active');
}

async function loadHistory() {
    const historyLoading = document.getElementById('historyLoading');
    const historyEmpty = document.getElementById('historyEmpty');
    const historyList = document.getElementById('historyList');
    
    historyLoading.style.display = 'flex';
    historyEmpty.style.display = 'none';
    historyList.innerHTML = '';
    
    try {
        const response = await fetch(CONFIG.ENDPOINTS.HISTORY, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ limit: 50 })
        });
        
        const data = await response.json();
        
        historyLoading.style.display = 'none';
        
        if (data.success && data.history.length > 0) {
            state.history = data.history;
            renderHistory(data.history);
        } else {
            historyEmpty.style.display = 'flex';
        }
    } catch (error) {
        console.error('Failed to load history:', error);
        historyLoading.style.display = 'none';
        historyEmpty.style.display = 'flex';
    }
}

function renderHistory(history) {
    const historyList = document.getElementById('historyList');
    historyList.innerHTML = '';
    
    history.forEach(item => {
        const el = document.createElement('div');
        el.className = 'history-item';
        el.innerHTML = `
            <div class="history-item__thumbnail">
                <img src="${item.thumbnail || 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect fill=%22%23334155%22 width=%22100%22 height=%22100%22/><text x=%2250%22 y=%2255%22 text-anchor=%22middle%22 fill=%22%2394a3b8%22 font-size=%2230%22>📁</text></svg>'}" 
                     alt="${item.title || 'Download'}" 
                     onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect fill=%22%23334155%22 width=%22100%22 height=%22100%22/><text x=%2250%22 y=%2255%22 text-anchor=%22middle%22 fill=%22%2394a3b8%22 font-size=%2230%22>📁</text></svg>'">
            </div>
            <div class="history-item__info">
                <div class="history-item__title" title="${item.title || 'Unknown'}">${item.title || 'Unknown'}</div>
                <div class="history-item__meta">
                    <span class="history-item__badge history-item__badge--${item.format}">${item.format || 'file'}</span>
                    <span>${item.quality || ''}</span>
                    <span>${formatDate(item.downloadedAt)}</span>
                </div>
            </div>
            <button class="history-item__delete" data-id="${item.id}" title="Delete">🗑️</button>
        `;
        
        // Delete button handler
        el.querySelector('.history-item__delete').addEventListener('click', async (e) => {
            e.stopPropagation();
            await deleteHistoryItem(item.id);
            el.remove();
            
            // Check if list is empty
            if (historyList.children.length === 0) {
                document.getElementById('historyEmpty').style.display = 'flex';
            }
        });
        
        historyList.appendChild(el);
    });
}

function formatDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;
    
    // Less than 1 minute
    if (diff < 60000) return 'Just now';
    // Less than 1 hour
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    // Less than 24 hours
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    // Less than 7 days
    if (diff < 604800000) return `${Math.floor(diff / 86400000)}d ago`;
    
    return date.toLocaleDateString();
}

async function deleteHistoryItem(id) {
    try {
        const response = await fetch(CONFIG.ENDPOINTS.HISTORY_DELETE, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ id })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('Item deleted', 'info');
        }
    } catch (error) {
        console.error('Failed to delete history item:', error);
        showToast('Failed to delete item', 'error');
    }
}

async function clearAllHistory() {
    try {
        const response = await fetch(CONFIG.ENDPOINTS.HISTORY_CLEAR, {
            method: 'POST',
            headers: getAuthHeaders()
        });
        
        const data = await response.json();
        
        if (data.success) {
            document.getElementById('historyList').innerHTML = '';
            document.getElementById('historyEmpty').style.display = 'flex';
            showToast(`Cleared ${data.deleted} items from history`, 'success');
        }
    } catch (error) {
        console.error('Failed to clear history:', error);
        showToast('Failed to clear history', 'error');
    }
}

// ========================================
// ADMIN PANEL
// ========================================

function initAdmin() {
    const adminBtn = document.getElementById('adminBtn');
    const adminDropdownBtn = document.getElementById('adminDropdownBtn');
    const adminPanel = document.getElementById('adminPanel');
    const adminClose = document.getElementById('adminClose');
    const adminRefresh = document.getElementById('adminRefresh');
    
    // Ban modal elements
    const banModal = document.getElementById('banModal');
    const banModalBackdrop = document.getElementById('banModalBackdrop');
    const banModalClose = document.getElementById('banModalClose');
    const banCancel = document.getElementById('banCancel');
    const banConfirm = document.getElementById('banConfirm');
    
    // Open admin panel
    adminBtn.addEventListener('click', openAdminPanel);
    adminDropdownBtn.addEventListener('click', () => {
        document.getElementById('userMenu').classList.remove('active');
        openAdminPanel();
    });
    
    // Close admin panel
    adminClose.addEventListener('click', closeAdminPanel);
    
    // Refresh users
    adminRefresh.addEventListener('click', loadAdminData);
    
    // Ban modal controls
    banModalClose.addEventListener('click', closeBanModal);
    banModalBackdrop.addEventListener('click', closeBanModal);
    banCancel.addEventListener('click', closeBanModal);
    banConfirm.addEventListener('click', confirmBan);
}

function openAdminPanel() {
    document.getElementById('adminPanel').classList.add('active');
    loadAdminData();
}

function closeAdminPanel() {
    document.getElementById('adminPanel').classList.remove('active');
}

async function loadAdminData() {
    await Promise.all([loadAdminStats(), loadAdminUsers()]);
}

async function loadAdminStats() {
    try {
        const response = await fetch(CONFIG.ENDPOINTS.ADMIN_STATS, {
            method: 'POST',
            headers: getAuthHeaders()
        });
        
        const data = await response.json();
        
        if (data.success) {
            document.getElementById('statTotalUsers').textContent = data.stats.totalUsers;
            document.getElementById('statActiveToday').textContent = data.stats.activeToday;
            document.getElementById('statBannedUsers').textContent = data.stats.bannedUsers;
            document.getElementById('statTotalDownloads').textContent = data.stats.totalDownloads;
        }
    } catch (error) {
        console.error('Failed to load admin stats:', error);
    }
}

async function loadAdminUsers() {
    const usersList = document.getElementById('adminUsersList');
    usersList.innerHTML = '<div class="admin-loading">Loading users...</div>';
    
    try {
        const response = await fetch(CONFIG.ENDPOINTS.ADMIN_USERS, {
            method: 'POST',
            headers: getAuthHeaders()
        });
        
        const data = await response.json();
        
        if (data.success) {
            renderAdminUsers(data.users);
        } else {
            usersList.innerHTML = `<div class="admin-loading">${data.error}</div>`;
        }
    } catch (error) {
        console.error('Failed to load users:', error);
        usersList.innerHTML = '<div class="admin-loading">Failed to load users</div>';
    }
}

function renderAdminUsers(users) {
    const usersList = document.getElementById('adminUsersList');
    
    if (users.length === 0) {
        usersList.innerHTML = '<div class="admin-loading">No users found</div>';
        return;
    }
    
    usersList.innerHTML = users.map(user => {
        const cardClass = user.isAdmin ? 'admin-user--admin' : (user.isBanned ? 'admin-user--banned' : '');
        const badges = [];
        if (user.isAdmin) badges.push('<span class="admin-user__badge admin-user__badge--admin">ADMIN</span>');
        if (user.isBanned) badges.push('<span class="admin-user__badge admin-user__badge--banned">BANNED</span>');
        
        const createdDate = user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Unknown';
        const lastLogin = user.lastLogin ? formatTimeAgo(new Date(user.lastLogin)) : 'Never';
        
        let actions = '';
        if (!user.isAdmin) {
            if (user.isBanned) {
                actions = `<button class="admin-user__btn admin-user__btn--unban" onclick="unbanUser(${user.id})">✓ Unban</button>`;
            } else {
                actions = `<button class="admin-user__btn admin-user__btn--ban" onclick="openBanModal(${user.id}, '${user.username}')">🚫 Ban</button>`;
            }
            actions += `<button class="admin-user__btn admin-user__btn--admin" onclick="makeAdmin(${user.id}, '${user.username}')">👑 Make Admin</button>`;
        }
        
        return `
            <div class="admin-user ${cardClass}">
                <div class="admin-user__header">
                    <span class="admin-user__name">
                        ${user.username}
                        <span class="admin-user__badges">${badges.join('')}</span>
                    </span>
                    <span class="admin-user__id">#${user.id}</span>
                </div>
                <div class="admin-user__info">
                    <span class="admin-user__email">📧 ${user.email}</span>
                    <span class="admin-user__dates">📅 Joined: ${createdDate} | 🕐 Last login: ${lastLogin}</span>
                    ${user.banReason ? `<span class="admin-user__dates" style="color: #ef4444;">🚫 Ban reason: ${user.banReason}</span>` : ''}
                </div>
                <div class="admin-user__actions">
                    ${actions}
                </div>
            </div>
        `;
    }).join('');
}

function openBanModal(userId, username) {
    document.getElementById('banUserId').value = userId;
    document.getElementById('banUsername').textContent = username;
    document.getElementById('banReason').value = '';
    document.getElementById('banModal').classList.add('active');
}

function closeBanModal() {
    document.getElementById('banModal').classList.remove('active');
}

async function confirmBan() {
    const userId = document.getElementById('banUserId').value;
    const reason = document.getElementById('banReason').value.trim();
    
    try {
        const response = await fetch(CONFIG.ENDPOINTS.ADMIN_BAN, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ userId: parseInt(userId), reason })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('User has been banned', 'success');
            closeBanModal();
            loadAdminUsers();
            loadAdminStats();
        } else {
            showToast(data.error || 'Failed to ban user', 'error');
        }
    } catch (error) {
        console.error('Failed to ban user:', error);
        showToast('Failed to ban user', 'error');
    }
}

async function unbanUser(userId) {
    if (!confirm('Are you sure you want to unban this user?')) return;
    
    try {
        const response = await fetch(CONFIG.ENDPOINTS.ADMIN_UNBAN, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ userId })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast('User has been unbanned', 'success');
            loadAdminUsers();
            loadAdminStats();
        } else {
            showToast(data.error || 'Failed to unban user', 'error');
        }
    } catch (error) {
        console.error('Failed to unban user:', error);
        showToast('Failed to unban user', 'error');
    }
}

async function makeAdmin(userId, username) {
    if (!confirm(`Are you sure you want to make ${username} an admin? This cannot be undone.`)) return;
    
    try {
        const response = await fetch(CONFIG.ENDPOINTS.ADMIN_MAKE_ADMIN, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ userId })
        });
        
        const data = await response.json();
        
        if (data.success) {
            showToast(`${username} is now an admin`, 'success');
            loadAdminUsers();
        } else {
            showToast(data.error || 'Failed to make admin', 'error');
        }
    } catch (error) {
        console.error('Failed to make admin:', error);
        showToast('Failed to make admin', 'error');
    }
}

// Start the application when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
