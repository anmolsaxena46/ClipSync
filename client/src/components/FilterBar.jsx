import { Laptop, Code2, Link2, FileText } from 'lucide-react';

const TABS = [
  { key: 'all', label: 'All Clips', icon: Laptop },
  { key: 'code', label: 'Code Snippets', icon: Code2 },
  { key: 'link', label: 'Web Links', icon: Link2 },
  { key: 'note', label: 'Notes', icon: FileText },
];

export default function FilterBar({ value, onChange, counts }) {
  return (
    <div className="divider flex items-center gap-2 overflow-x-auto border-b pb-1">
      {TABS.map(({ key, label, icon: Icon }) => {
        const active = value === key;
        return (
          <button key={key} onClick={() => onChange(key)}
            className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-medium transition-all ${
              active ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                     : 'text-slate-600 hover:bg-slate-200/50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200'}`}>
            <Icon className="h-4 w-4" /> {label}
            <span className={`ml-1 rounded-full px-2 py-0.5 text-xs ${active ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300' : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}>
              {counts ? counts[key] : '–'}
            </span>
          </button>
        );
      })}
    </div>
  );
}
