import { useState, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Copy, Check, FileText } from 'lucide-react';

export default function ChatHistory({ messages, isProcessing, lastMessageRef, chatContainerRef }) {
    const [copiedIdx, setCopiedIdx] = useState(null);

    const handleCopy = (text, idx) => {
        navigator.clipboard.writeText(text).then(() => {
            setCopiedIdx(idx);
            setTimeout(() => setCopiedIdx(null), 2000);
        });
    };

    const handleScroll = () => {
        // Optional: track scroll position for future features
    };

    return (
        <div ref={chatContainerRef} onScroll={handleScroll} className="absolute top-24 bottom-48 left-0 right-0 overflow-y-scroll w-full p-4 space-y-6" style={{ WebkitOverflowScrolling: 'touch' }}>
            {/* Status Indicator */}
            {isProcessing && (
                <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-6 py-3 rounded-full flex items-center gap-3 animate-fade-in backdrop-blur-md shadow-md" style={{ background: 'rgba(255,255,255,0.8)', border: '1px solid rgba(0,0,0,0.1)', color: '#1e1b3a' }}>
                    <div className="flex gap-1">
                        <div className="w-2 h-2 rounded-full animate-bounce" style={{ background: 'rgb(109,40,217)' }}></div>
                        <div className="w-2 h-2 rounded-full animate-bounce delay-75" style={{ background: 'rgb(16,185,129)' }}></div>
                        <div className="w-2 h-2 rounded-full animate-bounce delay-150" style={{ background: 'rgb(236,72,153)' }}></div>
                    </div>
                    <span className="text-sm font-medium">Processing...</span>
                </div>
            )}

            {messages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-slide-up`}>
                    <div
                        className={`group relative max-w-[80%] md:max-w-[60%] p-5 rounded-3xl backdrop-blur-md border shadow-lg transition-all duration-300 ${msg.role === 'user' ? 'rounded-tr-sm' : 'rounded-tl-sm'
                            }`}
                        style={msg.role === 'user'
                            ? { background: 'rgba(109,40,217,0.12)', borderColor: 'rgba(109,40,217,0.30)', color: '#3b0764' }
                            : { background: 'rgba(255,255,255,0.75)', borderColor: 'rgba(0,0,0,0.08)', color: '#1e1b3a' }
                        }
                    >
                        {/* Image Attachment Display */}
                        {msg.images && msg.images.length > 0 && (
                            <div className={`mb-3 grid gap-2 ${msg.images.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                                {msg.images.map((img, i) => (
                                    <div key={i} className="rounded-lg overflow-hidden border border-white/10">
                                        <img src={img} alt={`Attached ${i}`} className="w-full h-32 object-cover" />
                                    </div>
                                ))}
                            </div>
                        )}

                        {msg.files && msg.files.length > 0 && (
                            <div className="mb-3 flex flex-wrap gap-2">
                                {msg.files.map((file, i) => (
                                    <div key={i} className="flex items-center gap-2 bg-white/10 px-3 py-2 rounded-lg text-sm">
                                        <FileText size={16} />
                                        <span className="truncate max-w-[150px]">{file.filename}</span>
                                    </div>
                                ))}
                            </div>
                        )}

                        {msg.role === 'user' ? (
                            <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                        ) : (
                            <div className="prose max-w-none prose-p:leading-relaxed">
                                <ReactMarkdown
                                    remarkPlugins={[remarkGfm]}
                                    components={{
                                        p: ({ node, ...props }) => <p className="mb-2 last:mb-0" style={{ color: '#1e1b3a' }} {...props} />,
                                        ul: ({ node, ...props }) => <ul className="list-disc list-inside mb-2 space-y-1" {...props} />,
                                        ol: ({ node, ...props }) => <ol className="list-decimal list-inside mb-2 space-y-1" {...props} />,
                                        li: ({ node, ...props }) => <li style={{ color: '#374151' }} {...props} />,
                                        h1: ({ node, ...props }) => <h1 className="text-xl font-bold mb-2 mt-4" style={{ color: '#581c87' }} {...props} />,
                                        h2: ({ node, ...props }) => <h2 className="text-lg font-bold mb-2 mt-3" style={{ color: '#581c87' }} {...props} />,
                                        h3: ({ node, ...props }) => <h3 className="text-md font-bold mb-1 mt-2" style={{ color: '#6d28d9' }} {...props} />,
                                        code: ({ node, inline, className, children, ...props }) => {
                                            return inline ? (
                                                <code className="px-1 py-0.5 rounded text-sm font-mono" style={{ background: 'rgba(109,40,217,0.10)', color: '#6d28d9' }} {...props}>
                                                    {children}
                                                </code>
                                            ) : (
                                                <div className="relative mt-2 mb-2">
                                                    <div className="absolute top-0 right-0 px-2 py-1 text-xs rounded-bl" style={{ background: 'rgba(0,0,0,0.06)', color: '#6b7280' }}>
                                                        Code
                                                    </div>
                                                    <code className="block p-4 rounded-lg text-sm font-mono overflow-x-auto" style={{ background: 'rgba(0,0,0,0.06)', color: '#1e1b3a' }} {...props}>
                                                        {children}
                                                    </code>
                                                </div>
                                            );
                                        },
                                        blockquote: ({ node, ...props }) => <blockquote className="pl-4 py-1 my-2 italic rounded-r" style={{ borderLeft: '4px solid rgba(109,40,217,0.5)', background: 'rgba(109,40,217,0.06)', color: '#6b7280' }} {...props} />,
                                        table: ({ node, ...props }) => <div className="overflow-x-auto mb-4 rounded-lg" style={{ border: '1px solid rgba(0,0,0,0.1)' }}><table className="min-w-full" style={{ borderCollapse: 'collapse' }} {...props} /></div>,
                                        thead: ({ node, ...props }) => <thead style={{ background: 'rgba(109,40,217,0.08)' }} {...props} />,
                                        th: ({ node, ...props }) => <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: '#581c87' }} {...props} />,
                                        td: ({ node, ...props }) => <td className="px-3 py-2 text-sm" style={{ color: '#374151', borderTop: '1px solid rgba(0,0,0,0.07)' }} {...props} />,
                                        a: ({ node, ...props }) => <a className="underline" style={{ color: '#7c3aed' }} target="_blank" rel="noopener noreferrer" {...props} />,
                                    }}
                                >
                                    {msg.content}
                                </ReactMarkdown>
                            </div>
                        )}

                        {/* Copy button for assistant messages */}
                        {msg.role === 'assistant' && (
                            <button
                                onClick={() => handleCopy(msg.content, idx)}
                                className="absolute -bottom-3 right-3 flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-medium transition-all duration-200 opacity-0 group-hover:opacity-100 hover:scale-105"
                                style={{
                                    background: copiedIdx === idx ? 'rgba(16,185,129,0.25)' : 'rgba(139,92,246,0.20)',
                                    color: copiedIdx === idx ? 'rgb(52,211,153)' : 'rgb(196,181,253)',
                                    border: `1px solid ${copiedIdx === idx ? 'rgba(16,185,129,0.4)' : 'rgba(139,92,246,0.3)'}`,
                                }}
                                title="Copy response"
                            >
                                {copiedIdx === idx
                                    ? <><Check size={10} /> Copied!</>
                                    : <><Copy size={10} /> Copy</>
                                }
                            </button>
                        )}
                    </div>
                </div>
            ))}

            {isProcessing && (
                <div className="flex justify-start">
                    <div className="p-4 rounded-3xl rounded-tl-sm flex gap-2 items-center h-14 w-24 justify-center" style={{ background: 'rgba(255,255,255,0.75)', border: '1px solid rgba(0,0,0,0.08)' }}>
                        <div className="w-2 h-2 rounded-full animate-bounce" style={{ background: 'rgb(139,92,246)' }}></div>
                        <div className="w-2 h-2 rounded-full animate-bounce delay-75" style={{ background: 'rgb(16,185,129)' }}></div>
                        <div className="w-2 h-2 rounded-full animate-bounce delay-150" style={{ background: 'rgb(236,72,153)' }}></div>
                    </div>
                </div>
            )}
            <div ref={lastMessageRef} />
        </div>
    );
}
