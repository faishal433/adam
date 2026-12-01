/* =================================
   SUPABASE CONFIGURATION
================================= */

// Menggunakan Project URL dan Publishable Key milikmu.

const SUPABASE_URL =
    "https://whdbozptolxwakhheqxl.supabase.co";

const SUPABASE_KEY =
    "sb_publishable_b5nyO62NmzJITqcRqFC_pw_YREZzF2l";

let supabaseClient = null;

try {
    if (window.supabase && window.supabase.createClient) {
        supabaseClient = window.supabase.createClient(
            SUPABASE_URL,
            SUPABASE_KEY
        );
    } else {
        console.error("Supabase library tidak ditemukan.");
    }
} catch (error) {
    console.error("Supabase initialization error:", error);
}


/* =================================
   GAME VARIABLES
================================= */

const emojis = [
    "🐶", "🐱", "🐸", "🦊", "🐼",
    "🐵", "🦁", "🐰", "🐻", "🐯",
    "🐨", "🐮", "🐷", "🦄", "🐢"
];

const levels = {
    easy: 6,
    medium: 10,
    hard: 15
};

const columns = {
    easy: 3,
    medium: 4,
    hard: 5
};

let currentLevel = "easy";

let moves = 0;
let seconds = 0;
let matchedPairs = 0;

let firstCard = null;
let secondCard = null;

let lockBoard = false;
let timerInterval = null;

let gameStartedAt = null;
let finalCompletionTimeMs = 0;

let scoreSaved = false;


/* =================================
   HTML ELEMENTS
================================= */

// Screens

const menuScreen =
    document.getElementById("menu-screen");

const gameScreen =
    document.getElementById("game-screen");

const victoryScreen =
    document.getElementById("victory-screen");

const leaderboardScreen =
    document.getElementById("leaderboard-screen");


// Game buttons

const startButton =
    document.getElementById("start-btn");

const backButton =
    document.getElementById("back-btn");

const restartButton =
    document.getElementById("restart-btn");

const levelButtons =
    document.querySelectorAll(".level-card");


// Game display

const gameBoard =
    document.getElementById("game-board");

const movesDisplay =
    document.getElementById("moves");

const timerDisplay =
    document.getElementById("timer");

const pairsDisplay =
    document.getElementById("pairs");

const currentLevelDisplay =
    document.getElementById("current-level");


// Victory elements

const victoryDifficulty =
    document.getElementById("victory-difficulty");

const victoryTime =
    document.getElementById("victory-time");

const victoryMoves =
    document.getElementById("victory-moves");

const playerNameInput =
    document.getElementById("player-name");

const saveScoreButton =
    document.getElementById("save-score-button");

const saveScoreMessage =
    document.getElementById("save-score-message");

const playAgainButton =
    document.getElementById("play-again-button");

const victoryMenuButton =
    document.getElementById("victory-menu-button");


// Leaderboard elements

const openLeaderboardButton =
    document.getElementById("open-leaderboard");

const leaderboardBackButton =
    document.getElementById("leaderboard-back");

const leaderboardList =
    document.getElementById("leaderboard-list");

const leaderboardTabs =
    document.querySelectorAll(".leaderboard-tab");

const refreshLeaderboardButton =
    document.getElementById("refresh-leaderboard");


// Settings elements

const settingsOpenButton = document.getElementById("open-settings");
const settingsCloseButton = document.getElementById("close-settings");
const settingsModal = document.getElementById("settings-modal");
const themeOptionButtons = document.querySelectorAll(".theme-option");
const sfxToggle = document.getElementById("sfx-toggle");
const victorySoundToggle = document.getElementById("victory-sound-toggle");
const musicToggle = document.getElementById("music-toggle");

let selectedLeaderboardLevel = "easy";


/* =================================
   HELPER FUNCTIONS
================================= */

// Format time into MM:SS

function formatTime(time) {

    const minutes = Math.floor(time / 60);

    const remainingSeconds = time % 60;

    return (
        String(minutes).padStart(2, "0") +
        ":" +
        String(remainingSeconds).padStart(2, "0")
    );

}


// Format milliseconds into MM:SS

function formatMilliseconds(milliseconds) {

    const totalSeconds = Math.floor(milliseconds / 1000);

    return formatTime(totalSeconds);

}


// Shuffle array

function shuffleArray(array) {

    const shuffled = [...array];

    for (let i = shuffled.length - 1; i > 0; i--) {

        const j = Math.floor(Math.random() * (i + 1));

        [shuffled[i], shuffled[j]] =
            [shuffled[j], shuffled[i]];

    }

    return shuffled;

}


// Hide all screens

function hideAllScreens() {

    menuScreen.classList.add("hidden");
    gameScreen.classList.add("hidden");
    victoryScreen.classList.add("hidden");
    leaderboardScreen.classList.add("hidden");

}


/* =================================
   DIFFICULTY SELECTION
================================= */

levelButtons.forEach(button => {

    button.addEventListener("click", () => {

        levelButtons.forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        currentLevel = button.dataset.level;

    });

});


/* =================================
   TIMER
================================= */

function startTimer() {

    if (timerInterval) return;

    timerInterval = setInterval(() => {

        seconds++;

        timerDisplay.textContent =
            formatTime(seconds);

    }, 1000);

}


function stopTimer() {

    if (timerInterval) {

        clearInterval(timerInterval);

        timerInterval = null;

    }

}


/* =================================
   RESET GAME
================================= */

function resetGame() {

    stopTimer();

    moves = 0;
    seconds = 0;
    matchedPairs = 0;

    firstCard = null;
    secondCard = null;

    lockBoard = false;

    gameStartedAt = null;
    finalCompletionTimeMs = 0;

    movesDisplay.textContent = "0";
    timerDisplay.textContent = "00:00";
    pairsDisplay.textContent = "0";

    gameBoard.innerHTML = "";

}


/* =================================
   START GAME
================================= */

function startGame() {

    // Reset game data

    resetGame();

    scoreSaved = false;

    // Record starting time

    gameStartedAt = Date.now();

    // Show game screen

    hideAllScreens();

    gameScreen.classList.remove("hidden");

    // Start optional background music after the user's Start click.
    startBackgroundMusic();

    // Update difficulty

    currentLevelDisplay.textContent =
        currentLevel.toUpperCase();

    // Get emoji pairs

    const pairCount = levels[currentLevel];

    const selectedEmojis =
        emojis.slice(0, pairCount);

    // Create pairs

    const cardEmojis = [
        ...selectedEmojis,
        ...selectedEmojis
    ];

    // Shuffle cards

    const shuffledEmojis =
        shuffleArray(cardEmojis);

    // Set grid columns

    gameBoard.style.gridTemplateColumns =
        `repeat(${columns[currentLevel]}, minmax(0, 1fr))`;

    // Generate cards

    shuffledEmojis.forEach(emoji => {

        const card = document.createElement("button");

        card.type = "button";

        card.classList.add("memory-card");

        card.textContent = "❔";

        card.dataset.emoji = emoji;

        card.setAttribute(
            "aria-label",
            "Hidden emoji card"
        );

        card.addEventListener("click", () => {

            flipCard(card);

        });

        gameBoard.appendChild(card);

    });

}


/* =================================
   FLIP CARD
================================= */

function flipCard(card) {

    if (lockBoard) return;

    if (card === firstCard) return;

    if (card.classList.contains("matched")) return;

    if (card.classList.contains("flipped")) return;

    // Start timer when first card is clicked

    if (moves === 0 && !timerInterval) {

        startTimer();

    }

    // Reveal emoji

    card.textContent = card.dataset.emoji;

    card.classList.add("flipped");
    playCardSound();

    if (!firstCard) {

        firstCard = card;

        return;

    }

    // Second card

    secondCard = card;

    moves++;

    movesDisplay.textContent = moves;

    checkMatch();

}


/* =================================
   CHECK MATCH
================================= */

function checkMatch() {

    const isMatch =
        firstCard.dataset.emoji ===
        secondCard.dataset.emoji;

    if (isMatch) {

        playMatchSound();

        // Matched cards

        firstCard.classList.add("matched");

        secondCard.classList.add("matched");

        matchedPairs++;

        pairsDisplay.textContent =
            matchedPairs;

        resetTurn();

        // Check victory

        if (matchedPairs === levels[currentLevel]) {

            finishGame();

        }

    } else {

        playWrongSound();

        // Lock board

        lockBoard = true;

        setTimeout(() => {

            firstCard.textContent = "❔";

            secondCard.textContent = "❔";

            firstCard.classList.remove("flipped");

            secondCard.classList.remove("flipped");

            resetTurn();

        }, 800);

    }

}


/* =================================
   RESET TURN
================================= */

function resetTurn() {

    firstCard = null;

    secondCard = null;

    lockBoard = false;

}


/* =================================
   FINISH GAME
================================= */

function finishGame() {

    stopTimer();
    stopBackgroundMusic();

    finalCompletionTimeMs =
        gameStartedAt
            ? Date.now() - gameStartedAt
            : 0;

    setTimeout(() => {

        showVictoryScreen();

    }, 400);

}


/* =================================
   VICTORY SCREEN
================================= */

function showVictoryScreen() {

    stopTimer();

    hideAllScreens();

    victoryScreen.classList.remove("hidden");

    // Replay victory entrance animation and launch subtle confetti.
    const victoryAnimation = document.querySelector(".victory-animation");
    if (victoryAnimation) {
        victoryAnimation.classList.remove("victory-animation-replay");
        void victoryAnimation.offsetWidth;
        victoryAnimation.classList.add("victory-animation-replay");
    }
    showVictoryEffects();

    // Display game statistics

    victoryDifficulty.textContent =
        currentLevel.toUpperCase();

    victoryTime.textContent =
        formatMilliseconds(finalCompletionTimeMs);

    victoryMoves.textContent = moves;

    // Reset save form

    playerNameInput.value = "";

    saveScoreMessage.textContent = "";

    saveScoreMessage.classList.remove("error");

    saveScoreButton.disabled = false;

    saveScoreButton.textContent = "Save Score";

    scoreSaved = false;

}


/* =================================
   SUPABASE SAVE SCORE
================================= */

async function saveScore(
    playerName,
    difficulty,
    completionTimeMs,
    playerMoves
) {

    if (!supabaseClient) {

        throw new Error(
            "Supabase connection is unavailable."
        );

    }

    const { data, error } = await supabaseClient

        .from("leaderboard")

        .insert({

            player_name: playerName,

            difficulty: difficulty,

            completion_time_ms: completionTimeMs,

            moves: playerMoves

        })

        .select();

    if (error) {

        throw error;

    }

    return data;

}


/* =================================
   SAVE SCORE BUTTON
================================= */

saveScoreButton.addEventListener("click", async () => {

    if (scoreSaved) return;

    const playerName =
        playerNameInput.value.trim();

    saveScoreMessage.classList.remove("error");

    if (!playerName) {

        saveScoreMessage.textContent =
            "Please enter your name!";

        saveScoreMessage.classList.add("error");

        return;

    }

    if (!supabaseClient) {

        saveScoreMessage.textContent =
            "Supabase is not connected.";

        saveScoreMessage.classList.add("error");

        return;

    }

    saveScoreButton.disabled = true;

    saveScoreButton.textContent = "Saving...";

    saveScoreMessage.textContent =
        "Submitting your score...";

    try {

        await saveScore(
            playerName,
            currentLevel,
            finalCompletionTimeMs,
            moves
        );

        scoreSaved = true;

        saveScoreMessage.textContent =
            "Score saved successfully! 🎉";

        saveScoreButton.textContent =
            "Score Saved";

    } catch (error) {

        console.error("Save score error:", error);

        saveScoreMessage.textContent =
            "Failed to save: " + error.message;

        saveScoreMessage.classList.add("error");

        saveScoreButton.disabled = false;

        saveScoreButton.textContent =
            "Try Again";

    }

});


/* =================================
   GET LEADERBOARD
================================= */

async function getLeaderboard(difficulty) {

    if (!supabaseClient) {

        throw new Error(
            "Supabase connection is unavailable."
        );

    }

    const { data, error } = await supabaseClient

        .from("leaderboard")

        .select(
            "player_name, difficulty, completion_time_ms, moves"
        )

        .eq("difficulty", difficulty)

        .order("completion_time_ms", {
            ascending: true
        })

        .order("moves", {
            ascending: true
        })

        .limit(10);

    if (error) {

        throw error;

    }

    return data || [];

}


/* =================================
   RENDER LEADERBOARD
================================= */

async function renderLeaderboard(difficulty) {

    leaderboardList.innerHTML = `
        <p class="leaderboard-message">
            Loading leaderboard...
        </p>
    `;

    try {

        const scores =
            await getLeaderboard(difficulty);

        // Empty leaderboard

        if (scores.length === 0) {

            leaderboardList.innerHTML = `
                <p class="leaderboard-message">
                    No scores yet. Be the first player!
                </p>
            `;

            return;

        }

        leaderboardList.innerHTML = "";

        // Display scores

        scores.forEach((score, index) => {

            const row =
                document.createElement("div");

            row.className = "leaderboard-row";

            const rank =
                document.createElement("span");

            rank.textContent = index + 1;

            const player =
                document.createElement("span");

            player.textContent = score.player_name;

            const time =
                document.createElement("span");

            time.textContent =
                formatMilliseconds(
                    score.completion_time_ms
                );

            const moves =
                document.createElement("span");

            moves.textContent = score.moves;

            row.append(
                rank,
                player,
                time,
                moves
            );

            leaderboardList.appendChild(row);

        });

    } catch (error) {

        console.error("Leaderboard error:", error);

        leaderboardList.innerHTML = `
            <p class="leaderboard-message">
                Failed to load leaderboard.
                Please check your connection or database settings.
            </p>
        `;

    }

}


/* =================================
   OPEN LEADERBOARD
================================= */

openLeaderboardButton.addEventListener("click", () => {

    hideAllScreens();

    leaderboardScreen.classList.remove("hidden");

    renderLeaderboard(selectedLeaderboardLevel);

});


/* =================================
   LEADERBOARD BACK BUTTON
================================= */

leaderboardBackButton.addEventListener("click", () => {

    hideAllScreens();

    menuScreen.classList.remove("hidden");

});


/* =================================
   LEADERBOARD DIFFICULTY TABS
================================= */

leaderboardTabs.forEach(button => {

    button.addEventListener("click", () => {

        selectedLeaderboardLevel =
            button.dataset.level;

        leaderboardTabs.forEach(tab => {

            tab.classList.remove("active");

        });

        button.classList.add("active");

        renderLeaderboard(
            selectedLeaderboardLevel
        );

    });

});


/* =================================
   REFRESH LEADERBOARD
================================= */

refreshLeaderboardButton.addEventListener("click", () => {

    renderLeaderboard(
        selectedLeaderboardLevel
    );

});


/* =================================
   BACK TO MENU
================================= */

function backToMenu() {

    stopTimer();
    stopBackgroundMusic();

    hideAllScreens();

    menuScreen.classList.remove("hidden");

    resetGame();

}

backButton.addEventListener("click", backToMenu);

startButton.addEventListener("click", () => {

    startGame();

});


/* =================================
   RESTART GAME
================================= */

restartButton.addEventListener("click", () => {

    startGame();

});


/* =================================
   PLAY AGAIN
================================= */

playAgainButton.addEventListener("click", () => {

    startGame();

});


/* =================================
   VICTORY BACK TO MENU
================================= */

victoryMenuButton.addEventListener("click", () => {

    backToMenu();

});


/* =================================
   INITIALIZATION
================================= */

console.log("Flipmora initialized!");

console.log(
    "Supabase status:",
    supabaseClient ? "Connected client" : "Not initialized"
);


/* =================================
   SETTINGS: THEMES + AUDIO
================================= */

// Theme selection is saved locally and does not affect Supabase.
function applyGameTheme(theme) {
    const availableThemes = ["cream", "mint", "lavender", "ocean"];
    if (!availableThemes.includes(theme)) theme = "cream";

    document.body.dataset.theme = theme;
    localStorage.setItem("flipmoraTheme", theme);

    themeOptionButtons.forEach(button => {
        button.classList.toggle("active", button.dataset.theme === theme);
    });
}

// Settings modal controls.
if (settingsOpenButton && settingsModal) {
    settingsOpenButton.addEventListener("click", () => {
        settingsModal.classList.remove("hidden");
        settingsModal.setAttribute("aria-hidden", "false");
    });
}

function closeSettingsModal() {
    if (!settingsModal) return;
    settingsModal.classList.add("hidden");
    settingsModal.setAttribute("aria-hidden", "true");
}

if (settingsCloseButton) {
    settingsCloseButton.addEventListener("click", closeSettingsModal);
}

if (settingsModal) {
    settingsModal.addEventListener("click", event => {
        if (event.target === settingsModal) closeSettingsModal();
    });
}

document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeSettingsModal();
});

themeOptionButtons.forEach(button => {
    button.addEventListener("click", () => {
        applyGameTheme(button.dataset.theme);
    });
});

// Restore saved theme.
applyGameTheme(localStorage.getItem("flipmoraTheme") || "cream");


/* =================================
   AUDIO ENGINE
================================= */

let gameAudioContext = null;
let musicInterval = null;
let musicNoteIndex = 0;

function getGameAudioContext() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;

    if (!gameAudioContext) {
        gameAudioContext = new AudioContextClass();
    }

    if (gameAudioContext.state === "suspended") {
        gameAudioContext.resume().catch(() => {});
    }

    return gameAudioContext;
}

function playTone(frequency, duration = 0.12, volume = 0.09, type = "sine") {
    const context = getGameAudioContext();
    if (!context) return;

    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, context.currentTime);

    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(
        volume,
        context.currentTime + 0.02
    );
    gain.gain.exponentialRampToValueAtTime(
        0.0001,
        context.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(context.destination);

    oscillator.start();
    oscillator.stop(context.currentTime + duration + 0.02);
}

function playCardSound() {
    if (!sfxToggle || sfxToggle.checked) playTone(430, 0.08, 0.055);
}

function playMatchSound() {
    if (!sfxToggle || !sfxToggle.checked) return;
    playTone(620, 0.11, 0.07);
    window.setTimeout(() => playTone(820, 0.13, 0.07), 100);
}

function playWrongSound() {
    if (!sfxToggle || !sfxToggle.checked) return;
    playTone(230, 0.16, 0.06, "triangle");
}

function playVictorySound() {
    if (!victorySoundToggle || !victorySoundToggle.checked) return;
    playTone(523, 0.17, 0.075);
    window.setTimeout(() => playTone(659, 0.17, 0.075), 150);
    window.setTimeout(() => playTone(784, 0.28, 0.08), 300);
}

// A gentle generated melody; no external audio file is needed.
const backgroundNotes = [261.63, 329.63, 392.00, 329.63, 293.66, 349.23, 392.00, 349.23];

function playBackgroundNote() {
    if (!musicToggle || !musicToggle.checked) return;
    playTone(backgroundNotes[musicNoteIndex], 0.62, 0.018, "sine");
    musicNoteIndex = (musicNoteIndex + 1) % backgroundNotes.length;
}

function startBackgroundMusic() {
    if (!musicToggle || !musicToggle.checked || musicInterval) return;
    getGameAudioContext();
    playBackgroundNote();
    musicInterval = window.setInterval(playBackgroundNote, 760);
}

function stopBackgroundMusic() {
    if (musicInterval) {
        window.clearInterval(musicInterval);
        musicInterval = null;
    }
}


// Restore sound preferences.
const savedSfxSetting = localStorage.getItem("flipmoraSFX");
const savedVictorySetting = localStorage.getItem("flipmoraVictorySound");
const savedMusicSetting = localStorage.getItem("flipmoraMusic");

if (sfxToggle) sfxToggle.checked = savedSfxSetting !== "false";
if (victorySoundToggle) victorySoundToggle.checked = savedVictorySetting !== "false";
if (musicToggle) musicToggle.checked = savedMusicSetting === "true";

if (sfxToggle) {
    sfxToggle.addEventListener("change", () => {
        localStorage.setItem("flipmoraSFX", String(sfxToggle.checked));
    });
}

if (victorySoundToggle) {
    victorySoundToggle.addEventListener("change", () => {
        localStorage.setItem("flipmoraVictorySound", String(victorySoundToggle.checked));
    });
}

if (musicToggle) {
    musicToggle.addEventListener("change", () => {
        localStorage.setItem("flipmoraMusic", String(musicToggle.checked));

        if (musicToggle.checked && !gameScreen.classList.contains("hidden")) {
            startBackgroundMusic();
        } else {
            stopBackgroundMusic();
        }
    });
}


/* =================================
   VICTORY VISUAL EFFECTS
================================= */

function createVictoryConfetti() {
    // Keep the effect lightweight and avoid leaving old particles behind.
    document.querySelectorAll(".victory-confetti").forEach(item => item.remove());

    const colors = ["#FF8066", "#45B8A0", "#FFD166", "#9B82D8", "#438BC5"];

    for (let i = 0; i < 32; i++) {
        const particle = document.createElement("span");
        particle.className = "victory-confetti";
        particle.style.left = Math.random() * 100 + "vw";
        particle.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        particle.style.animationDelay = (Math.random() * 0.45) + "s";
        particle.style.animationDuration = (1.9 + Math.random() * 0.9) + "s";
        document.body.appendChild(particle);

        particle.addEventListener("animationend", () => particle.remove(), { once: true });
    }
}

function showVictoryEffects() {
    createVictoryConfetti();
    playVictorySound();
}