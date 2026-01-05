/**
 * iCarly Books - Reading App
 * A simple, child-friendly book reading interface
 */

// App State
let currentBook = null;
let currentChapter = 0;
let currentPage = 0;

// DOM Elements
const bookSelection = document.getElementById('bookSelection');
const readingScreen = document.getElementById('readingScreen');
const bookList = document.getElementById('bookList');
const bookTitle = document.getElementById('bookTitle');
const chapterTitle = document.getElementById('chapterTitle');
const pageContent = document.getElementById('pageContent');
const pageIndicator = document.getElementById('pageIndicator');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const backToBooks = document.getElementById('backToBooks');
const chaptersBtn = document.getElementById('chaptersBtn');
const chapterMenu = document.getElementById('chapterMenu');
const chapterListEl = document.getElementById('chapterList');
const closeChapterMenu = document.getElementById('closeChapterMenu');
const readAloudBtn = document.getElementById('readAloudBtn');
const playbackControls = document.getElementById('playbackControls');
const pauseResumeBtn = document.getElementById('pauseResumeBtn');
const stopReadingBtn = document.getElementById('stopReadingBtn');
const settingsBtn = document.getElementById('settingsBtn');
const settingsModal = document.getElementById('settingsModal');
const closeSettings = document.getElementById('closeSettings');
const apiKeyInput = document.getElementById('apiKeyInput');
const voiceSelect = document.getElementById('voiceSelect');
const saveSettingsBtn = document.getElementById('saveSettings');
const settingsStatus = document.getElementById('settingsStatus');

// New DOM Elements
const nightModeToggle = document.getElementById('nightModeToggle');
const fontSizeSlider = document.getElementById('fontSizeSlider');
const speedSlider = document.getElementById('speedSlider');
const sleepTimerSelect = document.getElementById('sleepTimer');
const achievementsBtn = document.getElementById('achievementsBtn');
const achievementsModal = document.getElementById('achievementsModal');
const closeAchievements = document.getElementById('closeAchievements');
const achievementsList = document.getElementById('achievementsList');
const bookmarksBtn = document.getElementById('bookmarksBtn');
const bookmarksModal = document.getElementById('bookmarksModal');
const closeBookmarks = document.getElementById('closeBookmarks');
const bookmarksList = document.getElementById('bookmarksList');
const bookmarkPageBtn = document.getElementById('bookmarkPageBtn');
const progressBar = document.getElementById('progressBar');
const definitionPopup = document.getElementById('definitionPopup');
const definitionWord = document.getElementById('definitionWord');
const definitionText = document.getElementById('definitionText');

// New Settings State
let isNightMode = false;
let fontSize = 18;
let readingSpeed = 0.9;
let sleepTimerMinutes = 0;
let sleepTimerTimeout = null;
let bookmarks = [];

// Achievements definitions
const ACHIEVEMENTS = [
    { id: 'first_page', name: 'First Steps', desc: 'Read your first page', icon: '📖', check: (stats) => stats.pagesRead >= 1 },
    { id: 'chapter_done', name: 'Chapter Champion', desc: 'Finish a chapter', icon: '🏅', check: (stats) => stats.chaptersCompleted >= 1 },
    { id: 'book_done', name: 'Bookworm', desc: 'Finish a book', icon: '📚', check: (stats) => stats.booksCompleted >= 1 },
    { id: 'night_owl', name: 'Night Owl', desc: 'Use night mode', icon: '🦉', check: (stats) => stats.usedNightMode },
    { id: 'listener', name: 'Good Listener', desc: 'Use Read to Me', icon: '🎧', check: (stats) => stats.usedReadAloud },
    { id: 'bookmark_pro', name: 'Bookmark Pro', desc: 'Save 3 bookmarks', icon: '🔖', check: (stats) => stats.bookmarksCreated >= 3 },
    { id: 'speed_reader', name: 'Speed Reader', desc: 'Read 20 pages', icon: '⚡', check: (stats) => stats.pagesRead >= 20 },
    { id: 'dedicated', name: 'Dedicated Reader', desc: 'Read 50 pages', icon: '🌟', check: (stats) => stats.pagesRead >= 50 },
];

let userStats = {
    pagesRead: 0,
    chaptersCompleted: 0,
    booksCompleted: 0,
    usedNightMode: false,
    usedReadAloud: false,
    bookmarksCreated: 0,
    unlockedAchievements: []
};

// Speech synthesis state
let speechSynthesis = window.speechSynthesis;
let currentUtterance = null;
let currentAudio = null;
let isSpeaking = false;
let isPaused = false;
let batchEndChapter = 0; // Track where the batch ends
let batchEndPage = 0;
const PAGES_PER_BATCH = 5;

// ElevenLabs settings
let elevenLabsApiKey = '';
let selectedVoiceId = 'EXAVITQu4vr4xnSDxMaL'; // Bella default

// Initialize the app
function init() {
    loadSettings();
    loadUserStats();
    loadBookmarks();
    applySettings();
    renderBookList();
    setupEventListeners();
}

// Render the book selection menu
function renderBookList() {
    bookList.innerHTML = '';

    books.forEach((book, index) => {
        const progress = getBookProgress(book.id);
        const totalPages = getTotalPages(book);
        const currentPageNum = progress ? getPageNumber(book, progress.chapter, progress.page) : 0;

        const card = document.createElement('button');
        card.className = 'book-card';
        card.setAttribute('aria-label', `Read ${book.title}`);

        let progressText = '';
        if (progress && currentPageNum > 0) {
            const percentage = Math.round((currentPageNum / totalPages) * 100);
            progressText = `<div class="book-card-progress">Continue reading - ${percentage}% complete</div>`;
        } else {
            progressText = `<div class="book-card-progress">Start reading</div>`;
        }

        card.innerHTML = `
            <div class="book-card-title">${book.title}</div>
            <div class="book-card-info">${book.chapters.length} chapters</div>
            ${progressText}
        `;

        card.addEventListener('click', () => openBook(index));
        bookList.appendChild(card);
    });
}

// Get total pages in a book
function getTotalPages(book) {
    return book.chapters.reduce((total, chapter) => total + chapter.pages.length, 0);
}

// Get current page number (across all chapters)
function getPageNumber(book, chapterIndex, pageIndex) {
    let pageNum = 0;
    for (let i = 0; i < chapterIndex; i++) {
        pageNum += book.chapters[i].pages.length;
    }
    return pageNum + pageIndex + 1;
}

// Setup event listeners
function setupEventListeners() {
    prevBtn.addEventListener('click', goToPrevPage);
    nextBtn.addEventListener('click', goToNextPage);
    backToBooks.addEventListener('click', goBackToBooks);

    // Chapter menu
    chaptersBtn.addEventListener('click', openChapterMenu);
    closeChapterMenu.addEventListener('click', closeChapterMenuHandler);
    chapterMenu.addEventListener('click', (e) => {
        if (e.target === chapterMenu) closeChapterMenuHandler();
    });

    // Audio controls
    readAloudBtn.addEventListener('click', toggleReadAloud);
    pauseResumeBtn.addEventListener('click', togglePauseResume);
    stopReadingBtn.addEventListener('click', stopReading);

    // Settings
    settingsBtn.addEventListener('click', openSettings);
    closeSettings.addEventListener('click', closeSettingsModal);
    saveSettingsBtn.addEventListener('click', saveSettings);
    settingsModal.addEventListener('click', (e) => {
        if (e.target === settingsModal) closeSettingsModal();
    });

    // Night mode toggle
    nightModeToggle.addEventListener('click', toggleNightMode);

    // Achievements
    achievementsBtn.addEventListener('click', openAchievements);
    closeAchievements.addEventListener('click', () => achievementsModal.classList.add('hidden'));
    achievementsModal.addEventListener('click', (e) => {
        if (e.target === achievementsModal) achievementsModal.classList.add('hidden');
    });

    // Bookmarks
    bookmarksBtn.addEventListener('click', openBookmarks);
    closeBookmarks.addEventListener('click', () => bookmarksModal.classList.add('hidden'));
    bookmarksModal.addEventListener('click', (e) => {
        if (e.target === bookmarksModal) bookmarksModal.classList.add('hidden');
    });
    bookmarkPageBtn.addEventListener('click', toggleBookmark);

    // Definition popup - close on click outside
    document.addEventListener('click', (e) => {
        if (!definitionPopup.contains(e.target) && !e.target.classList.contains('word')) {
            definitionPopup.classList.add('hidden');
        }
    });

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
        if (readingScreen.classList.contains('hidden')) return;

        if (e.key === 'ArrowRight' || e.key === ' ') {
            e.preventDefault();
            goToNextPage();
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            goToPrevPage();
        } else if (e.key === 'Escape') {
            if (!chapterMenu.classList.contains('hidden')) {
                closeChapterMenuHandler();
            } else {
                goBackToBooks();
            }
        }
    });
}

// Open chapter menu
function openChapterMenu() {
    renderChapterList();
    chapterMenu.classList.remove('hidden');
}

// Close chapter menu
function closeChapterMenuHandler() {
    chapterMenu.classList.add('hidden');
}

// Render chapter list in menu
function renderChapterList() {
    chapterListEl.innerHTML = '';

    currentBook.chapters.forEach((chapter, index) => {
        const btn = document.createElement('button');
        btn.className = 'chapter-item' + (index === currentChapter ? ' active' : '');
        btn.innerHTML = `<span class="chapter-item-number">${index + 1}.</span> ${chapter.title}`;
        btn.addEventListener('click', () => goToChapter(index));
        chapterListEl.appendChild(btn);
    });
}

// Navigate to a specific chapter
function goToChapter(chapterIndex) {
    stopReading();
    readAloudBtn.classList.remove('continue');
    currentChapter = chapterIndex;
    currentPage = 0;
    displayCurrentPage();
    closeChapterMenuHandler();
}

// Settings Functions
function openSettings() {
    apiKeyInput.value = elevenLabsApiKey;
    voiceSelect.value = selectedVoiceId;
    fontSizeSlider.value = fontSize;
    speedSlider.value = readingSpeed;
    sleepTimerSelect.value = sleepTimerMinutes;
    settingsStatus.textContent = '';
    settingsModal.classList.remove('hidden');
}

function closeSettingsModal() {
    settingsModal.classList.add('hidden');
}

function saveSettings() {
    elevenLabsApiKey = apiKeyInput.value.trim();
    selectedVoiceId = voiceSelect.value;
    fontSize = parseInt(fontSizeSlider.value);
    readingSpeed = parseFloat(speedSlider.value);
    sleepTimerMinutes = parseInt(sleepTimerSelect.value);

    try {
        localStorage.setItem('icarlybook_apikey', elevenLabsApiKey);
        localStorage.setItem('icarlybook_voice', selectedVoiceId);
        localStorage.setItem('icarlybook_nightmode', isNightMode);
        localStorage.setItem('icarlybook_fontsize', fontSize);
        localStorage.setItem('icarlybook_speed', readingSpeed);
        localStorage.setItem('icarlybook_sleeptimer', sleepTimerMinutes);
        settingsStatus.textContent = 'Settings saved!';

        // Apply settings immediately
        applyFontSize();
        if (sleepTimerMinutes > 0) startSleepTimer();

        setTimeout(() => {
            closeSettingsModal();
        }, 1000);
    } catch (e) {
        settingsStatus.textContent = 'Could not save settings.';
    }
}

function loadSettings() {
    try {
        const savedKey = localStorage.getItem('icarlybook_apikey');
        const savedVoice = localStorage.getItem('icarlybook_voice');
        const savedNightMode = localStorage.getItem('icarlybook_nightmode');
        const savedFontSize = localStorage.getItem('icarlybook_fontsize');
        const savedSpeed = localStorage.getItem('icarlybook_speed');
        const savedSleepTimer = localStorage.getItem('icarlybook_sleeptimer');

        if (savedKey) elevenLabsApiKey = savedKey;
        if (savedVoice) selectedVoiceId = savedVoice;
        if (savedNightMode) isNightMode = savedNightMode === 'true';
        if (savedFontSize) fontSize = parseInt(savedFontSize);
        if (savedSpeed) readingSpeed = parseFloat(savedSpeed);
        if (savedSleepTimer) sleepTimerMinutes = parseInt(savedSleepTimer);
    } catch (e) {
        console.warn('Could not load settings:', e);
    }
}

// Text-to-Speech Functions
function toggleReadAloud() {
    if (isSpeaking) {
        stopReading();
    } else if (readAloudBtn.classList.contains('continue')) {
        // Continue from where we left off
        readAloudBtn.classList.remove('continue');
        continueReading();
    } else {
        startReading();
    }
}

async function startReading() {
    // Track read aloud for achievements
    userStats.usedReadAloud = true;
    saveUserStats();
    checkAchievements();

    // Gather text for up to 5 pages
    let textToRead = '';
    let pagesCollected = 0;
    let tempChapter = currentChapter;
    let tempPage = currentPage;

    while (pagesCollected < PAGES_PER_BATCH) {
        if (tempChapter >= currentBook.chapters.length) break;

        const chapter = currentBook.chapters[tempChapter];

        if (tempPage >= chapter.pages.length) {
            // Move to next chapter
            tempChapter++;
            tempPage = 0;
            continue;
        }

        // Add chapter title if it's the first page of a chapter
        if (tempPage === 0) {
            textToRead += chapter.title + '. ';
        }

        textToRead += chapter.pages[tempPage] + ' ';
        pagesCollected++;

        // Track where this batch ends
        batchEndChapter = tempChapter;
        batchEndPage = tempPage;

        tempPage++;
    }

    if (textToRead.trim() === '') return;

    // Use ElevenLabs if API key is available
    if (elevenLabsApiKey) {
        await startElevenLabsReading(textToRead);
    } else {
        startBrowserReading(textToRead);
    }
}

async function startElevenLabsReading(text) {
    isSpeaking = true;
    isPaused = false;
    updateAudioUI();

    try {
        const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${selectedVoiceId}`, {
            method: 'POST',
            headers: {
                'Accept': 'audio/mpeg',
                'Content-Type': 'application/json',
                'xi-api-key': elevenLabsApiKey
            },
            body: JSON.stringify({
                text: text,
                model_id: 'eleven_monolingual_v1',
                voice_settings: {
                    stability: 0.5,
                    similarity_boost: 0.75
                }
            })
        });

        if (!response.ok) {
            throw new Error('API request failed');
        }

        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);

        currentAudio = new Audio(audioUrl);

        currentAudio.onended = () => {
            isSpeaking = false;
            isPaused = false;
            currentAudio = null;

            // Move to the end of the batch we just read
            currentChapter = batchEndChapter;
            currentPage = batchEndPage;
            displayCurrentPage();

            // Check if there are more pages to read
            onBatchComplete();
        };

        currentAudio.onerror = () => {
            isSpeaking = false;
            isPaused = false;
            currentAudio = null;
            updateAudioUI();
            alert('Error playing audio. Please check your API key.');
        };

        currentAudio.play();

    } catch (error) {
        console.error('ElevenLabs error:', error);
        isSpeaking = false;
        isPaused = false;
        updateAudioUI();
        alert('Could not use ElevenLabs. Check your API key or try again.');
    }
}

function startBrowserReading(text) {
    if (!speechSynthesis) {
        alert('Sorry, your browser does not support text-to-speech. Add an ElevenLabs API key in settings for better voices.');
        return;
    }

    // Create utterance
    currentUtterance = new SpeechSynthesisUtterance(text);
    currentUtterance.rate = readingSpeed;
    currentUtterance.pitch = 1.0;

    // Try to find a good voice
    const voices = speechSynthesis.getVoices();
    const englishVoice = voices.find(v => v.lang.startsWith('en') && v.name.includes('Female'))
        || voices.find(v => v.lang.startsWith('en'))
        || voices[0];
    if (englishVoice) {
        currentUtterance.voice = englishVoice;
    }

    // Event handlers
    currentUtterance.onstart = () => {
        isSpeaking = true;
        isPaused = false;
        updateAudioUI();
    };

    currentUtterance.onend = () => {
        isSpeaking = false;
        isPaused = false;

        // Move to the end of the batch we just read
        currentChapter = batchEndChapter;
        currentPage = batchEndPage;
        displayCurrentPage();

        // Check if there are more pages to read
        onBatchComplete();
    };

    currentUtterance.onerror = () => {
        isSpeaking = false;
        isPaused = false;
        updateAudioUI();
    };

    // Start speaking
    speechSynthesis.speak(currentUtterance);
}

function togglePauseResume() {
    if (currentAudio) {
        // ElevenLabs audio
        if (isPaused) {
            currentAudio.play();
            isPaused = false;
        } else {
            currentAudio.pause();
            isPaused = true;
        }
    } else {
        // Browser TTS
        if (isPaused) {
            speechSynthesis.resume();
            isPaused = false;
        } else {
            speechSynthesis.pause();
            isPaused = true;
        }
    }
    updateAudioUI();
}

function stopReading() {
    // Stop ElevenLabs audio
    if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
        currentAudio = null;
    }
    // Stop browser TTS
    if (speechSynthesis) {
        speechSynthesis.cancel();
    }
    isSpeaking = false;
    isPaused = false;
    currentUtterance = null;
    updateAudioUI();
}

// Called when a batch of pages finishes reading
function onBatchComplete() {
    // Check if there are more pages after the batch
    const lastChapter = currentBook.chapters.length - 1;
    const lastPage = currentBook.chapters[lastChapter].pages.length - 1;
    const isEndOfBook = batchEndChapter === lastChapter && batchEndPage === lastPage;

    if (isEndOfBook) {
        // End of book
        updateAudioUI();
    } else {
        // Show "Continue Reading" button
        showContinueReading();
    }
}

function showContinueReading() {
    readAloudBtn.innerHTML = '<span class="speaker-icon">&#128266;</span> Continue Reading';
    readAloudBtn.classList.add('continue');
    playbackControls.classList.add('hidden');
}

function continueReading() {
    // Move to the next page after where the batch ended
    const chapter = currentBook.chapters[batchEndChapter];
    if (batchEndPage < chapter.pages.length - 1) {
        currentPage = batchEndPage + 1;
        currentChapter = batchEndChapter;
    } else if (batchEndChapter < currentBook.chapters.length - 1) {
        currentChapter = batchEndChapter + 1;
        currentPage = 0;
    }
    displayCurrentPage();
    startReading();
}

function updateAudioUI() {
    if (isSpeaking) {
        readAloudBtn.innerHTML = '<span class="speaker-icon">&#128266;</span> Reading...';
        readAloudBtn.classList.add('reading');
        readAloudBtn.classList.remove('continue');
        playbackControls.classList.remove('hidden');
        pauseResumeBtn.innerHTML = isPaused ? '&#9654;' : '&#10074;&#10074;';
        pauseResumeBtn.setAttribute('aria-label', isPaused ? 'Resume' : 'Pause');
    } else if (!readAloudBtn.classList.contains('continue')) {
        readAloudBtn.innerHTML = '<span class="speaker-icon">&#128266;</span> Read to Me';
        readAloudBtn.classList.remove('reading');
        playbackControls.classList.add('hidden');
    }
}

// Open a book
function openBook(bookIndex) {
    currentBook = books[bookIndex];

    // Load saved progress or start from beginning
    const savedProgress = getBookProgress(currentBook.id);
    if (savedProgress) {
        currentChapter = savedProgress.chapter;
        currentPage = savedProgress.page;

        // Validate saved position exists
        if (currentChapter >= currentBook.chapters.length) {
            currentChapter = 0;
            currentPage = 0;
        } else if (currentPage >= currentBook.chapters[currentChapter].pages.length) {
            currentPage = 0;
        }
    } else {
        currentChapter = 0;
        currentPage = 0;
    }

    // Show reading screen
    bookSelection.classList.add('hidden');
    readingScreen.classList.remove('hidden');

    // Update title and display page
    bookTitle.textContent = currentBook.title;
    displayCurrentPage();
}

// Display the current page
function displayCurrentPage() {
    const chapter = currentBook.chapters[currentChapter];
    const content = chapter.pages[currentPage];

    // Update chapter title
    chapterTitle.textContent = chapter.title;

    // Update page content with proper paragraph formatting and word wrapping for definitions
    const paragraphs = content.split('\n\n');
    pageContent.innerHTML = paragraphs
        .map(p => `<p>${wrapWordsForDefinition(escapeHtml(p).replace(/\n/g, '<br>'))}</p>`)
        .join('');

    // Add click handlers for word definitions
    pageContent.querySelectorAll('.word').forEach(wordEl => {
        wordEl.addEventListener('click', (e) => {
            e.stopPropagation();
            showDefinition(wordEl.dataset.word);
        });
    });

    // Apply font size
    pageContent.style.fontSize = fontSize + 'px';

    // Update page indicator
    const totalPages = getTotalPages(currentBook);
    const currentPageNum = getPageNumber(currentBook, currentChapter, currentPage);
    pageIndicator.textContent = `Page ${currentPageNum} of ${totalPages}`;

    // Update navigation buttons
    updateNavigationButtons();

    // Update progress bar
    updateProgressBar();

    // Update bookmark button
    updateBookmarkButton();

    // Save progress
    saveBookProgress();

    // Track page read for achievements
    trackPageRead();

    // Check for chapter/book completion
    const lastChapter = currentBook.chapters.length - 1;
    const lastPage = currentBook.chapters[lastChapter].pages.length - 1;
    if (currentPage === chapter.pages.length - 1) {
        trackChapterComplete();
    }
    if (currentChapter === lastChapter && currentPage === lastPage) {
        trackBookComplete();
    }

    // Scroll to top of reading area
    document.querySelector('.reading-area').scrollTop = 0;
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Update navigation button states
function updateNavigationButtons() {
    // Check if we're at the very beginning
    const isFirstPage = currentChapter === 0 && currentPage === 0;
    prevBtn.disabled = isFirstPage;

    // Check if we're at the very end
    const lastChapter = currentBook.chapters.length - 1;
    const lastPage = currentBook.chapters[lastChapter].pages.length - 1;
    const isLastPage = currentChapter === lastChapter && currentPage === lastPage;
    nextBtn.disabled = isLastPage;
}

// Go to previous page
function goToPrevPage() {
    if (currentPage > 0) {
        // Previous page in same chapter
        currentPage--;
    } else if (currentChapter > 0) {
        // Last page of previous chapter
        currentChapter--;
        currentPage = currentBook.chapters[currentChapter].pages.length - 1;
    } else {
        // Already at the beginning
        return;
    }

    stopReading();
    readAloudBtn.classList.remove('continue');
    displayCurrentPage();
}

// Go to next page
function goToNextPage() {
    const chapter = currentBook.chapters[currentChapter];

    if (currentPage < chapter.pages.length - 1) {
        // Next page in same chapter
        currentPage++;
    } else if (currentChapter < currentBook.chapters.length - 1) {
        // First page of next chapter
        currentChapter++;
        currentPage = 0;
    } else {
        // Already at the end
        return;
    }

    stopReading();
    readAloudBtn.classList.remove('continue');
    displayCurrentPage();
}

// Go back to book selection
function goBackToBooks() {
    stopReading();
    readAloudBtn.classList.remove('continue');
    readingScreen.classList.add('hidden');
    bookSelection.classList.remove('hidden');
    currentBook = null;

    // Refresh book list to show updated progress
    renderBookList();
}

// LocalStorage: Save book progress
function saveBookProgress() {
    if (!currentBook) return;

    const progress = {
        chapter: currentChapter,
        page: currentPage,
        timestamp: Date.now()
    };

    try {
        localStorage.setItem(`icarlybook_${currentBook.id}`, JSON.stringify(progress));
    } catch (e) {
        console.warn('Could not save progress to localStorage:', e);
    }
}

// LocalStorage: Get book progress
function getBookProgress(bookId) {
    try {
        const saved = localStorage.getItem(`icarlybook_${bookId}`);
        if (saved) {
            return JSON.parse(saved);
        }
    } catch (e) {
        console.warn('Could not load progress from localStorage:', e);
    }
    return null;
}

// ========== NEW FEATURES ==========

// Night Mode
function toggleNightMode() {
    isNightMode = !isNightMode;
    applyNightMode();
    if (isNightMode) {
        userStats.usedNightMode = true;
        saveUserStats();
        checkAchievements();
    }
}

function applyNightMode() {
    if (isNightMode) {
        document.body.classList.add('night-mode');
        nightModeToggle.classList.add('active');
    } else {
        document.body.classList.remove('night-mode');
        nightModeToggle.classList.remove('active');
    }
}

// Apply all settings
function applySettings() {
    applyNightMode();
    applyFontSize();
}

function applyFontSize() {
    document.documentElement.style.setProperty('--reading-font-size', fontSize + 'px');
    if (pageContent) {
        pageContent.style.fontSize = fontSize + 'px';
    }
}

// Progress Bar
function updateProgressBar() {
    if (!currentBook) return;
    const totalPages = getTotalPages(currentBook);
    const currentPageNum = getPageNumber(currentBook, currentChapter, currentPage);
    const percentage = (currentPageNum / totalPages) * 100;
    progressBar.style.width = percentage + '%';
}

// Bookmarks
function loadBookmarks() {
    try {
        const saved = localStorage.getItem('icarlybook_bookmarks');
        if (saved) bookmarks = JSON.parse(saved);
    } catch (e) {
        console.warn('Could not load bookmarks:', e);
    }
}

function saveBookmarks() {
    try {
        localStorage.setItem('icarlybook_bookmarks', JSON.stringify(bookmarks));
    } catch (e) {
        console.warn('Could not save bookmarks:', e);
    }
}

function toggleBookmark() {
    if (!currentBook) return;

    const bookmarkKey = `${currentBook.id}-${currentChapter}-${currentPage}`;
    const existingIndex = bookmarks.findIndex(b => b.key === bookmarkKey);

    if (existingIndex >= 0) {
        bookmarks.splice(existingIndex, 1);
        bookmarkPageBtn.classList.remove('bookmarked');
    } else {
        bookmarks.push({
            key: bookmarkKey,
            bookId: currentBook.id,
            bookTitle: currentBook.title,
            chapter: currentChapter,
            page: currentPage,
            chapterTitle: currentBook.chapters[currentChapter].title,
            timestamp: Date.now()
        });
        bookmarkPageBtn.classList.add('bookmarked');
        userStats.bookmarksCreated++;
        saveUserStats();
        checkAchievements();
    }
    saveBookmarks();
}

function updateBookmarkButton() {
    if (!currentBook) return;
    const bookmarkKey = `${currentBook.id}-${currentChapter}-${currentPage}`;
    const isBookmarked = bookmarks.some(b => b.key === bookmarkKey);
    if (isBookmarked) {
        bookmarkPageBtn.classList.add('bookmarked');
    } else {
        bookmarkPageBtn.classList.remove('bookmarked');
    }
}

function openBookmarks() {
    renderBookmarksList();
    bookmarksModal.classList.remove('hidden');
}

function renderBookmarksList() {
    if (bookmarks.length === 0) {
        bookmarksList.innerHTML = '<p class="bookmarks-empty">No bookmarks yet. Tap the bookmark icon while reading to save your place!</p>';
        return;
    }

    bookmarksList.innerHTML = bookmarks.map((b, index) => `
        <div class="bookmark-item" data-index="${index}">
            <div class="bookmark-info">
                <div class="bookmark-title">${b.bookTitle}</div>
                <div class="bookmark-page">${b.chapterTitle} - Page ${b.page + 1}</div>
            </div>
            <button class="bookmark-delete" data-index="${index}">&times;</button>
        </div>
    `).join('');

    // Add click handlers
    bookmarksList.querySelectorAll('.bookmark-item').forEach(item => {
        item.addEventListener('click', (e) => {
            if (e.target.classList.contains('bookmark-delete')) {
                const index = parseInt(e.target.dataset.index);
                bookmarks.splice(index, 1);
                saveBookmarks();
                renderBookmarksList();
            } else {
                const index = parseInt(item.dataset.index);
                goToBookmark(bookmarks[index]);
            }
        });
    });
}

function goToBookmark(bookmark) {
    const bookIndex = books.findIndex(b => b.id === bookmark.bookId);
    if (bookIndex >= 0) {
        bookmarksModal.classList.add('hidden');
        openBook(bookIndex);
        currentChapter = bookmark.chapter;
        currentPage = bookmark.page;
        displayCurrentPage();
    }
}

// Achievements
function loadUserStats() {
    try {
        const saved = localStorage.getItem('icarlybook_stats');
        if (saved) userStats = { ...userStats, ...JSON.parse(saved) };
    } catch (e) {
        console.warn('Could not load stats:', e);
    }
}

function saveUserStats() {
    try {
        localStorage.setItem('icarlybook_stats', JSON.stringify(userStats));
    } catch (e) {
        console.warn('Could not save stats:', e);
    }
}

function checkAchievements() {
    let newUnlock = false;
    ACHIEVEMENTS.forEach(achievement => {
        if (!userStats.unlockedAchievements.includes(achievement.id)) {
            if (achievement.check(userStats)) {
                userStats.unlockedAchievements.push(achievement.id);
                newUnlock = true;
                showAchievementNotification(achievement);
            }
        }
    });
    if (newUnlock) saveUserStats();
}

function showAchievementNotification(achievement) {
    const notification = document.createElement('div');
    notification.className = 'achievement-notification';
    notification.innerHTML = `
        <span class="achievement-icon">${achievement.icon}</span>
        <span>Achievement Unlocked: ${achievement.name}!</span>
    `;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 12px;
        font-weight: 600;
        z-index: 500;
        animation: popIn 0.3s ease-out;
        display: flex;
        align-items: center;
        gap: 0.5rem;
    `;
    document.body.appendChild(notification);
    setTimeout(() => notification.remove(), 3000);
}

function openAchievements() {
    renderAchievementsList();
    achievementsModal.classList.remove('hidden');
}

function renderAchievementsList() {
    achievementsList.innerHTML = ACHIEVEMENTS.map(a => {
        const unlocked = userStats.unlockedAchievements.includes(a.id);
        return `
            <div class="achievement ${unlocked ? 'unlocked' : 'locked'}">
                <div class="achievement-icon">${a.icon}</div>
                <div class="achievement-name">${a.name}</div>
                <div class="achievement-desc">${a.desc}</div>
            </div>
        `;
    }).join('');
}

// Sleep Timer
function startSleepTimer() {
    if (sleepTimerTimeout) clearTimeout(sleepTimerTimeout);
    if (sleepTimerMinutes > 0) {
        sleepTimerTimeout = setTimeout(() => {
            stopReading();
            alert('Sleep timer ended. Goodnight!');
        }, sleepTimerMinutes * 60 * 1000);
    }
}

// Word Definitions
function wrapWordsForDefinition(text) {
    const words = text.split(/(\s+)/);
    return words.map(word => {
        if (word.trim() && /[a-zA-Z]/.test(word)) {
            const cleanWord = word.replace(/[^a-zA-Z]/g, '');
            return `<span class="word" data-word="${cleanWord}">${word}</span>`;
        }
        return word;
    }).join('');
}

async function showDefinition(word) {
    definitionWord.textContent = word;
    definitionText.textContent = 'Loading...';
    definitionPopup.classList.remove('hidden');

    try {
        const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${word.toLowerCase()}`);
        if (response.ok) {
            const data = await response.json();
            const meaning = data[0]?.meanings[0];
            if (meaning) {
                const def = meaning.definitions[0]?.definition || 'No definition found';
                definitionText.textContent = `(${meaning.partOfSpeech}) ${def}`;
            } else {
                definitionText.textContent = 'No definition found';
            }
        } else {
            definitionText.textContent = 'No definition found';
        }
    } catch (e) {
        definitionText.textContent = 'Could not load definition';
    }
}

// Track reading progress for achievements
function trackPageRead() {
    userStats.pagesRead++;
    saveUserStats();
    checkAchievements();
}

function trackChapterComplete() {
    userStats.chaptersCompleted++;
    saveUserStats();
    checkAchievements();
}

function trackBookComplete() {
    userStats.booksCompleted++;
    saveUserStats();
    checkAchievements();
}

// Start the app when DOM is ready
document.addEventListener('DOMContentLoaded', init);
