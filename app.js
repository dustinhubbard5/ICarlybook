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
    settingsStatus.textContent = '';
    settingsModal.classList.remove('hidden');
}

function closeSettingsModal() {
    settingsModal.classList.add('hidden');
}

function saveSettings() {
    elevenLabsApiKey = apiKeyInput.value.trim();
    selectedVoiceId = voiceSelect.value;

    try {
        localStorage.setItem('icarlybook_apikey', elevenLabsApiKey);
        localStorage.setItem('icarlybook_voice', selectedVoiceId);
        settingsStatus.textContent = 'Settings saved!';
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
        if (savedKey) elevenLabsApiKey = savedKey;
        if (savedVoice) selectedVoiceId = savedVoice;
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
    currentUtterance.rate = 0.9;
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

    // Update page content with proper paragraph formatting
    const paragraphs = content.split('\n\n');
    pageContent.innerHTML = paragraphs
        .map(p => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
        .join('');

    // Update page indicator
    const totalPages = getTotalPages(currentBook);
    const currentPageNum = getPageNumber(currentBook, currentChapter, currentPage);
    pageIndicator.textContent = `Page ${currentPageNum} of ${totalPages}`;

    // Update navigation buttons
    updateNavigationButtons();

    // Save progress
    saveBookProgress();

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

// Start the app when DOM is ready
document.addEventListener('DOMContentLoaded', init);
