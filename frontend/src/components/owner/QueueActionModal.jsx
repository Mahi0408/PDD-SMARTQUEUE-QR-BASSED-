import React, { useState, useRef, useEffect } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { X, Copy, Check, Download, Printer } from 'lucide-react';

const QueueActionModal = ({ queues, action, onClose }) => {
  const defaultQueue = queues && queues.length > 0 
    ? (queues.find(q => q.status === 'ACTIVE') || queues[0]) 
    : null;
  const [selectedQueue, setSelectedQueue] = useState(defaultQueue);
  const [copied, setCopied] = useState(false);
  const qrRef = useRef(null);

  useEffect(() => {
    if (queues && queues.length > 0 && !selectedQueue) {
      const activeQueue = queues.find(q => q.status === 'ACTIVE');
      setSelectedQueue(activeQueue || queues[0]);
    }
  }, [queues, selectedQueue]);

  const joinLink = selectedQueue ? `${window.location.origin}/join-queue?queueId=${selectedQueue.queueId}` : '';

  const copyLink = () => {
    navigator.clipboard.writeText(joinLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!qrRef.current) return;
    const canvas = qrRef.current.querySelector('canvas');
    if (canvas) {
      const pngUrl = canvas.toDataURL('image/png').replace('image/png', 'image/octet-stream');
      const downloadLink = document.createElement('a');
      downloadLink.href = pngUrl;
      downloadLink.download = `${selectedQueue.name}-QR.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      if (action === 'download') onClose();
    }
  };

  const handlePrint = () => {
    if (!qrRef.current) return;
    const canvas = qrRef.current.querySelector('canvas');
    if (canvas) {
      const dataUrl = canvas.toDataURL();
      const printWindow = window.open('', '_blank');
      printWindow.document.write(`
        <html>
          <head>
            <title>Print QR Code - ${selectedQueue.name}</title>
            <style>
              body { display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; font-family: sans-serif; flex-direction: column; }
              h1 { margin-bottom: 20px; }
              img { max-width: 100%; height: auto; }
            </style>
          </head>
          <body>
            <h1>${selectedQueue.name}</h1>
            <img src="${dataUrl}" onload="window.print();window.close()" />
          </body>
        </html>
      `);
      printWindow.document.close();
      if (action === 'print') onClose();
    }
  };

  if (!queues || queues.length === 0) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-sm p-6 relative">
          <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:bg-gray-100 p-1 rounded-full"><X size={20}/></button>
          <h2 className="text-xl font-bold mb-4 dark:text-white">No Queues Found</h2>
          <p className="text-gray-600 dark:text-gray-400">Please create a queue first before generating a QR code.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="bg-gray-50 dark:bg-gray-900 p-4 flex justify-between items-center border-b border-gray-200 dark:border-gray-700">
          <h3 className="font-bold text-gray-800 dark:text-white text-lg">
            {action === 'download' ? 'Download QR Code' : action === 'print' ? 'Print QR Code' : 'View QR Code'}
          </h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-200 dark:hover:bg-gray-800 rounded-full text-gray-500 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6">
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Select Queue</label>
            <select 
              value={selectedQueue?.queueId || ''}
              onChange={(e) => setSelectedQueue(queues.find(q => q.queueId === e.target.value))}
              className="w-full p-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none"
            >
              {queues.map(q => (
                <option key={q.queueId} value={q.queueId}>{q.name} ({q.status})</option>
              ))}
            </select>
          </div>

          <div className="flex flex-col items-center justify-center mb-6">
            <div ref={qrRef} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 inline-block">
              <QRCodeCanvas 
                value={joinLink} 
                size={220}
                level="H"
                includeMargin={true}
              />
            </div>
          </div>

          <div className="mb-6">
            <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
              <span className="text-xs text-gray-500 dark:text-gray-400 truncate mr-3 flex-1 select-all">
                {joinLink}
              </span>
              <button 
                onClick={copyLink}
                className="flex-none flex items-center justify-center p-2 bg-indigo-100 dark:bg-indigo-900/50 hover:bg-indigo-200 dark:hover:bg-indigo-900 text-indigo-700 dark:text-indigo-300 rounded-md transition-colors"
                title="Copy Link"
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
          </div>

          <div className="flex gap-3">
            {action === 'download' || action === 'view' ? (
              <button 
                onClick={handleDownload}
                className="flex-1 flex items-center justify-center gap-2 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-colors shadow-sm"
              >
                <Download size={18} /> Download
              </button>
            ) : null}
            
            {action === 'print' || action === 'view' ? (
              <button 
                onClick={handlePrint}
                className={`flex-1 flex items-center justify-center gap-2 py-3 font-medium rounded-xl transition-colors shadow-sm ${
                  action === 'print' 
                    ? 'bg-blue-600 hover:bg-blue-700 text-white' 
                    : 'bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-600'
                }`}
              >
                <Printer size={18} /> Print
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};

export default QueueActionModal;
