// web/src/components/layout/ToastContainer.tsx
import { useToast } from '../../hooks/useToast';
import Toast from '../ui/Toast';

export default function ToastContainer() {
  const { toasts, removeToast } = useToast();

  // Store toast context globally
  if ((window as any).__toastContext === undefined) {
    (window as any).__toastContext = { toasts, removeToast, showToast: (msg: string, type: any) => {} };
  }

  return (
    <div className="fixed bottom-0 right-0 p-4 space-y-2 z-50">
      {toasts.map(toast => (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          onClose={() => removeToast(toast.id)}
        />
      ))}
    </div>
  );
}