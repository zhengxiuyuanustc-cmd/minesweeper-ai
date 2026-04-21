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
let board = [];          // 二维: -1 雷, 0-8 数字
let revealed = [];       // boolean
let flagged = [];        // boolean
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

// ---------- 辅助函数 ----------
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

function chord(r, c) {
    if (!gameActive || gameWin || gameLose) return;
    if (!revealed[r][c]) return;
    if (board[r][c] <= 0) return;

    let flagCount = 0;
    for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < CONFIG.height && nc >= 0 && nc < CONFIG.width) {
                if (flagged[nr][nc]) flagCount++;
            }
        }
    }

    if (flagCount !== board[r][c]) return;

    for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < CONFIG.height && nc >= 0 && nc < CONFIG.width) {
                if (!revealed[nr][nc] && !flagged[nr][nc]) {
                    revealCell(nr, nc);
                }
            }
        }
    }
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

            cell.addEventListener('mouseup', (e) => {
                if (e.buttons === 3) {
                    e.preventDefault();
                    if (revealed[r][c] && board[r][c] > 0) {
                        chord(r, c);
                    }
                }
            });

            boardEl.appendChild(cell);
        }
    }
}

function resetGame() {
    console.log('[Game] resetGame called');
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

/**************************************************
 * 扫雷 AI 求解器
 **************************************************/
class MinesweeperSolver {
    constructor(game) {
        this.game = game;
        this.running = false;
        this.stepInterval = 0;
        this.timer = null;
    }

    start() {
        if (this.running) return;
        console.log('[Solver] start called, stack:', new Error().stack);
        this.running = true;
        this.step();
    }

    stop() {
        console.log('[Solver] stop called, stack:', new Error().stack);
        this.running = false;
        if (this.timer) {
            clearTimeout(this.timer);
            this.timer = null;
        }
    }

    step() {
        if (!this.running) return;

        const state = this.game.getState();
        if (!state.gameActive) {
            this.stop();
            document.getElementById('ai-btn').classList.remove('running');
            document.getElementById('ai-btn').textContent = '🤖 AI 托管';
            return;
        }

        const sureMove = this.deduceSafeOrMine(state);
        if (sureMove) {
            this.game.step(sureMove);
            this.game.render();
            this.scheduleNext();
            return;
        }

        const probMove = this.probabilityGuess(state);
        if (probMove) {
            this.game.step(probMove);
            this.game.render();
            this.scheduleNext();
            return;
        }

        const randomMove = this.randomUnknown(state);
        if (randomMove) {
            this.game.step(randomMove);
            this.game.render();
        }
        this.scheduleNext();
    }

    scheduleNext() {
        if (!this.running) return;
        this.timer = setTimeout(() => this.step(), this.stepInterval);
    }

    deduceSafeOrMine(state) {
        const { board, revealed, flagged, width, height } = state;

        for (let r = 0; r < height; r++) {
            for (let c = 0; c < width; c++) {
                if (!revealed[r][c] || board[r][c] <= 0) continue;

                const number = board[r][c];
                const neighbors = this.getNeighbors(r, c, width, height);
                const unknown = [];
                let flagCount = 0;

                for (const [nr, nc] of neighbors) {
                    if (flagged[nr][nc]) flagCount++;
                    else if (!revealed[nr][nc]) unknown.push([nr, nc]);
                }

                if (flagCount === number && unknown.length > 0) {
                    return { type: 'reveal', row: unknown[0][0], col: unknown[0][1] };
                }

                if (flagCount + unknown.length === number && unknown.length > 0) {
                    for (const [nr, nc] of unknown) {
                        if (!flagged[nr][nc]) {
                            return { type: 'flag', row: nr, col: nc };
                        }
                    }
                }
            }
        }

        // 子集推理
        const allConstraints = [];
        for (let r = 0; r < height; r++) {
            for (let c = 0; c < width; c++) {
                if (!revealed[r][c] || board[r][c] <= 0) continue;
                const number = board[r][c];
                const neighbors = this.getNeighbors(r, c, width, height);
                const unknown = [];
                let flagCount = 0;
                for (const [nr, nc] of neighbors) {
                    if (flagged[nr][nc]) flagCount++;
                    else if (!revealed[nr][nc]) unknown.push([nr, nc]);
                }
                if (unknown.length > 0) {
                    allConstraints.push({
                        unknown,
                        minesNeeded: number - flagCount
                    });
                }
            }
        }

        for (let i = 0; i < allConstraints.length; i++) {
            const A = allConstraints[i];
            for (let j = i + 1; j < allConstraints.length; j++) {
                const B = allConstraints[j];
                const setA = new Set(A.unknown.map(cell => `${cell[0]},${cell[1]}`));
                const setB = new Set(B.unknown.map(cell => `${cell[0]},${cell[1]}`));
                const isSubset = [...setA].every(cell => setB.has(cell));
                if (!isSubset) continue;

                const diff = B.unknown.filter(([r, c]) => !setA.has(`${r},${c}`));
                if (diff.length === 0) continue;

                const minMinesInDiff = Math.max(0, B.minesNeeded - A.unknown.length);
                const maxMinesInDiff = Math.min(diff.length, B.minesNeeded);

                if (minMinesInDiff === diff.length) {
                    for (const [r, c] of diff) {
                        if (!flagged[r][c]) return { type: 'flag', row: r, col: c };
                    }
                }

                if (maxMinesInDiff === 0) {
                    for (const [r, c] of diff) {
                        if (!revealed[r][c] && !flagged[r][c]) {
                            return { type: 'reveal', row: r, col: c };
                        }
                    }
                }
            }
        }

        return null;
    }

    probabilityGuess(state) {
        const { board, revealed, flagged, width, height } = state;

        const constraints = [];
        const boundarySet = new Set();

        for (let r = 0; r < height; r++) {
            for (let c = 0; c < width; c++) {
                if (!revealed[r][c] || board[r][c] <= 0) continue;
                const number = board[r][c];
                const neighbors = this.getNeighbors(r, c, width, height);
                const unknown = [];
                let flagCount = 0;
                for (const [nr, nc] of neighbors) {
                    if (flagged[nr][nc]) flagCount++;
                    else if (!revealed[nr][nc]) {
                        unknown.push([nr, nc]);
                        boundarySet.add(`${nr},${nc}`);
                    }
                }
                if (unknown.length > 0) {
                    constraints.push({
                        cells: unknown,
                        mines: number - flagCount
                    });
                }
            }
        }

        const boundaryCells = Array.from(boundarySet).map(s => s.split(',').map(Number));
        if (boundaryCells.length === 0) {
            return this.guessOpening(state);
        }

        const cellToId = new Map();
        boundaryCells.forEach(([r, c], idx) => cellToId.set(`${r},${c}`, idx));

        const adj = Array.from({ length: boundaryCells.length }, () => []);
        for (const con of constraints) {
            const indices = con.cells.map(([r, c]) => cellToId.get(`${r},${c}`)).filter(id => id !== undefined);
            for (let i = 0; i < indices.length; i++) {
                for (let j = i + 1; j < indices.length; j++) {
                    adj[indices[i]].push(indices[j]);
                    adj[indices[j]].push(indices[i]);
                }
            }
        }

        const visited = new Array(boundaryCells.length).fill(false);
        const components = [];
        for (let i = 0; i < boundaryCells.length; i++) {
            if (visited[i]) continue;
            const comp = [];
            const stack = [i];
            visited[i] = true;
            while (stack.length) {
                const u = stack.pop();
                comp.push(u);
                for (const v of adj[u]) {
                    if (!visited[v]) {
                        visited[v] = true;
                        stack.push(v);
                    }
                }
            }
            components.push(comp);
        }

        const mineProbs = new Array(boundaryCells.length).fill(0);
        let totalValidCombos = 0;

        let flaggedTotal = 0;
        for (let r = 0; r < height; r++) {
            for (let c = 0; c < width; c++) if (flagged[r][c]) flaggedTotal++;
        }
        const totalMinesLeft = CONFIG.totalMines - flaggedTotal;

        for (const comp of components) {
            const compCells = comp.map(idx => boundaryCells[idx]);
            const compIdMap = new Map();
            compCells.forEach(([r, c], i) => compIdMap.set(`${r},${c}`, i));

            const compConstraints = [];
            for (const con of constraints) {
                const allInComp = con.cells.every(([r, c]) => compIdMap.has(`${r},${c}`));
                if (allInComp) {
                    compConstraints.push({
                        cells: con.cells.map(([r, c]) => compIdMap.get(`${r},${c}`)),
                        mines: con.mines
                    });
                }
            }

            const compSize = compCells.length;
            const MAX_ENUM = 20;

            if (compSize === 0) continue;

            let compValidCount = 0;
            const compMineCounts = new Array(compSize).fill(0);

            if (compSize <= MAX_ENUM) {
                const backtrack = (idx, assignment, minesUsed) => {
                    if (minesUsed > totalMinesLeft) return;
                    if (idx === compSize) {
                        for (const con of compConstraints) {
                            let sum = 0;
                            for (const cellIdx of con.cells) sum += assignment[cellIdx];
                            if (sum !== con.mines) return;
                        }
                        compValidCount++;
                        for (let i = 0; i < compSize; i++) {
                            if (assignment[i] === 1) compMineCounts[i]++;
                        }
                        return;
                    }
                    assignment[idx] = 0;
                    backtrack(idx + 1, assignment, minesUsed);
                    assignment[idx] = 1;
                    backtrack(idx + 1, assignment, minesUsed + 1);
                };
                backtrack(0, new Array(compSize), 0);
            } else {
                const sampleSize = 2000;
                for (let s = 0; s < sampleSize; s++) {
                    const assignment = new Array(compSize).fill(0).map(() => Math.random() < 0.25 ? 1 : 0);
                    const minesUsed = assignment.reduce((a, b) => a + b, 0);
                    if (minesUsed > totalMinesLeft) continue;
                    let localValid = true;
                    for (const con of compConstraints) {
                        let sum = 0;
                        for (const cellIdx of con.cells) sum += assignment[cellIdx];
                        if (sum !== con.mines) { localValid = false; break; }
                    }
                    if (localValid) {
                        compValidCount++;
                        for (let i = 0; i < compSize; i++) {
                            if (assignment[i] === 1) compMineCounts[i]++;
                        }
                    }
                }
            }

            if (compValidCount > 0) {
                totalValidCombos += compValidCount;
                for (let i = 0; i < compSize; i++) {
                    const globalIdx = comp[i];
                    mineProbs[globalIdx] += compMineCounts[i];
                }
            } else {
                for (let i = 0; i < compSize; i++) {
                    const globalIdx = comp[i];
                    mineProbs[globalIdx] += 0.5;
                }
            }
        }

        if (totalValidCombos === 0) {
            if (boundaryCells.length > 0) {
                const [r, c] = boundaryCells[0];
                return { type: 'reveal', row: r, col: c };
            }
            return this.guessOpening(state);
        }

        let bestCell = null;
        let bestProb = 1.0;
        for (let i = 0; i < boundaryCells.length; i++) {
            const prob = mineProbs[i] / totalValidCombos;
            if (prob < bestProb) {
                bestProb = prob;
                bestCell = boundaryCells[i];
            }
        }

        if (bestProb > 0.9) {
            const unknownCells = [];
            for (let r = 0; r < height; r++) {
                for (let c = 0; c < width; c++) {
                    if (!revealed[r][c] && !flagged[r][c] && !boundarySet.has(`${r},${c}`)) {
                        unknownCells.push([r, c]);
                    }
                }
            }
            if (unknownCells.length > 0) {
                const [r, c] = unknownCells[Math.floor(Math.random() * unknownCells.length)];
                return { type: 'reveal', row: r, col: c };
            }
        }

        if (bestCell) {
            return { type: 'reveal', row: bestCell[0], col: bestCell[1] };
        }

        return this.guessOpening(state);
    }

    guessOpening(state) {
        const { revealed, width, height } = state;
        const centerR = Math.floor(height / 2);
        const centerC = Math.floor(width / 2);
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                const r = centerR + dr, c = centerC + dc;
                if (r >= 0 && r < height && c >= 0 && c < width && !revealed[r][c]) {
                    return { type: 'reveal', row: r, col: c };
                }
            }
        }
        const midPoints = [
            [Math.floor(height/2), 0],
            [Math.floor(height/2), width-1],
            [0, Math.floor(width/2)],
            [height-1, Math.floor(width/2)]
        ];
        for (const [r, c] of midPoints) {
            if (!revealed[r][c]) return { type: 'reveal', row: r, col: c };
        }
        const corners = [[0,0], [0,width-1], [height-1,0], [height-1,width-1]];
        for (const [r, c] of corners) {
            if (!revealed[r][c]) return { type: 'reveal', row: r, col: c };
        }
        for (let r = 0; r < height; r++) {
            for (let c = 0; c < width; c++) {
                if (!revealed[r][c]) return { type: 'reveal', row: r, col: c };
            }
        }
        return null;
    }

    randomUnknown(state) {
        const { revealed, width, height } = state;
        for (let r = 0; r < height; r++) {
            for (let c = 0; c < width; c++) {
                if (!revealed[r][c]) return { type: 'reveal', row: r, col: c };
            }
        }
        return null;
    }

    getNeighbors(r, c, width, height) {
        const neighbors = [];
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                if (dr === 0 && dc === 0) continue;
                const nr = r + dr, nc = c + dc;
                if (nr >= 0 && nr < height && nc >= 0 && nc < width) {
                    neighbors.push([nr, nc]);
                }
            }
        }
        return neighbors;
    }
}

/**************************************************
 * 自动对局管理器
 **************************************************/
class AutoPlayManager {
    constructor(solver) {
        this.solver = solver;
        this.totalRounds = 0;
        this.completedRounds = 0;
        this.wins = 0;
        this.running = false;

        this.roundsInput = document.getElementById('rounds-input');
        this.startBtn = document.getElementById('auto-start-btn');
        this.stopBtn = document.getElementById('auto-stop-btn');
        this.roundsDoneSpan = document.getElementById('rounds-done');
        this.winsCountSpan = document.getElementById('wins-count');
        this.winRateSpan = document.getElementById('win-rate');

        this.startBtn.addEventListener('click', () => this.start());
        this.stopBtn.addEventListener('click', () => this.stop());
    }

    start() {
        if (this.running) return;
        const rounds = parseInt(this.roundsInput.value, 10);
        if (isNaN(rounds) || rounds < 1) {
            alert('请输入有效的对局数量 (≥1)');
            return;
        }
        this.totalRounds = rounds;
        this.completedRounds = 0;
        this.wins = 0;
        this.running = true;
        this.startBtn.style.display = 'none';
        this.stopBtn.style.display = 'inline-block';
        document.getElementById('ai-btn').classList.remove('running');
        document.getElementById('ai-btn').textContent = '🤖 AI 托管';
        this.solver.stop();
        this.updateStats();
        this.runNextRound();
    }

    stop() {
        this.running = false;
        this.solver.stop();
        this.startBtn.style.display = 'inline-block';
        this.stopBtn.style.display = 'none';
    }

    runNextRound() {
        console.log(`[AutoPlay] runNextRound start. running=${this.running}, completed=${this.completedRounds}/${this.totalRounds}, solver.running=${this.solver.running}`);
        if (!this.running) return;
        if (this.completedRounds >= this.totalRounds) {
            this.stop();
            alert(`自动对局完成！\n总局数: ${this.totalRounds}\n胜利: ${this.wins}\n胜率: ${(this.wins/this.totalRounds*100).toFixed(1)}%`);
            return;
        }
        window.MinesweeperGame.reset();
        this.solver.stop();
        console.log(`[AutoPlay] after solver.stop(), solver.running=${this.solver.running}`);
        this.solver.running = true;
        console.log(`[AutoPlay] after setting solver.running=true, solver.running=${this.solver.running}`);
        this._stepLoop();
    }

    _stepLoop() {
        console.log(`[AutoPlay] _stepLoop tick. running=${this.running}, solver.running=${this.solver.running}`);
        if (!this.running || !this.solver.running) {
            console.log(`[AutoPlay] _stepLoop exit due to running=${this.running}, solver.running=${this.solver.running}`);
            return;
        }
        const game = window.MinesweeperGame;
        const state = game.getState();

        if (!state.gameActive) {
            console.log(`[AutoPlay] Game ended. win=${state.gameWin}, lose=${state.gameLose}`);
            this.solver.running = false;
            this.completedRounds++;
            if (state.gameWin) this.wins++;
            this.updateStats();
            setTimeout(() => this.runNextRound(), 0);
            return;
        }

        let move = this.solver.deduceSafeOrMine(state);
        if (!move) move = this.solver.probabilityGuess(state);
        if (!move) move = this.solver.guessOpening(state);
        if (!move) {
            console.warn('[AutoPlay] No move found, falling back to random or guess');
        }

        if (move) {
            game.step(move);
            game.render();
        } else {
            const unknown = [];
            for (let r = 0; r < state.height; r++) {
                for (let c = 0; c < state.width; c++) {
                    if (!state.revealed[r][c] && !state.flagged[r][c]) unknown.push([r, c]);
                }
            }
            if (unknown.length > 0) {
                const [r, c] = unknown[Math.floor(Math.random() * unknown.length)];
                game.step({ type: 'reveal', row: r, col: c });
                game.render();
            } else {
                this.solver.running = false;
                this.completedRounds++;
                const allNonMinesRevealed = state.board.every((row, r) =>
                    row.every((val, c) => val === -1 || state.revealed[r][c])
                );
                if (allNonMinesRevealed) this.wins++;
                this.updateStats();
                setTimeout(() => this.runNextRound(), 0);
                return;
            }
        }

        if (this.running && this.solver.running) {
            console.log('[AutoPlay] Scheduling next step');
            setTimeout(() => this._stepLoop(), 0);
        }

        if (this.running && this.solver.running) {
            console.log('[AutoPlay] Scheduling next step');
            setTimeout(() => this._stepLoop(), 0);
        }
    }

    updateStats() {
        this.roundsDoneSpan.textContent = this.completedRounds;
        this.winsCountSpan.textContent = this.wins;
        const rate = this.completedRounds > 0 ? (this.wins / this.completedRounds * 100) : 0;
        this.winRateSpan.textContent = `${rate.toFixed(1)}%`;
    }


}

// ---------- 初始化 ----------
let aiSolver = null;
let autoManager = null;

function initAI() {
    if (!window.MinesweeperGame) {
        setTimeout(initAI, 100);
        return;
    }
    aiSolver = new MinesweeperSolver(window.MinesweeperGame);
    autoManager = new AutoPlayManager(aiSolver);

    const aiBtn = document.getElementById('ai-btn');
    aiBtn.addEventListener('click', () => {
        if (aiSolver.running) {
            aiSolver.stop();
            aiBtn.classList.remove('running');
            aiBtn.textContent = '🤖 AI 托管';
        } else {
            const state = window.MinesweeperGame.getState();
            if (!state.gameActive) window.MinesweeperGame.reset();
            aiSolver.start();
            aiBtn.classList.add('running');
            aiBtn.textContent = '⏸️ 停止 AI';
        }
    });

    const originalStep = window.MinesweeperGame.step;
    window.MinesweeperGame.step = function(action) {
        const result = originalStep.call(this, action);
        const state = this.getState();
        const aiBtn = document.getElementById('ai-btn');
        const isManualAI = aiBtn && aiBtn.classList.contains('running');
        if (!state.gameActive && aiSolver && aiSolver.running && isManualAI) {
            console.log('[Wrapper] 手动托管模式：游戏结束，停止 AI');
            aiSolver.stop();
            aiBtn.classList.remove('running');
            aiBtn.textContent = '🤖 AI 托管';
        } else {
            console.log('[Wrapper] 自动对局模式或非活跃状态，不干预 solver');
        }
        return result;
    };
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAI);
} else {
    initAI();
}

window.addEventListener('DOMContentLoaded', () => {
    resetGame();
});