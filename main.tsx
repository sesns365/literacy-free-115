import {createRoot} from 'react-dom/client'
import {BookOpen} from 'lucide-react'
import './app/globals.css'
import './app/ui-polish.css'
import './app/student-entry.css'
import './app/student-history.css'
import FreePractice from './app/free-practice'
createRoot(document.getElementById('root')!).render(<div className="app-shell student-shell"><header className="topbar"><div className="brand"><span className="brand-icon"><BookOpen size={25}/></span><span>識字語詞<span className="brand-sub">研究所</span></span></div></header><main><FreePractice/></main></div>)
