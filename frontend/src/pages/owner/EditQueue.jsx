import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const EditQueue = () => {
    const navigate = useNavigate();
    return (
        <div className="animate-in fade-in duration-500">
            <div className="flex items-center gap-4 mb-6">
                <button 
                    onClick={() => navigate(-1)}
                    className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
                >
                    <ArrowLeft className="text-gray-600 dark:text-gray-300" />
                </button>
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white">Edit Queue</h2>
            </div>
            <div className="bg-white/70 dark:bg-gray-800/90 backdrop-blur-md rounded-xl p-6 border border-white/20 dark:border-gray-700 shadow-sm">
                <p className="text-gray-600 dark:text-gray-300">Queue editing feature coming soon. Use Manage Queues dashboard to control states.</p>
            </div>
        </div>
    );
};

export default EditQueue;
