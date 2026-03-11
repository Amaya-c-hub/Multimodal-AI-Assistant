import { useRef, useState } from 'react';
import { Play, Pause, Trash2, Send } from 'lucide-react';

export default function AudioRecorder({ recordedAudio, recordingDuration, onSend, onDelete }) {
    const audioPreviewRef = useRef(null);
    const [isPlayingPreview, setIsPlayingPreview] = useState(false);

    if (!recordedAudio) return null;

    const toggleAudioPreview = () => {
        if (audioPreviewRef.current) {
            if (isPlayingPreview) {
                audioPreviewRef.current.pause();
                setIsPlayingPreview(false);
            } else {
                audioPreviewRef.current.play();
                setIsPlayingPreview(true);
            }
        }
    };

    const formatDuration = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl backdrop-blur-md animate-fade-in shadow-sm" style={{ background: 'rgba(255,255,255,0.8)', border: '1px solid rgba(0,0,0,0.1)' }}>
            <button
                onClick={toggleAudioPreview}
                className="p-2 rounded-full transition-all active:scale-95"
                style={{ background: 'rgb(109,40,217)' }}
                title={isPlayingPreview ? "Pause" : "Play"}
            >
                {isPlayingPreview ? <Pause size={16} className="text-white" /> : <Play size={16} className="text-white" />}
            </button>
            <div className="flex-1">
                <div className="text-sm font-medium" style={{ color: '#374151' }}>Recorded Audio</div>
                <div className="text-xs" style={{ color: '#9ca3af' }}>{formatDuration(recordingDuration)}</div>
            </div>
            <audio
                ref={audioPreviewRef}
                src={recordedAudio ? URL.createObjectURL(recordedAudio) : ''}
                onEnded={() => setIsPlayingPreview(false)}
                className="hidden"
            />
            <button
                onClick={onDelete}
                className="p-2 rounded-full transition-all active:scale-95"
                style={{ background: 'rgba(239,68,68,0.12)' }}
                title="Delete Recording"
            >
                <Trash2 size={16} style={{ color: '#ef4444' }} />
            </button>
            <button
                onClick={onSend}
                className="p-2 rounded-full transition-all active:scale-95"
                style={{ background: 'rgb(16,185,129)' }}
                title="Send Recording"
            >
                <Send size={16} className="text-white" />
            </button>
        </div>
    );
}
