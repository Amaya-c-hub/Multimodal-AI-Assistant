import { Send } from 'lucide-react';

export default function InputBox({ 
    value, 
    onChange, 
    onSubmit, 
    onKeyDown, 
    disabled 
}) {
    return (
        <div className="flex-1 rounded-full flex items-center px-2 py-1 transition-all"
            style={{ background: 'rgba(255,255,255,0.8)', border: '1px solid rgba(0,0,0,0.1)', outline: 'none' }}
            onFocusCapture={e => e.currentTarget.style.boxShadow = '0 0 0 2px rgba(109,40,217,0.35)'}
            onBlurCapture={e => e.currentTarget.style.boxShadow = 'none'}
        >
            <input
                type="text"
                value={value}
                onChange={onChange}
                onKeyDown={onKeyDown}
                placeholder="Type a message..."
                className="flex-1 bg-transparent border-none focus:outline-none px-4 py-2"
                style={{ color: '#1e1b3a' }}
                disabled={disabled}
            />
            <button
                onClick={onSubmit}
                disabled={!value.trim() || disabled}
                className="p-2 rounded-full transition-all"
                style={value.trim() && !disabled
                    ? { background: 'rgb(109,40,217)', color: 'white' }
                    : { background: 'transparent', color: 'rgb(156,163,175)' }
                }
            >
                <Send size={18} />
            </button>
        </div>
    );
}
