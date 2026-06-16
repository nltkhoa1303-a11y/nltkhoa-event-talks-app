// App State Management
let state = {
    releases: [],
    filteredReleases: [],
    selectedId: null,
    activeFilter: 'all',
    searchQuery: '',
    lastSynced: null
};

// DOM Elements
const elements = {
    releasesList: document.getElementById('releases-list'),
    detailSection: document.getElementById('detail-section'),
    detailPlaceholder: document.getElementById('detail-placeholder'),
    detailContent: document.getElementById('detail-content'),
    detailTypeBadge: document.getElementById('detail-type-badge'),
    detailDateText: document.getElementById('detail-date-text'),
    detailTitleText: document.getElementById('detail-title-text'),
    detailBodyText: document.getElementById('detail-body-text'),
    detailDocLink: document.getElementById('detail-doc-link'),
    tweetBtn: document.getElementById('tweet-btn'),
    
    // Header & Actions
    refreshBtn: document.getElementById('refresh-btn'),
    refreshSpinner: document.getElementById('refresh-spinner'),
    refreshIcon: document.getElementById('refresh-icon'),
    searchInput: document.getElementById('search-input'),
    clearSearchBtn: document.getElementById('clear-search-btn'),
    resultsCount: document.getElementById('results-count'),
    lastUpdatedTime: document.getElementById('last-updated-time'),
    
    // Sidebar Filters
    filterBtns: document.querySelectorAll('.filter-btn'),
    badgeAll: document.getElementById('badge-all'),
    badgeFeatures: document.getElementById('badge-features'),
    badgeFixes: document.getElementById('badge-fixes'),
    badgeIssues: document.getElementById('badge-issues'),
    badgeDeprecations: document.getElementById('badge-deprecations'),
    
    // Stats Widgets
    statTotal: document.querySelector('#stat-total .stat-num'),
    statFeatures: document.querySelector('#stat-features .stat-num'),
    statFixes: document.querySelector('#stat-fixes .stat-num'),
    statIssues: document.querySelector('#stat-issues .stat-num'),
    
    // Tweet Modal
    tweetModal: document.getElementById('tweet-modal'),
    tweetTextarea: document.getElementById('tweet-textarea'),
    charCounter: document.getElementById('char-counter'),
    tweetLengthWarning: document.getElementById('tweet-length-warning'),
    modalCloseBtn: document.getElementById('modal-close-btn'),
    modalCancelBtn: document.getElementById('modal-cancel-btn'),
    modalCopyBtn: document.getElementById('modal-copy-btn'),
    modalPostBtn: document.getElementById('modal-post-btn'),
    
    // Toast
    toast: document.getElementById('toast'),
    toastMessage: document.getElementById('toast-message')
};

// Initialize the Application
document.addEventListener('DOMContentLoaded', () => {
    fetchReleases();
    setupEventListeners();
});

// Event Listeners setup
function setupEventListeners() {
    // Refresh action
    elements.refreshBtn.addEventListener('click', () => fetchReleases(true));
    
    // Search input handlers
    elements.searchInput.addEventListener('input', handleSearch);
    elements.clearSearchBtn.addEventListener('click', clearSearch);
    
    // Category filter button click
    elements.filterBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const button = e.currentTarget;
            elements.filterBtns.forEach(b => b.classList.remove('active'));
            button.classList.add('active');
            state.activeFilter = button.dataset.type;
            filterAndRender();
        });
    });
    
    // Tweet trigger modal
    elements.tweetBtn.addEventListener('click', openTweetModal);
    elements.modalCloseBtn.addEventListener('click', closeTweetModal);
    elements.modalCancelBtn.addEventListener('click', closeTweetModal);
    
    // Tweet text field character limit checker
    elements.tweetTextarea.addEventListener('input', updateCharCount);
    
    // Modal actions
    elements.modalCopyBtn.addEventListener('click', copyTweetToClipboard);
    elements.modalPostBtn.addEventListener('click', postTweetToTwitter);
}

// Fetch releases from local Flask API
async function fetchReleases(forceRefresh = false) {
    showLoadingState();
    try {
        const url = `/api/releases${forceRefresh ? '?refresh=true' : ''}`;
        const response = await fetch(url);
        const result = await response.json();
        
        if (result.success) {
            state.releases = result.data;
            state.lastSynced = result.timestamp;
            
            // Populate stats and filters badges
            updateStatsAndBadges();
            
            // Filter and render list
            filterAndRender();
            
            // Update Sync Time UI
            elements.lastUpdatedTime.textContent = `Synced: ${result.timestamp}`;
            
            if (forceRefresh) {
                showToast("Data refreshed successfully!");
            }
        } else {
            console.error("API error:", result.error);
            showErrorState(result.error);
        }
    } catch (error) {
        console.error("Fetch error:", error);
        showErrorState("Could not connect to the server. Please check your internet connection.");
    } finally {
        hideLoadingState();
    }
}

// UI states toggling
function showLoadingState() {
    elements.refreshSpinner.style.display = 'inline-block';
    elements.refreshIcon.style.display = 'none';
    elements.refreshBtn.disabled = true;
    
    // Skeleton loaders in list
    elements.releasesList.innerHTML = `
        <div class="skeleton-card"></div>
        <div class="skeleton-card"></div>
        <div class="skeleton-card"></div>
    `;
}

function hideLoadingState() {
    elements.refreshSpinner.style.display = 'none';
    elements.refreshIcon.style.display = 'inline-block';
    elements.refreshBtn.disabled = false;
}

function showErrorState(message) {
    elements.releasesList.innerHTML = `
        <div class="empty-list-state">
            <i class="fa-solid fa-triangle-exclamation" style="color: var(--color-deprecation)"></i>
            <h3>Unable to fetch releases</h3>
            <p style="margin: 8px 0 16px 0; font-size:13px;">${message}</p>
            <button class="btn btn-secondary" onclick="fetchReleases(true)">
                <i class="fa-solid fa-arrows-rotate"></i> Try Again
            </button>
        </div>
    `;
    elements.resultsCount.textContent = "Error loading updates";
}

// Calculate Statistics & Badges
function updateStatsAndBadges() {
    const counts = {
        all: state.releases.length,
        feature: 0,
        fix: 0,
        issue: 0,
        deprecation: 0,
        update: 0
    };
    
    state.releases.forEach(item => {
        const typeKey = item.type.toLowerCase();
        if (counts.hasOwnProperty(typeKey)) {
            counts[typeKey]++;
        } else {
            counts.update++;
        }
    });
    
    // Update Sidebar Navigation Badges
    elements.badgeAll.textContent = counts.all;
    elements.badgeFeatures.textContent = counts.feature;
    elements.badgeFixes.textContent = counts.fix;
    elements.badgeIssues.textContent = counts.issue + counts.update; // Combine issue & general update
    elements.badgeDeprecations.textContent = counts.deprecation;
    
    // Update Dashboard numbers
    elements.statTotal.textContent = counts.all;
    elements.statFeatures.textContent = counts.feature;
    elements.statFixes.textContent = counts.fix;
    elements.statIssues.textContent = counts.issue + counts.update + counts.deprecation;
}

// Filter and Search logic
function handleSearch(e) {
    state.searchQuery = e.target.value.toLowerCase().trim();
    if (state.searchQuery.length > 0) {
        elements.clearSearchBtn.style.display = 'block';
    } else {
        elements.clearSearchBtn.style.display = 'none';
    }
    filterAndRender();
}

function clearSearch() {
    elements.searchInput.value = '';
    elements.clearSearchBtn.style.display = 'none';
    state.searchQuery = '';
    filterAndRender();
}

function filterAndRender() {
    // 1. Filter by category
    let filtered = state.releases;
    if (state.activeFilter !== 'all') {
        filtered = filtered.filter(item => {
            const itemType = item.type.toLowerCase();
            if (state.activeFilter === 'issue') {
                // Return both explicit 'issue' type and generic 'update' type under issues filter
                return itemType === 'issue' || itemType === 'update';
            }
            return itemType === state.activeFilter;
        });
    }
    
    // 2. Filter by search query
    if (state.searchQuery.length > 0) {
        filtered = filtered.filter(item => {
            return item.text_content.toLowerCase().includes(state.searchQuery) ||
                   item.date.toLowerCase().includes(state.searchQuery) ||
                   item.type.toLowerCase().includes(state.searchQuery);
        });
    }
    
    state.filteredReleases = filtered;
    elements.resultsCount.textContent = `Showing ${filtered.length} updates`;
    
    renderList();
}

// Render the Releases cards list
function renderList() {
    if (state.filteredReleases.length === 0) {
        elements.releasesList.innerHTML = `
            <div class="empty-list-state">
                <i class="fa-solid fa-magnifying-glass"></i>
                <h3>No updates found</h3>
                <p style="margin-top: 4px; font-size:13px;">Try modifying your search query or category filter.</p>
            </div>
        `;
        return;
    }
    
    elements.releasesList.innerHTML = '';
    
    state.filteredReleases.forEach(item => {
        const card = document.createElement('article');
        const typeClass = item.type.toLowerCase();
        card.className = `release-card ${typeClass}`;
        if (state.selectedId === item.id) {
            card.classList.add('active');
        }
        card.setAttribute('tabindex', '0');
        card.setAttribute('role', 'button');
        card.setAttribute('aria-pressed', state.selectedId === item.id ? 'true' : 'false');
        
        card.innerHTML = `
            <div class="release-card-header">
                <span class="card-date"><i class="fa-regular fa-clock"></i> ${item.date}</span>
                <span class="badge">${item.type}</span>
            </div>
            <p class="card-preview">${item.text_content}</p>
        `;
        
        // Select handler
        const selectHandler = () => selectRelease(item);
        card.addEventListener('click', selectHandler);
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                selectHandler();
            }
        });
        
        elements.releasesList.appendChild(card);
    });
}

// Select a specific release update
function selectRelease(item) {
    state.selectedId = item.id;
    setupMobileBackButton();
    
    // Update active class in list
    const cards = elements.releasesList.querySelectorAll('.release-card');
    cards.forEach(card => card.classList.remove('active'));
    
    // Find active element card and highlight it
    const activeCard = Array.from(cards).find(c => {
        // Find if this card is associated with the item
        return c.querySelector('.card-preview').textContent === item.text_content;
    });
    if (activeCard) {
        activeCard.classList.add('active');
        activeCard.setAttribute('aria-pressed', 'true');
    }
    
    // Render Detail View
    elements.detailTypeBadge.className = `badge ${item.type.toLowerCase()}`;
    elements.detailTypeBadge.textContent = item.type;
    elements.detailDateText.innerHTML = `<i class="fa-regular fa-calendar-days"></i> ${item.date}`;
    elements.detailTitleText.textContent = `BigQuery Update: ${item.type}`;
    elements.detailBodyText.innerHTML = item.content_html;
    elements.detailDocLink.href = item.link;
    
    // Show details pane, hide placeholder
    elements.detailPlaceholder.style.display = 'none';
    elements.detailContent.style.display = 'flex';
    
    // Mobile responsiveness detail pane overlay slide-in
    elements.detailSection.classList.add('active');
}

// Mobile view navigation back to list
function setupMobileBackButton() {
    // If not exists in HTML yet, we will dynamically inject it into detail-header
    const detailHeader = document.querySelector('.detail-header');
    if (detailHeader && !document.getElementById('mobile-back-btn')) {
        const backBtn = document.createElement('button');
        backBtn.id = 'mobile-back-btn';
        backBtn.className = 'mobile-back-btn';
        backBtn.innerHTML = `<i class="fa-solid fa-arrow-left"></i> Back to List`;
        backBtn.addEventListener('click', () => {
            elements.detailSection.classList.remove('active');
        });
        detailHeader.insertBefore(backBtn, detailHeader.firstChild);
    }
}

// Helper to get active selected release note object
function getSelectedRelease() {
    return state.releases.find(item => item.id === state.selectedId);
}

// Twitter custom modal logic
function openTweetModal() {
    const item = getSelectedRelease();
    if (!item) return;
    
    // Construct default tweet text
    // E.g. "📢 New BigQuery update! Feature: Use Gemini Cloud Assist to analyze your SQL queries... Read more: https://... #BigQuery #GCP"
    const prefix = `📢 BigQuery ${item.type}: `;
    const suffix = `\n\nRead more: ${item.link}\n#BigQuery #GCP`;
    
    // Fixed characters count
    const fixedLength = prefix.length + suffix.length;
    const maxSnippetLength = 280 - fixedLength - 4; // 4 characters buffer (e.g. for "...")
    
    let textSnippet = item.text_content;
    if (textSnippet.length > maxSnippetLength) {
        textSnippet = textSnippet.substring(0, maxSnippetLength).trim() + "...";
    }
    
    const defaultTweet = `${prefix}${textSnippet}${suffix}`;
    
    elements.tweetTextarea.value = defaultTweet;
    updateCharCount();
    
    elements.tweetModal.style.display = 'flex';
    elements.tweetTextarea.focus();
}

function closeTweetModal() {
    elements.tweetModal.style.display = 'none';
}

function updateCharCount() {
    const textLength = elements.tweetTextarea.value.length;
    elements.charCounter.textContent = `${textLength} / 280`;
    
    if (textLength > 280) {
        elements.charCounter.classList.add('warning');
        elements.tweetLengthWarning.style.display = 'flex';
    } else {
        elements.charCounter.classList.remove('warning');
        elements.tweetLengthWarning.style.display = 'none';
    }
}

// Action: Copy tweet to clipboard
async function copyTweetToClipboard() {
    const text = elements.tweetTextarea.value;
    try {
        await navigator.clipboard.writeText(text);
        showToast("Tweet copied to clipboard!");
        closeTweetModal();
    } catch (err) {
        console.error('Failed to copy text: ', err);
        // Fallback for copy
        elements.tweetTextarea.select();
        document.execCommand('copy');
        showToast("Tweet copied to clipboard!");
        closeTweetModal();
    }
}

// Action: Open Web Intent for Twitter/X
function postTweetToTwitter() {
    const text = elements.tweetTextarea.value;
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(twitterUrl, '_blank', 'width=550,height=420');
    closeTweetModal();
}

// Custom Toast notification
function showToast(message) {
    elements.toastMessage.textContent = message;
    elements.toast.style.display = 'flex';
    
    // Force a reflow to trigger CSS transition
    elements.toast.offsetHeight;
    
    elements.toast.classList.add('show');
    
    setTimeout(() => {
        elements.toast.classList.remove('show');
        setTimeout(() => {
            elements.toast.style.display = 'none';
        }, 300);
    }, 3000);
}
