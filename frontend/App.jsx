const { useState, useEffect, useRef } = React;

// Use local FastAPI server if on localhost, otherwise use relative path for Vercel deployment
const isLocalhost = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
const API_BASE = isLocalhost ? 'http://127.0.0.1:8000' : '';

function App() {
    const [width, setWidth] = useState(5);
    const [height, setHeight] = useState(5);
    const [pits, setPits] = useState(4);

    const [gameState, setGameState] = useState(null);
    const [stepCount, setStepCount] = useState(0);
    const [autoRun, setAutoRun] = useState(false);

    const logRef = useRef(null);
    const autoIntervalRef = useRef(null);

    const scrollToBottom = () => {
        if (logRef.current) {
            logRef.current.scrollTop = logRef.current.scrollHeight;
        }
    };

    useEffect(() => {
        scrollToBottom();
    }, [gameState]);

    const initGame = async () => {
        stopAuto();
        try {
            const res = await fetch(`${API_BASE}/init`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ width, height, num_pits: pits })
            });
            const data = await res.json();
            setGameState(data.state);
            setStepCount(0);
        } catch (err) {
            console.error(err);
            alert("Failed to initialize backend.");
        }
    };

    const stepAgent = async () => {
        if (!gameState || gameState.agent.game_over) {
            stopAuto();
            return;
        }
        try {
            const res = await fetch(`${API_BASE}/move`, { method: 'POST' });
            const data = await res.json();
            setGameState(data);
            setStepCount(prev => prev + 1);
            if (data.agent.game_over) {
                stopAuto();
            }
        } catch (err) {
            console.error(err);
            stopAuto();
        }
    };

    const stopAuto = () => {
        setAutoRun(false);
        if (autoIntervalRef.current) {
            clearInterval(autoIntervalRef.current);
            autoIntervalRef.current = null;
        }
    };

    const toggleAuto = () => {
        if (autoRun) {
            stopAuto();
        } else {
            setAutoRun(true);
            autoIntervalRef.current = setInterval(() => {
                stepAgent();
            }, 800);
        }
    };

    const isGameOver = gameState?.agent?.game_over;
    const canMove = gameState && !isGameOver;

    return (
        <div className="app-container">
            <header className="header">
                <h1><span className="highlight">Nexus</span> Wumpus AI</h1>
                <p>Propositional Logic & Resolution Refutation Engine</p>
            </header>

            <div className="controls-panel glass">
                <div className="control-group">
                    <label>Grid Width:</label>
                    <input type="number" value={width} onChange={e => setWidth(parseInt(e.target.value))} min="3" max="10" />
                </div>
                <div className="control-group">
                    <label>Grid Height:</label>
                    <input type="number" value={height} onChange={e => setHeight(parseInt(e.target.value))} min="3" max="10" />
                </div>
                <div className="control-group">
                    <label>Pits:</label>
                    <input type="number" value={pits} onChange={e => setPits(parseInt(e.target.value))} min="1" max="20" />
                </div>
                <div className="control-buttons">
                    <button className="btn primary" onClick={initGame}>Initialize World</button>
                    <button className="btn secondary" onClick={stepAgent} disabled={!canMove || autoRun}>Agent Step</button>
                    <button className={`btn ${autoRun ? 'secondary' : 'auto'}`} onClick={toggleAuto} disabled={!canMove}>
                        {autoRun ? 'Stop Auto' : 'Auto Run'}
                    </button>
                </div>
            </div>

            <main className="main-content">
                <window.Grid world={gameState?.world} agent={gameState?.agent} />
                <window.Dashboard agent={gameState?.agent} stepCount={stepCount} logRef={logRef} />
            </main>
        </div>
    );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
