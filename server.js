
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

// Game state management
let gameState = {
    questionActive: false,
    firstBuzzer: null,
    scores: {}
};

// Initialize teams (you can dynamically load this)
const teams = Array.from({ length: 20 }, (_, i) => `Team ${i + 1}`);
teams.forEach(team => {
    gameState.scores[team] = 0;
});

// Serve static files from the 'public' directory
app.use(express.static('public'));

io.on('connection', (socket) => {
    console.log('A user connected');

    // Team captain sends a buzz signal
    socket.on('buzz', (teamName) => {
        if (gameState.questionActive && !gameState.firstBuzzer) {
            gameState.firstBuzzer = teamName;
            console.log(`${teamName} buzzed first.`);
            // Announce who buzzed first to all clients
            io.emit('buzzerLocked', { firstBuzzer: teamName });
        }
    });

    // Organizer controls
    socket.on('startQuestion', () => {
        gameState.questionActive = true;
        gameState.firstBuzzer = null;
        io.emit('newQuestion');
        console.log('New question started.');
    });

    socket.on('correctAnswer', () => {
        if (gameState.firstBuzzer) {
            gameState.scores[gameState.firstBuzzer] += 10; // Add points
            io.emit('updateScores', gameState.scores);
            resetRound();
            console.log('Correct answer. Score updated.');
        }
    });

    socket.on('incorrectAnswer', () => {
        if (gameState.firstBuzzer) {
            gameState.scores[gameState.firstBuzzer] -= 5; // Penalty
            io.emit('updateScores', gameState.scores);
            resetRound();
            console.log('Incorrect answer. Penalty applied.');
        }
    });

    function resetRound() {
        gameState.questionActive = false;
        gameState.firstBuzzer = null;
        io.emit('resetBuzzer');
        console.log('Round reset.');
    }

    // On connection, send the initial game state
    socket.emit('updateScores', gameState.scores);
    socket.emit('resetBuzzer');
});

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
