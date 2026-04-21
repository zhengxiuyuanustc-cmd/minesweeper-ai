New-Item -ItemType Directory -Path minesweeper-ai -Force | Out-Null; Set-Location minesweeper-ai
@"
<!DOCTYPE html>
<html lang="zh">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>扫雷 · AI 训练场</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <div class="game-container">
        <div class="header">
            <div class="mine-counter" id="mine-counter">💣 99</div>
            <button class="reset-btn" id="reset-btn">😊 新一局</button>
        </div>
        <div class="board-wrapper">
            <div class="board" id="board"></div>
        </div>
        <div class="footer">
            <div class="status" id="status">▶ 点击格子开始</div>
        </div>
    </div>
    <script src="script.js"></script>
</body>
</html>
"@ | Out-File -FilePath index.html -Encoding utf8

@"
* {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
}
body {
    min-height: 100vh;
    display: flex;
    justify-content: center;
    align-items: center;
    background: linear-gradient(145deg, #2b3a4d 0%, #1d2a36 100%);
    font-family: 'Segoe UI', system-ui, sans-serif;
}
.game-container {
    background: rgba(255, 255, 255, 0.08);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border-radius: 32px;
    padding: 24px;
    box-shadow: 0 20px 40px rgba(0, 0, 0, 0.4);
    border: 1px solid rgba(255, 255, 255, 0.1);
}
.header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
    padding: 0 8px;
}
.mine-counter {
    background: #1e2a36;
    color: #f0c45a;
    font-weight: bold;
    font-size: 1.5rem;
    padding: 8px 18px;
    border-radius: 40px;
    box-shadow: inset 0 3px 6px rgba(0,0,0,0.5), 0 2px 4px rgba(0,0,0,0.3);
    border-bottom: 2px solid #0f151c;
}
.reset-btn {
    background: #3f5e7a;
    border: none;
    font-size: 1.8rem;
    width: 60px;
    height: 60px;
    border-radius: 40px;
    cursor: pointer;
    box-shadow: 0 6px 0 #1f2e3c, 0 4px 8px rgba(0,0,0,0.3);
    transition: all 0.08s;
    border-bottom: 2px solid #0f151c;
    display: flex;
    align-items: center;
    justify-content: center;
}
.reset-btn:active {
    transform: translateY(4px);
    box-shadow: 0 2px 0 #1f2e3c, 0 4px 8px rgba(0,0,0,0.3);
}
.board-wrapper {
    background: #1e2a36;
    border-radius: 16px;
    padding: 16px;
    box-shadow: inset 0 0 0 1px rgba(255,255,255,0.05), inset 0 8px 12px rgba(0,0,0,0.4);
}
.board {
    display: inline-grid;
    grid-template-columns: repeat(16, 34px);
    gap: 3px;
    background: transparent;
}
.cell {
    width: 34px;
    height: 34px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 800;
    font-size: 1.1rem;
    border-radius: 6px;
    background: #2c4053;
    box-shadow: inset 0 -3px 0 #121b24, 0 2px 4px rgba(0,0,0,0.3);
    color: #d4e9ff;
    cursor: pointer;
    user-select: none;
    transition: all 0.05s;
    border-bottom: 2px solid #0f151c;
}
.cell.revealed {
    background: #1f2e3c;
    box-shadow: inset 0 2px 5px rgba(0,0,0,0.5);
    border-bottom: 1px solid #0f151c;
    color: #e3eef8;
    font-weight: 600;
}
.cell.flagged::after {
    content: "🚩";
    font-size: 1.2rem;
    line-height: 1;
}
.cell.revealed.flagged::after {
    content: "🚩";
    opacity: 0.6;
}
.cell.mine.revealed {
    background: #c44f4f;
    box-shadow: inset 0 2px 5px rgba(0,0,0,0.7);
}
.cell.mine.revealed::after {
    content: "💣";
}
.footer {
    margin-top: 20px;
    text-align: center;
}
.status {
    color: #ccddee;
    font-weight: 500;
    letter-spacing: 0.5px;
    background: #1e2a36;
    display: inline-block;
    padding: 6px 24px;
    border-radius: 30px;
    font-size: 1rem;
    box-shadow: inset 0 2px 5px rgba(0,0,0,0.3);
}
"@ | Out-File -FilePath style.css -Encoding utf8

@"
/**************************************************
 * 扫雷游戏引擎 (Minesweeper)
 * 提供标准接口，方便 AI 接入训练。
 * 尺寸: 16x30, 99 雷 (经典高级)
 **************************************************/

const CONFIG = {
    width: 30,
    height: 16,
    totalMines: 99
};

// 全局状态
let board = [];
let revealed = [];
let flagged = [];
let gameActive = false;
let gameWin = false;
let gameLose = false;
let firstClick = true;
let minesRemaining = CONFIG.totalMines;

// DOM 元素
const boardEl = document.getElementById('board');
const mineCounterEl = document.getElementById('mine-counter');
const resetBtn = document.getElementById('reset-btn');
const statusEl = document.getElementById('status');

function initBoard() {
    board = Array(CONFIG.height).fill().map(() => Array(CONFIG.width).fill(0));
    revealed = Array(CONFIG.height).fill().map(() => Array(CONFIG.width).fill(false));
    flagged = Array(CONFIG.height).fill().map(() => Array(CONFIG.width).fill(false));
    gameActive = true;
    gameWin = false;
    gameLose = false;
    firstClick = true;
    minesRemaining = CONFIG.totalMines;
    updateMinesDisplay();
    statusEl.textContent = '▶ 游戏进行中';
    renderBoard();
}

function placeMines(firstRow, firstCol) {
    let minesPlaced = 0;
    while (minesPlaced < CONFIG.totalMines) {
        const r = Math.floor(Math.random() * CONFIG.height);
        const c = Math.floor(Math.random() * CONFIG.width);
        if (Math.abs(r - firstRow) <= 1 && Math.abs(c - firstCol) <= 1) continue;
        if (board[r][c] !== -1) {
            board[r][c] = -1;
            minesPlaced++;
        }
    }
    for (let r = 0; r < CONFIG.height; r++) {
        for (let c = 0; c < CONFIG.width; c++) {
            if (board[r][c] === -1) continue;
            let count = 0;
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    const nr = r + dr, nc = c + dc;
                    if (nr >= 0 && nr < CONFIG.height && nc >= 0 && nc < CONFIG.width && board[nr][nc] === -1) count++;
                }
            }
            board[r][c] = count;
        }
    }
}

function revealCell(r, c) {
    if (!gameActive || gameWin || gameLose) return;
    if (r < 0 || r >= CONFIG.height || c < 0 || c >= CONFIG.width) return;
    if (revealed[r][c]) return;
    if (flagged[r][c]) return;

    if (firstClick) {
        firstClick = false;
        placeMines(r, c);
    }

    revealed[r][c] = true;

    if (board[r][c] === -1) {
        gameActive = false;
        gameLose = true;
        statusEl.textContent = '💥 游戏结束，你踩雷了';
        revealAllMines();
        renderBoard();
        return;
    }

    if (board[r][c] === 0) {
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                revealCell(r + dr, c + dc);
            }
        }
    }

    renderBoard();
    checkWinCondition();
}

function toggleFlag(r, c) {
    if (!gameActive || gameWin || gameLose) return;
    if (revealed[r][c]) return;

    flagged[r][c] = !flagged[r][c];
    minesRemaining += flagged[r][c] ? -1 : 1;
    updateMinesDisplay();
    renderBoard();
    checkWinCondition();
}

function checkWinCondition() {
    let allNonMinesRevealed = true;
    for (let r = 0; r < CONFIG.height; r++) {
        for (let c = 0; c < CONFIG.width; c++) {
            if (board[r][c] !== -1 && !revealed[r][c]) {
                allNonMinesRevealed = false;
                break;
            }
        }
    }
    if (allNonMinesRevealed) {
        gameActive = false;
        gameWin = true;
        statusEl.textContent = '🎉 恭喜！你赢了！';
    }
    renderBoard();
}

function revealAllMines() {
    for (let r = 0; r < CONFIG.height; r++) {
        for (let c = 0; c < CONFIG.width; c++) {
            if (board[r][c] === -1) revealed[r][c] = true;
        }
    }
}

function updateMinesDisplay() {
    mineCounterEl.textContent = `💣 ${minesRemaining}`;
}

function renderBoard() {
    boardEl.style.gridTemplateColumns = `repeat(${CONFIG.width}, 34px)`;
    boardEl.innerHTML = '';
    for (let r = 0; r < CONFIG.height; r++) {
        for (let c = 0; c < CONFIG.width; c++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            if (revealed[r][c]) {
                cell.classList.add('revealed');
                if (board[r][c] === -1) {
                    cell.classList.add('mine');
                } else if (board[r][c] > 0) {
                    cell.textContent = board[r][c];
                    const colors = ['', '#3b8cff', '#3ea14c', '#e03a3a', '#9b4dff', '#b57f2b', '#2fa8a8', '#444', '#888'];
                    cell.style.color = colors[board[r][c]] || '#ccc';
                }
            } else {
                if (flagged[r][c]) {
                    cell.classList.add('flagged');
                }
            }
            cell.addEventListener('click', (e) => {
                e.preventDefault();
                revealCell(r, c);
            });
            cell.addEventListener('contextmenu', (e) => {
                e.preventDefault();
                toggleFlag(r, c);
            });
            boardEl.appendChild(cell);
        }
    }
}

function resetGame() {
    initBoard();
}

window.MinesweeperGame = {
    getState: () => ({
        board: board.map(row => [...row]),
        revealed: revealed.map(row => [...row]),
        flagged: flagged.map(row => [...row]),
        gameActive,
        gameWin,
        gameLose,
        minesRemaining,
        width: CONFIG.width,
        height: CONFIG.height,
    }),
    step: (action) => {
        if (!gameActive) return false;
        if (action.type === 'reveal') {
            revealCell(action.row, action.col);
            return true;
        } else if (action.type === 'flag') {
            toggleFlag(action.row, action.col);
            return true;
        }
        return false;
    },
    reset: resetGame,
    render: renderBoard,
};

resetBtn.addEventListener('click', resetGame);
window.addEventListener('DOMContentLoaded', () => {
    resetGame();
});
"@ | Out-File -FilePath script.js -Encoding utf8

Write-Host "✅ 扫雷项目创建完成！请用浏览器打开 index.html"