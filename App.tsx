import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatBot } from './components/ChatBot';
import { Button } from './components/Button';
import { GameContextType, GameState, User, SavedGame, StoryResponse, InventoryItem } from './types';
import { INITIAL_CONTEXT, PLACEHOLDER_IMG } from './constants';
import { generateStoryStep, generateSceneImage } from './services/geminiService';
import { Sword, Skull, Save, RotateCcw } from 'lucide-react';

const App: React.FC = () => {
  // --- State ---
  const [user, setUser] = useState<User | null>(null);
  const [gameState, setGameState] = useState<GameState>(GameState.IDLE);
  const [context, setContext] = useState<GameContextType>(INITIAL_CONTEXT);
  const [currentNarrative, setCurrentNarrative] = useState<string>("Welcome to the Chronicles. Your journey begins...");
  const [choices, setChoices] = useState<string[]>(["Begin the Adventure"]);
  const [imageUrl, setImageUrl] = useState<string>(PLACEHOLDER_IMG);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [authView, setAuthView] = useState<'login' | 'register' | null>(null);
  const [authInput, setAuthInput] = useState('');

  // --- Helpers ---
  
  const handleStart = async () => {
    // Check key for pro features first
    const aiStudio = (window as any).aistudio;
    if (aiStudio) {
        try {
            const hasKey = await aiStudio.hasSelectedApiKey();
            if (!hasKey) {
                await aiStudio.openSelectKey();
            }
        } catch (e) {
            console.warn("API Key selection skipped or failed", e);
        }
    }

    setGameState(GameState.PLAYING);
    await processTurn("Begin the story in a dark, mysterious forest.");
  };

  const processTurn = useCallback(async (choice: string) => {
    setIsLoading(true);
    
    // 1. Generate Text Logic
    const storyData: StoryResponse = await generateStoryStep(choice, context, currentNarrative);

    // 2. Update Game Context based on AI response
    setContext(prev => {
      let newHp = prev.hp + (storyData.hpChange || 0);
      if (newHp > prev.maxHp) newHp = prev.maxHp;
      if (newHp < 0) newHp = 0;

      const newInv = [...prev.inventory];
      // Handle Adds
      if (storyData.inventoryUpdate?.add) {
         storyData.inventoryUpdate.add.forEach(item => newInv.push(item));
      }
      // Handle Removes (simple name matching)
      if (storyData.inventoryUpdate?.remove) {
         storyData.inventoryUpdate.remove.forEach(name => {
            const idx = newInv.findIndex(i => i.name.toLowerCase() === name.toLowerCase());
            if (idx > -1) newInv.splice(idx, 1);
         });
      }

      return {
        ...prev,
        hp: newHp,
        inventory: newInv,
        currentQuest: storyData.questUpdate || prev.currentQuest,
        location: storyData.locationUpdate || prev.location,
        history: [...prev.history, choice, storyData.narrative],
        turnCount: prev.turnCount + 1
      };
    });

    // 3. Update UI State
    setCurrentNarrative(storyData.narrative);
    setChoices(storyData.choices);
    
    if (storyData.isCombat) setGameState(GameState.COMBAT);
    else if (storyData.isGameOver) setGameState(GameState.GAME_OVER);
    else setGameState(GameState.PLAYING);

    // 4. Generate Image (Parallel or after text)
    // Generating after text so we have the specific scene description
    const img = await generateSceneImage(storyData.narrative.slice(0, 300), context.imageSize); // use first 300 chars for prompt
    if (img) setImageUrl(img);

    setIsLoading(false);
  }, [context, currentNarrative]);

  const handleAction = (choice: string) => {
    processTurn(choice);
  };

  const resetGame = () => {
    setContext(INITIAL_CONTEXT);
    setGameState(GameState.IDLE);
    setCurrentNarrative("Welcome to the Chronicles. Your journey begins...");
    setChoices(["Begin the Adventure"]);
    setImageUrl(PLACEHOLDER_IMG);
  };

  // --- Auth Simulation (LocalStorage) ---
  const handleAuth = (type: 'login' | 'register') => {
      if(!authInput) return;
      
      const storedUsers = JSON.parse(localStorage.getItem('rpg_users') || '{}');
      
      if (type === 'register') {
          if (storedUsers[authInput]) {
              alert("User exists");
              return;
          }
          const newUser: User = { username: authInput, saves: [] };
          storedUsers[authInput] = newUser;
          localStorage.setItem('rpg_users', JSON.stringify(storedUsers));
          setUser(newUser);
      } else {
          if (storedUsers[authInput]) {
              setUser(storedUsers[authInput]);
          } else {
              alert("User not found");
              return;
          }
      }
      setAuthView(null);
      setAuthInput('');
  };

  const saveGame = () => {
      if (!user) {
          setAuthView('login');
          return;
      }
      const save: SavedGame = {
          id: Date.now().toString(),
          date: new Date().toLocaleDateString(),
          summary: `${context.location} - Level ${context.turnCount}`,
          context: context
      };
      
      const updatedUser = { ...user, saves: [...user.saves, save] };
      setUser(updatedUser);
      
      // Update LocalStorage
      const storedUsers = JSON.parse(localStorage.getItem('rpg_users') || '{}');
      storedUsers[user.username] = updatedUser;
      localStorage.setItem('rpg_users', JSON.stringify(storedUsers));
      
      alert("Game Saved!");
  };

  // --- Renders ---

  if (authView) {
      return (
          <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
              <div className="bg-slate-900 p-8 rounded-xl border border-slate-800 max-w-md w-full shadow-2xl">
                  <h2 className="text-2xl font-bold text-amber-500 mb-6 fantasy-font text-center">
                      {authView === 'login' ? 'Resume Journey' : 'New Soul'}
                  </h2>
                  <input 
                    className="w-full bg-slate-950 border border-slate-700 p-3 rounded text-white mb-4 focus:border-amber-500 outline-none"
                    placeholder="Username"
                    value={authInput}
                    onChange={(e) => setAuthInput(e.target.value)}
                  />
                  <div className="flex gap-4">
                      <Button onClick={() => handleAuth(authView)} className="flex-1">
                          {authView === 'login' ? 'Login' : 'Register'}
                      </Button>
                      <Button variant="ghost" onClick={() => setAuthView(null)}>Cancel</Button>
                  </div>
              </div>
          </div>
      );
  }

  return (
    <div className="flex flex-col md:flex-row h-screen overflow-hidden bg-slate-950 text-slate-200">
      {/* Sidebar */}
      <Sidebar 
        context={context} 
        user={user} 
        onSave={saveGame}
        onLogin={() => setAuthView('login')}
        onLogout={() => setUser(null)}
      />

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full relative">
        {/* Image Area */}
        <div className="h-[40vh] md:h-[50vh] w-full bg-black relative overflow-hidden group">
          <img 
            src={imageUrl} 
            alt="Scene" 
            className={`w-full h-full object-cover transition-opacity duration-1000 ${isLoading ? 'opacity-50 blur-sm' : 'opacity-100 blur-0'}`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 to-transparent pointer-events-none" />
          
          {/* Combat Overlay */}
          {gameState === GameState.COMBAT && (
             <div className="absolute inset-0 flex items-center justify-center bg-red-900/20 animate-pulse pointer-events-none">
                <div className="bg-black/80 p-6 rounded-lg border-2 border-red-600 text-red-500 transform rotate-[-5deg]">
                    <h2 className="text-4xl font-black fantasy-font uppercase flex items-center gap-4">
                        <Sword size={40} /> Combat Engaged <Sword size={40} />
                    </h2>
                </div>
             </div>
          )}
        </div>

        {/* Narrative Area */}
        <div className="flex-1 overflow-y-auto p-6 md:p-12 max-w-4xl mx-auto w-full pb-32 scroll-smooth">
            {gameState === GameState.IDLE ? (
                 <div className="text-center mt-10">
                    <h1 className="text-4xl md:text-6xl text-amber-500 fantasy-font mb-6 drop-shadow-lg">Chronicles of Aethelgard</h1>
                    <p className="text-lg text-slate-400 mb-8 max-w-lg mx-auto">
                        Your choices shape the world. No two paths are alike.
                    </p>
                    <div className="flex flex-col items-center gap-4">
                         <Button onClick={handleStart} className="px-8 py-4 text-lg">Enter the Realm</Button>
                         <p className="text-xs text-slate-600">Powered by Google Gemini 2.5 Flash & 3 Pro</p>
                    </div>
                 </div>
            ) : gameState === GameState.GAME_OVER ? (
                <div className="text-center mt-10 animate-fade-in">
                    <Skull size={64} className="mx-auto text-red-600 mb-4" />
                    <h2 className="text-4xl text-red-500 fantasy-font mb-4">Fate Has Fallen</h2>
                    <p className="text-xl text-slate-300 italic mb-8">"{currentNarrative}"</p>
                    <Button onClick={resetGame} variant="secondary">
                        <RotateCcw size={18} /> Reincarnate
                    </Button>
                </div>
            ) : (
                <div className="animate-fade-in">
                    <p className="text-lg md:text-xl leading-relaxed text-slate-200 mb-8 font-serif">
                        {currentNarrative}
                    </p>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8">
                        {choices.map((choice, idx) => (
                            <Button 
                                key={idx} 
                                onClick={() => handleAction(choice)}
                                disabled={isLoading}
                                className="h-auto py-4 text-left justify-start whitespace-normal border-slate-700 bg-slate-800 hover:bg-slate-700 hover:border-amber-500/50"
                            >
                                <span className="mr-2 text-amber-500 font-bold">{idx + 1}.</span>
                                {choice}
                            </Button>
                        ))}
                    </div>
                    {isLoading && <div className="mt-4 text-center text-amber-500 text-sm animate-pulse">The loom of fate is weaving...</div>}
                </div>
            )}
        </div>

        {/* Chat Bot Layer */}
        {gameState !== GameState.IDLE && <ChatBot context={context} />}
      </main>
    </div>
  );
};

export default App;