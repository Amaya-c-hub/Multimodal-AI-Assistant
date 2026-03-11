import { useRef } from 'react';
import { Monitor, ImageIcon, Paperclip, X, FileText } from 'lucide-react';

export default function FileUploadPanel({ 
    imagePreviews, 
    uploadedFiles, 
    onImageUpload, 
    onFileUpload, 
    onScreenCapture,
    onRemoveImage,
    onRemoveFile 
}) {
    const fileInputRef = useRef(null);
    const docInputRef = useRef(null);

    return (
        <>
            {/* Attachment Previews */}
            {(imagePreviews.length > 0 || uploadedFiles.length > 0) && (
                <div className="w-full flex flex-col gap-2 animate-fade-in">
                    {/* Image Gallery */}
                    {imagePreviews.length > 0 && (
                        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                            {imagePreviews.map((preview, idx) => (
                                <div key={idx} className="relative w-20 h-20 shrink-0 rounded-xl overflow-hidden border border-gray-600 group">
                                    <img src={preview} className="w-full h-full object-cover" />
                                    <button
                                        onClick={() => onRemoveImage(idx)}
                                        className="absolute top-1 right-1 bg-black/50 p-1 rounded-full text-white hover:bg-red-500 transition-colors"
                                    >
                                        <X size={12} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* File List */}
                    {uploadedFiles.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                            {uploadedFiles.map((file, idx) => (
                                <div key={idx} className="flex items-center gap-2 px-3 py-2 rounded-xl" style={{ background: 'rgba(255,255,255,0.8)', border: '1px solid rgba(0,0,0,0.1)' }}>
                                    <FileText size={16} style={{ color: 'rgb(109,40,217)' }} />
                                    <span className="text-sm truncate max-w-[200px]" style={{ color: '#374151' }}>{file.filename}</span>
                                    <button
                                        onClick={() => onRemoveFile(idx)}
                                        className="p-1 rounded-full transition-colors" style={{ color: '#9ca3af' }}
                                        onMouseEnter={e => e.currentTarget.style.color = '#ef4444'}
                                        onMouseLeave={e => e.currentTarget.style.color = '#9ca3af'}
                                    >
                                        <X size={14} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                multiple
                className="hidden"
                onChange={onImageUpload}
            />

            <input
                type="file"
                ref={docInputRef}
                accept=".pdf,.doc,.docx"
                multiple
                className="hidden"
                onChange={onFileUpload}
            />

            {/* File Buttons */}
            <div className="flex gap-2 shrink-0">
                <button
                    onClick={() => docInputRef.current?.click()}
                    className="p-3 rounded-full transition-all active:scale-95"
                    style={{ background: 'rgba(255,255,255,0.7)', border: '1px solid rgba(0,0,0,0.1)', color: '#6b7280' }}
                    title="Upload Document (PDF/DOC)"
                >
                    <Paperclip size={20} />
                </button>

                <button
                    onClick={() => fileInputRef.current?.click()}
                    className="p-3 rounded-full transition-all active:scale-95"
                    style={{ background: 'rgba(255,255,255,0.7)', border: '1px solid rgba(0,0,0,0.1)', color: '#6b7280' }}
                    title="Upload Image"
                >
                    <ImageIcon size={20} />
                </button>

                <button
                    onClick={onScreenCapture}
                    className="p-3 rounded-full transition-all active:scale-95"
                    style={{ background: 'rgba(255,255,255,0.7)', border: '1px solid rgba(0,0,0,0.1)', color: '#6b7280' }}
                    title="Share Screen"
                >
                    <Monitor size={20} />
                </button>
            </div>
        </>
    );
}
