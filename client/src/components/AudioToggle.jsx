export default function AudioToggle({ audioReplyEnabled, onToggle }) {
    return (
        <button
            onClick={onToggle}
            className="px-4 py-2 rounded-full pointer-events-auto transition-all flex items-center gap-2 text-sm backdrop-blur-md"
            style={{
                background: audioReplyEnabled ? 'rgba(109,40,217,0.15)' : 'rgba(255,255,255,0.6)',
                border: `1px solid ${audioReplyEnabled ? 'rgba(109,40,217,0.5)' : 'rgba(0,0,0,0.12)'}`,
                color: audioReplyEnabled ? 'rgb(88,28,135)' : '#4b5563'
            }}
            title="Toggle audio replies"
        >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                {audioReplyEnabled ? (
                    <path d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" />
                ) : (
                    <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.984 5.984 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.983 3.983 0 00-1.172-2.828 1 1 0 010-1.415z" clipRule="evenodd" />
                )}
            </svg>
            <span>{audioReplyEnabled ? 'Audio ON' : 'Audio OFF'}</span>
        </button>
    );
}
