import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { ToastContainer } from '../components/ui/Toast';
import Modal from '../components/ui/Modal';

const UIContext = createContext();

export const useUI = () => {
  const context = useContext(UIContext);
  if (!context) {
    throw new Error('useUI must be used within a UIProvider');
  }
  return context;
};

export const UIProvider = ({ children }) => {
  // Toast State
  const [toasts, setToasts] = useState([]);
  
  // Modal State
  const [modal, setModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    type: 'info',
    confirmText: '确定',
    cancelText: '取消',
    showCancel: false,
    onConfirm: () => {},
    onCancel: () => {},
  });

  // Refs to hold resolve functions for promises
  const resolveRef = useRef(null);

  // --- Toast Logic ---
  const addToast = useCallback((message, type = 'info', duration = 3000) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type, duration }]);
    return id;
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = {
    success: (msg, duration) => addToast(msg, 'success', duration),
    error: (msg, duration) => addToast(msg, 'error', duration),
    info: (msg, duration) => addToast(msg, 'info', duration),
    warning: (msg, duration) => addToast(msg, 'warning', duration),
  };

  // --- Modal Logic ---
  const closeModal = useCallback(() => {
    setModal((prev) => ({ ...prev, isOpen: false }));
    if (resolveRef.current) {
        resolveRef.current(false); // Default to false/void if closed via other means (though buttons handle their own resolve)
        resolveRef.current = null;
    }
  }, []);

  const showAlert = useCallback((message, title = '提示', type = 'info', confirmText = '确定') => {
    return new Promise((resolve) => {
      resolveRef.current = resolve;
      setModal({
        isOpen: true,
        title,
        message,
        type,
        confirmText,
        showCancel: false,
        onConfirm: () => {
          setModal(prev => ({ ...prev, isOpen: false }));
          resolve(true);
          resolveRef.current = null;
        },
        onCancel: () => { // Even alert might be closed by X button
          setModal(prev => ({ ...prev, isOpen: false }));
          resolve(true);
          resolveRef.current = null;
        }
      });
    });
  }, []);

  const showConfirm = useCallback((message, title = '确认', type = 'warning', confirmText = '确定', cancelText = '取消') => {
    return new Promise((resolve) => {
      resolveRef.current = resolve;
      setModal({
        isOpen: true,
        title,
        message,
        type,
        confirmText,
        cancelText,
        showCancel: true,
        onConfirm: () => {
          setModal(prev => ({ ...prev, isOpen: false }));
          resolve(true);
          resolveRef.current = null;
        },
        onCancel: () => {
          setModal(prev => ({ ...prev, isOpen: false }));
          resolve(false);
          resolveRef.current = null;
        }
      });
    });
  }, []);

  return (
    <UIContext.Provider value={{ toast, showAlert, showConfirm }}>
      {children}
      
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      
      <Modal
        isOpen={modal.isOpen}
        title={modal.title}
        message={modal.message}
        type={modal.type}
        confirmText={modal.confirmText}
        cancelText={modal.cancelText}
        showCancel={modal.showCancel}
        onConfirm={modal.onConfirm}
        onCancel={modal.onCancel}
      />
    </UIContext.Provider>
  );
};
