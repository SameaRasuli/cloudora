import {
  createContext,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import {
  AlertCircle,
  CheckCircle2,
  Info,
  AlertTriangle,
  X,
} from 'lucide-react';

import './DialogContext.css';

type DialogVariant = 'info' | 'success' | 'error' | 'warning' | 'danger';

type DialogOption = {
  label: string;
  value: string;
};

type DialogBase = {
  title: string;
  message: string;
  variant?: DialogVariant;
  confirmText?: string;
  cancelText?: string;
};

type AlertDialog = DialogBase & {
  type: 'alert';
};

type ConfirmDialog = DialogBase & {
  type: 'confirm';
};

type PromptDialog = DialogBase & {
  type: 'prompt';
  placeholder?: string;
  defaultValue?: string;
};

type SelectDialog = DialogBase & {
  type: 'select';
  options: DialogOption[];
  placeholder?: string;
};

type DialogRequest =
  | AlertDialog
  | ConfirmDialog
  | PromptDialog
  | SelectDialog;

type DialogResult = void | boolean | string | null;

type DialogContextType = {
  showAlert: (options: Omit<AlertDialog, 'type'>) => Promise<void>;
  showConfirm: (options: Omit<ConfirmDialog, 'type'>) => Promise<boolean>;
  showPrompt: (options: Omit<PromptDialog, 'type'>) => Promise<string | null>;
  showSelect: (options: Omit<SelectDialog, 'type'>) => Promise<string | null>;
};

const DialogContext = createContext<DialogContextType | null>(null);

export function DialogProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<DialogRequest | null>(null);
  const [inputValue, setInputValue] = useState('');
  const [selectedValue, setSelectedValue] = useState('');
  const [inputError, setInputError] = useState('');

  const resolver = useRef<((result: DialogResult) => void) | null>(null);

  const openDialog = (request: DialogRequest): Promise<DialogResult> => {
    setDialog(request);
    setInputError('');

    if (request.type === 'prompt') {
      setInputValue(request.defaultValue || '');
    }

    if (request.type === 'select') {
      setSelectedValue(request.options[0]?.value || '');
    }

    return new Promise((resolve) => {
      resolver.current = resolve;
    });
  };

  const closeDialog = (result: DialogResult) => {
    resolver.current?.(result);
    resolver.current = null;
    setDialog(null);
    setInputValue('');
    setSelectedValue('');
    setInputError('');
  };

  const showAlert = async (
    options: Omit<AlertDialog, 'type'>
  ): Promise<void> => {
    await openDialog({ ...options, type: 'alert' });
  };

  const showConfirm = async (
    options: Omit<ConfirmDialog, 'type'>
  ): Promise<boolean> => {
    const result = await openDialog({ ...options, type: 'confirm' });
    return result === true;
  };

  const showPrompt = async (
    options: Omit<PromptDialog, 'type'>
  ): Promise<string | null> => {
    const result = await openDialog({ ...options, type: 'prompt' });
    return typeof result === 'string' ? result : null;
  };

  const showSelect = async (
    options: Omit<SelectDialog, 'type'>
  ): Promise<string | null> => {
    const result = await openDialog({ ...options, type: 'select' });
    return typeof result === 'string' ? result : null;
  };

  const handleSubmit = () => {
    if (!dialog) return;

    if (dialog.type === 'prompt') {
      if (!inputValue.trim()) {
        setInputError('This field cannot be empty.');
        return;
      }

      closeDialog(inputValue.trim());
      return;
    }

    if (dialog.type === 'select') {
      if (!selectedValue) {
        closeDialog(null);
        return;
      }

      closeDialog(selectedValue);
      return;
    }

    closeDialog(true);
  };

  const getDialogIcon = () => {
    if (!dialog) return Info;

    switch (dialog.variant) {
      case 'success':
        return CheckCircle2;
      case 'error':
      case 'danger':
        return AlertCircle;
      case 'warning':
        return AlertTriangle;
      default:
        return Info;
    }
  };

  const DialogIcon = getDialogIcon();

  return (
    <DialogContext.Provider
      value={{
        showAlert,
        showConfirm,
        showPrompt,
        showSelect,
      }}
    >
      {children}

      {dialog && (
        <div
          className="cloudora-dialog-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              if (dialog.type === 'alert') {
                closeDialog(undefined);
              } else {
                closeDialog(
                  dialog.type === 'confirm' ? false : null
                );
              }
            }
          }}
        >
          <div
            className={`cloudora-dialog cloudora-dialog-${dialog.variant || 'info'}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cloudora-dialog-title"
          >
            <button
              type="button"
              className="cloudora-dialog-close"
              onClick={() =>
                closeDialog(
                  dialog.type === 'alert'
                    ? undefined
                    : dialog.type === 'confirm'
                      ? false
                      : null
                )
              }
              aria-label="Close dialog"
            >
              <X size={18} />
            </button>

            <div className="cloudora-dialog-icon">
              <DialogIcon size={25} />
            </div>

            <h2 id="cloudora-dialog-title">{dialog.title}</h2>

            <p className="cloudora-dialog-message">
              {dialog.message}
            </p>

            {dialog.type === 'prompt' && (
              <div className="cloudora-dialog-field">
                <input
                  type="text"
                  autoFocus
                  placeholder={dialog.placeholder || 'Enter a value...'}
                  value={inputValue}
                  onChange={(event) => {
                    setInputValue(event.target.value);
                    setInputError('');
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') handleSubmit();
                  }}
                />

                {inputError && (
                  <span className="cloudora-dialog-input-error">
                    {inputError}
                  </span>
                )}
              </div>
            )}

            {dialog.type === 'select' && (
              <div className="cloudora-dialog-field">
                <select
                  autoFocus
                  value={selectedValue}
                  onChange={(event) => setSelectedValue(event.target.value)}
                >
                  {dialog.placeholder && (
                    <option value="" disabled>
                      {dialog.placeholder}
                    </option>
                  )}

                  {dialog.options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="cloudora-dialog-actions">
              {dialog.type !== 'alert' && (
                <button
                  type="button"
                  className="cloudora-dialog-cancel"
                  onClick={() =>
                    closeDialog(
                      dialog.type === 'confirm' ? false : null
                    )
                  }
                >
                  {dialog.cancelText || 'Cancel'}
                </button>
              )}

              <button
                type="button"
                className={`cloudora-dialog-confirm ${
                  dialog.variant === 'danger' || dialog.variant === 'error'
                    ? 'is-danger'
                    : ''
                }`}
                onClick={() =>
                  dialog.type === 'alert'
                    ? closeDialog(undefined)
                    : handleSubmit()
                }
              >
                {dialog.confirmText ||
                  (dialog.type === 'alert' ? 'Got it' : 'Continue')}
              </button>
            </div>
          </div>
        </div>
      )}
    </DialogContext.Provider>
  );
}

export function useDialog() {
  const context = useContext(DialogContext);

  if (!context) {
    throw new Error('useDialog must be used inside DialogProvider.');
  }

  return context;
}