import { Eraser } from 'lucide-react';
import { useRef, useState } from 'react';
import SignatureCanvasModule from 'react-signature-canvas';

const SignatureCanvas = SignatureCanvasModule.default || SignatureCanvasModule;

export function SignaturePad({ onChange, existingUrl = null }) {
  const sigRef = useRef(null);
  const [hasDrawn, setHasDrawn] = useState(false);

  function handleEnd() {
    if (!sigRef.current || sigRef.current.isEmpty()) return;
    setHasDrawn(true);
    const canvas = sigRef.current.getCanvas();
    canvas.toBlob((blob) => {
      if (blob) onChange(blob);
    }, 'image/png');
  }

  function handleClear() {
    sigRef.current?.clear();
    setHasDrawn(false);
    onChange(null);
  }

  return (
    <div>
      {existingUrl && !hasDrawn && (
        <div style={{ marginBottom: '0.6rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
            Current saved signature (draw below only if replacing):
          </div>
          <img src={existingUrl} alt="Saved farmer signature" className="sig-preview" />
        </div>
      )}

      <div className="sig-box" style={{ maxWidth: '480px' }}>
        <SignatureCanvas
          ref={sigRef}
          penColor="#0f1f17"
          onEnd={handleEnd}
          canvasProps={{
            width: 480,
            height: 160,
            style: { width: '100%', height: 'auto', aspectRatio: '3 / 1', display: 'block' },
          }}
        />
      </div>

      <div className="actions-row" style={{ marginTop: '0.45rem', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          {hasDrawn ? 'Signature captured' : 'Sign inside the box using mouse or touch'}
        </span>
        <button type="button" onClick={handleClear} className="btn btn-secondary btn-sm">
          <Eraser size={14} /> Clear Signature
        </button>
      </div>
    </div>
  );
}
