import React from 'react';
import { GameContextType } from '../types';
import { Shield, Heart, Map, Backpack, User as UserIcon } from 'lucide-react';

interface SidebarProps {
  context: GameContextType;
  user: { username: string } | null;
  onSave: () => void;
  onLogout: () => void;
  onLogin: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ context, user, onSave, onLogout, onLogin }) => {
  return (
    <aside className="w-full md:w-80 bg-slate-900 border-r border-slate-800 flex flex-col h-full overflow-hidden">
      {/* Header / User */}
      <div className="p-6 border-b border-slate-800 bg-slate-950">
        <h2 className="fantasy-font text-2xl text-amber-500 mb-2">Aethelgard</h2>
        <div className="flex items-center gap-3 text-sm text-slate-400">
          <div className="p-2 bg-slate-800 rounded-full">
            <UserIcon size={16} />
          </div>
          <div className="flex-1">
             {user ? <span className="text-white font-bold">{user.username}</span> : <span>Guest</span>}
          </div>
        </div>
        <div className="mt-4 flex gap-2">
            {user ? (
                <>
                <button onClick={onSave} className="text-xs bg-emerald-900 text-emerald-200 px-2 py-1 rounded border border-emerald-800 hover:bg-emerald-800">Save Run</button>
                <button onClick={onLogout} className="text-xs bg-slate-800 text-slate-300 px-2 py-1 rounded border border-slate-700 hover:bg-slate-700">Logout</button>
                </>
            ) : (
                <button onClick={onLogin} className="text-xs w-full bg-amber-900 text-amber-200 px-2 py-1 rounded border border-amber-800 hover:bg-amber-800">Login to Save</button>
            )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-8">
        
        {/* Vitals */}
        <section>
          <h3 className="text-slate-500 uppercase text-xs font-bold tracking-wider mb-4 flex items-center gap-2">
            <Heart size={14} /> Vitals
          </h3>
          <div className="bg-slate-950 p-4 rounded-lg border border-slate-800">
            <div className="flex justify-between mb-2 text-sm">
                <span>Health</span>
                <span className={`${context.hp < context.maxHp * 0.3 ? 'text-red-500' : 'text-emerald-400'}`}>
                    {context.hp} / {context.maxHp}
                </span>
            </div>
            <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div 
                    className="bg-red-600 h-full transition-all duration-500" 
                    style={{ width: `${(context.hp / context.maxHp) * 100}%`}}
                />
            </div>
          </div>
        </section>

        {/* Quest */}
        <section>
          <h3 className="text-slate-500 uppercase text-xs font-bold tracking-wider mb-4 flex items-center gap-2">
            <Map size={14} /> Current Quest
          </h3>
          <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700 text-amber-100/90 text-sm leading-relaxed italic">
            "{context.currentQuest}"
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center gap-1">
             <Shield size={10} /> Location: {context.location}
          </div>
        </section>

        {/* Inventory */}
        <section>
            <h3 className="text-slate-500 uppercase text-xs font-bold tracking-wider mb-4 flex items-center gap-2">
                <Backpack size={14} /> Inventory
            </h3>
            {context.inventory.length === 0 ? (
                <p className="text-slate-600 text-sm italic">Your satchel is empty.</p>
            ) : (
                <ul className="space-y-2">
                    {context.inventory.map((item, idx) => (
                        <li key={idx} className="bg-slate-950 p-3 rounded border border-slate-800 flex flex-col gap-1">
                            <span className="text-slate-200 text-sm font-semibold">{item.name}</span>
                            <span className="text-slate-500 text-xs">{item.description}</span>
                        </li>
                    ))}
                </ul>
            )}
        </section>
      </div>

       {/* Settings Footer */}
       <div className="p-4 border-t border-slate-800 bg-slate-950">
         <label className="text-xs text-slate-500 block mb-2">Image Quality</label>
         <div className="flex gap-1 bg-slate-900 p-1 rounded-lg">
           {(['1K', '2K', '4K'] as const).map((size) => (
             <button
               key={size}
               onClick={() => context.setImageSize(size)}
               className={`flex-1 text-xs py-1 rounded ${context.imageSize === size ? 'bg-amber-900 text-white' : 'text-slate-500 hover:text-slate-300'}`}
             >
               {size}
             </button>
           ))}
         </div>
       </div>
    </aside>
  );
};
