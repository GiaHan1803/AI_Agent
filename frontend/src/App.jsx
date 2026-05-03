import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Mail, AlertCircle, Info, CheckCircle2, Search, Filter, Loader2, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';

const API_BASE_URL = 'http://localhost:8000/api';

function App() {
  const [emails, setEmails] = useState([]);
  const [digest, setDigest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all'); // all, urgent, normal, fyi
  
  const fetchData = async () => {
    setLoading(true);
    try {
      const [emailsRes, digestRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/emails`),
        axios.get(`${API_BASE_URL}/emails/daily-digest`)
      ]);
      setEmails(emailsRes.data.data || []);
      setDigest(digestRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleMarkDone = async (emailId) => {
    try {
      await axios.patch(`${API_BASE_URL}/emails/${emailId}/done`);
      // Optimistic update
      setEmails(emails.map(e => e.id === emailId ? { ...e, is_done: true, is_read: true } : e));
    } catch (error) {
      console.error('Error marking as done:', error);
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'URGENT': return 'bg-red-500 text-white';
      case 'NORMAL': return 'bg-blue-500 text-white';
      case 'FYI': return 'bg-green-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const getPriorityIcon = (priority) => {
    switch (priority) {
      case 'URGENT': return <AlertCircle className="w-4 h-4" />;
      case 'NORMAL': return <Mail className="w-4 h-4" />;
      case 'FYI': return <Info className="w-4 h-4" />;
      default: return <Mail className="w-4 h-4" />;
    }
  };

  const filteredEmails = emails.filter(email => {
    if (activeTab === 'all') return true;
    return email.priority.toLowerCase() === activeTab;
  });

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900 pb-12">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white pb-24 pt-8 px-6 shadow-lg">
        <div className="max-w-6xl mx-auto">
          <div className="flex justify-between items-start mb-8">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-3 mb-2">
                <Mail className="w-8 h-8" />
                Email AI Agent
              </h1>
              <div className="flex items-center gap-2 text-indigo-100 bg-white/10 w-fit px-3 py-1.5 rounded-lg text-sm backdrop-blur-sm border border-white/10 shadow-sm">
                <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" title="Online"></div>
                <span>Connected: <strong className="text-white tracking-wide">{import.meta.env.VITE_GMAIL_ACCOUNT || 'nguyengiahan1803@gmail.com'}</strong></span>
              </div>
            </div>
            <button 
              onClick={fetchData}
              className="flex items-center gap-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm transition-all px-4 py-2 rounded-full font-medium h-fit"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Làm mới
            </button>
          </div>

          {/* Digest Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
            <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-5 hover:bg-white/20 transition-all cursor-pointer shadow-sm" onClick={() => setActiveTab('all')}>
              <p className="text-white/80 font-medium mb-1">Tổng cộng (Hôm nay)</p>
              <h3 className="text-3xl font-bold">{digest?.total || 0}</h3>
            </div>
            <div className="bg-red-500/20 backdrop-blur-md border border-red-500/30 rounded-2xl p-5 hover:bg-red-500/30 transition-all cursor-pointer shadow-sm" onClick={() => setActiveTab('urgent')}>
              <p className="text-red-100 font-medium mb-1 flex items-center gap-2"><AlertCircle className="w-4 h-4"/> Urgent</p>
              <h3 className="text-3xl font-bold text-red-50">{digest?.urgent?.length || 0}</h3>
            </div>
            <div className="bg-blue-500/20 backdrop-blur-md border border-blue-500/30 rounded-2xl p-5 hover:bg-blue-500/30 transition-all cursor-pointer shadow-sm" onClick={() => setActiveTab('normal')}>
              <p className="text-blue-100 font-medium mb-1 flex items-center gap-2"><CheckCircle2 className="w-4 h-4"/> Normal</p>
              <h3 className="text-3xl font-bold text-blue-50">{digest?.normal?.length || 0}</h3>
            </div>
            <div className="bg-green-500/20 backdrop-blur-md border border-green-500/30 rounded-2xl p-5 hover:bg-green-500/30 transition-all cursor-pointer shadow-sm" onClick={() => setActiveTab('fyi')}>
              <p className="text-green-100 font-medium mb-1 flex items-center gap-2"><Info className="w-4 h-4"/> FYI</p>
              <h3 className="text-3xl font-bold text-green-50">{digest?.fyi?.length || 0}</h3>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 -mt-16">
        <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
          
          {/* Toolbar */}
          <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row justify-between items-center gap-4 bg-gray-50/50">
            <div className="flex gap-2 bg-gray-200/50 p-1 rounded-xl">
              {['all', 'urgent', 'normal', 'fyi'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-6 py-2 rounded-lg font-medium text-sm transition-all capitalize ${activeTab === tab ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500 hover:text-gray-900'}`}
                >
                  {tab === 'all' ? 'Tất cả' : tab}
                </button>
              ))}
            </div>
            <div className="relative w-full md:w-64">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input 
                type="text" 
                placeholder="Tìm kiếm email..." 
                className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
              />
            </div>
          </div>

          {/* Email List */}
          <div className="divide-y divide-gray-100">
            {loading ? (
              <div className="p-12 flex flex-col items-center justify-center text-gray-400">
                <Loader2 className="w-8 h-8 animate-spin mb-4 text-indigo-500" />
                <p>Đang tải dữ liệu...</p>
              </div>
            ) : filteredEmails.length === 0 ? (
              <div className="p-16 flex flex-col items-center justify-center text-gray-400">
                <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-4">
                  <Mail className="w-10 h-10 text-gray-300" />
                </div>
                <p className="text-lg font-medium text-gray-600">Không có email nào</p>
                <p className="text-sm mt-1">Hộp thư của bạn đang trống.</p>
              </div>
            ) : (
              filteredEmails.map((email) => (
                <div key={email.id} className={`p-6 transition-all hover:bg-gray-50/80 ${email.is_done ? 'opacity-60' : ''}`}>
                  <div className="flex items-start gap-4">
                    <div className="pt-1">
                      <div className={`p-2.5 rounded-xl flex items-center justify-center ${getPriorityColor(email.priority)} shadow-sm`}>
                        {getPriorityIcon(email.priority)}
                      </div>
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4 mb-1">
                        <h3 className="text-lg font-bold text-gray-900 truncate pr-4">{email.subject}</h3>
                        <span className="text-xs font-medium text-gray-400 whitespace-nowrap bg-gray-100 px-2.5 py-1 rounded-full">
                          {email.received_at ? format(new Date(email.received_at), 'HH:mm dd/MM') : 'Unknown'}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-2 text-sm text-gray-500 mb-3">
                        <span className="font-medium text-gray-700 bg-gray-100/80 px-2 py-0.5 rounded-md border border-gray-200/60 truncate max-w-[200px]">{email.from_address}</span>
                        <span>•</span>
                        <span className="capitalize">{email.category}</span>
                      </div>
                      
                      <p className="text-gray-600 mb-4 leading-relaxed bg-blue-50/50 p-4 rounded-xl border border-blue-100/50">
                        <span className="font-semibold text-blue-900 block mb-1">Tóm tắt AI:</span>
                        {email.summary || 'Không có tóm tắt'}
                      </p>

                      {/* AI Key Points & Actions */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                        {email.key_points && email.key_points.length > 0 && (
                          <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Điểm chính</h4>
                            <ul className="space-y-1.5">
                              {email.key_points.map((point, idx) => (
                                <li key={idx} className="text-sm text-gray-700 flex items-start gap-2">
                                  <span className="text-indigo-400 mt-0.5">•</span>
                                  {point}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        
                        {(email.action_required || email.deadline) && (
                          <div className="bg-orange-50/50 p-3 rounded-xl border border-orange-100/50">
                            <h4 className="text-xs font-bold text-orange-400/80 uppercase tracking-wider mb-2">Hành động cần thiết</h4>
                            {email.action_required && (
                              <p className="text-sm text-gray-800 flex items-start gap-2 mb-1.5">
                                <AlertCircle className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
                                {email.action_required}
                              </p>
                            )}
                            {email.deadline && (
                              <p className="text-sm font-medium text-red-600 flex items-start gap-2">
                                <span className="bg-red-100 text-red-700 text-xs px-2 py-0.5 rounded-md ml-6">{email.deadline}</span>
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex-shrink-0 flex flex-col gap-2">
                      {!email.is_done && (
                        <button 
                          onClick={() => handleMarkDone(email.id)}
                          className="flex items-center gap-1.5 px-4 py-2 bg-white border border-gray-200 text-gray-700 hover:text-green-600 hover:border-green-200 hover:bg-green-50 rounded-xl transition-all shadow-sm font-medium text-sm"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          Done
                        </button>
                      )}
                      {email.is_done && (
                        <div className="flex items-center gap-1.5 px-4 py-2 bg-gray-50 text-green-600 border border-transparent rounded-xl font-medium text-sm">
                          <CheckCircle2 className="w-4 h-4" />
                          Đã xử lý
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
