import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { ArrowLeft, Camera, QrCode } from 'lucide-react';

const CustomerScanner = () => {
  const navigate = useNavigate();
  const [, setScanResult] = useState(null);

  useEffect(() => {
    // Scanner configuration
    const scanner = new Html5QrcodeScanner(
      "reader",
      { fps: 10, qrbox: { width: 250, height: 250 }, aspectRatio: 1.0 },
      /* verbose= */ false
    );

    const onScanSuccess = (decodedText) => {
      // Check if it's a valid SmartQueue QR url
      const isPublicQR = decodedText.includes('/q/');
      const isJoinQueue = decodedText.includes('/join-queue');
      
      if (isPublicQR || isJoinQueue) {
        let path = '';
        if (isPublicQR) {
          path = decodedText.substring(decodedText.indexOf('/q/'));
        } else {
          path = decodedText.substring(decodedText.indexOf('/join-queue'));
        }
        
        scanner.clear();
        setScanResult(decodedText);
        navigate(path);
      } else {
        alert("Invalid QR Code. Not a SmartQueue QR.");
      }
    };

    const onScanFailure = () => {
      // handle scan failure, usually better to ignore and keep scanning
    };

    scanner.render(onScanSuccess, onScanFailure);

    return () => {
      scanner.clear().catch(error => {
        console.error("Failed to clear html5QrcodeScanner. ", error);
      });
    };
  }, [navigate]);

  return (
    <div className="max-w-xl mx-auto pb-12 animate-in fade-in duration-500">
      <div className="flex items-center gap-4 mb-8">
        <button 
          onClick={() => navigate(-1)}
          className="p-2 bg-white/70 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg transition-colors border border-gray-200 dark:border-gray-700 shadow-sm"
        >
          <ArrowLeft size={20} />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <QrCode className="text-blue-500" />
            Scan QR
          </h1>
          <p className="text-gray-500 dark:text-gray-400">Position the shop or queue QR code in the frame.</p>
        </div>
      </div>

      <div className="bg-white/70 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-3xl p-6 shadow-2xl relative overflow-hidden">
        {/* Style overrides for html5-qrcode to match our theme dynamically */}
        <style dangerouslySetInnerHTML={{__html: `
          #reader {
            border: none !important;
            border-radius: 1rem;
            overflow: hidden;
          }
          #reader__dashboard_section_csr span {
            color: inherit !important;
          }
          #reader button {
            background-color: #2563eb !important;
            color: white !important;
            border: none !important;
            padding: 0.5rem 1rem !important;
            border-radius: 0.5rem !important;
            cursor: pointer !important;
            margin: 0.5rem !important;
            font-weight: 500 !important;
          }
          .dark #reader select {
            background-color: #374151 !important;
            color: white !important;
            border: 1px solid #4b5563 !important;
          }
          html:not(.dark) #reader select {
            background-color: white !important;
            color: #111827 !important;
            border: 1px solid #d1d5db !important;
          }
          #reader select {
            padding: 0.5rem !important;
            border-radius: 0.5rem !important;
            margin-bottom: 1rem !important;
          }
          #reader a {
            display: none !important; /* Hide the html5-qrcode branding link */
          }
        `}} />
        
        <div id="reader" className="w-full bg-gray-100 dark:bg-gray-900 rounded-2xl"></div>

        <div className="mt-6 flex flex-col items-center justify-center text-center">
          <Camera size={48} className="text-gray-400 dark:text-gray-600 mb-2" />
          <p className="text-gray-500 dark:text-gray-400">Allow camera access when prompted.</p>
        </div>
      </div>
    </div>
  );
};

export default CustomerScanner;
