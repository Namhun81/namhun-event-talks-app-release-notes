/**
 * BigQuery Release Notes Hub - Main JavaScript
 */
import { createIcons, icons } from "https://cdn.jsdelivr.net/npm/lucide@latest/dist/esm/lucide.js";

document.addEventListener('DOMContentLoaded', () => {
    // State management
    let state = {
        feedTitle: 'BigQuery Release Notes',
        updatedDate: '',
        entries: [],
        activeFilter: 'all',
        searchQuery: '',
    };

    // DOM Elements
    const feedStatus = document.getElementById('feedStatus');
    const loadingState = document.getElementById('loadingState');
    const errorState = document.getElementById('errorState');
    const errorMessage = document.getElementById('errorMessage');
    const emptyState = document.getElementById('emptyState');
    const timelineContainer = document.getElementById('timelineContainer');
    const timelineEntries = document.getElementById('timelineEntries');
    
    // Stats elements
    const statTotal = document.getElementById('statTotal');
    const statFeatures = document.getElementById('statFeatures');
    const statFixes = document.getElementById('statFixes');
    const statChanges = document.getElementById('statChanges');
    const statDeprecations = document.getElementById('statDeprecations');
    const statCards = document.querySelectorAll('.stat-card');

    // Controls
    const searchInput = document.getElementById('searchInput');
    const clearSearchBtn = document.getElementById('clearSearchBtn');
    const filterChips = document.querySelectorAll('.filter-chip');
    const retryBtn = document.getElementById('retryBtn');
    const resetFiltersBtn = document.getElementById('resetFiltersBtn');
    const scrollTopBtn = document.getElementById('scrollTopBtn');
    const refreshBtn = document.getElementById('refreshBtn');
    const tweetModal = document.getElementById('tweetModal');
    const tweetText = document.getElementById('tweetText');
    const tweetCancelBtn = document.getElementById('tweetCancelBtn');
    const tweetSendBtn = document.getElementById('tweetSendBtn');
    const tweetStatus = document.getElementById('tweetStatus');

    // Initialize Lucide icons on page load
    createIcons({icons});

    // Fetch feed from backend
    async function fetchReleaseNotes() {
        showState('loading'); refreshBtn.classList.add('loading');
        try {
            const response = await fetch('/api/release-notes');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const data = await response.json();
            
            if (data.error) {
                throw new Error(data.error);
            }
            
            // Populate state
            state.feedTitle = data.title || 'BigQuery Release Notes';
            state.updatedDate = data.updated || '';
            state.entries = data.entries || [];

            // Update stats
            calculateStats();
            
            // Update UI status
            updateFeedStatus('success', 'Connected');
            
            // Render view
            renderTimeline();
            showState('content');
            refreshBtn.classList.remove('loading');
        } catch (error) {
            console.error('Error fetching release notes:', error);
            errorMessage.textContent = error.message || 'Unable to parse XML feed from Google Cloud.';
            updateFeedStatus('error', 'Error Loading Feed');
            showState('error');
            refreshBtn.classList.remove('loading');
        }
    }

    // Update status pill in header
    function updateFeedStatus(status, text) {
        const indicator = feedStatus.querySelector('.status-indicator');
        const statusText = feedStatus.querySelector('.status-text');
        
        indicator.className = 'status-indicator';
        indicator.classList.add(status);
        
        // Provide last updated metadata if success
        if (status === 'success' && state.updatedDate) {
            try {
                const date = new Date(state.updatedDate);
                const timeString = date.toLocaleDateString(undefined, { 
                    month: 'short', 
                    day: 'numeric',
                    hour: '2-digit', 
                    minute: '2-digit' 
                });
                statusText.textContent = `Live (Updated: ${timeString})`;
            } catch (e) {
                statusText.textContent = text;
            }
        } else {
            statusText.textContent = text;
        }
    }

    // Toggle main visibility states
    function showState(mode) {
        loadingState.classList.add('hidden');
        errorState.classList.add('hidden');
        emptyState.classList.add('hidden');
        timelineContainer.classList.add('hidden');

        if (mode === 'loading') {
            loadingState.classList.remove('hidden');
        } else if (mode === 'error') {
            errorState.classList.remove('hidden');
        } else if (mode === 'empty') {
            emptyState.classList.remove('hidden');
        } else if (mode === 'content') {
            timelineContainer.classList.remove('hidden');
        }
    }

    // Calculate count totals for each status type
    function calculateStats() {
        let counts = {
            all: 0,
            feature: 0,
            fixed: 0,
            changed: 0,
            deprecation: 0,
            info: 0
        };

        state.entries.forEach(entry => {
            if (entry.items && entry.items.length) {
                entry.items.forEach(item => {
                    counts.all++;
                    const type = item.type || 'info';
                    if (counts.hasOwnProperty(type)) {
                        counts[type]++;
                    } else {
                        counts.info++;
                    }
                });
            }
        });

        // Update counts in DOM with animate
        animateNumber(statTotal, counts.all);
        animateNumber(statFeatures, counts.feature);
        animateNumber(statFixes, counts.fixed);
        animateNumber(statChanges, counts.changed);
        animateNumber(statDeprecations, counts.deprecation);
    }

    // Smooth counter animation
    function animateNumber(element, target) {
        if (isNaN(target)) {
            element.textContent = '-';
            return;
        }
        let current = 0;
        const duration = 800; // ms
        const stepTime = 15;
        const steps = duration / stepTime;
        const increment = target / steps;
        
        const timer = setInterval(() => {
            current += increment;
            if (current >= target) {
                element.textContent = target;
                clearInterval(timer);
            } else {
                element.textContent = Math.floor(current);
            }
        }, stepTime);
    }

    // Highlight search query in HTML content helper
    function highlightText(text, searchStr) {
        if (!searchStr) return text;
        
        // Escape special regex chars
        const escapedStr = searchStr.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
        const regex = new RegExp(`(${escapedStr})`, 'gi');
        
        // Return replaced content (ignoring matches inside HTML tags to prevent breaking tags)
        // A simple stateful tag-ignoring replacer:
        let insideTag = false;
        let result = "";
        let currentWord = "";

        for (let i = 0; i < text.length; i++) {
            const char = text[i];
            if (char === '<') {
                if (currentWord) {
                    result += currentWord.replace(regex, '<span class="highlight">$1</span>');
                    currentWord = "";
                }
                insideTag = true;
                result += char;
            } else if (char === '>') {
                insideTag = false;
                result += char;
            } else if (insideTag) {
                result += char;
            } else {
                currentWord += char;
            }
        }
        if (currentWord) {
            result += currentWord.replace(regex, '<span class="highlight">$1</span>');
        }
        return result;
    }

    // Filter and Search processor
    function getFilteredEntries() {
        const query = state.searchQuery.toLowerCase().trim();
        const filter = state.activeFilter;

        return state.entries.map(entry => {
            // Filter individual items inside this entry
            const filteredItems = entry.items.filter(item => {
                // Type matching
                const matchesFilter = (filter === 'all' || item.type === filter);
                if (!matchesFilter) return false;

                // Search matching (in content text, title, or label)
                if (query === '') return true;
                
                const inTitle = entry.title.toLowerCase().includes(query);
                const inText = item.content_text.toLowerCase().includes(query);
                const inLabel = item.type_label.toLowerCase().includes(query);

                return inTitle || inText || inLabel;
            });

            return {
                ...entry,
                items: filteredItems
            };
        }).filter(entry => entry.items.length > 0); // Only keep entries that have matching items
    }

    // Render timeline feed of entries
    function renderTimeline() {
        const filtered = getFilteredEntries();
        
        if (filtered.length === 0) {
            showState('empty');
            return;
        }

        timelineEntries.innerHTML = '';

        filtered.forEach(entry => {
            const entryEl = document.createElement('div');
            entryEl.className = 'timeline-entry';
            
            // Construct highlights for header title if matching query
            const highlightedTitle = highlightText(entry.title, state.searchQuery);

            let itemsHtml = '';
            entry.items.forEach(item => {
                const highlightedDesc = highlightText(item.content_html, state.searchQuery);
                const badgeClass = item.type || 'info';
                
                itemsHtml += `
                    <div class="update-item ${badgeClass}">
                        <div class="item-meta">
                            <span class="badge ${badgeClass}">${item.type_label}</span>
                        </div>
                        <div class="update-description">
                            ${highlightedDesc}
                        </div>
                        <button class="tweet-btn" data-content="${item.content_text.replace(/"/g, '&quot;')}">
                            Tweet
                        </button>
                    </div>
                `;
            });

            entryEl.innerHTML = `
                <div class="timeline-node"></div>
                <div class="entry-card">
                    <div class="entry-header">
                        <div class="entry-title-area">
                            <div class="entry-date">
                                <i data-lucide="calendar"></i>
                                <span>${entry.date}</span>
                            </div>
                            <h2 class="entry-title">${highlightedTitle}</h2>
                        </div>
                        <a href="${entry.id}" target="_blank" rel="noopener noreferrer" class="entry-link" title="Open official GCP release note link">
                            <i data-lucide="external-link"></i>
                        </a>
                    </div>
                    <div class="entry-body">
                        ${itemsHtml}
                    </div>
                </div>
            `;

            timelineEntries.appendChild(entryEl);
        });

        // Reinitialize dynamic Lucide icons
        createIcons({icons});
    }

    // Set filter chip selection state
    function setActiveFilter(filterName) {
        state.activeFilter = filterName;
        
        // Update filter chips
        filterChips.forEach(chip => {
            if (chip.getAttribute('data-filter') === filterName) {
                chip.classList.add('active');
            } else {
                chip.classList.remove('active');
            }
        });

        // Update dashboard card selections
        statCards.forEach(card => {
            if (card.getAttribute('data-stat') === filterName) {
                card.classList.add('active-filter');
            } else {
                card.classList.remove('active-filter');
            }
        });

        renderTimeline();
        showState(getFilteredEntries().length ? 'content' : 'empty');
    }

    // Trigger filters on chip click
    filterChips.forEach(chip => {
        chip.addEventListener('click', () => {
            const filter = chip.getAttribute('data-filter');
            setActiveFilter(filter);
        });
    });

    // Trigger filters on stat card click
    statCards.forEach(card => {
        card.addEventListener('click', () => {
            const filter = card.getAttribute('data-stat');
            setActiveFilter(filter);
        });
    });

    // Search bar event listeners
    searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        
        // Show/hide clear search button
        if (state.searchQuery.length > 0) {
            clearSearchBtn.style.display = 'flex';
        } else {
            clearSearchBtn.style.display = 'none';
        }

        renderTimeline();
        showState(getFilteredEntries().length ? 'content' : 'empty');
    });

    // Clear search button
    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        state.searchQuery = '';
        clearSearchBtn.style.display = 'none';
        searchInput.focus();
        renderTimeline();
        showState('content');
    });

    // Reset filters and search inputs
    resetFiltersBtn.addEventListener('click', () => {
        searchInput.value = '';
        state.searchQuery = '';
        clearSearchBtn.style.display = 'none';
        setActiveFilter('all');
    });

    // Retry fetching notes
    retryBtn.addEventListener('click', fetchReleaseNotes);

    // Scroll to Top behavior
    window.addEventListener('scroll', () => {
        if (window.scrollY > 400) {
            scrollTopBtn.classList.add('visible');
        } else {
            scrollTopBtn.classList.remove('visible');
        }
    });

    scrollTopBtn.addEventListener('click', () => {
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });

    // Refresh button click handler
    refreshBtn.addEventListener('click', () => {
        // Show loading state via fetchReleaseNotes (which adds loading class)
        fetchReleaseNotes();
    });

    // Tweet button delegation (open modal)
    timelineEntries.addEventListener('click', (e) => {
        const btn = e.target;
        if (btn.classList.contains('tweet-btn')) {
            const content = btn.getAttribute('data-content') || '';
            tweetText.value = content;
            tweetModal.classList.remove('hidden');
            tweetStatus.classList.add('hidden');
            tweetText.focus();
        }
    });

    // Tweet modal cancel
    tweetCancelBtn.addEventListener('click', () => {
        tweetModal.classList.add('hidden');
        tweetStatus.classList.add('hidden');
        tweetText.value = '';
    });

    // Tweet modal send
    tweetSendBtn.addEventListener('click', async () => {
        const text = tweetText.value.trim();
        if (!text) return;
        tweetStatus.textContent = 'Sending...';
        tweetStatus.classList.remove('hidden');
        try {
            const resp = await fetch('/api/tweet', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text })
            });
            const data = await resp.json();
            if (resp.ok) {
                tweetStatus.textContent = '✅ Tweet sent!';
                setTimeout(() => {
                    tweetModal.classList.add('hidden');
                    tweetStatus.classList.add('hidden');
                    tweetText.value = '';
                }, 1500);
            } else {
                tweetStatus.textContent = `❌ ${data.error || 'Failed to tweet'}`;
            }
        } catch (err) {
            tweetStatus.textContent = `❌ ${err.message}`;
        }
    });
});
