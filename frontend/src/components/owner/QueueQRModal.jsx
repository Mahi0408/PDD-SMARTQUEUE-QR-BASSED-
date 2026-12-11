import React, { useState, useRef, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X, Copy, Check, Move } from 'lucide-react';

const QueueQRModal = ({ queueId, queueName, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  
  const modalRef = useRef(null);

  // Use dynamic origin to support network testing on mobile
  const joinLink = `${window.location.origin}/join-queue?queueId=${queueId}`;

  // Center the modal initially
  useEffect(() => {
    if (modalRef.current) {
      const rect = modalRef.current.getBoundingClientRect();
      setPosition({
        x: (window.innerWidth - rect.width) / 2,
        y: (window.innerHeight - rect.height) / 2
      });
    }
  }, []);

  const handlePointerDown = (e) => {
    // Only drag from the header area
    if (e.target.closest('.drag-handle')) {
      setIsDragging(true);
      setDragOffset({
        x: e.clientX - position.x,
        y: e.clientY - position.y
      });
      // Prevent text selection while dragging
      e.preventDefault();
    }
  };

  useEffect(() => {
    if (!isDragging) return undefined;

    const handleMove = (e) => {
      setPosition({
        x: e.clientX - dragOffset.x,
        y: e.clientY - dragOffset.y
      });
    };

    const handleUp = () => {
      setIsDragging(false);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [isDragging, dragOffset]);

  const copyLink = () => {
    navigator.clipboard.writeText(joinLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      {/* Backdrop (invisible but captures clicks outside) */}
      <div className="fixed inset-0 z-[100]" onClick={onClose} />
      
      {/* Draggable Modal */}
      <div 
        ref={modalRef}
        className={`fixed z-[101] bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 w-full max-w-sm overflow-hidden ${isDragging ? 'opacity-90 scale-95' : 'transition-transform duration-200'}`}
        style={{ 
          left: `${position.x}px`, 
          top: `${position.y}px`,
          touchAction: 'none' // Prevent scrolling on touch devices while dragging
        }}
      >
        {/* Header - Drag Handle */}
        <div 
          className="drag-handle bg-gray-100 dark:bg-gray-900 p-4 flex justify-between items-center cursor-move select-none border-b border-gray-200 dark:border-gray-700"
          onPointerDown={handlePointerDown}
        >
          <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
            <Move size={18} />
            <h3 className="font-bold truncate max-w-[200px]">{queueName}</h3>
          </div>
          <button 
            onClick={(e) => { e.stopPropagation(); onClose(); }}
            className="p-1 hover:bg-gray-200 dark:hover:bg-gray-800 rounded-full text-gray-500 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-8 flex flex-col items-center">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 text-center">
            Scan to join this queue remotely.
          </p>
          
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-6">
            <QRCodeSVG 
              value={joinLink} 
              size={200}
              level="H"
              includeMargin={true}
            />
          </div>

          <div className="w-full">
            <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
              <span className="text-xs text-gray-500 dark:text-gray-400 truncate mr-3 flex-1 select-all">
                {joinLink}
              </span>
              <button 
                onClick={copyLink}
                className="flex-none flex items-center justify-center p-2 bg-indigo-100 dark:bg-indigo-900/50 hover:bg-indigo-200 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-300 rounded-md transition-colors"
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default QueueQRModal;
