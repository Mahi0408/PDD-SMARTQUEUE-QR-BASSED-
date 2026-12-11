import React, { useState } from 'react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { createQueue } from '../../api/queueApi';
import api from '../../api/axiosConfig';
import { Save, ArrowLeft } from 'lucide-react';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import dayjs from 'dayjs';

const CreateQueue = () => {
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    let userStore = {};
    try {
        userStore = JSON.parse(localStorage.getItem('ownerUser') || '{}');
    } catch {}
    const ownerId = userStore.userId;
    
    const { data: profile } = useQuery({
        queryKey: ['ownerProfile', ownerId],
        queryFn: async () => {
            if (!ownerId) return null;
            const res = await api.get(`/api/v1/owner/profile/${ownerId}`);
            return res.data;
        },
        enabled: !!ownerId
    });

    const [formData, setFormData] = useState({
        name: '',
        description: '',
        maximumCapacity: 50,
        averageServiceTime: '',
        startTime: '',
        endTime: '',
        priorityEnabled: false,
        instructions: ''
    });

    const mutation = useMutation({
        mutationFn: (data) => createQueue(data),
        onSuccess: () => {
            queryClient.invalidateQueries(['queues']);
            navigate('/owner/queues');
        },
        onError: (error) => {
            alert(error.response?.data?.message || 'Failed to create queue.');
        }
    });

    const handleChange = (e) => {
        const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
        setFormData({
            ...formData,
            [e.target.name]: value
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!profile?.businessId) {
            alert("Business profile not found. Please complete your profile first.");
            return;
        }
        mutation.mutate({
            ...formData,
            businessId: profile.businessId,
            maximumCapacity: formData.maximumCapacity ? parseInt(formData.maximumCapacity) : null,
            averageServiceTime: formData.averageServiceTime ? parseInt(formData.averageServiceTime) : null
        });
    };

    return (
        <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in duration-500">
            <div className="flex items-center gap-4">
                <button 
                    onClick={() => navigate(-1)}
                    className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
                >
                    <ArrowLeft className="text-gray-600 dark:text-gray-300" />
                </button>
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Create New Queue</h1>
                    <p className="text-gray-500 dark:text-gray-400">Configure your queue settings and capacity.</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-gray-200 dark:border-gray-700 shadow-sm space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Queue Name *</label>
                        <input 
                            required
                            type="text" 
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            className="w-full p-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white" 
                            placeholder="e.g. General Consultation" 
                        />
                    </div>
                    
                    <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Description (Optional)</label>
                        <textarea 
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            rows="3"
                            className="w-full p-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white" 
                            placeholder="Provide details about this queue..." 
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Maximum Capacity *</label>
                        <input 
                            required
                            type="number" 
                            name="maximumCapacity"
                            value={formData.maximumCapacity}
                            onChange={handleChange}
                            min="1"
                            className="w-full p-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white" 
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Avg. Service Time (Minutes) (Optional)</label>
                        <input 
                            type="number" 
                            name="averageServiceTime"
                            value={formData.averageServiceTime}
                            onChange={handleChange}
                            min="1"
                            className="w-full p-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white" 
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Start Time (Optional)</label>
                        <TimePicker
                            value={formData.startTime ? dayjs(formData.startTime, 'HH:mm') : null}
                            onChange={(newValue) => {
                                setFormData(prev => ({
                                    ...prev,
                                    startTime: newValue ? newValue.format('HH:mm') : ''
                                }));
                            }}
                            slotProps={{
                                textField: {
                                    className: "w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white",
                                    sx: {
                                        '& .MuiOutlinedInput-root': {
                                            '& fieldset': { border: 'none' },
                                            paddingRight: '8px'
                                        },
                                        '& .MuiInputBase-input': {
                                            padding: '12px',
                                            color: 'inherit',
                                        },
                                        '& .MuiIconButton-root': {
                                            color: 'inherit',
                                        }
                                    }
                                }
                            }}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">End Time (Optional)</label>
                        <TimePicker
                            value={formData.endTime ? dayjs(formData.endTime, 'HH:mm') : null}
                            onChange={(newValue) => {
                                setFormData(prev => ({
                                    ...prev,
                                    endTime: newValue ? newValue.format('HH:mm') : ''
                                }));
                            }}
                            slotProps={{
                                textField: {
                                    className: "w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white",
                                    sx: {
                                        '& .MuiOutlinedInput-root': {
                                            '& fieldset': { border: 'none' },
                                            paddingRight: '8px'
                                        },
                                        '& .MuiInputBase-input': {
                                            padding: '12px',
                                            color: 'inherit',
                                        },
                                        '& .MuiIconButton-root': {
                                            color: 'inherit',
                                        }
                                    }
                                }
                            }}
                        />
                    </div>

                    <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Customer Instructions</label>
                        <textarea 
                            name="instructions"
                            value={formData.instructions}
                            onChange={handleChange}
                            rows="2"
                            className="w-full p-3 bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white" 
                            placeholder="e.g. Please have your ID ready." 
                        />
                    </div>

                    <div className="md:col-span-2 flex items-center">
                        <input 
                            type="checkbox" 
                            name="priorityEnabled"
                            id="priorityEnabled"
                            checked={formData.priorityEnabled}
                            onChange={handleChange}
                            className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                        />
                        <label htmlFor="priorityEnabled" className="ml-3 text-sm font-medium text-gray-700 dark:text-gray-300">
                            Enable Priority Support (VIP/Emergency handling)
                        </label>
                    </div>
                </div>

                <div className="flex justify-end pt-4 border-t border-gray-200 dark:border-gray-700">
                    <button 
                        type="submit"
                        disabled={mutation.isPending}
                        className="flex items-center px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm font-medium transition-colors disabled:opacity-50"
                    >
                        <Save size={20} className="mr-2" />
                        {mutation.isPending ? 'Saving...' : 'Save Queue'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default CreateQueue;
